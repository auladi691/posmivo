import { randomUUID } from 'node:crypto';
import { permissions, featureKeys, posmivoBrand } from '@pos/contracts';
import { defaultRolePermissions } from '@pos/contracts/access';
import argon2 from 'argon2';
import { z } from 'zod';
import type { FastifyPluginAsync, FastifyReply } from 'fastify';
import { isHttpsImageUrl, isImageDataUrl } from '@pos/contracts';
import { fail, id, name, outletSettings, settingsSchema } from '../../core.js';
import type { Sql } from '@pos/database';
import { issueSession, requirePassword } from './session.js';
const credentials = z.object({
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
        const [org] =
          await tx`insert into organizations (name,slug,settings) values (${data.businessName},${randomUUID()},${tx.json(settingsSchema.parse({ name: data.businessName }))}) returning id`;
        const [outlet] =
          await tx`insert into outlets (organization_id,name,code,settings) values (${org!.id},${data.outletName},'MAIN',${tx.json(settingsSchema.parse({ name: data.businessName }))}) returning id`;
        const [user] =
          await tx`insert into users (email,display_name,password_hash) values (${data.email},${data.displayName},${hash}) returning id`;
        for (const p of permissions)
          await tx`insert into permissions (key,description) values (${p},${p}) on conflict do nothing`;
        for (const [key, grants] of Object.entries(defaultRolePermissions)) {
          const [role] =
            await tx`insert into roles (organization_id,key,name,system) values (${org!.id},${key},${key},true) returning id`;
          for (const p of grants)
            await tx`insert into role_permissions values (${role!.id},${p})`;
          if (key === 'owner')
            await tx`insert into memberships (organization_id,user_id,role_id) values (${org!.id},${user!.id},${role!.id})`;
        }
        for (const key of featureKeys)
          await tx`insert into feature_flags (organization_id,key,enabled) values (${org!.id},${key},${!['offline_sales', 'payments.qris_dynamic', 'payments.qris_static'].includes(key)})`;
        await tx`insert into audit_logs (organization_id,outlet_id,actor_user_id,action,entity_type,entity_id) values (${org!.id},${outlet!.id},${user!.id},'setup.completed','organization',${org!.id})`;
        return (await issue(tx, reply, user!.id, org!.id, outlet!.id)) as never;
      });
    },
  );
  app.post(
    '/login',
    { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } },
    async (request, reply) => {
      const data = credentials.parse(request.body);
      const [user] =
        await app.sql`select * from users where lower(email)=${data.email} and active`;
      if (!user || !(await argon2.verify(user.password_hash, data.password)))
        fail(401, 'Email atau kata sandi salah.');
      const [scope] =
        await app.sql`select m.organization_id,o.id as outlet_id from memberships m join outlets o on o.organization_id=m.organization_id and (m.outlet_id is null or m.outlet_id=o.id) where m.user_id=${user.id} and m.active and o.active order by o.created_at,o.id limit 1`;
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
      await app.sql`select distinct o.id,o.name,o.code,o.timezone from outlets o join memberships m on m.organization_id=o.organization_id and (m.outlet_id is null or m.outlet_id=o.id) where m.user_id=${u.sub} and m.organization_id=${u.organizationId} and m.active and o.active order by o.name`;
    const [organization] =
      await app.sql`select id,settings->>'operationalResetAt' as reset_at from organizations where id=${u.organizationId}`;
    const settings = await outletSettings(app.sql, u.organizationId, u.outletId);
    return {
      user: u,
      outlets,
      operationalResetAt: organization?.reset_at ?? null,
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
        email: z.string().trim().toLowerCase().email(),
        avatarUrl: z.string().max(2_000_000).default(''),
        password: z.string().max(200).default(''),
      })
      .parse(req.body);
    const [current] =
      await app.sql`select email from users where id=${req.user.sub}`;
    if (!current) fail(404, 'Akun tidak ditemukan.');
    const changesEmail = current.email !== d.email;
    if (changesEmail || d.password) {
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
        const updated = await tx`update users set display_name=${d.displayName},email=${d.email},avatar_url=${d.avatarUrl},password_hash=coalesce(${passwordHash},password_hash),updated_at=now() where id=${req.user.sub} and email=${current.email} and active returning id`;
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
        await app.sql`select o.id from outlets o join memberships m on m.organization_id=o.organization_id and (m.outlet_id is null or m.outlet_id=o.id) where o.id=${outletId} and o.organization_id=${request.user.organizationId} and m.user_id=${request.user.sub} and m.active and o.active`;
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
