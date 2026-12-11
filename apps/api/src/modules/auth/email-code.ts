import { createHmac, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import argon2 from 'argon2';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Sql } from '@pos/database';
import { audit, fail, mutate, name } from '../../core.js';
import { FREE_PILOT_LIMIT, freeSlotUsage } from '../platform.js';
import { assignOwner, provisionOrganization } from './provision.js';
import { credentials } from './routes.js';
import { issueSession } from './session.js';

export type DeliverEmailCode = (email: string, purpose: 'register' | 'recover', code: string) => Promise<void>;

export function resendEmailCode(apiKey: string, from: string): DeliverEmailCode {
  return async (email, purpose, code) => {
    const subject = purpose === 'register' ? 'Verifikasi email Posmivo' : 'Pulihkan kata sandi Posmivo';
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10_000),
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: `Posmivo <${from}>`, to: [email], subject,
        text: `${subject}\n\nKode kamu: ${code}\nKode berlaku 10 menit. Jangan bagikan kepada siapa pun. Jika kamu tidak meminta kode ini, abaikan email ini.`,
      }),
    });
    if (!response.ok || typeof (await response.json()).id !== 'string') throw new Error('Pengiriman kode belum diterima penyedia email.');
  };
}

export function registerEmailCodes(app: FastifyInstance, deliver?: DeliverEmailCode) {
  const target = credentials.pick({ email: true }).extend({ purpose: z.enum(['register', 'recover']) });
  const digest = (email: string, purpose: string, code: string) => createHmac('sha256', app.config.JWT_SECRET)
    .update(JSON.stringify(['email-code', email, purpose, code])).digest();
  app.post('/v1/auth/email-code', { config: { rateLimit: { max: 12, timeWindow: '10 minutes' } } }, async (req) => {
    const { email, purpose } = target.parse(req.body);
    if (!deliver) fail(503, 'Pengiriman kode belum tersedia. Coba lagi nanti.');
    const code = String(randomInt(1_000_000)).padStart(6, '0');
    const hash = digest(email, purpose, code).toString('hex');
    const issued = await app.sql`insert into email_codes(email,purpose,digest) values (${email},${purpose},${hash})
      on conflict(email,purpose) do update set digest=excluded.digest,sent_at=clock_timestamp(),attempts=0
      where email_codes.sent_at <= clock_timestamp()-interval '60 seconds' returning email`;
    if (issued.length) {
      try { await deliver(email, purpose, code); }
      catch {
        await app.sql`delete from email_codes where email=${email} and purpose=${purpose} and digest=${hash}`;
        fail(503, 'Kode belum terkirim. Coba lagi.');
      }
    }
    return { ok: true };
  });

  app.post('/v1/auth/email-code/confirm', { config: { rateLimit: { max: 30, timeWindow: '10 minutes' } } }, async (req) => {
    const { email, purpose, password, code, displayName } = target.extend({ password: credentials.shape.password,
      code: z.string().regex(/^\d{6}$/), displayName: name.optional() }).parse(req.body);
    if (purpose === 'register' && !displayName) fail(400, 'Isi nama pemilik.');
    const result = await app.sql.begin(async (transaction) => {
      const tx = transaction as unknown as Sql;
      const [challenge] = await tx`select digest from email_codes where email=${email} and purpose=${purpose}
        and sent_at>clock_timestamp()-interval '10 minutes' and attempts<5 for update`;
      if (!challenge) return null;
      if (!timingSafeEqual(Buffer.from(challenge.digest, 'hex'), digest(email, purpose, code))) {
        await tx`update email_codes set attempts=attempts+1 where email=${email} and purpose=${purpose}`;
        return null;
      }
      await tx`delete from email_codes where email=${email} and purpose=${purpose}`;
      const [existing] = await tx`select id from users where lower(email)=${email} for update`;
      if (purpose === 'recover') {
        const [verified] = existing ? await tx`select i.organization_id from owner_invitations i join memberships m on m.organization_id=i.organization_id join roles r on r.id=m.role_id where i.email=${email} and i.self_registered and m.user_id=${existing.id} and m.active and r.key='owner' limit 1` : [];
        if (existing && verified) {
          const hash = await argon2.hash(password);
          await tx`update users set password_hash=${hash},updated_at=now() where id=${existing.id} and active`;
          await tx`update sessions set revoked_at=now() where user_id=${existing.id} and revoked_at is null`;
        }
        return { signIn: true };
      }
      if (existing) return { signIn: true };
      const used = await freeSlotUsage(tx, undefined, email);
      const [claim] = await tx`select email from free_waitlist where email=${email} and claimed_at is null and claim_expires_at > clock_timestamp() for update`;
      if (used >= FREE_PILOT_LIMIT && !claim) {
        await tx`insert into free_waitlist (email) values (${email})
          on conflict (email) do update set
            queued_at = case when free_waitlist.claimed_at is not null then clock_timestamp() else free_waitlist.queued_at end,
            claimed_at = null`;
        const [pos] = await tx`select count(*)::int as position from free_waitlist w
          where w.claimed_at is null and (w.queued_at, w.email) <= (select queued_at, email from free_waitlist where email=${email})`;
        return { waitlisted: true, position: pos?.position ?? 1 };
      }
      if (claim) {
        await tx`update free_waitlist set claimed_at=clock_timestamp() where email=${email}`;
      }
      const { organizationId, outletId } = await provisionOrganization(tx, displayName!, 'Outlet pertama');
      const hash = await argon2.hash(password);
      const [owner] = await tx`insert into users(email,display_name,password_hash) values(${email},${displayName!},${hash}) returning id`;
      await assignOwner(tx, organizationId, owner!.id);
      await tx`insert into owner_invitations(organization_id,outlet_id,request_id,request_fingerprint,email,free_plan,self_registered,setup_step,accepted_at)
        values(${organizationId},${outletId},${randomUUID()},'self-register',${email},true,true,0,clock_timestamp())`;
      await tx`update feature_flags set enabled=true where organization_id=${organizationId} and key='payments.qris_static'`;
      await tx`insert into audit_logs(organization_id,outlet_id,actor_user_id,action,entity_type,entity_id)
        values(${organizationId},${outletId},${owner!.id},'auth.self_registered','organization',${organizationId})`;
      return issueSession(app, tx, owner!.id, organizationId, outletId);
    });
    if (!result) fail(400, 'Kode salah atau kedaluwarsa. Periksa email atau minta kode baru.');
    return result;
  });

  app.post('/v1/auth/setup-outlet', { preHandler: app.authenticate }, async (req) => {
    if (req.user.role !== 'owner') fail(403, 'Hanya Pemilik yang dapat menyiapkan outlet.');
    const input = z.discriminatedUnion('step', [
      z.object({ step: z.literal('outlet'), outletName: name, timezone: z.enum(['Asia/Jakarta','Asia/Makassar','Asia/Jayapura']),
        taxPercent: z.number().min(0).max(30), servicePercent: z.number().min(0).max(30) }),
      z.object({ step: z.literal('product'), productName: name.optional(), price: z.number().int().positive().max(100_000_000).optional() }),
    ]).parse(req.body);
    return mutate(app.sql, req, async (tx) => {
      const { organizationId, outletId } = req.user;
      const [setup] = await tx`select setup_step from owner_invitations where organization_id=${organizationId} and outlet_id=${outletId} and self_registered for update`;
      if (!setup || setup.setup_step === 2) fail(409, 'Setup outlet tidak diperlukan.');
      if (input.step === 'outlet') {
        const settings = { name: input.outletName, taxPercent: input.taxPercent, servicePercent: input.servicePercent };
        await tx`update outlets set name=${input.outletName},timezone=${input.timezone},settings=settings || ${tx.json(settings)},updated_at=now() where id=${outletId} and organization_id=${organizationId}`;
      } else {
        if (setup.setup_step !== 1) fail(409, 'Simpan pengaturan outlet terlebih dahulu.');
        const [product] = await tx`select id from products where organization_id=${organizationId} and active and price>0 limit 1`;
        if (!product) {
          if (!input.productName || !input.price) fail(400, 'Tambahkan satu produk aktif dengan harga jual.');
          const [created] = await tx`insert into products(organization_id,name,sku,price) values(${organizationId},${input.productName},${randomUUID()},${input.price}) returning id`;
          await audit(tx,req,'product.created','product',created!.id);
        }
      }
      const step = input.step === 'outlet' ? 1 : 2;
      await tx`update owner_invitations set setup_step=${step} where organization_id=${organizationId}`;
      await audit(tx, req, 'setup.progress', 'outlet', outletId, { step });
      return { step };
    });
  });
}
