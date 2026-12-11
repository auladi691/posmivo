import { posmivoBrand } from '@pos/contracts';
import argon2 from 'argon2';
import { z } from 'zod';
import type { FastifyPluginAsync, FastifyReply } from 'fastify';
import { isHttpsImageUrl, isImageDataUrl } from '@pos/contracts';
import { fail, id, name, outletSettings } from '../../core.js';
import type { Sql } from '@pos/database';
import { issueSession, requirePassword } from './session.js';
import { assignOwner, provisionOrganization } from './provision.js';
import { reserveFreeSlot } from '../platform.js';
import { registerOwnerAccount } from './owner-registration.js';
import { phone } from './phone.js';
export const credentials = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8).max(200),
});
async function issue(
  sql: Sql,
  reply: FastifyReply,
  userId: string,
  organizationId: string,
  outletId: string,
  terminalId: string | null = null,
  passwordVerifiedAt?: string | null,
) {
  return issueSession(
    reply.server,
    sql,
    userId,
    organizationId,
    outletId,
    terminalId,
    passwordVerifiedAt,
  );
}
export const authRoutes: FastifyPluginAsync = async (app) => {
  app.get('/setup', async () => {
    // Before login the outlet is unknown: show the first outlet's branding (its own settings copy).
    const [org] = await app.sql`
      select coalesce(nullif(ot.settings->>'name',''),g.name) as name,
        case when ot.settings is null or ot.settings='{}'::jsonb then g.settings else ot.settings end as settings
      from organizations g left join lateral (
        select settings from outlets where organization_id=g.id and active order by created_at limit 1
      ) ot on true
      order by g.created_at limit 1`;
    return {
      initialized: Boolean(org),
      organization: org
        ? {
            name: org.name,
            logoUrl:
              typeof org.settings === 'object' &&
              org.settings !== null &&
              'logoUrl' in org.settings &&
              typeof org.settings.logoUrl === 'string'
                ? org.settings.logoUrl
                : '',
            accentColor:
              typeof org.settings === 'object' &&
              org.settings !== null &&
              'accentColor' in org.settings &&
              typeof org.settings.accentColor === 'string'
                ? org.settings.accentColor
                : posmivoBrand.accentColor,
            mapsUrl:
              typeof org.settings?.mapsUrl === 'string'
                ? org.settings.mapsUrl
                : '',
          }
        : null,
    };
  });
  app.post(
    '/setup',
    { config: { rateLimit: { max: 5, timeWindow: '1 minute' } } },
    async (request, reply) => {
      const data = credentials
        .extend({ businessName: name, outletName: name, displayName: name })
        .parse(request.body);
      return app.sql.begin(async (transaction) => {
        const tx = transaction as unknown as Sql;
        await tx`select pg_advisory_xact_lock(827401)`;
        if ((await tx`select id from organizations limit 1`).length)
          fail(409, 'Kedai sudah disiapkan. Silakan masuk.');
        const hash = await argon2.hash(data.password, {
          type: argon2.argon2id,
        });
        const { organizationId, outletId } = await provisionOrganization(tx, data.businessName, data.outletName);
        const [user] =
          await tx`insert into users (email,display_name,password_hash) values (${data.email},${data.displayName},${hash}) returning id`;
        await assignOwner(tx, organizationId, user!.id);
        await tx`insert into audit_logs (organization_id,outlet_id,actor_user_id,action,entity_type,entity_id) values (${organizationId},${outletId},${user!.id},'setup.completed','organization',${organizationId})`;
        return (await issue(tx, reply, user!.id, organizationId, outletId)) as never;
      });
    },
  );
  app.post('/register', { config: { rateLimit: { max: 5, timeWindow: '10 minutes' } } }, async (request) => {
    const data = z.object({
      displayName: name,
      phone,
      email: z.union([z.string().trim().toLowerCase().email(), z.literal('')]).optional(),
      password: credentials.shape.password,
    }).parse(request.body);
    const email = data.email || null;
    try {
      const result = await app.sql.begin(async (transaction) => {
        const tx = transaction as unknown as Sql;
        await tx`select pg_advisory_xact_lock(827401)`;
        const [existing] = await tx`select id from users where phone=${data.phone} or (${email}::text is not null and lower(email)=${email} and phone is not null) for update`;
        if (existing) fail(409, 'Nomor HP atau email sudah terdaftar. Masuk atau pulihkan kata sandi.');
        await reserveFreeSlot(tx);
        const account = await registerOwnerAccount(tx, {
          displayName: data.displayName,
          phone: data.phone,
          email,
          password: data.password,
        });
        return issueSession(app, tx, account.userId, account.organizationId, account.outletId);
      });
      return result;
    } catch (error) {
      if ((error as { code?: string }).code === '23505') fail(409, 'Nomor HP atau email sudah terdaftar.');
      throw error;
    }
  });
  app.post(
    '/login',
    { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } },
    async (request, reply) => {
      const data = z
        .object({
          email: credentials.shape.email.optional(),
          phone: phone.optional(),
          password: credentials.shape.password,
          organizationId: id.optional(),
        })
        .refine(
          (value) => Boolean(value.email) !== Boolean(value.phone),
          'Isi email atau nomor HP.',
        )
        .parse(request.body);
      const [user] = data.phone
        ? await app.sql`select * from users where phone=${data.phone} and active`
        : await app.sql`select * from users where lower(email)=${data.email!} and active`;
      if (!user || !(await argon2.verify(user.password_hash, data.password)))
        fail(401, 'Email, nomor HP, atau kata sandi salah.');
      const scopes = await app.sql`select distinct on (m.organization_id)
        m.organization_id, g.name, o.id as outlet_id from memberships m
        join organizations g on g.id=m.organization_id
        join roles r on r.id=m.role_id
        join outlets o on o.organization_id=m.organization_id and (m.outlet_id is null or m.outlet_id=o.id)
        where m.user_id=${user.id} and m.active and o.active
          and (r.key <> 'manager' or m.outlet_id=o.id or
            (select package from subscription_payments where organization_id=m.organization_id order by sequence desc limit 1) is distinct from 'custom')
        order by m.organization_id, o.created_at, o.id`;
      if (!data.organizationId && scopes.length > 1)
        return { organizations: scopes.map((scope) => ({ id: scope.organization_id, name: scope.name })) };
      const scope = data.organizationId
        ? scopes.find((candidate) => candidate.organization_id === data.organizationId)
        : scopes[0];
      if (!scope) fail(403, 'Tidak ada outlet yang dapat diakses.');
      return issue(
        app.sql,
        reply,
        user.id,
        scope.organization_id,
        scope.outlet_id,
      );
    },
  );
  app.get('/me', { preHandler: app.authenticate }, async (request) => {
    const u = request.user;
    const outlets =
      await app.sql`select distinct o.id,o.name,o.code,o.timezone from outlets o join memberships m on m.organization_id=o.organization_id and (m.outlet_id is null or m.outlet_id=o.id) join roles r on r.id=m.role_id where m.user_id=${u.sub} and m.organization_id=${u.organizationId} and m.active and o.active and (${u.subscription?.package !== 'custom'} or r.key <> 'manager' or m.outlet_id=o.id) order by o.name`;
    const [organization] =
      await app.sql`select g.id,g.settings->>'operationalResetAt' as reset_at,i.setup_step,
        g.suspension_type as "suspensionType",g.suspension_reason as "suspensionReason",
        g.suspension_notice_at as "suspensionNoticeAt",g.suspended_at as "suspendedAt",g.closed_at as "closedAt"
        from organizations g
        left join owner_invitations i on i.organization_id=g.id and i.self_registered where g.id=${u.organizationId}`;
    const settings = await outletSettings(app.sql, u.organizationId, u.outletId);
    return {
      user: u,
      outlets,
      operationalResetAt: organization?.reset_at ?? null,
      setupStep: organization?.setup_step ?? 2,
      suspension: organization?.suspendedAt ? {
        type: organization.suspensionType,
        reason: organization.suspensionReason,
        noticeAt: organization.suspensionNoticeAt,
        effectiveAt: organization.suspendedAt,
        active: new Date(organization.suspendedAt).getTime() <= Date.now(),
      } : null,
      closedAt: organization?.closedAt ?? null,
      organization: {
        id: organization!.id,
        name: settings.name,
        settings,
      },
    };
  });
  app.put('/me', { preHandler: app.authenticate }, async (req, reply) => {
    const d = z
      .object({
        displayName: z.string().trim().min(1, 'Nama tidak boleh kosong.').max(120),
        email: z.string().trim().toLowerCase().email().nullable(),
        phone: phone.optional().nullable(),
        avatarUrl: z.string().max(2_000_000).default(''),
        password: z.string().max(200).default(''),
      })
      .parse(req.body);
    const [current] =
      await app.sql`select email,phone from users where id=${req.user.sub}`;
    if (!current) fail(404, 'Akun tidak ditemukan.');
    const changesEmail = current.email !== d.email;
    const changesPhone = d.phone !== undefined && current.phone !== d.phone;
    if (changesEmail || changesPhone || d.password) {
      await requirePassword(app, req, reply, true);
      if (reply.sent) return;
    }
    if (
      d.avatarUrl !== '' &&
      !isImageDataUrl(d.avatarUrl) &&
      !isHttpsImageUrl(d.avatarUrl)
    )
      fail(400, 'Unggah berkas foto berformat PNG, JPG, atau WebP.');
    if (d.password && d.password.length < 8)
      fail(400, 'Kata sandi minimal 8 karakter.');
    const passwordHash = d.password
      ? await argon2.hash(d.password, { type: argon2.argon2id })
      : null;
    try {
      await app.sql.begin(async (tx) => {
        const updated = await tx`update users set display_name=${d.displayName},email=${d.email},phone=coalesce(${d.phone ?? null},phone),avatar_url=${d.avatarUrl},password_hash=coalesce(${passwordHash},password_hash),updated_at=now() where id=${req.user.sub} and email is not distinct from ${current.email} and phone is not distinct from ${current.phone} and active returning id`;
        if (!updated.length) fail(409, 'Profil berubah. Muat ulang sebelum menyimpan.');
        if (passwordHash)
          await tx`update sessions set revoked_at=now() where user_id=${req.user.sub} and id<>${req.user.sid} and revoked_at is null`;
      });
    } catch (error) {
      if ((error as { code?: string }).code === '23505')
        fail(409, 'Email telah digunakan.');
      throw error;
    }
    return {
      displayName: d.displayName,
      email: d.email,
      phone: d.phone ?? current.phone,
      avatarUrl: d.avatarUrl,
    };
  });
  app.post(
    '/switch',
    { preHandler: app.authenticate },
    async (request, reply) => {
      const { outletId } = z.object({ outletId: id }).parse(request.body);
      if (request.user.pinTerminalId && outletId !== request.user.outletId)
        fail(
          403,
          'Tablet ini terikat pada satu outlet. Masuk dengan email untuk mengganti outlet.',
        );
      const [scope] =
        await app.sql`select o.id from outlets o join memberships m on m.organization_id=o.organization_id and (m.outlet_id is null or m.outlet_id=o.id) join roles r on r.id=m.role_id where o.id=${outletId} and o.organization_id=${request.user.organizationId} and m.user_id=${request.user.sub} and m.active and o.active and (${request.user.subscription?.package !== 'custom'} or r.key <> 'manager' or m.outlet_id=o.id)`;
      if (!scope) fail(403, 'Outlet tidak tersedia.');
      const [currentSession] =
        await app.sql`select password_verified_at from sessions where id=${request.user.sid}`;
      await app.sql`update sessions set revoked_at=now() where id=${request.user.sid}`;
      return issue(
        app.sql,
        reply,
        request.user.sub,
        request.user.organizationId,
        outletId,
        request.user.pinTerminalId ?? null,
        currentSession?.password_verified_at
          ? new Date(currentSession.password_verified_at).toISOString()
          : null,
      );
    },
  );
  app.post('/logout', { preHandler: app.authenticate }, async (request) => {
    await app.sql`update sessions set revoked_at=now() where id=${request.user.sid}`;
    return { ok: true };
  });
};
