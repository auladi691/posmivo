import jwt from '@fastify/jwt';
import fp from 'fastify-plugin';
import { hasBasicSales } from '@pos/contracts';
import { fail, feature, permission } from '../core.js';
export const securityPlugin = fp(async (app) => {
  await app.register(jwt, { secret: app.config.JWT_SECRET });
  app.decorate('authenticate', async (request, reply) => {
    try {
      await request.jwtVerify();
    } catch {
      return reply
        .code(401)
        .send({ message: 'Sesi berakhir. Silakan masuk kembali.' });
    }
    const u = request.user;
    const [access] =
      await app.sql`select r.key as role,u.display_name,u.email,u.phone,u.avatar_url,m.role_id,s.pin_terminal_id,
       i.organization_id is not null as monthly,i.free_plan,i.setup_step,p.package,p.outlet_limit,p.active_until
      from sessions s join users u on u.id=s.user_id
      join memberships m on m.user_id=u.id and m.organization_id=${u.organizationId}
      join roles r on r.id=m.role_id and r.organization_id=m.organization_id
      join outlets o on o.id=${u.outletId} and o.organization_id=m.organization_id
      left join pin_terminals pt on pt.id=s.pin_terminal_id
      left join owner_invitations i on i.organization_id=m.organization_id
      left join lateral (select package,outlet_limit,active_until from subscription_payments
        where organization_id=i.organization_id order by sequence desc limit 1) p on true
      where s.id=${u.sid} and s.user_id=${u.sub} and s.revoked_at is null and s.expires_at>now() and u.active and m.active and o.active and (m.outlet_id is null or m.outlet_id=o.id)
      and (s.organization_id is null or s.organization_id=${u.organizationId})
      and (p.package is distinct from 'custom' or r.key <> 'manager' or m.outlet_id=o.id)
      and (s.pin_terminal_id is null or (pt.revoked_at is null and pt.expires_at>now() and pt.organization_id=${u.organizationId} and pt.outlet_id=${u.outletId}))
      order by m.outlet_id nulls last limit 1`;
    if (!access) fail(401, 'Sesi tidak aktif atau akses outlet telah dicabut.');
    u.subscription = access.package ? {
      package: access.package, outletLimit: access.outlet_limit, activeUntil: access.active_until.toISOString(),
    } : access.free_plan ? { package: 'free', outletLimit: 1 } : { package: access.monthly ? 'pending' : 'lifetime' };
    const route = request.routeOptions.url ?? '';
    if (access.setup_step != null && access.setup_step < 2 && request.method === 'POST' &&
        ['/v1/sales', '/v1/sales/quote', '/v1/self-orders/:selfOrderId/confirm', '/v1/table-orders', '/v1/shifts', '/v1/offline/workspace'].includes(route))
      fail(409, 'Selesaikan setup outlet sebelum membuka kasir.');
    if (u.subscription?.package === 'pending' && !['/v1/auth/me', '/v1/auth/logout'].includes(route) && !route.startsWith('/v1/support/'))
      fail(403, 'Paket belum aktif. Hubungi Admin Platform untuk mencatat pembayaran.');
    const [grants, flags] = await Promise.all([
      app.sql`select permission_key from role_permissions where role_id=${access.role_id}`,
      app.sql`select distinct on (key) key,enabled from feature_flags where organization_id=${u.organizationId} and (outlet_id is null or outlet_id=${u.outletId}) order by key,outlet_id nulls last`,
    ]);
    u.role = access.role;
    u.pinTerminalId = access.pin_terminal_id;
    u.displayName = access.display_name;
    u.email = access.email;
    u.phone = access.phone;
    u.avatarUrl = access.avatar_url;
    u.permissions = grants.map((g) => g.permission_key);
    u.features = flags.filter((f) => f.enabled).map((f) => f.key);
    if (hasBasicSales(u.subscription.package))
      u.features = u.features.filter((f) => !['inventory', 'recipes', 'payments.qris_dynamic'].includes(f));
    if (!u.features.includes('catalog') || !u.features.includes('inventory'))
      u.features = u.features.filter((f) => f !== 'recipes');
  });
  app.decorate('requirePermission', (key) => async (request, reply) => {
    await app.authenticate(request, reply);
    if (!reply.sent) permission(request, key);
  });
  app.decorate('requireFeature', (key) => async (request, reply) => {
    await app.authenticate(request, reply);
    if (!reply.sent) feature(request, key);
  });
});
