import type { FastifyPluginAsync } from 'fastify';
import type { Sql } from '@pos/database';
import { z } from 'zod';
import argon2 from 'argon2';
import { featureKeys, hasBasicSales, permissions, roles } from '@pos/contracts';
import { requirePassword } from './auth/session.js';
import { requireStationPrintSchema } from './printing.js';
import {
  outletSettingsRow,
  audit,
  fail,
  id,
  mutate,
  name,
  permission,
  routeId,
  settingsSchema,
} from '../core.js';

export async function deviceOfflineState(
  sql: Sql,
  organizationId: string,
  outletId: string,
  deviceId: string,
) {
  const [state] =
    await sql`select count(*)::int as offline_workspaces, md5(coalesce(string_agg(w.id::text || ':' || coalesce(w.state->>'lastEventId','') || ':' || w.updated_at::text, '|' order by w.id),'')) as offline_revision from offline_workspaces w where w.organization_id=${organizationId} and w.outlet_id=${outletId} and w.device_id=${deviceId} and w.revoked_at is null`;
  return state!;
}

async function retireUser(tx: Sql, userId: string) {
  const transaction = tx as Sql & {
    savepoint: (operation: (sp: Sql) => Promise<unknown>) => Promise<unknown>;
  };
  try {
    await transaction.savepoint((sp) => sp`delete from users where id=${userId}`);
  } catch (error) {
    if ((error as { code?: string }).code !== '23503') throw error;
    await tx`delete from pin_credentials where user_id=${userId}`;
    await tx`update sessions set revoked_at=now() where user_id=${userId} and revoked_at is null`;
    await tx`update users set email=${`deleted-${userId}@deleted.invalid`},phone=null,display_name='Pengguna dihapus',avatar_url='',password_hash='!',active=false,updated_at=now() where id=${userId}`;
  }
}

export async function enforceProAccountLimit(tx: Sql, organizationId: string, outletId: string | null) {
  const [overLimit] = await tx`select o.id from outlets o
    join memberships m on m.organization_id=o.organization_id and (m.outlet_id is null or m.outlet_id=o.id)
    join users u on u.id=m.user_id and u.active
    where o.organization_id=${organizationId} and o.active and m.active
      and (${outletId}::uuid is null or o.id=${outletId})
    group by o.id having count(distinct m.user_id)>30 limit 1`;
  if (overLimit) fail(409, 'Paket Pro mendukung maksimal 30 akun aktif per outlet.');
}

async function enforceAccountLimit(tx: Sql, organizationId: string, outletId: string | null, role: string) {
  const [plan] = await tx`select coalesce(p.package, case when i.free_plan then 'free' end) as package
    from owner_invitations i left join lateral (select package from subscription_payments
      where organization_id=i.organization_id order by sequence desc limit 1) p on true
    where i.organization_id=${organizationId}`;
  if (plan?.package === 'pro') await enforceProAccountLimit(tx, organizationId, outletId);
  if (plan?.package === 'free') {
    if (role !== 'cashier' && role !== 'owner') fail(409, 'Paket Free mendukung satu Pemilik dan satu Kasir.');
    const [count] = await tx`select count(distinct m.user_id)::int as total
      from memberships m join users u on u.id=m.user_id and u.active
      join roles r on r.id=m.role_id and r.organization_id=m.organization_id
      where m.organization_id=${organizationId} and m.active and r.key=${role}`;
    if (count!.total > 1) fail(409, 'Paket Free mendukung satu Pemilik dan satu Kasir.');
  }
}

export const adminRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('preHandler', app.authenticate);
  app.addHook('preHandler', async (req, reply) => {
    if (!reply.sent && req.method !== 'GET')
      await requirePassword(app, req, reply);
  });
  app.get('/settings', async (req) => {
    permission(req, 'settings.manage');
    const o =
      await outletSettingsRow(app.sql, req.user.organizationId, req.user.outletId);
    return {
      settings: settingsSchema.parse({ name: o!.name, ...o!.settings }),
      capabilities: {
        offlineOperations: app.config.POSMIVO_OFFLINE_OPERATIONS === '1',
      },
      flags:
        await app.sql`select * from feature_flags where organization_id=${req.user.organizationId} order by key`,
    };
  });
  app.put('/settings', async (req) => {
    permission(req, 'settings.manage');
    const d = settingsSchema.parse(req.body);
    return mutate(app.sql, req, async (tx) => {
      if (d.productionPrintMode === 'stations') {
        await requireStationPrintSchema(tx);
        if (
          d.barCategoryIds.some((categoryId) =>
            d.kitchenCategoryIds.includes(categoryId),
          )
        )
          fail(400, 'Satu kategori hanya boleh dipilih untuk bar atau dapur.');
        if (
          (d.barAutoPrint && !d.barCategoryIds.length) ||
          (d.kitchenAutoPrint && !d.kitchenCategoryIds.length)
        )
          fail(
            400,
            'Pilih kategori untuk setiap printer produksi yang diaktifkan.',
          );
        const categoryIds = [
          ...new Set([...d.barCategoryIds, ...d.kitchenCategoryIds]),
        ];
        if (categoryIds.length) {
          const categories =
            await tx`select id from categories where organization_id=${req.user.organizationId} and id in ${tx(categoryIds)}`;
          if (categories.length !== categoryIds.length)
            fail(400, 'Kategori printer tidak ditemukan pada kedai ini.');
        }
      }
      if (
        !d.qrisImageUrl &&
        !d.paymentAccounts.some((a) => a.method === 'qris_static') &&
        (
          await tx`select id from feature_flags where organization_id=${req.user.organizationId} and key='payments.qris_static' and enabled=true limit 1`
        ).length
      )
        fail(
          409,
          'Nonaktifkan QRIS statis sebelum menghapus gambar QRIS resmi.',
        );
      // Saved only for the active outlet; other outlets keep their own copy.
      await tx`update outlets set settings=${tx.json(d)}::jsonb,updated_at=now() where id=${req.user.outletId} and organization_id=${req.user.organizationId}`;
      await audit(tx, req, 'settings.updated', 'outlet', req.user.outletId, d);
      return { settings: d };
    });
  });
  app.put('/features', async (req) => {
    permission(req, 'settings.manage');
    const d = z
      .object({
        key: z.enum(featureKeys),
        enabled: z.boolean(),
        outletId: id.nullable().default(null),
      })
      .parse(req.body);
    if (hasBasicSales(req.user.subscription?.package) && d.enabled && ['inventory', 'recipes', 'payments.qris_dynamic'].includes(d.key))
      fail(403, 'Fitur ini tidak termasuk paket saat ini.');
    if (
      d.enabled &&
      (d.key === 'payments.qris_dynamic' ||
        (d.key === 'offline_sales' &&
          app.config.POSMIVO_OFFLINE_OPERATIONS !== '1'))
    )
      fail(409, 'Fitur ini memerlukan integrasi tambahan dan belum tersedia.');
    return mutate(app.sql, req, async (tx) => {
      if (
        d.outletId &&
        !(
          await tx`select id from outlets where id=${d.outletId} and organization_id=${req.user.organizationId}`
        ).length
      )
        fail(404, 'Outlet tidak ditemukan.');
      if (d.enabled && d.key === 'recipes') {
        const dependencies =
          await tx`select distinct on (key) key,enabled from feature_flags where organization_id=${req.user.organizationId} and key in ('catalog','inventory') and (outlet_id is null or outlet_id=${d.outletId}) order by key,outlet_id nulls last`;
        if (dependencies.length < 2 || dependencies.some((f) => !f.enabled))
          fail(409, 'Aktifkan katalog dan inventory sebelum resep.');
      }
      if (d.enabled && d.key === 'payments.qris_static') {
        const organization =
          await outletSettingsRow(tx, req.user.organizationId, req.user.outletId);
        const settings = settingsSchema.parse({
          name: organization!.name,
          ...organization!.settings,
        });
        if (
          !settings.qrisImageUrl &&
          !settings.paymentAccounts.some((a) => a.method === 'qris_static')
        )
          fail(
            409,
            'Simpan gambar QRIS resmi sebelum mengaktifkan QRIS statis.',
          );
      }
      if (
        !d.enabled &&
        d.key === 'shifts' &&
        (
          await tx`select id from shifts where organization_id=${req.user.organizationId} and closed_at is null`
        ).length
      )
        fail(409, 'Tutup seluruh shift sebelum menonaktifkan fitur.');
      const [old] =
        await tx`select id from feature_flags where organization_id=${req.user.organizationId} and key=${d.key} and outlet_id is not distinct from ${d.outletId}::uuid`;
      if (old)
        await tx`update feature_flags set enabled=${d.enabled},updated_at=now() where id=${old.id}`;
      else
        await tx`insert into feature_flags (organization_id,outlet_id,key,enabled) values (${req.user.organizationId},${d.outletId},${d.key},${d.enabled})`;
      await audit(tx, req, 'feature.updated', 'feature', d.key, d);
      return { ok: true };
    });
  });
  app.get('/team', async (req) => {
    permission(req, 'users.manage');
    const users =
      await app.sql`select m.id,m.user_id,m.outlet_id,m.active,u.email,u.phone,u.display_name,r.key as role,exists(select 1 from pin_credentials p where p.user_id=u.id and p.organization_id=m.organization_id) as has_pin from memberships m join users u on u.id=m.user_id join roles r on r.id=m.role_id where m.organization_id=${req.user.organizationId} order by u.display_name`;
    const roleList =
      await app.sql`select r.id,r.key,r.name,coalesce((select json_agg(permission_key order by permission_key) from role_permissions where role_id=r.id),'[]') as permissions from roles r where r.organization_id=${req.user.organizationId} order by r.key`;
    return { users, roles: roleList, permissions };
  });
  app.post('/team', async (req) => {
    permission(req, 'users.manage');
    const d = z
      .object({
        displayName: name,
        email: z.string().trim().toLowerCase().email(),
        password: z.string().min(8).max(200),
        role: z.enum(roles),
        outletId: id.nullable(),
      })
      .parse(req.body);
    return mutate(app.sql, req, async (tx) => {
      if (req.user.role !== 'owner' && d.role === 'owner')
        fail(403, 'Hanya owner dapat membuat owner lain.');
      if (req.user.subscription?.package === 'custom' && d.role === 'manager' && !d.outletId)
        fail(400, 'Pilih outlet untuk manajer.');
      if (
        d.outletId &&
        !(
          await tx`select id from outlets where id=${d.outletId} and organization_id=${req.user.organizationId}`
        ).length
      )
        fail(404, 'Outlet tidak ditemukan.');
      const [existing] =
        await tx`select u.id,exists(select 1 from memberships m where m.user_id=u.id) as member from users u where lower(u.email)=${d.email} for update`;
      if (existing?.member) fail(409, 'Email telah digunakan.');
      const [role] =
        await tx`select id from roles where organization_id=${req.user.organizationId} and key=${d.role}`;
      const grants =
        await tx`select permission_key from role_permissions where role_id=${role!.id}`;
      if (grants.some((p) => !req.user.permissions.includes(p.permission_key)))
        fail(403, 'Tidak dapat memberikan izin yang tidak Anda miliki.');
      const hash = await argon2.hash(d.password, { type: argon2.argon2id });
      if (existing) await retireUser(tx, existing.id);
      const [user] =
        await tx`insert into users (email,display_name,password_hash) values (${d.email},${d.displayName},${hash}) returning id`;
      const [m] =
        await tx`insert into memberships (organization_id,outlet_id,user_id,role_id) values (${req.user.organizationId},${d.outletId},${user!.id},${role!.id}) returning id`;
      await enforceAccountLimit(tx, req.user.organizationId, d.outletId, d.role);
      await audit(tx, req, 'member.created', 'membership', m!.id, {
        email: d.email,
        role: d.role,
        outletId: d.outletId,
      });
      return { id: m!.id };
    });
  });
  app.put('/team/:id', async (req) => {
    permission(req, 'users.manage');
    const d = z
      .object({
        displayName: z
          .string()
          .trim()
          .min(1, 'Nama tampilan tidak boleh kosong.')
          .max(120)
          .optional(),
        active: z.boolean().optional(),
        role: z.enum(roles).optional(),
        outletId: z.string().uuid().nullable().optional(),
      })
      .parse(req.body);
    return mutate(app.sql, req, async (tx) => {
      const [m] =
        await tx`select m.*,r.key as role,u.display_name from memberships m join roles r on r.id=m.role_id join users u on u.id=m.user_id where m.id=${routeId(req)} and m.organization_id=${req.user.organizationId}`;
      if (!m) fail(404, 'Anggota tidak ditemukan.');
      await tx`select id from users where id=${m.user_id} for update`;
      const [shared] = await tx`select 1 from memberships where user_id=${m.user_id} and organization_id<>${m.organization_id} limit 1`;
      if (shared && d.displayName && d.displayName !== m.display_name)
        fail(409, 'Akun dipakai di beberapa organisasi. Minta pengguna mengubah nama lewat profilnya.');
      if (
        m.user_id === req.user.sub &&
        (d.role !== undefined || d.active !== undefined)
      )
        fail(409, 'Perubahan akses sendiri tidak diizinkan.');
      if (
        d.role &&
        req.user.role !== 'owner' &&
        (m.role === 'owner' || d.role === 'owner')
      )
        fail(403, 'Hanya owner dapat mengubah akses owner.');
      let roleId = m.role_id;
      if (d.role && d.role !== m.role) {
        const [role] =
          await tx`select id from roles where organization_id=${req.user.organizationId} and key=${d.role}`;
        const grants =
          await tx`select permission_key from role_permissions where role_id=${role!.id}`;
        if (
          grants.some((p) => !req.user.permissions.includes(p.permission_key))
        )
          fail(403, 'Tidak dapat memberikan izin yang tidak Anda miliki.');
        roleId = role!.id;
      }
      const active = d.active ?? m.active;
      const outletId = d.outletId !== undefined ? d.outletId : m.outlet_id;
      if (active && req.user.subscription?.package === 'custom' && (d.role ?? m.role) === 'manager' && !outletId)
        fail(400, 'Pilih outlet untuk manajer.');
      if (d.outletId && !(await tx`select id from outlets where id=${d.outletId} and organization_id=${req.user.organizationId} and active`).length)
        fail(404, 'Outlet tidak ditemukan.');
      await tx`update memberships set active=${active},role_id=${roleId},outlet_id=${outletId},updated_at=now() where id=${m.id}`;
      if (active && (!m.active || outletId !== m.outlet_id || roleId !== m.role_id))
        await enforceAccountLimit(tx, req.user.organizationId, outletId, d.role ?? m.role);
      if (d.displayName) {
        await tx`update users set display_name=${d.displayName},updated_at=now() where id=${m.user_id}`;
      }
      if ((d.role && d.role !== m.role) || d.active === false) {
        await tx`update sessions set revoked_at=now() where user_id=${m.user_id}
          and (organization_id=${m.organization_id} or (organization_id is null and ${!shared}))`;
      }
      await audit(tx, req, 'member.updated', 'membership', m.id, {
        role: d.role ?? m.role,
        active,
        outletId,
        displayName: d.displayName ?? m.display_name,
      });
      return { ok: true };
    });
  });
  app.delete('/team/:id', async (req) => {
    permission(req, 'users.manage');
    return mutate(app.sql, req, async (tx) => {
      if (req.user.role !== 'owner')
        fail(403, 'Hanya owner yang dapat menghapus anggota tim.');
      const [member] =
        await tx`select m.*,r.key as role from memberships m join roles r on r.id=m.role_id where m.id=${routeId(req)} and m.organization_id=${req.user.organizationId}`;
      if (!member) fail(404, 'Anggota tidak ditemukan.');
      if (member.user_id === req.user.sub)
        fail(409, 'Akun owner yang sedang dipakai tidak dapat dihapus.');
      if (member.role === 'owner') {
        const [owners] =
          await tx`select count(*)::int as count from memberships m join roles r on r.id=m.role_id where m.organization_id=${req.user.organizationId} and m.active and r.key='owner'`;
        if (Number(owners!.count) <= 1)
          fail(409, 'Minimal satu owner aktif harus tetap tersedia.');
      }
      await tx`select id from users where id=${member.user_id} for update`;
      await tx`delete from memberships where id=${member.id}`;
      await tx`delete from pin_credentials where organization_id=${req.user.organizationId} and user_id=${member.user_id}
        and not exists(select 1 from memberships where organization_id=${req.user.organizationId} and user_id=${member.user_id})`;
      await tx`update sessions set revoked_at=now() where user_id=${member.user_id} and revoked_at is null
        and (organization_id=${req.user.organizationId} or (organization_id is null and not exists(
          select 1 from memberships where user_id=${member.user_id} and organization_id<>${req.user.organizationId})))`;
      // Keep a nameless identity only when operational records still reference it.
      if (
        !(await tx`select 1 from memberships where user_id=${member.user_id}`)
          .length
      ) await retireUser(tx, member.user_id);
      await audit(tx, req, 'member.deleted', 'membership', member.id, {
        userId: member.user_id,
        role: member.role,
      });
      return { ok: true };
    });
  });
  app.put('/team/:id/password', async (req) => {
    permission(req, 'users.manage');
    const d = z
      .object({ password: z.string().min(8).max(200) })
      .parse(req.body);
    return mutate(app.sql, req, async (tx) => {
      if (req.user.role !== 'owner')
        fail(403, 'Hanya owner yang dapat mengatur ulang kata sandi anggota.');
      const [member] =
        await tx`select m.id,m.user_id from memberships m where m.id=${routeId(req)} and m.organization_id=${req.user.organizationId}`;
      if (!member) fail(404, 'Anggota tidak ditemukan.');
      await tx`select id from users where id=${member.user_id} for update`;
      if ((await tx`select 1 from memberships where user_id=${member.user_id} and organization_id<>${req.user.organizationId} limit 1`).length)
        fail(409, 'Akun dipakai di beberapa organisasi. Pengguna perlu mengubah kata sandinya sendiri.');
      const passwordHash = await argon2.hash(d.password, {
        type: argon2.argon2id,
      });
      await tx`update users set password_hash=${passwordHash},updated_at=now() where id=${member.user_id}`;
      await tx`update sessions set revoked_at=now() where user_id=${member.user_id} and revoked_at is null`;
      await audit(tx, req, 'member.password_reset', 'membership', member.id, {
        userId: member.user_id,
      });
      return { ok: true };
    });
  });
  app.put('/roles/:id', async (req) => {
    permission(req, 'roles.manage');
    const d = z
      .object({ permissions: z.array(z.enum(permissions)) })
      .parse(req.body);
    return mutate(app.sql, req, async (tx) => {
      const [role] =
        await tx`select * from roles where id=${routeId(req)} and organization_id=${req.user.organizationId}`;
      if (!role) fail(404, 'Role tidak ditemukan.');
      if (role.key === 'owner')
        fail(409, 'Izin dasar owner tidak dapat diubah.');
      if (d.permissions.some((p) => !req.user.permissions.includes(p)))
        fail(403, 'Tidak dapat memberikan izin yang tidak Anda miliki.');
      await tx`delete from role_permissions where role_id=${role.id}`;
      for (const p of new Set(d.permissions))
        await tx`insert into role_permissions (role_id,permission_key) values (${role.id},${p})`;
      await audit(tx, req, 'role.permissions_updated', 'role', role.id, d);
      return { ok: true };
    });
  });
  app.post('/outlets', async (req) => {
    permission(req, 'organization.manage');
    const d = z
      .object({
        name,
        code: z
          .string()
          .trim()
          .regex(/^[A-Z0-9_-]{2,20}$/),
        timezone: z
          .enum(['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura'])
          .default('Asia/Jakarta'),
      })
      .parse(req.body);
    return mutate(app.sql, req, async (tx) => {
      const [limit] = await tx`select coalesce(p.outlet_limit, case when i.free_plan then 1 end) as outlet_limit
        from owner_invitations i left join lateral (select outlet_limit from subscription_payments
          where organization_id=i.organization_id order by sequence desc limit 1) p on true
        where i.organization_id=${req.user.organizationId}`;
      if (limit?.outlet_limit != null) {
        const [active] = await tx`select count(*)::int as count from outlets where organization_id=${req.user.organizationId} and active`;
        if (active!.count >= limit.outlet_limit) fail(409, 'Jumlah outlet sudah mencapai batas paket.');
      }
      const [o] =
        // A new outlet starts from the creating outlet's settings, then is edited on its own.
        await tx`insert into outlets (organization_id,name,code,timezone,settings) values (${req.user.organizationId},${d.name},${d.code},${d.timezone},${tx.json((await outletSettingsRow(tx, req.user.organizationId, req.user.outletId))?.settings ?? {})}) returning *`;
      await audit(tx, req, 'outlet.created', 'outlet', o!.id, d);
      return o;
    });
  });
  app.put('/outlets/:id', async (req) => {
    permission(req, 'organization.manage');
    const outletId = routeId(req);
    const d = z.object({ name }).parse(req.body);
    return mutate(app.sql, req, async (tx) => {
      const [outlet] =
        await tx`update outlets set name=${d.name} where id=${outletId} and organization_id=${req.user.organizationId} returning *`;
      if (!outlet) fail(404, 'Outlet tidak ditemukan.');
      await audit(tx, req, 'outlet.updated', 'outlet', outletId, d);
      return outlet;
    });
  });
  app.get('/audit', async (req) => {
    permission(req, 'audit.read');
    return {
      events:
        await app.sql`select a.id,a.action,a.entity_type,a.entity_id,a.metadata,a.created_at,u.display_name from audit_logs a left join users u on u.id=a.actor_user_id where a.organization_id=${req.user.organizationId} and a.outlet_id=${req.user.outletId} order by a.created_at desc limit 300`,
    };
  });
  app.get('/devices', async (req) => {
    permission(req, 'settings.manage');
    const devices =
      await app.sql`select * from devices where organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} and revoked_at is null order by created_at desc`;
    const removedDevices =
      req.user.role === 'owner'
        ? await app.sql`select id,name,platform,last_seen_at,revoked_at from devices where organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} and revoked_at is not null order by revoked_at desc,id`
        : [];
    return {
      removedDevices,
      devices: await Promise.all(
        devices.map(async (device) => ({
          ...device,
          ...(await deviceOfflineState(
            app.sql,
            req.user.organizationId,
            req.user.outletId,
            device.id,
          )),
        })),
      ),
    };
  });
  app.post('/devices/:id/offline/release', async (req) => {
    permission(req, 'settings.manage');
    if (req.user.role !== 'owner')
      fail(403, 'Hanya Owner yang dapat melepas offline perangkat lain.');
    const input = z
      .object({
        confirmedSynced: z.literal(true),
        offlineRevision: z.string().regex(/^[a-f0-9]{32}$/),
      })
      .parse(req.body);
    return mutate(app.sql, req, async (tx) => {
      const deviceId = routeId(req);
      const [device] =
        await tx`select id from devices where id=${deviceId} and organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} and revoked_at is null`;
      if (!device) fail(404, 'Perangkat tidak ditemukan.');
      const state = await deviceOfflineState(
        tx,
        req.user.organizationId,
        req.user.outletId,
        deviceId,
      );
      if (state.offline_revision !== input.offlineRevision)
        fail(
          409,
          'Data offline berubah. Muat ulang daftar, pastikan perangkat lama sudah sinkron dan tidak digunakan, lalu coba lagi.',
        );
      if (!state.offline_workspaces) return { released: true };
      await tx`update offline_workspaces set revoked_at=now(),updated_at=now() where device_id=${deviceId} and organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} and revoked_at is null`;
      await audit(tx, req, 'offline.released_by_owner', 'device', deviceId, {
        confirmedSynced: true,
        workspaces: state.offline_workspaces,
      });
      return { released: true };
    });
  });
  app.post('/devices/:id/delete', async (req) => {
    permission(req, 'settings.manage');
    if (req.user.role !== 'owner')
      fail(403, 'Hanya Owner yang dapat menghapus perangkat.');
    z.object({ confirmedSynced: z.literal(true) }).parse(req.body);
    return mutate(app.sql, req, async (tx) => {
      const deviceId = routeId(req);
      const [device] =
        await tx`select id from devices where id=${deviceId} and organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId}`;
      if (!device) fail(404, 'Perangkat tidak ditemukan.');
      const state = await deviceOfflineState(
        tx,
        req.user.organizationId,
        req.user.outletId,
        deviceId,
      );
      if (state.offline_workspaces)
        fail(409, 'Lepaskan offline perangkat ini terlebih dahulu.');
      const [printing] =
        await tx`select id from print_jobs where organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} and claimed_by_device_id=${deviceId} and (status='processing' or delivery_state in ('sending','unknown')) limit 1`;
      if (printing)
        fail(
          409,
          'Masih ada cetakan yang perlu dipastikan. Periksa hasil cetak sebelum menghapus perangkat.',
        );
      await tx`update devices set revoked_at=coalesce(revoked_at,now()),updated_at=now() where id=${deviceId}`;
      await audit(tx, req, 'device.deleted', 'device', deviceId, {
        confirmedSynced: true,
      });
      return { deleted: true };
    });
  });
  app.post('/devices/:id/restore', async (req) => {
    permission(req, 'settings.manage');
    if (req.user.role !== 'owner')
      fail(403, 'Hanya Owner yang dapat mengaktifkan kembali perangkat.');
    z.object({ confirmed: z.literal(true) }).parse(req.body);
    return mutate(app.sql, req, async (tx) => {
      const deviceId = routeId(req);
      const [device] =
        await tx`select id,revoked_at from devices where id=${deviceId} and organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} for update`;
      if (!device) fail(404, 'Perangkat tidak ditemukan.');
      if (!device.revoked_at) return { restored: true };
      const state = await deviceOfflineState(
        tx,
        req.user.organizationId,
        req.user.outletId,
        deviceId,
      );
      if (state.offline_workspaces)
        fail(
          409,
          'Masih ada ikatan offline lama yang perlu diperiksa. Pendaftaran belum diaktifkan kembali.',
        );
      await tx`update devices set revoked_at=null,updated_at=now() where id=${deviceId}`;
      await audit(tx, req, 'device.restored', 'device', deviceId);
      return { restored: true };
    });
  });
  app.post('/devices/:id/revoke', async (req) => {
    permission(req, 'settings.manage');
    return mutate(app.sql, req, async (tx) => {
      const [d] =
        await tx`update devices set revoked_at=now() where id=${routeId(req)} and organization_id=${req.user.organizationId} and outlet_id=${req.user.outletId} returning id`;
      if (!d) fail(404, 'Perangkat tidak ditemukan.');
      await audit(tx, req, 'device.revoked', 'device', d.id);
      return { ok: true };
    });
  });
};
