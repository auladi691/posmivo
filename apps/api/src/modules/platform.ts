import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { FastifyPluginAsync } from 'fastify';
import argon2 from 'argon2';
import { z } from 'zod';
import type { Sql } from '@pos/database';
import { monthlyOutletPrices } from '@pos/contracts';
import { fail, id, name } from '../core.js';
import { assignOwner, provisionOrganization } from './auth/provision.js';
import { credentials } from './auth/credentials.js';
import { issueSession } from './auth/session.js';
import { registerSupportRoutes } from './support.js';
import { deviceOfflineState, enforceProAccountLimit } from './admin.js';
import { authenticatorCode, registerPlatformAuth } from './platform-auth.js';
import { registerPlatformOperations } from './platform-operations.js';

export const FREE_PILOT_LIMIT = 40;
const clientData = credentials.pick({ email: true }).extend({ businessName: name, outletName: name, package: z.literal('free').optional() });
const paymentData = z.discriminatedUnion('package', [
  z.object({ package: z.literal('starter'), outletLimit: z.literal(1) }),
  z.object({ package: z.literal('bisnis'), outletLimit: z.number().int().min(1).max(9999) }),
  z.object({ package: z.literal('pro'), outletLimit: z.number().int().min(1).max(3) }),
  z.object({ package: z.literal('custom'), outletLimit: z.number().int().min(1).max(9999), amount: z.number().int().positive().max(2_147_483_647) }),
]);
const acceptData = credentials.extend({
  displayName: z.union([z.literal(''), name]).optional(),
  token: z.string().regex(/^[a-f0-9-]{36}\.[a-f0-9]{64}$/),
});
const confirmedAction = z.object({ confirmed: z.literal(true), reason: z.string().trim().min(8).max(200), code: authenticatorCode });

export async function freeSlotUsage(tx: Sql, renewingOrganization?: string, claimingEmail?: string) {
  await tx`select pg_advisory_xact_lock(17502, 40)`;
  await tx`update free_waitlist set invited_at=null,claim_expires_at=null,claim_token=null
    where claimed_at is null and claim_expires_at is not null and claim_expires_at <= clock_timestamp()`;
  const [slots] = await tx`select (
    (select count(*)::int from owner_invitations i
      join organizations g on g.id=i.organization_id
      where i.free_plan and g.closed_at is null
      and (i.accepted_at is not null or i.expires_at > clock_timestamp())
      and not exists (select 1 from subscription_payments p where p.organization_id=i.organization_id)
      and i.organization_id is distinct from ${renewingOrganization ?? null}::uuid)
    +
    (select count(*)::int from free_waitlist w
      where w.claimed_at is null and w.claim_expires_at > clock_timestamp()
      and w.email is distinct from ${claimingEmail ?? null})
  )::int as used`;
  return slots!.used;
}

export async function reserveFreeSlot(tx: Sql, renewingOrganization?: string, claimingEmail?: string) {
  const used = await freeSlotUsage(tx, renewingOrganization, claimingEmail);
  if (used >= FREE_PILOT_LIMIT) throw Object.assign(new Error('Seluruh 40 tempat pilot Free sudah terisi. Coba lagi saat tempat tersedia.'), { statusCode: 409, publicCode: 'FREE_PILOT_FULL' });
}

export async function promoteFreeWaitlist(tx: Sql) {
  const used = await freeSlotUsage(tx);
  const available = Math.max(0, FREE_PILOT_LIMIT - used);
  if (available <= 0) return [];
  const next = await tx`select email from free_waitlist
    where claimed_at is null and claim_expires_at is null
    order by queued_at asc, email asc limit ${available} for update skip locked`;
  const promoted: { email: string; claimToken: string; claimExpiresAt: Date }[] = [];
  for (const row of next) {
    const token = randomBytes(16).toString('hex');
    const [updated] = await tx`update free_waitlist
      set invited_at=clock_timestamp(),claim_expires_at=clock_timestamp()+interval '24 hours',claim_token=${token},notify_failed_at=null
      where email=${row.email} returning email,claim_token as "claimToken",claim_expires_at as "claimExpiresAt"`;
    if (updated) promoted.push(updated as unknown as { email: string; claimToken: string; claimExpiresAt: Date });
  }
  return promoted;
}

export const platformRoutes: FastifyPluginAsync = async (app) => {
  const { requireAdmin, verifyAction } = registerPlatformAuth(app);
  const sign = (purpose: string, value: string) => createHmac('sha256', app.config.JWT_SECRET)
    .update(`${purpose}:${value}`).digest('hex');
  const matches = (signature: string, expected: string) =>
    signature.length === expected.length && timingSafeEqual(Buffer.from(signature, 'hex'), Buffer.from(expected, 'hex'));
  const invitation = (generation: string, expiresAt: Date) => ({
    invitationToken: `${generation}.${sign('owner-invitation', generation)}`,
    expiresAt,
  });
  registerSupportRoutes(app, requireAdmin);
  registerPlatformOperations(app, requireAdmin, verifyAction);

  app.get('/platform/clients', { preHandler: requireAdmin }, async () => ({
    clients: await app.sql`select g.id as "organizationId",
      case when i.organization_id is null and g.name='Halmit Signature' then 'Halmit' else g.name end as "businessName",
      o.name as "outletName", i.email, owner_user.phone as phone, i.expires_at as "expiresAt",
      g.created_at as "registeredAt", i.accepted_at as "ownerActivatedAt",
      coalesce(i.self_registered, false) as "selfRegistered",
      coalesce(i.setup_step, 2) as "setupStep",
      g.suspension_type as "suspensionType", g.suspension_reason as "suspensionReason",
      g.suspension_notice_at as "suspensionNoticeAt", g.suspended_at as "suspendedAt", g.closed_at as "closedAt",
      (select count(*)::int from outlets where organization_id=g.id and active) as "activeOutletCount",
      (select count(distinct m.user_id)::int from memberships m join users u on u.id=m.user_id
        where m.organization_id=g.id and m.active and u.active) as "activeUserCount",
      (select count(*)::int from upgrade_invoices u where u.organization_id=g.id and u.status='submitted') as "pendingUpgradeCount",
      (select count(*)::int from support_tickets t where t.organization_id=g.id and t.status in ('new','in_progress','waiting')) as "openSupportCount",
      (select max(p.paid_at) from orders ord join payments p on p.order_id=ord.id
        where ord.organization_id=g.id and p.status='paid') as "lastPaidOrderAt",
       coalesce(payment.package, case when i.free_plan then 'free' end) as package,
       coalesce(payment.outlet_limit, case when i.free_plan then 1 end) as "outletLimit", payment.active_until as "activeUntil",
      case when i.organization_id is null then 'lifetime'
        when i.accepted_at is not null then 'accepted'
        when i.expires_at <= clock_timestamp() then 'expired' else 'pending' end as status
      from organizations g left join owner_invitations i on i.organization_id=g.id
      left join outlets o on o.id=i.outlet_id
      left join lateral (
        select u.email, u.phone from memberships m
        join roles r on r.id=m.role_id and r.organization_id=m.organization_id
        join users u on u.id=m.user_id
        where m.organization_id=g.id and r.key='owner'
        order by m.created_at asc limit 1
      ) owner_user on true
      left join lateral (select package,outlet_limit,active_until from subscription_payments
        where organization_id=g.id order by sequence desc limit 1) payment on true
      order by g.created_at desc, g.id`,
  }));

  app.get('/platform/clients/:organizationId', { preHandler: requireAdmin }, async (request) => {
    const { organizationId } = z.object({ organizationId: id }).parse(request.params);
    const [organization] = await app.sql`select g.id, g.name, g.suspension_type as "suspensionType",
      g.suspension_reason as "suspensionReason", g.suspension_notice_at as "suspensionNoticeAt",
      g.suspended_at as "suspendedAt", g.closed_at as "closedAt",
      coalesce(i.self_registered, false) as "selfRegistered", coalesce(i.setup_step, 2) as "setupStep",
      coalesce(i.free_plan, false) as "freePlan"
      from organizations g left join owner_invitations i on i.organization_id=g.id where g.id=${organizationId}`;
    if (!organization) fail(404, 'Klien tidak ditemukan.');
    const [outlets, members, payments, devices, audit, activity, upgradeInvoices, impact] = await Promise.all([
      app.sql`select id,name,active from outlets where organization_id=${organizationId} order by name,id`,
      app.sql`select u.id,u.display_name as "displayName",u.email,u.phone,r.key as role,m.outlet_id as "outletId",(m.active and u.active) as active,
        exists(select 1 from owner_invitations i where i.organization_id=m.organization_id and i.self_registered) as "selfRegistered"
        from memberships m join users u on u.id=m.user_id join roles r on r.id=m.role_id and r.organization_id=m.organization_id
        where m.organization_id=${organizationId} order by u.display_name,u.id,m.outlet_id`,
      app.sql`select sequence::int as sequence,package,amount::int as amount,paid_at as "paidAt",active_until as "activeUntil",
        outlet_limit as "outletLimit",correction_of_sequence::int as "correctionOfSequence",correction_note as "correctionNote"
        from subscription_payments where organization_id=${organizationId} order by sequence desc limit 50`,
      app.sql`select d.id,d.name,d.platform,d.outlet_id as "outletId",d.last_seen_at as "lastSeenAt",d.revoked_at as "revokedAt",p.app_version as "appVersion",
        (select max(a.created_at) from audit_logs a where a.organization_id=d.organization_id and a.outlet_id=d.outlet_id
          and a.entity_type='device' and a.entity_id=d.id::text and a.action='offline.synced') as "lastSyncAt"
        from devices d left join print_agents p on p.device_id=d.id and p.organization_id=d.organization_id and p.outlet_id=d.outlet_id
        where d.organization_id=${organizationId} order by d.name,d.id`,
      app.sql`select action,created_at as "createdAt",actor,reason from (
        select action,created_at,metadata->>'actor' as actor,metadata->>'reason' as reason from audit_logs where organization_id=${organizationId} and action like 'platform.%'
        union all
        select e.action,e.created_at,e.actor,null from support_admin_events e join support_tickets t on t.id=e.ticket_id where t.organization_id=${organizationId}
        ) events order by created_at desc,action limit 50`,
      app.sql`select max(s.password_verified_at) as "lastOwnerPasswordLoginAt" from sessions s
        where s.organization_id=${organizationId} and exists (select from memberships m join roles r on r.id=m.role_id and r.organization_id=m.organization_id
          where m.organization_id=s.organization_id and m.user_id=s.user_id and m.active and r.key='owner')`,
      app.sql`select id,package,outlet_limit as "outletLimit",amount::int as amount,status,
        transfer_reference as "transferReference",proof_image_url as "proofImageUrl",transfer_note as "transferNote",
        submitted_at as "submittedAt",expires_at as "expiresAt",reviewed_by as "reviewedBy",
        reviewed_at as "reviewedAt",review_note as "reviewNote",payment_sequence::int as "paymentSequence",created_at as "createdAt"
        from upgrade_invoices where organization_id=${organizationId} order by created_at desc limit 20`,
      app.sql`select
        (select count(*)::int from sessions where organization_id=${organizationId} and revoked_at is null and expires_at > now()) as "activeSessions",
        (select count(*)::int from devices where organization_id=${organizationId} and revoked_at is null) as "activeDevices",
        (select count(*)::int from orders where organization_id=${organizationId} and status='open') as "openBills"`,
    ]);
    return { organization, outlets, members, payments, devices, audit, activity: activity[0], upgradeInvoices, impact: impact[0] };
  });

  app.post('/platform/clients/:organizationId/users/:targetId/access', { preHandler: requireAdmin }, async (request) => {
    const { organizationId, targetId } = z.object({ organizationId: id, targetId: id }).parse(request.params);
    const input = z.discriminatedUnion('action', [
      confirmedAction.extend({ action: z.literal('revoke_sessions') }).strict(),
      confirmedAction.extend({ action: z.literal('reset_owner_password'), password: credentials.shape.password }).strict(),
    ]).parse(request.body);
    await verifyAction(request, input.code);
    const passwordHash = input.action === 'reset_owner_password' ? await argon2.hash(input.password) : null;
    return app.sql.begin(async (tx) => {
      const [user] = await tx`select id from users where id=${targetId} and active for update`;
      const memberships = await tx`select m.organization_id,m.active,r.key from memberships m
        join roles r on r.id=m.role_id and r.organization_id=m.organization_id where m.user_id=${targetId}`;
      const active = memberships.filter((entry) => entry.organization_id === organizationId && entry.active);
      if (!user || !active.length) fail(404, 'Akun aktif tidak ditemukan pada organisasi ini.');
      const shared = memberships.some((entry) => entry.organization_id !== organizationId);
      if (passwordHash) {
        const [registered] = await tx`select 1 from owner_invitations where organization_id=${organizationId} and self_registered`;
        if (registered) fail(403, 'Pemilik akun daftar mandiri harus memulihkan kata sandinya melalui email.');
        if (!active.some((entry) => entry.key === 'owner')) fail(403, 'Pemulihan hanya tersedia untuk Pemilik.');
        if (shared) fail(409, 'Akun dipakai di beberapa organisasi. Pengguna perlu mengubah kata sandinya sendiri.');
        await tx`update users set password_hash=${passwordHash},updated_at=now() where id=${targetId}`;
      }
      const revoked = await tx`update sessions set revoked_at=now() where user_id=${targetId} and revoked_at is null and expires_at>now()
        and (organization_id=${organizationId} or (organization_id is null and ${!shared})) returning id`;
      if (passwordHash || revoked.length) await tx`insert into audit_logs (organization_id,action,entity_type,entity_id,metadata)
        values (${organizationId},${passwordHash ? 'platform.owner_password_reset' : 'platform.sessions_revoked'},'user',${targetId},
          ${tx.json({ actor: request.platformAdmin!.email, reason: input.reason, sessionsRevoked: revoked.length })})`;
      return { revoked: revoked.length };
    });
  });

  app.post('/platform/clients/:organizationId/devices/:targetId/revoke', { preHandler: requireAdmin }, async (request) => {
    const { organizationId, targetId } = z.object({ organizationId: id, targetId: id }).parse(request.params);
    const input = confirmedAction.extend({ confirmedSynced: z.literal(true) }).strict().parse(request.body);
    await verifyAction(request, input.code);
    return app.sql.begin(async (transaction) => {
      const tx = transaction as unknown as Sql;
      await tx`select pg_advisory_xact_lock(hashtextextended(${organizationId},0))`;
      const [device] = await tx`select outlet_id,revoked_at from devices where id=${targetId} and organization_id=${organizationId} for update`;
      if (!device) fail(404, 'Perangkat tidak ditemukan.');
      if (device.revoked_at) return { ok: true };
      const state = await deviceOfflineState(tx, organizationId, device.outlet_id, targetId);
      if (state.offline_workspaces) fail(409, 'Lepaskan mode offline dari Pengaturan POS setelah transaksi tersinkron.');
      const [printing] = await tx`select id from print_jobs where organization_id=${organizationId} and outlet_id=${device.outlet_id}
        and claimed_by_device_id=${targetId} and (status='processing' or delivery_state in ('sending','unknown')) limit 1`;
      if (printing) fail(409, 'Periksa hasil cetak yang masih menunggu konfirmasi sebelum mencabut perangkat.');
      await tx`update devices set revoked_at=now(),updated_at=now() where id=${targetId}`;
      await tx`update sessions set revoked_at=now() where organization_id=${organizationId} and device_id=${targetId} and revoked_at is null`;
      await tx`insert into audit_logs (organization_id,outlet_id,action,entity_type,entity_id,metadata)
        values (${organizationId},${device.outlet_id},'platform.device_revoked','device',${targetId},
          ${tx.json({ actor: request.platformAdmin!.email, reason: input.reason, confirmedSynced: true })})`;
      return { ok: true };
    });
  });

  app.post('/platform/clients/:organizationId/payments', { preHandler: requireAdmin }, async (request) => {
    const { organizationId } = z.object({ organizationId: id }).parse(request.params);
    const data = paymentData.parse(request.body);
    const requestId = id.parse(request.headers['idempotency-key']);
    return app.sql.begin(async (transaction) => {
      const tx = transaction as unknown as Sql;
      await tx`select pg_advisory_xact_lock(hashtextextended(${organizationId},0))`;
      const [client] = await tx`select free_plan from owner_invitations where organization_id=${organizationId}`;
      if (!client) fail(404, 'Organisasi langganan tidak ditemukan.');
      const [previous] = await tx`select package,outlet_limit as "outletLimit",amount::int as amount,
        paid_at as "paidAt",active_until as "activeUntil" from subscription_payments
        where organization_id=${organizationId} and request_id=${requestId}`;
      if (previous) {
        if (previous.package !== data.package || previous.outletLimit !== data.outletLimit ||
          (data.package === 'custom' && previous.amount !== data.amount))
          fail(409, 'Kunci pembayaran sudah digunakan untuk data berbeda.');
        return previous;
      }
      const [outlets] = await tx`select count(*)::int as count from outlets where organization_id=${organizationId} and active`;
      if (outlets!.count > data.outletLimit) fail(409, 'Jumlah outlet aktif melebihi batas paket.');
      const [current] = await tx`select package,active_until,active_until > now() as is_paid
        from subscription_payments where organization_id=${organizationId} order by sequence desc limit 1`;
      if (client.free_plan && (data.package === 'starter' || data.package === 'bisnis'))
        fail(409, 'Pilih Pro atau Custom untuk klien Free.');
      if (data.package === 'pro' && current?.is_paid && ['starter', 'bisnis'].includes(current.package))
        fail(409, 'Tunggu periode Starter atau Bisnis yang sudah dibayar berakhir sebelum pindah ke Pro.');
      if (current?.package === 'pro' && (data.package === 'starter' || data.package === 'bisnis'))
        fail(409, 'Paket Pro tidak dapat diturunkan melalui pencatatan pembayaran.');
      if (current?.package === 'bisnis' && data.package === 'starter')
        fail(409, 'Paket Bisnis tidak dapat diturunkan ke Starter melalui pencatatan pembayaran.');
      if (current?.package === 'custom' && data.package !== 'custom')
        fail(409, 'Paket Custom tidak dapat diturunkan melalui pencatatan pembayaran.');
      if (data.package === 'pro') await enforceProAccountLimit(tx, organizationId, null);
      if (data.package === 'custom' && current?.package !== 'custom' && data.amount < monthlyOutletPrices.pro * data.outletLimit)
        fail(400, 'Nominal Custom tidak boleh di bawah harga dasar Pro.');
      const amount = data.package === 'custom' ? data.amount : monthlyOutletPrices[data.package] * data.outletLimit;
      const [paid] = await tx`insert into subscription_payments (organization_id,request_id,package,outlet_limit,amount,paid_at,active_until)
        select ${organizationId}::uuid,${requestId}::uuid,${data.package}::text,${data.outletLimit}::integer,${amount}::bigint,paid_at,
          ((greatest(paid_at,${current?.active_until ?? null}::timestamptz) at time zone 'Asia/Jakarta') + interval '1 month') at time zone 'Asia/Jakarta'
        from (select clock_timestamp() as paid_at) payment
        returning package,outlet_limit as "outletLimit",amount::int as amount,paid_at as "paidAt",active_until as "activeUntil"`;
      await tx`insert into audit_logs (organization_id,action,entity_type,entity_id,metadata)
        values (${organizationId},'platform.subscription_paid','organization',${organizationId},${tx.json({ ...data, amount, requestId, actor: request.platformAdmin!.email })})`;
      if (client.free_plan && !current) await promoteFreeWaitlist(tx);
      return paid;
    });
  });

  app.post('/platform/clients', { preHandler: requireAdmin }, async (request) => {
    const data = clientData.parse(request.body);
    const requestId = id.parse(request.headers['idempotency-key']);
    const fingerprint = createHash('sha256').update(JSON.stringify(data)).digest('hex');
    return app.sql.begin(async (transaction) => {
      const tx = transaction as unknown as Sql;
      await tx`select pg_advisory_xact_lock(hashtextextended(${requestId}, 0))`;
      const [existing] = await tx`select * from owner_invitations where request_id=${requestId} for update`;
      if (existing) {
        if (existing.request_fingerprint !== fingerprint) fail(409, 'Permintaan sudah digunakan untuk data klien lain.');
        return {
          organizationId: existing.organization_id,
          outletId: existing.outlet_id,
        ...(existing.accepted_at ? {} : invitation(existing.generation, existing.expires_at)),
        };
      }
      if (data.package === 'free') await reserveFreeSlot(tx);
      const scope = await provisionOrganization(tx, data.businessName, data.outletName);
      const [row] = await tx`insert into owner_invitations (organization_id,outlet_id,request_id,request_fingerprint,email,free_plan)
        values (${scope.organizationId},${scope.outletId},${requestId},${fingerprint},${data.email},${data.package === 'free'}) returning generation,expires_at`;
      await tx`insert into audit_logs (organization_id,outlet_id,action,entity_type,entity_id,metadata)
        values (${scope.organizationId},${scope.outletId},'platform.client_created','organization',${scope.organizationId},${tx.json({ actor: request.platformAdmin!.email })})`;
      return { ...scope, ...invitation(row!.generation, row!.expires_at) };
    });
  });

  app.post('/platform/clients/:organizationId/invitation', { preHandler: requireAdmin }, async (request) => {
    const { organizationId } = z.object({ organizationId: id }).parse(request.params);
    return app.sql.begin(async (tx) => {
      const [client] = await tx`select i.free_plan and not exists (select 1 from subscription_payments p where p.organization_id=i.organization_id) as free
        from owner_invitations i where i.organization_id=${organizationId} and i.accepted_at is null for update`;
      if (client?.free) await reserveFreeSlot(tx as unknown as Sql, organizationId);
      const [row] = await tx`update owner_invitations set generation=gen_random_uuid(), expires_at=clock_timestamp()+interval '24 hours'
        where organization_id=${organizationId} and accepted_at is null returning generation,expires_at`;
      if (!row) fail(409, 'Undangan tidak tersedia atau sudah diterima.');
      await tx`insert into audit_logs (organization_id,outlet_id,action,entity_type,entity_id,metadata)
        values (${organizationId},null,'platform.invitation_reissued','organization',${organizationId},${tx.json({ actor: request.platformAdmin!.email })})`;
      return invitation(row.generation, row.expires_at);
    });
  });

  app.post('/auth/owner-invitation', { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } }, async (request) => {
    const data = acceptData.parse(request.body);
    const [generation, signature] = data.token.split('.') as [string, string];
    const unavailable = () => fail(410, 'Undangan tidak berlaku untuk email ini, sudah dipakai, atau kedaluwarsa.');
    if (!id.safeParse(generation).success || !matches(signature, sign('owner-invitation', generation)))
      unavailable();
    return app.sql.begin(async (transaction) => {
      const tx = transaction as unknown as Sql;
      const [row] = await tx`select i.* from owner_invitations i join outlets o on o.id=i.outlet_id
        and o.organization_id=i.organization_id and o.active where i.generation=${generation} and i.email=${data.email}
        and i.expires_at>clock_timestamp() and i.accepted_at is null for update of i`;
      if (!row) return unavailable();
      // Acceptance and renewal both lock the invitation before claiming capacity.
      if (row.free_plan) await reserveFreeSlot(tx, row.organization_id);
      const [existing] = await tx`select id,password_hash,active from users where lower(email)=${data.email} for update`;
      let userId: string;
      if (existing) {
        if (!existing.active || !(await argon2.verify(existing.password_hash, data.password)))
          fail(401, 'Email atau kata sandi salah.');
        userId = existing.id;
      } else {
        if (!data.displayName) fail(400, 'Isi nama kamu untuk membuat akun.');
        const passwordHash = await argon2.hash(data.password);
        const [user] = await tx`insert into users (email,display_name,password_hash)
          values (${data.email},${data.displayName},${passwordHash}) returning id`;
        userId = user!.id;
      }
      const redeemed = await tx`update owner_invitations set accepted_at=clock_timestamp()
        where organization_id=${row.organization_id} and expires_at>clock_timestamp() returning organization_id`;
      if (!redeemed.length) return unavailable();
      await assignOwner(tx, row.organization_id, userId);
      await tx`insert into audit_logs (organization_id,outlet_id,actor_user_id,action,entity_type,entity_id)
        values (${row.organization_id},${row.outlet_id},${userId},'platform.invitation_accepted','organization',${row.organization_id})`;
      return issueSession(app, tx, userId, row.organization_id, row.outlet_id);
    });
  });
};
