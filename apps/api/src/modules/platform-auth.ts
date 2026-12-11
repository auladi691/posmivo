import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { Sql } from '@pos/database';
import argon2 from 'argon2';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { fail } from '../core.js';
import { credentials } from './auth/credentials.js';

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const digest = (value: string) => createHash('sha256').update(value).digest('hex');
const keyFor = (secret: string) => createHmac('sha256', secret).update('posmivo:platform-authenticator').digest();
export const authenticatorCode = z.string().regex(/^\d{6}$/);
const backupCode = z.string().regex(/^[a-fA-F0-9]{24}$/);
export const platformAdminAction = z.enum(['bootstrap', 'add', 'recover', 'disable']);

function encodeBase32(bytes: Buffer) {
  const bits = [...bytes].map((byte) => byte.toString(2).padStart(8, '0')).join('');
  return bits.match(/.{5}/g)!.map((group) => alphabet[Number.parseInt(group, 2)]).join('');
}

function encrypt(seed: Buffer, secret: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', keyFor(secret), iv);
  const encrypted = Buffer.concat([cipher.update(seed), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64');
}

function decrypt(value: string, secret: string) {
  const bytes = Buffer.from(value, 'base64');
  const decipher = createDecipheriv('aes-256-gcm', keyFor(secret), bytes.subarray(0, 12));
  decipher.setAuthTag(bytes.subarray(12, 28));
  return Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]);
}

function matchingStep(seed: Buffer, code: string, lastStep: number) {
  const current = Math.floor(Date.now() / 30_000);
  for (const step of [current, current - 1, current + 1]) {
    if (step <= lastStep) continue;
    const counter = Buffer.alloc(8);
    counter.writeBigUInt64BE(BigInt(step));
    const mac = createHmac('sha1', seed).update(counter).digest();
    const offset = mac[mac.length - 1]! & 15;
    const digits = String((mac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, '0');
    if (timingSafeEqual(Buffer.from(code), Buffer.from(digits))) return step;
  }
}

export async function configurePlatformAdmin(sql: Sql, secret: string, input: {
  action: z.infer<typeof platformAdminAction>; email: string; passwordHash?: string; reason: string;
}) {
  const seed = randomBytes(20);
  const codes = Array.from({ length: 8 }, () => randomBytes(12).toString('hex'));
  return sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(327884341)`;
    const [existing] = await tx`select id from platform_admins where email=${input.email} for update`;
    if (input.action === 'bootstrap' || input.action === 'add') {
      const hasAdmins = (await tx`select 1 from platform_admins limit 1`).length > 0;
      if (input.action === 'bootstrap' && hasAdmins) throw new Error('Akun Super Admin pertama sudah dibuat.');
      if (input.action === 'add' && !hasAdmins) throw new Error('Buat akun Super Admin pertama dengan bootstrap.');
      if (existing) throw new Error('Email Super Admin sudah terdaftar.');
    } else if (!existing) throw new Error('Akun Super Admin tidak ditemukan.');
    if (input.action !== 'disable' && !input.passwordHash) throw new Error('Hash kata sandi baru diperlukan.');

    let adminId = existing?.id;
    if (input.action === 'disable') {
      await tx`update platform_admins set disabled_at=now(),backup_codes='{}' where id=${adminId}`;
    } else {
      const [admin] = await tx`insert into platform_admins(email,password_hash,authenticator,backup_codes)
        values (${input.email},${input.passwordHash!},${encrypt(seed, secret)},${codes.map(digest)})
        on conflict(email) do update set password_hash=excluded.password_hash,authenticator=excluded.authenticator,
        backup_codes=excluded.backup_codes,last_step=-1,failed_attempts=0,retry_after=null,disabled_at=null returning id`;
      adminId = admin!.id;
    }
    await tx`delete from platform_admin_sessions where admin_id=${adminId}`;
    await tx`insert into platform_admin_events(admin_id,action,reason) values (${adminId},${input.action},${input.reason})`;
    return input.action === 'disable' ? undefined : { key: encodeBase32(seed), backupCodes: codes };
  });
}

export function registerPlatformAuth(app: FastifyInstance) {
  const { sql, config } = app;
  const rate = { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } };
  const sessionHash = (request: FastifyRequest) => {
    const token = /^Bearer ([a-f0-9]{64})$/.exec(request.headers.authorization ?? '');
    return token ? digest(token[1]!) : '';
  };
  const requireAdmin = async (request: FastifyRequest) => {
    const [admin] = await sql`select a.id,a.email from platform_admin_sessions s join platform_admins a on a.id=s.admin_id
      where s.token_hash=${sessionHash(request)} and s.expires_at>now() and a.disabled_at is null`;
    if (!admin) fail(403, 'Silakan masuk sebagai Super Admin.');
    request.platformAdmin = { id: admin.id, email: admin.email };
  };

  const useMfa = async (email: string, code: string, password?: string, tokenHash?: string) => sql.begin(async (tx) => {
    const [admin] = await tx`select *,retry_after>clock_timestamp() as blocked from platform_admins
      where email=${email} and disabled_at is null for update`;
    if (!admin || admin.blocked) return;
    if (password === undefined) {
      const [session] = await tx`select 1 from platform_admin_sessions where token_hash=${tokenHash!}
        and admin_id=${admin.id} and expires_at>clock_timestamp()`;
      if (!session) return;
    }
    const passwordValid = password === undefined || await argon2.verify(admin.password_hash, password);
    const step = passwordValid && authenticatorCode.safeParse(code).success
      ? matchingStep(decrypt(admin.authenticator, config.JWT_SECRET), code, Number(admin.last_step)) : undefined;
    const backup = password !== undefined && passwordValid && Number(admin.last_step) >= 0 && backupCode.safeParse(code).success
      ? digest(code.toLowerCase()) : '';
    if (step === undefined && (!backup || !admin.backup_codes.includes(backup))) {
      await tx`update platform_admins set
        failed_attempts=case when retry_after is null then failed_attempts+1 else 1 end,
        retry_after=case when retry_after is null and failed_attempts>=4 then clock_timestamp()+interval '1 minute' end
        where id=${admin.id}`;
      return;
    }
    await tx`update platform_admins set last_step=coalesce(${step ?? null},last_step),backup_codes=array_remove(backup_codes,${backup}),
      failed_attempts=0,retry_after=null where id=${admin.id}`;
    if (password === undefined) return { ok: true };
    const platformToken = randomBytes(32).toString('hex');
    await tx`delete from platform_admin_sessions where admin_id=${admin.id} and expires_at<=now()`;
    await tx`insert into platform_admin_sessions(token_hash,admin_id,expires_at)
      values (${digest(platformToken)},${admin.id},now()+interval '1 hour')`;
    await tx`insert into platform_admin_events(admin_id,action) values (${admin.id},${backup ? 'login_backup' : 'login'})`;
    return { platformToken };
  });

  app.post('/platform/login', rate, async (request, reply) => {
    const data = credentials.extend({ code: z.union([authenticatorCode, backupCode]).optional() }).parse(request.body);
    const result = data.code && await useMfa(data.email, data.code, data.password);
    if (!result) fail(401, 'Email, kata sandi, atau kode verifikasi salah.');
    reply.header('Cache-Control', 'no-store');
    return result;
  });

  app.post('/platform/logout', async (request) => {
    await sql`delete from platform_admin_sessions where token_hash=${sessionHash(request)}`;
    return { ok: true };
  });

  return {
    requireAdmin,
    async verifyAction(request: FastifyRequest, code: string) {
      if (!(await useMfa(request.platformAdmin!.email, code, undefined, sessionHash(request))))
        fail(422, 'Kode autentikator salah atau sudah dipakai. Gunakan kode baru.');
    },
  };
}
