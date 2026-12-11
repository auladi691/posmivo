import { createHash, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDatabase } from '@pos/database';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { buildApp } from './factory.js';

const adminUrl = process.env.TEST_DATABASE_URL;
describe.skipIf(!adminUrl)('PIN login with registered terminals', () => {
  const databaseName = `pos_pin_test_${randomUUID().replaceAll('-', '')}`;
  let admin: ReturnType<typeof createDatabase>,
    db: ReturnType<typeof createDatabase>,
    app: Awaited<ReturnType<typeof buildApp>>;
  let owner: string, outletId: string, organizationId: string;
  const members: Record<string, { id: string; userId: string; pin: string }> =
    {};
  const password = 'pin-test-password-2026';
  const legacySecret = 'test-only-pin-012345678901234567890123456789';
  const request = (
    method: string,
    path: string,
    body?: unknown,
    token = owner,
    terminal?: string,
  ) =>
    app.inject({
      method: method as 'GET',
      url: `/v1${path}`,
      headers: {
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...(terminal ? { 'x-pos-terminal': terminal } : {}),
        'idempotency-key': randomUUID(),
      },
      payload: body as Record<string, unknown> | undefined,
    });
  async function activate() {
    const r = await request('POST', '/auth/terminal', {
      name: 'Test tablet',
      outletId,
    });
    expect(r.statusCode, r.body).toBe(200);
    return r.json();
  }
  beforeAll(async () => {
    admin = createDatabase(adminUrl!);
    await admin.client`create database ${admin.client(databaseName)}`;
    const url = new URL(adminUrl!);
    url.pathname = `/${databaseName}`;
    db = createDatabase(url.toString());
    await migrate(db.db, {
      migrationsFolder: fileURLToPath(
        new URL('../../../packages/database/drizzle', import.meta.url),
      ),
    });
    app = await buildApp({
      NODE_ENV: 'test',
      API_HOST: '127.0.0.1',
      API_PORT: 4000,
      DATABASE_URL: url.toString(),
      JWT_SECRET: legacySecret,
      WEB_ORIGIN: 'http://localhost:3000',
    });
    const setup = await request(
      'POST',
      '/auth/setup',
      {
        businessName: 'PIN test',
        outletName: 'Test outlet',
        displayName: 'Test owner',
        email: 'owner@pin.test',
        password,
      },
      '',
    );
    owner = setup.json().accessToken;
    const context = (await request('GET', '/auth/me')).json();
    outletId = context.user.outletId;
    organizationId = context.user.organizationId;
    for (const [index, role] of [
      'owner',
      'manager',
      'cashier',
      'staff',
      'waiter',
    ].entries()) {
      if (role !== 'owner') {
        const r = await request('POST', '/team', {
          displayName: `Test ${role}`,
          email: `${role}@pin.test`,
          password,
          role,
          outletId: null,
        });
        expect(r.statusCode, r.body).toBe(200);
      }
      const users = (await request('GET', '/team')).json().users;
      const member = users.find((u: { role: string }) => u.role === role);
      members[role] = {
        id: member.id,
        userId: member.user_id,
        pin: String(743810 + index),
      };
      const r = await request('PUT', `/team/${member.id}/pin`, {
        pin: members[role]!.pin,
      });
      expect(r.statusCode, r.body).toBe(200);
    }
  }, 30000);
  afterAll(async () => {
    await app?.close();
    await db?.close();
    if (admin) {
      await admin.client`drop database if exists ${admin.client(databaseName)}`;
      await admin.close();
    }
  }, 30000);

  it('keeps existing PINs when the session signing key changes', async () => {
    const next = await buildApp({
      ...app.config,
      JWT_SECRET: 'test-only-next-jwt-012345678901234567890123456789',
      PIN_LOOKUP_SECRET: legacySecret,
    });
    const terminal = await activate();
    try {
      const priorSession = await next.inject({
        method: 'GET',
        url: '/v1/auth/me',
        headers: { authorization: `Bearer ${owner}` },
      });
      expect(priorSession.statusCode).toBe(401);
      const login = await next.inject({
        method: 'POST',
        url: '/v1/auth/pin',
        headers: { 'x-pos-terminal': terminal.terminalToken },
        payload: { pin: members.owner!.pin },
      });
      expect(login.statusCode, login.body).toBe(200);
    } finally {
      await next.close();
    }
  });

  it('detects every role by PIN without names and preserves role permissions', async () => {
    const terminal = await activate();
    const [storedTerminal] =
      await db.client`select expires_at::text as expires_at from pin_terminals where id=${terminal.terminal.id}`;
    expect(storedTerminal!.expires_at).toBe('infinity');
    for (const role of ['owner', 'manager', 'cashier', 'staff', 'waiter']) {
      const r = await request(
        'POST',
        '/auth/pin',
        { pin: members[role]!.pin },
        '',
        terminal.terminalToken,
      );
      expect(r.statusCode, r.body).toBe(200);
      const me = (
        await request('GET', '/auth/me', undefined, r.json().accessToken)
      ).json();
      expect(me.user.role).toBe(role);
      expect(me.user.sub).toBe(members[role]!.userId);
      expect(me.user.outletId).toBe(outletId);
      if (role === 'cashier' || role === 'staff' || role === 'waiter')
        expect(
          (await request('GET', '/settings', undefined, r.json().accessToken))
            .statusCode,
        ).toBe(403);
    }
    const listing = (await request('GET', '/team')).json();
    expect(listing.users.every((u: { has_pin: boolean }) => u.has_pin)).toBe(
      true,
    );
    expect(JSON.stringify(listing)).not.toContain('pin_hash');
    const rows =
      await db.client`select pin_hash,pin_lookup from pin_credentials`;
    expect(
      rows.every(
        (r) =>
          r.pin_hash.startsWith('$argon2id$') &&
          !Object.values(members).some((m) => r.pin_lookup === m.pin),
      ),
    ).toBe(true);
    const security =
      await db.client`select relname,relrowsecurity from pg_class where relname in ('pin_credentials','pin_terminals')`;
    expect(security).toHaveLength(2);
    expect(security.every((r) => r.relrowsecurity)).toBe(true);
  });
  it('leaves an unregistered tablet without outlet access and still rejects malformed PINs', async () => {
    const unregistered = await request('GET', '/auth/terminal', undefined, '');
    expect(unregistered.statusCode).toBe(200);
    expect(unregistered.json()).toEqual({ terminal: null });
    expect(
      (await request('POST', '/auth/pin', { pin: members.owner!.pin }, ''))
        .statusCode,
    ).toBe(403);
    expect(
      (await request('POST', '/auth/pin', { pin: '12345' }, '')).statusCode,
    ).toBe(400);
    expect(
      (
        await request('PUT', `/team/${members.cashier!.id}/pin`, {
          pin: members.owner!.pin,
        })
      ).statusCode,
    ).toBe(409);
    const terminal = await activate();
    const registered = await request(
      'GET', '/auth/terminal', undefined, '', terminal.terminalToken,
    );
    expect(registered.json()).toMatchObject({
      terminal: {
        id: terminal.terminal.id,
        outlet_name: 'Test outlet',
        has_pins: true,
      },
    });
    const token = (
      await request(
        'POST',
        '/auth/pin',
        { pin: members.manager!.pin },
        '',
        terminal.terminalToken,
      )
    ).json().accessToken;
    expect(
      (
        await request(
          'POST',
          '/auth/terminal',
          { name: 'Forbidden', outletId },
          token,
        )
      ).statusCode,
    ).toBe(403);
    expect(
      (
        await request(
          'PUT',
          `/team/${members.cashier!.id}/pin`,
          { pin: '222222' },
          token,
        )
      ).statusCode,
    ).toBe(403);
  });
  it('locks after five wrong attempts across concurrent requests and server restarts', async () => {
    const terminal = await activate();
    const results = await Promise.all(
      Array.from({ length: 5 }, () =>
        request(
          'POST',
          '/auth/pin',
          { pin: '000000' },
          '',
          terminal.terminalToken,
        ),
      ),
    );
    expect(results.map((r) => r.statusCode).sort()).toEqual([
      401, 401, 401, 401, 429,
    ]);
    const config = app.config;
    await app.close();
    app = await buildApp(config);
    const r = await request(
      'POST',
      '/auth/pin',
      { pin: members.owner!.pin },
      '',
      terminal.terminalToken,
    );
    expect(r.statusCode).toBe(429);
    expect(r.json().retryAfter).toBeGreaterThan(0);
    const [stored] =
      await db.client`select blocked_until from pin_terminals where id=${terminal.terminal.id}`;
    expect(new Date(stored!.blocked_until).getTime()).toBeGreaterThan(
      Date.now(),
    );
    await db.client`update pin_terminals set blocked_until=now()-interval '1 second' where id=${terminal.terminal.id}`;
    expect(
      (
        await request(
          'POST',
          '/auth/pin',
          { pin: members.owner!.pin },
          '',
          terminal.terminalToken,
        )
      ).statusCode,
    ).toBe(200);
  });
  it('requires password confirmation for sensitive changes and expires that confirmation', async () => {
    const terminal = await activate();
    const token = (
      await request(
        'POST',
        '/auth/pin',
        { pin: members.owner!.pin },
        '',
        terminal.terminalToken,
      )
    ).json().accessToken;
    const denied = await request(
      'PUT',
      `/team/${members.staff!.id}/pin`,
      { pin: members.staff!.pin },
      token,
    );
    expect(denied.statusCode).toBe(403);
    expect(denied.json().code).toBe('REAUTH_REQUIRED');
    expect(
      (
        await request(
          'POST',
          '/auth/reauthenticate',
          { password: 'wrong-password' },
          token,
        )
      ).statusCode,
    ).toBe(403);
    expect(
      (await request('POST', '/auth/reauthenticate', { password }, token))
        .statusCode,
    ).toBe(200);
    expect(
      (
        await request(
          'PUT',
          `/team/${members.staff!.id}/pin`,
          { pin: members.staff!.pin },
          token,
        )
      ).statusCode,
    ).toBe(200);
    await db.client`update sessions set password_verified_at=now()-interval '6 minutes' where user_id=${members.owner!.userId} and pin_terminal_id=${terminal.terminal.id}`;
    expect(
      (
        await request(
          'POST',
          '/auth/terminals/' + terminal.terminal.id + '/revoke',
          {},
          token,
        )
      ).json().code,
    ).toBe('REAUTH_REQUIRED');
  });
  it('revokes active PIN sessions when a tablet is revoked or expires', async () => {
    for (const mode of ['revoke', 'expire']) {
      const terminal = await activate();
      const token = (
        await request(
          'POST',
          '/auth/pin',
          { pin: members.staff!.pin },
          '',
          terminal.terminalToken,
        )
      ).json().accessToken;
      if (mode === 'revoke')
        expect(
          (
            await request(
              'POST',
              `/auth/terminals/${terminal.terminal.id}/revoke`,
              {},
            )
          ).statusCode,
        ).toBe(200);
      else
        await db.client`update pin_terminals set expires_at=now()-interval '1 second' where id=${terminal.terminal.id}`;
      expect(
        (await request('GET', '/auth/me', undefined, token)).statusCode,
      ).toBe(401);
      expect(
        (
          await request(
            'POST',
            '/auth/pin',
            { pin: members.staff!.pin },
            '',
            terminal.terminalToken,
          )
        ).statusCode,
      ).toBe(403);
    }
  });
  it('rejects disabled users and revokes PIN sessions on PIN reset/removal', async () => {
    const terminal = await activate();
    const token = (
      await request(
        'POST',
        '/auth/pin',
        { pin: members.staff!.pin },
        '',
        terminal.terminalToken,
      )
    ).json().accessToken;
    await request('PUT', `/team/${members.staff!.id}/pin`, { pin: '840921' });
    expect(
      (await request('GET', '/auth/me', undefined, token)).statusCode,
    ).toBe(401);
    expect(
      (
        await request(
          'POST',
          '/auth/pin',
          { pin: members.staff!.pin },
          '',
          terminal.terminalToken,
        )
      ).statusCode,
    ).toBe(401);
    await request('PUT', `/team/${members.staff!.id}/pin`, { pin: null });
    expect(
      (
        await request(
          'POST',
          '/auth/pin',
          { pin: '840921' },
          '',
          terminal.terminalToken,
        )
      ).statusCode,
    ).toBe(401);
    await db.client`update users set active=false where id=${members.cashier!.userId}`;
    expect(
      (
        await request(
          'POST',
          '/auth/pin',
          { pin: members.cashier!.pin },
          '',
          terminal.terminalToken,
        )
      ).statusCode,
    ).toBe(401);
    await db.client`update users set active=true where id=${members.cashier!.userId}`;
    const logs =
      await db.client`select metadata from audit_logs where organization_id=${organizationId} and action like 'member.pin%'`;
    expect(logs.every((l) => !JSON.stringify(l.metadata).includes('pin'))).toBe(
      true,
    );
  });
  it('does not refresh password proof by switching outlets and keeps password-login admin compatibility', async () => {
    const context = (await request('GET', '/auth/me')).json();
    await db.client`update sessions set password_verified_at=now()-interval '6 minutes' where id=${context.user.sid}`;
    const switched = await request('POST', '/auth/switch', { outletId });
    expect(switched.statusCode, switched.body).toBe(200);
    owner = switched.json().accessToken;
    const denied = await request('POST', '/auth/terminal', {
      name: 'Test stale proof',
      outletId,
    });
    expect(denied.json().code).toBe('REAUTH_REQUIRED');
    expect(
      (
        await request('PUT', `/team/${members.owner!.id}`, {
          role: 'owner',
          active: true,
        })
      ).statusCode,
    ).toBe(409);
    expect(
      (await request('POST', '/auth/reauthenticate', { password })).statusCode,
    ).toBe(200);
  });
  it('binds PIN sessions to the activated outlet', async () => {
    const terminal = await activate();
    const other = await request('POST', '/outlets', {
      name: 'Second test outlet',
      code: 'SECOND',
    });
    expect(other.statusCode, other.body).toBe(200);
    const token = (
      await request(
        'POST',
        '/auth/pin',
        { pin: members.owner!.pin },
        '',
        terminal.terminalToken,
      )
    ).json().accessToken;
    expect(
      (
        await request(
          'POST',
          '/auth/switch',
          { outletId: other.json().id },
          token,
        )
      ).statusCode,
    ).toBe(403);
    await db.client`update memberships set outlet_id=${other.json().id} where id=${members.cashier!.id}`;
    expect(
      (
        await request(
          'POST',
          '/auth/pin',
          { pin: members.cashier!.pin },
          '',
          terminal.terminalToken,
        )
      ).statusCode,
    ).toBe(401);
    await db.client`update memberships set outlet_id=null where id=${members.cashier!.id}`;
    const [otherOrg] =
      await db.client`insert into organizations (name,slug) values ('Other test organization',${randomUUID()}) returning id`;
    const [otherOutlet] =
      await db.client`insert into outlets (organization_id,name,code) values (${otherOrg!.id},'Other outlet','OTHER') returning id`;
    const forbidden = await request('POST', '/auth/terminal', {
      name: 'Test tablet',
      outletId: otherOutlet!.id,
    });
    expect(forbidden.statusCode).toBe(404);
    const otherToken = 'c'.repeat(64);
    await db.client`insert into pin_terminals (organization_id,outlet_id,name,token_hash,expires_at) values (${otherOrg!.id},${otherOutlet!.id},'Other tablet',${createHash('sha256').update(otherToken).digest('hex')},now()+interval '1 day')`;
    expect(
      (
        await request(
          'POST',
          '/auth/pin',
          { pin: members.owner!.pin },
          '',
          otherToken,
        )
      ).statusCode,
    ).toBe(401);
  });

  it('keeps a shared legacy terminal active when one tablet activates separately', async () => {
    const legacyToken = 'd'.repeat(64);
    const legacyHash = createHash('sha256').update(legacyToken).digest('hex');
    const [legacy] =
      await db.client`insert into pin_terminals (organization_id,outlet_id,name,token_hash,expires_at)
        values (${organizationId},${outletId},'Akses PIN otomatis',${legacyHash},'infinity') returning id`;
    const activated = await request(
      'POST', '/auth/terminal', { name: 'Tablet baru', outletId }, owner, legacyToken,
    );
    expect(activated.statusCode, activated.body).toBe(200);
    expect(activated.json().terminal.id).not.toBe(legacy!.id);
    const registered = await request('GET', '/auth/terminal', undefined, '', legacyToken);
    expect(registered.json()).toMatchObject({ terminal: { id: legacy!.id } });
  });
});
