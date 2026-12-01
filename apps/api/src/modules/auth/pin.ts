import { createHash, createHmac, randomBytes } from 'node:crypto';
import argon2 from 'argon2';
import { z } from 'zod';
import type { FastifyPluginAsync, FastifyRequest } from 'fastify';
import type { Sql } from '@pos/database';
import { audit, fail, id, name, routeId } from '../../core.js';
import { issueSession, requirePassword } from './session.js';

const pinSchema = z.string().regex(/^\d{6}$/, 'Masukkan tepat 6 angka.');
const digest = (value: string) =>
  createHash('sha256').update(value).digest('hex');
function terminalHash(req: FastifyRequest) {
  const token = req.headers['x-pos-terminal'];
  return typeof token === 'string' && /^[a-f0-9]{64}$/.test(token)
    ? digest(token)
    : '';
}
export const pinRoutes: FastifyPluginAsync = async (app) => {
  const lookup = (org: string, pin: string) =>
    createHmac('sha256', app.config.PIN_LOOKUP_SECRET ?? app.config.JWT_SECRET)
      .update(`pos-pin-v1:${org}:${pin}`)
      .digest('hex');
  const authenticated = { preHandler: app.authenticate };
  const owner = async (req: FastifyRequest) => {
    if (req.user.role !== 'owner')
      fail(403, 'Hanya pemilik dapat mengatur akses PIN dan tablet.');
  };

  app.get('/auth/terminal', async (req) => {
    const [registered] =
      await app.sql`select t.id,t.name,o.name as outlet_name,g.name as organization_name,t.expires_at,exists(select 1 from pin_credentials p join users u on u.id=p.user_id join memberships m on m.user_id=u.id and m.organization_id=p.organization_id where p.organization_id=t.organization_id and u.active and m.active and (m.outlet_id is null or m.outlet_id=t.outlet_id)) as has_pins from pin_terminals t join outlets o on o.id=t.outlet_id join organizations g on g.id=t.organization_id where t.token_hash=${terminalHash(req)} and t.revoked_at is null and t.expires_at>now() and o.active`;
    if (registered) return { terminal: registered };

    const [outlet] =
      await app.sql`select o.id as outlet_id,o.name as outlet_name,g.id as organization_id,g.name as organization_name from outlets o join organizations g on g.id=o.organization_id where o.active and exists(select 1 from pin_credentials p join users u on u.id=p.user_id join memberships m on m.user_id=u.id and m.organization_id=p.organization_id where p.organization_id=g.id and u.active and m.active and (m.outlet_id is null or m.outlet_id=o.id)) order by g.created_at,o.created_at limit 1`;
    if (!outlet) return { terminal: null };

    // The token is deterministic per outlet: clearing the browser cookie can
    // restore access without requiring the owner to activate the tablet again.
    const token = createHmac('sha256', app.config.JWT_SECRET)
      .update(`pos-auto-terminal-v1:${outlet.outlet_id}`)
      .digest('hex');
    const [terminal] =
      await app.sql`insert into pin_terminals (organization_id,outlet_id,name,token_hash,expires_at) values (${outlet.organization_id},${outlet.outlet_id},'Akses PIN otomatis',${digest(token)},'infinity'::timestamptz) on conflict (token_hash) do update set revoked_at=null,expires_at='infinity'::timestamptz,updated_at=now() returning id,name,expires_at`;
    return {
      terminal: {
        ...terminal,
        outlet_name: outlet.outlet_name,
        organization_name: outlet.organization_name,
        has_pins: true,
      },
      terminalToken: token,
      terminalExpiresIn: 400 * 86400,
    };
  });

  app.post('/auth/terminal', authenticated, async (req, reply) => {
    await owner(req);
    await requirePassword(app, req, reply, true);
    if (reply.sent) return;
    const d = z.object({ name, outletId: id }).parse(req.body);
    const token = randomBytes(32).toString('hex');
    return app.sql.begin(async (transaction) => {
      const tx = transaction as unknown as Sql;
      const [outlet] =
        await tx`select id from outlets where id=${d.outletId} and organization_id=${req.user.organizationId} and active`;
      if (!outlet) fail(404, 'Outlet tidak tersedia.');
      await tx`update pin_terminals set revoked_at=now() where token_hash=${terminalHash(req)} and organization_id=${req.user.organizationId}`;
      const [terminal] =
        await tx`insert into pin_terminals (organization_id,outlet_id,name,token_hash,expires_at) values (${req.user.organizationId},${d.outletId},${d.name},${digest(token)},'infinity'::timestamptz) returning id,name,expires_at`;
      await audit(tx, req, 'terminal.activated', 'pin_terminal', terminal!.id, {
        name: d.name,
        outletId: d.outletId,
      });
      return { terminal, terminalToken: token, terminalExpiresIn: 400 * 86400 };
    });
  });

  app.get('/auth/terminals', authenticated, async (req) => {
    await owner(req);
    return {
      terminals:
        await app.sql`select t.id,t.name,t.created_at,t.expires_at,t.revoked_at,o.name as outlet_name from pin_terminals t join outlets o on o.id=t.outlet_id where t.organization_id=${req.user.organizationId} order by t.created_at desc`,
    };
  });

  app.post('/auth/terminals/:id/revoke', authenticated, async (req, reply) => {
    await owner(req);
    await requirePassword(app, req, reply, true);
    if (reply.sent) return;
    return app.sql.begin(async (transaction) => {
      const tx = transaction as unknown as Sql;
      const [terminal] =
        await tx`update pin_terminals set revoked_at=now() where id=${routeId(req)} and organization_id=${req.user.organizationId} returning id`;
      if (!terminal) fail(404, 'Tablet tidak ditemukan.');
      await tx`update sessions set revoked_at=now() where pin_terminal_id=${terminal.id}`;
      await audit(tx, req, 'terminal.revoked', 'pin_terminal', terminal.id);
      return { ok: true };
    });
  });

  app.post(
    '/auth/pin',
    { config: { rateLimit: { max: 60, timeWindow: '1 minute' } } },
    async (req, reply) => {
      const { pin } = z.object({ pin: pinSchema }).parse(req.body);
      const result = await app.sql.begin(async (transaction) => {
        const tx = transaction as unknown as Sql;
        // A row lock persists attempt limits across serverless instances and parallel requests.
        const [terminal] =
          await tx`select t.*,greatest(0,ceil(extract(epoch from (t.blocked_until-now()))))::int as retry_after from pin_terminals t join outlets o on o.id=t.outlet_id where t.token_hash=${terminalHash(req)} and t.revoked_at is null and t.expires_at>now() and o.active for update of t`;
        if (!terminal)
          return {
            status: 403,
            code: 'TERMINAL_REQUIRED',
            message: 'Akses PIN belum siap. Muat ulang halaman dan coba lagi.',
          };
        if (terminal.retry_after > 0)
          return {
            status: 429,
            retryAfter: terminal.retry_after,
            message: 'Terlalu banyak percobaan. Tunggu sebentar.',
          };
        const [credential] =
          await tx`select p.pin_hash,u.id from pin_credentials p join users u on u.id=p.user_id where p.organization_id=${terminal.organization_id} and p.pin_lookup=${lookup(terminal.organization_id, pin)} and u.active and exists(select 1 from memberships m where m.user_id=u.id and m.organization_id=p.organization_id and m.active and (m.outlet_id is null or m.outlet_id=${terminal.outlet_id})) for share of p`;
        if (!credential || !(await argon2.verify(credential.pin_hash, pin))) {
          const attempts = terminal.blocked_until
            ? 1
            : terminal.failed_attempts + 1;
          const blocked = attempts >= 5;
          await tx`update pin_terminals set failed_attempts=${blocked ? 0 : attempts},blocked_until=${blocked ? new Date(Date.now() + 60000).toISOString() : null},updated_at=now() where id=${terminal.id}`;
          return {
            status: blocked ? 429 : 401,
            retryAfter: blocked ? 60 : 0,
            message: blocked
              ? 'Terlalu banyak percobaan. Tunggu sebentar.'
              : 'PIN tidak sesuai. Coba lagi.',
          };
        }
        await tx`update pin_terminals set failed_attempts=0,blocked_until=null,updated_at=now() where id=${terminal.id}`;
        return {
          status: 200,
          ...(await issueSession(
            app,
            tx,
            credential.id,
            terminal.organization_id,
            terminal.outlet_id,
            terminal.id,
          )),
        };
      });
      const { status, ...body } = result;
      if ('retryAfter' in body && Number(body.retryAfter) > 0)
        reply.header('Retry-After', String(body.retryAfter));
      return reply.code(status).send(body);
    },
  );

  app.put('/team/:id/pin', authenticated, async (req, reply) => {
    await owner(req);
    await requirePassword(app, req, reply, true);
    if (reply.sent) return;
    const { pin } = z.object({ pin: pinSchema.nullable() }).parse(req.body);
    return app.sql.begin(async (transaction) => {
      const tx = transaction as unknown as Sql;
      await tx`select pg_advisory_xact_lock(hashtextextended(${req.user.organizationId},0))`;
      const [member] =
        await tx`select user_id from memberships where id=${routeId(req)} and organization_id=${req.user.organizationId} and active`;
      if (!member) fail(404, 'Aktifkan anggota tim sebelum mengatur PIN.');
      if (pin !== null) {
        const key = lookup(req.user.organizationId, pin);
        const [duplicate] =
          await tx`select p.id from pin_credentials p join memberships m on m.user_id=p.user_id and m.organization_id=p.organization_id where p.organization_id=${req.user.organizationId} and p.pin_lookup=${key} and p.user_id<>${member.user_id}`;
        if (duplicate) fail(409, 'PIN sudah digunakan. Pilih 6 angka lain.');
        // A PIN left by a deleted member no longer blocks re-use.
        await tx`delete from pin_credentials where organization_id=${req.user.organizationId} and pin_lookup=${key} and user_id<>${member.user_id}`;
        const hash = await argon2.hash(pin, { type: argon2.argon2id });
        await tx`insert into pin_credentials (organization_id,user_id,pin_hash,pin_lookup) values (${req.user.organizationId},${member.user_id},${hash},${key}) on conflict (organization_id,user_id) do update set pin_hash=excluded.pin_hash,pin_lookup=excluded.pin_lookup,updated_at=now()`;
      } else
        await tx`delete from pin_credentials where organization_id=${req.user.organizationId} and user_id=${member.user_id}`;
      await tx`update sessions set revoked_at=now() where user_id=${member.user_id} and pin_terminal_id in (select id from pin_terminals where organization_id=${req.user.organizationId})`;
      await audit(
        tx,
        req,
        pin === null ? 'member.pin_removed' : 'member.pin_updated',
        'membership',
        routeId(req),
      );
      return { ok: true };
    });
  });

  app.post(
    '/auth/reauthenticate',
    {
      ...authenticated,
      config: { rateLimit: { max: 5, timeWindow: '1 minute' } },
    },
    async (req) => {
      const { password } = z
        .object({ password: z.string().min(8).max(200) })
        .parse(req.body);
      const [user] =
        await app.sql`select password_hash from users where id=${req.user.sub} and active`;
      if (!user || !(await argon2.verify(user.password_hash, password)))
        fail(403, 'Kata sandi tidak sesuai.');
      await app.sql`update sessions set password_verified_at=now() where id=${req.user.sid}`;
      return { ok: true };
    },
  );
};
