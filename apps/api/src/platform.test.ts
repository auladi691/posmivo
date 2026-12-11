import { createHmac, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import argon2 from 'argon2';
import { createDatabase } from '@pos/database';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { buildApp } from './factory.js';
import { issueSession } from './modules/auth/session.js';
import { configurePlatformAdmin } from './modules/platform-auth.js';

const databaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!databaseUrl)('Platform client onboarding', () => {
  const databaseName = `pos_platform_test_${randomUUID().replaceAll('-', '')}`;
  const password = 'platform-test-password-2026';
  const email = 'admin@platform.test';
  const secret = 'test-only-platform-secret-0123456789';
  let admin: ReturnType<typeof createDatabase>;
  let db: ReturnType<typeof createDatabase>;
  let app: Awaited<ReturnType<typeof buildApp>>;
  let firstToken: string;
  const mailbox = new Map<string, string[]>();
  let enrollment: NonNullable<Awaited<ReturnType<typeof configurePlatformAdmin>>>;
  let time = Date.now();

  function nextCode() {
    time += 30_000;
    vi.mocked(Date.now).mockReturnValue(time);
    const bits = [...enrollment.key].map((letter) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(letter).toString(2).padStart(5, '0')).join('');
    const seed = Buffer.from(bits.match(/.{8}/g)!.map((byte) => parseInt(byte, 2)));
    const counter = Buffer.from(Math.floor(time / 30_000).toString(16).padStart(16, '0'), 'hex');
    const mac = createHmac('sha1', seed).update(counter).digest();
    return String((mac.readUInt32BE(mac[19]! & 15) & 0x7fffffff) % 1_000_000).padStart(6, '0');
  }

  const signIn = (code?: string, remoteAddress = '127.0.0.1') => app.inject({ method: 'POST', url: '/v1/platform/login', remoteAddress, payload: { email, password, code } });

  beforeAll(async () => {
    admin = createDatabase(databaseUrl!);
    await admin.client`create database ${admin.client(databaseName)}`;
    const url = new URL(databaseUrl!);
    url.pathname = `/${databaseName}`;
    db = createDatabase(url.toString());
    await migrate(db.db, {
      migrationsFolder: fileURLToPath(new URL('../../../packages/database/drizzle', import.meta.url)),
    });
    enrollment = (await configurePlatformAdmin(db.client, secret, { action: 'bootstrap', email, passwordHash: await argon2.hash(password), reason: 'Persiapan tes Super Admin' }))!;
    vi.spyOn(Date, 'now');
    app = await buildApp({
      NODE_ENV: 'test', API_HOST: '127.0.0.1', API_PORT: 4000,
      DATABASE_URL: url.toString(), JWT_SECRET: secret,
      WEB_ORIGIN: 'http://localhost:3000',
      POSMIVO_OFFLINE_OPERATIONS: '1',
      SUPPORT_WHATSAPP_NUMBER: '12025550123',
    }, async (email, purpose, code) => {
      const key = `${email}:${purpose}`;
      mailbox.set(key, [...(mailbox.get(key) ?? []), code]);
    });
    const first = await app.inject({ method: 'POST', url: '/v1/auth/setup', payload: {
      email: 'first@platform.test', password, businessName: 'Halmit Signature',
      outletName: 'Outlet pertama', displayName: 'Pemilik pertama',
    } });
    expect(first.statusCode, first.body).toBe(200);
    firstToken = first.json().accessToken;
  });

  it('does not grant platform access with a password alone or a store session', async () => {
    const login = await signIn();
    expect(login.statusCode, login.body).toBe(401);
    expect((await app.inject({ url: '/v1/platform/clients', headers: { authorization: `Bearer ${firstToken}` } })).statusCode).toBe(403);
  });

  it('consumes MFA codes once and revokes sessions on logout and server recovery', async () => {
    const signInForRecovery = (code: string) => signIn(code, '127.0.0.2');
    const tokenHeader = (token: string) => ({ authorization: `Bearer ${token}` });
    const clients = (token: string) => app.inject({ url: '/v1/platform/clients', headers: tokenHeader(token) });
    const code = nextCode();
    const attempts = await Promise.all([signInForRecovery(code), signInForRecovery(code)]);
    expect(attempts.map((attempt) => attempt.statusCode).sort()).toEqual([200, 401]);
    const token = attempts.find((attempt) => attempt.statusCode === 200)!.json().platformToken;
    expect((await clients(token)).statusCode).toBe(200);
    expect((await app.inject({ method: 'POST', url: '/v1/platform/logout', headers: tokenHeader(token) })).statusCode).toBe(200);
    expect((await clients(token)).statusCode).toBe(403);

    const backup = enrollment.backupCodes[0]!;
    const recoveryLogin = await signInForRecovery(backup);
    expect(recoveryLogin.statusCode, recoveryLogin.body).toBe(200);
    expect((await signInForRecovery(backup)).statusCode).toBe(401);
    const reason = 'Autentikator diganti atas permintaan operator';
    enrollment = (await configurePlatformAdmin(db.client, secret, { action: 'recover', email, passwordHash: await argon2.hash(password), reason }))!;
    expect((await clients(recoveryLogin.json().platformToken)).statusCode).toBe(403);
    expect((await signInForRecovery(enrollment.backupCodes[0]!)).statusCode).toBe(401);
    const renewed = await signInForRecovery(nextCode());
    expect(renewed.statusCode, renewed.body).toBe(200);
    expect(await db.client`select reason from platform_admin_events where action='recover'`).toEqual([{ reason }]);
  });

  it('disables a personal platform account without touching store sessions', async () => {
    const secondaryEmail = 'second@platform.test';
    const firstEnrollment = enrollment;
    enrollment = (await configurePlatformAdmin(db.client, secret, { action: 'add', email: secondaryEmail, passwordHash: await argon2.hash(password), reason: 'Tambah operator kedua' }))!;
    const logIn = () => app.inject({ method: 'POST', url: '/v1/platform/login', remoteAddress: '127.0.0.3', payload: { email: secondaryEmail, password, code: nextCode() } });
    const loggedIn = await logIn();
    expect(loggedIn.statusCode, loggedIn.body).toBe(200);
    await configurePlatformAdmin(db.client, secret, { action: 'disable', email: secondaryEmail, reason: 'Operator selesai bertugas' });
    expect((await app.inject({ url: '/v1/platform/clients', headers: { authorization: `Bearer ${loggedIn.json().platformToken}` } })).statusCode).toBe(403);
    expect((await logIn()).statusCode).toBe(401);
    expect((await app.inject({ url: '/v1/auth/me', headers: { authorization: `Bearer ${firstToken}` } })).statusCode).toBe(200);
    enrollment = firstEnrollment;
  });

  afterAll(async () => {
    vi.restoreAllMocks();
    await app?.close();
    await db?.close();
    if (admin) {
      await admin.client`drop database if exists ${admin.client(databaseName)} with (force)`;
      await admin.close();
    }
  });

  it('keeps Free sales usable at quota and upgrades to Pro at Rp49.000 per outlet', async () => {
    const login = await signIn(nextCode());
    expect(login.statusCode, login.body).toBe(200);
    const post = (url: string, payload: object, key = randomUUID(), token = login.json().platformToken) => app.inject({
      method: 'POST', url, payload,
      headers: { authorization: `Bearer ${token}`, 'idempotency-key': key },
    });
    const email = 'pro@platform.test';
    const client = await post('/v1/platform/clients', { businessName: 'Kedai Pro', outletName: 'Outlet Pro', email, package: 'free' });
    expect(client.statusCode, client.body).toBe(200);
    const url = `/v1/platform/clients/${client.json().organizationId}/payments`;
    expect((await post(url, { package: 'starter', outletLimit: 1 })).statusCode).toBe(409);
    expect((await post(url, { package: 'custom', outletLimit: 1, amount: 48000 })).statusCode).toBe(400);
    const accepted = await post('/v1/auth/owner-invitation', { token: client.json().invitationToken, email, password, displayName: 'Pemilik Pro' });
    expect(accepted.statusCode, accepted.body).toBe(200);
    const ownerToken = accepted.json().accessToken;
    const owner = (url: string, payload: object) => post(url, payload, randomUUID(), ownerToken);
    const me = () => app.inject({ url: '/v1/auth/me', headers: { authorization: `Bearer ${ownerToken}` } });
    expect((await me()).json()).toMatchObject({ user: { subscription: { package: 'free', outletLimit: 1 } } });
    const addOutlet = (code: string) => owner('/v1/outlets', { name: `Outlet ${code}`, code });
    const addCashier = (number: number) => owner('/v1/team', { email: `cashier${number}@platform.test`, password, displayName: `Kasir ${number}`, role: 'cashier', outletId: null });
    expect((await addOutlet('FREE')).statusCode).toBe(409);
    const freeSeats = await Promise.all([addCashier(1), addCashier(2)]);
    expect(freeSeats.map((response) => response.statusCode).sort()).toEqual([200, 409]);
    const product = await owner('/v1/products', { name: 'Kopi Free', price: 10000, stockQuantity: 2 });
    expect(product.statusCode, product.body).toBe(200);
    const productId = product.json().id;
    await db.client`insert into products (organization_id,name,sku,price)
      select ${client.json().organizationId},'Menu ' || n,'FREE-' || n,10000 from generate_series(1,49) n`;
    expect((await owner('/v1/products', { name: 'Menu ekstra', price: 10000 })).statusCode).toBe(409);
    const deviceId = randomUUID();
    const tablet = { id: deviceId, name: 'Tablet Free', platform: 'android' };
    expect((await owner('/v1/devices', tablet)).statusCode).toBe(200);
    expect((await owner('/v1/devices', { ...tablet, id: randomUUID() })).statusCode).toBe(409);
    expect((await owner('/v1/shifts', { openingCash: 0 })).statusCode).toBe(200);
    const cart = { items: [{ productId, quantity: 1 }], orderType: 'dine_in' };
    const quote = await owner('/v1/sales/quote', cart);
    expect(quote.statusCode, quote.body).toBe(200);
    const sale = { ...cart, deviceId, expectedTotal: quote.json().grandTotal, method: 'cash', tendered: 20000 };
    const onlineSale = await owner('/v1/sales', { ...sale, transactionId: randomUUID(), createdAt: new Date().toISOString() });
    expect(onlineSale.statusCode, onlineSale.body).toBe(200);
    const flag = await app.inject({ method: 'PUT', url: '/v1/features', payload: { key: 'offline_sales', enabled: true },
      headers: { authorization: `Bearer ${ownerToken}`, 'idempotency-key': randomUUID() } });
    expect(flag.statusCode, flag.body).toBe(200);
    const workspace = await owner('/v1/offline/workspace', { deviceId });
    expect(workspace.statusCode, workspace.body).toBe(200);
    const { snapshot, lastEventId } = workspace.json();
    const event = { id: randomUUID(), previousId: lastEventId, path: '/sales', body: { ...sale, transactionId: randomUUID() },
      entityIds: [randomUUID(), randomUUID()], occurredAt: new Date().toISOString() };
    const replay = () => post('/v1/offline/replay', { workspaceId: snapshot.id, event }, event.id, ownerToken);
    const synced = await replay();
    expect(synced.statusCode, synced.body).toBe(200);
    expect((await replay()).json()).toEqual(synced.json());
    const catalog = await app.inject({ url: '/v1/catalog', headers: { authorization: `Bearer ${ownerToken}` } });
    expect(catalog.json().products.find((entry: { id: string }) => entry.id === productId).stock_quantity).toBe('0');
    const key = randomUUID();
    const payment = await post(url, { package: 'pro', outletLimit: 3 }, key);
    expect(payment.statusCode, payment.body).toBe(200);
    expect(payment.json()).toMatchObject({ package: 'pro', outletLimit: 3, amount: 147000 });
    expect((await post(url, { package: 'pro', outletLimit: 3 }, key)).json()).toEqual(payment.json());
    expect((await post(url, { package: 'pro', outletLimit: 4 })).statusCode).toBe(400);
    expect((await me()).json()).toMatchObject({ user: { subscription: { package: 'pro', outletLimit: 3 } } });
    for (const code of ['DUA', 'TIGA']) expect((await addOutlet(code)).statusCode).toBe(200);
    expect((await addOutlet('EMPAT')).statusCode).toBe(409);
    await db.client`with added as (
      insert into users (email,display_name,password_hash)
      select 'staff' || n || '@platform.test','Staf ' || n,'unused' from generate_series(3,29) n returning id
    ) insert into memberships (organization_id,user_id,role_id)
      select r.organization_id,added.id,r.id from roles r cross join added
      where r.organization_id=${client.json().organizationId} and r.key='cashier'`;
    const proSeats = await Promise.all([addCashier(30), addCashier(31)]);
    expect(proSeats.map((response) => response.statusCode).sort()).toEqual([200, 409]);
    const customClient = await post('/v1/platform/clients', { businessName: 'Kedai Custom', outletName: 'Outlet Custom', email: 'custom-single@platform.test', package: 'free' });
    expect(customClient.statusCode, customClient.body).toBe(200);
    const custom = { package: 'custom', outletLimit: 1, amount: 75000 };
    const customPayment = await post(`/v1/platform/clients/${customClient.json().organizationId}/payments`, custom);
    expect(customPayment.statusCode, customPayment.body).toBe(200);
    expect(customPayment.json()).toMatchObject(custom);
  });

  it('detects repeated sync failures without tickets, scoped to Platform Admin and the affected organization', async () => {
    const owner = { authorization: `Bearer ${firstToken}` };
    const login = await signIn(nextCode());
    const headers = { authorization: `Bearer ${login.json().platformToken}` };
    const { user: { organizationId } } = (await app.inject({ url: '/v1/auth/me', headers: owner })).json();
    const list = '/v1/platform/support/tickets';
    const workspaceId = randomUUID();
    const failReplay = (key: string) => app.inject({
      method: 'POST', url: '/v1/offline/replay', headers: { ...owner, 'idempotency-key': key },
      payload: { workspaceId, event: { id: key, previousId: null, path: '/shifts', body: { openingCash: 1000 }, entityIds: [randomUUID()], occurredAt: new Date().toISOString() } },
    });
    const key = randomUUID();
    for (const id of [key, key, key, randomUUID()]) expect((await failReplay(id)).statusCode).toBe(409);
    expect((await app.inject({ url: list, headers })).json().telemetryIncidents).toEqual([]);
    expect((await failReplay(randomUUID())).statusCode).toBe(409);
    expect((await app.inject({ url: list, headers })).json()).toMatchObject({ tickets: [], telemetryIncidents: [{ category: 'sync', failures: 3, organizationId, businessName: 'Halmit' }] });
    expect((await app.inject({ url: `${list}?organizationId=${randomUUID()}`, headers })).json().telemetryIncidents).toEqual([]);
    expect((await app.inject({ url: list, headers: owner })).statusCode).toBe(403);
    expect((await app.inject({ url: '/v1/support/tickets', headers: owner })).json()).not.toHaveProperty('telemetryIncidents');
    await db.client`update support_failure_signals set detected_at=clock_timestamp()-interval '31 minutes' where organization_id=${organizationId}`;
    expect((await app.inject({ url: list, headers })).json().telemetryIncidents).toEqual([]);
  });

  it('provisions a separate client once and grants ownership only through a valid invitation', async () => {
    const post = (path: string, payload: object, accessToken?: string, key?: string) =>
      app.inject({ method: 'POST', url: `/v1${path}`, payload, headers: {
        ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}),
        ...(key ? { 'idempotency-key': key } : {}),
      } });
    const data = { businessName: 'Klien baru', outletName: 'Outlet baru', email: 'new@platform.test' };
    const key = randomUUID();
    expect((await post('/platform/clients', data, firstToken, key)).statusCode).toBe(403);

    const login = await signIn(nextCode());
    expect(login.statusCode, login.body).toBe(200);
    const token = login.json().platformToken;
    const [created, retry] = await Promise.all([
      post('/platform/clients', data, token, key), post('/platform/clients', data, token, key),
    ]);
    expect(created.statusCode, created.body).toBe(200);
    expect(retry.json()).toEqual(created.json());
    expect((await post('/platform/clients', { ...data, outletName: 'Berbeda' }, token, key)).statusCode).toBe(409);
    const { organizationId, invitationToken } = created.json();
    expect(Date.parse(created.json().expiresAt) - new Date().getTime()).toBeGreaterThan(86_390_000);
    const [outletCount] = await db.client`select count(*)::int as total from outlets where organization_id=${organizationId}`;
    expect(outletCount?.total).toBe(1);
    const resent = await post(`/platform/clients/${organizationId}/invitation`, {}, token);
    expect(resent.statusCode, resent.body).toBe(200);
    const invite = { token: resent.json().invitationToken, email: data.email, password, displayName: 'Pemilik baru' };
    expect((await post('/auth/owner-invitation', { ...invite, token: invitationToken })).statusCode).toBe(410);
    expect((await post('/auth/owner-invitation', { ...invite, email: 'other@platform.test' })).statusCode).toBe(410);
    const accepted = await post('/auth/owner-invitation', invite);
    expect(accepted.statusCode, accepted.body).toBe(200);
    expect((await post('/auth/owner-invitation', invite)).statusCode).toBe(410);
    const me = (accessToken: string) => app.inject({ url: '/v1/auth/me', headers: { authorization: `Bearer ${accessToken}` } });
    const owner = await me(accepted.json().accessToken);
    expect(owner.json()).toMatchObject({ user: { role: 'owner', organizationId }, outlets: [{ name: 'Outlet baru' }] });
    const original = await me(firstToken);
    expect(original.json().outlets.map((outlet: { name: string }) => outlet.name)).toEqual(['Outlet pertama']);
    expect((await post('/auth/switch', { outletId: original.json().outlets[0].id }, accepted.json().accessToken)).statusCode).toBe(403);

    const supportPath = '/support/tickets';
    const adminPath = `/platform${supportPath}`;
    const get = (path: string, accessToken: string) => app.inject({ url: `/v1${path}`, headers: { authorization: `Bearer ${accessToken}` } });
    const reporter = accepted.json().accessToken;
    const ticketKey = randomUUID();
    const report = { category: 'printer', title: 'Struk tidak tercetak', description: 'Printer dapur offline.' };
    const image = { mimeType: 'image/png', base64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a/CUAAAAASUVORK5CYII=' };
    expect((await post(supportPath, { ...report, organizationId }, reporter, randomUUID())).statusCode).toBe(400);
    expect((await post(supportPath, { ...report, image: { ...image, mimeType: 'image/jpeg' } }, reporter, ticketKey)).statusCode).toBe(400);
    const ticket = await post(supportPath, { ...report, image }, reporter, ticketKey);
    expect(ticket.statusCode, ticket.body).toBe(201);
    expect((await post(supportPath, { ...report, image }, reporter, ticketKey)).json()).toEqual({ id: ticketKey });
    expect((await post(supportPath, report, reporter, ticketKey)).statusCode).toBe(409);
    expect((await get(`${supportPath}/${ticketKey}/image`, firstToken)).statusCode).toBe(404);
    const attachment = await get(`${supportPath}/${ticketKey}/image`, reporter);
    expect(attachment.headers['cache-control']).toBe('private, no-store');
    expect(attachment.json()).toEqual(image);
    expect((await get(`${adminPath}/${ticketKey}/image`, token)).json()).toEqual(image);
    expect((await get(supportPath, reporter)).json().whatsappNumber).toBe('12025550123');
    expect((await post(supportPath, { ...report, title: 'Berbeda' }, reporter, ticketKey)).statusCode).toBe(409);
    expect((await get(`${supportPath}/${ticketKey}`, firstToken)).statusCode).toBe(404);
    expect((await get(`${supportPath}?organizationId=${organizationId}`, firstToken)).json().tickets).toEqual([]);
    expect((await post(`${supportPath}/${ticketKey}/messages`, { body: 'Lintas klien' }, firstToken, randomUUID())).statusCode).toBe(404);
    expect((await get(adminPath, reporter)).statusCode).toBe(403);
    expect((await get(`${adminPath}?organizationId=${organizationId}`, token)).json().tickets).toHaveLength(1);
    expect((await get(`/platform/clients/${organizationId}`, reporter)).statusCode).toBe(403);
    const clientDetail = await get(`/platform/clients/${organizationId}`, token);
    expect(clientDetail.statusCode, clientDetail.body).toBe(200);
    expect(clientDetail.json()).toMatchObject({ outlets: [{ name: 'Outlet baru' }], members: [{ email: data.email, role: 'owner' }] });
    for (const internal of [true, false]) {
      const response = await post(`${adminPath}/${ticketKey}/messages`, { body: internal ? 'Catatan privat' : 'Periksa kabel printer', internal }, token, randomUUID());
      expect(response.statusCode, response.body).toBe(200);
    }
    expect((await get(`${adminPath}/${ticketKey}`, token)).json().messages).toHaveLength(2);
    const visible = await get(`${supportPath}/${ticketKey}`, reporter);
    expect(visible.statusCode, visible.body).toBe(200);
    expect(visible.json().messages.map((message: { body: string }) => message.body)).toEqual(['Periksa kabel printer']);
    const resolved = await app.inject({ method: 'PATCH', url: `/v1${adminPath}/${ticketKey}`,
      headers: { authorization: `Bearer ${token}` }, payload: { status: 'resolved', priority: 'high', assignee: 'Tim printer', incidentCode: 'uji-printer' } });
    expect(resolved.statusCode, resolved.body).toBe(200);
    const replyKey = randomUUID();
    for (let attempt = 0; attempt < 2; attempt++) {
      const reply = await post(`${supportPath}/${ticketKey}/messages`, { body: 'Masalah berulang' }, reporter, replyKey);
      expect(reply.statusCode, reply.body).toBe(200);
    }
    const reopened = await get(`${supportPath}/${ticketKey}`, reporter);
    expect(reopened.json().ticket.status).toBe('in_progress');
    expect(reopened.json().ticket).toMatchObject({ priority: null, assignee: null, incident_code: null });
    expect(reopened.json().messages).toHaveLength(2);
    expect((await get(`${adminPath}?incidentCode=UJI-PRINTER`, token)).json().tickets).toMatchObject([{ id: ticketKey, priority: 'high' }]);
    const cancelled = await app.inject({ method: 'PATCH', url: `/v1${adminPath}/${ticketKey}`,
      headers: { authorization: `Bearer ${token}` }, payload: { status: 'cancelled' } });
    expect(cancelled.statusCode, cancelled.body).toBe(200);
    expect((await get(`${supportPath}?status=cancelled`, reporter)).json().tickets).toMatchObject([{ id: ticketKey, status: 'cancelled' }]);
    expect((await post(`${supportPath}/${ticketKey}/messages`, { body: 'Tiket batal' }, reporter, randomUUID())).statusCode).toBe(409);

    const firstOutlet = owner.json().outlets[0].id;
    const [secondOutlet] = await db.client`insert into outlets (organization_id,name,code)
      values (${organizationId},'Outlet kedua','SECOND') returning id`;
    const [cashier] = await db.client`insert into users (email,display_name,password_hash)
      values ('cashier@platform.test','Kasir uji','unused') returning id`;
    const [manager] = await db.client`insert into users (email,display_name,password_hash)
      values ('support-manager@platform.test','Manajer uji','unused') returning id`;
    await db.client`insert into memberships (organization_id,outlet_id,user_id,role_id)
      select organization_id,${firstOutlet}::uuid,${cashier!.id}::uuid,id from roles where organization_id=${organizationId} and key='cashier'
      union all
      select organization_id,${firstOutlet}::uuid,${manager!.id}::uuid,id from roles where organization_id=${organizationId} and key='manager'`;
    const cashierToken = (await issueSession(app, db.client, cashier!.id, organizationId, firstOutlet)).accessToken;
    const managerToken = (await issueSession(app, db.client, manager!.id, organizationId, firstOutlet)).accessToken;
    const otherOutletToken = (await issueSession(app, db.client, owner.json().user.sub, organizationId, secondOutlet!.id)).accessToken;
    const cashierTicket = randomUUID();
    const otherOutletTicket = randomUUID();
    expect((await post(supportPath, report, cashierToken, cashierTicket)).statusCode).toBe(201);
    expect((await post(supportPath, report, otherOutletToken, otherOutletTicket)).statusCode).toBe(201);
    expect((await get(`${supportPath}/${ticketKey}`, cashierToken)).statusCode).toBe(404);
    expect((await get(`${supportPath}/${cashierTicket}`, reporter)).statusCode).toBe(200);
    expect((await get(`${supportPath}/${cashierTicket}`, managerToken)).statusCode).toBe(200);
    expect((await get(`${supportPath}/${otherOutletTicket}`, managerToken)).statusCode).toBe(404);
    await db.client`insert into memberships (organization_id,outlet_id,user_id,role_id)
      select ${organizationId},${secondOutlet!.id},${manager!.id},id from roles where organization_id=${organizationId} and key='manager'`;
    expect((await get(`${supportPath}/${otherOutletTicket}`, managerToken)).statusCode).toBe(200);

    const sync = { ...report, category: 'sync', title: 'Sinkronisasi tertunda' };
    const incidentReports = await Promise.all([reporter, cashierToken, managerToken].map((userToken) =>
      post(supportPath, sync, userToken, randomUUID())));
    for (const result of incidentReports) expect(result.statusCode, result.body).toBe(201);
    const incidentTickets = (await get(`${adminPath}?organizationId=${organizationId}`, token)).json().tickets;
    const grouped = incidentTickets.filter((entry: { category: string }) => entry.category === 'sync');
    expect(grouped).toHaveLength(3);
    const incidentCode = grouped[0].incident_code;
    expect(incidentCode).toMatch(/^AUTO-[A-F0-9]{32}$/);
    expect((await get(`${adminPath}?incidentCode=${incidentCode}`, token)).json().tickets).toEqual(
      expect.arrayContaining(grouped.map((entry: { id: string }) => expect.objectContaining({ id: entry.id, priority: 'high' }))),
    );

    const reason = 'Permintaan pemilik terverifikasi';
    const deviceId = randomUUID();
    const registration = { id: deviceId, name: 'Tablet bantuan sintetis', platform: 'android' };
    expect((await post(`/platform/clients/${organizationId}/payments`, { package: 'bisnis', outletLimit: 2 }, token, randomUUID())).statusCode).toBe(200);
    expect((await post('/devices', registration, reporter, randomUUID())).statusCode).toBe(200);
    const devicePath = `/platform/clients/${organizationId}/devices/${deviceId}/revoke`;
    expect((await post(devicePath, { confirmed: true, reason }, token)).statusCode).toBe(400);
    const revokeDevice = { confirmed: true, confirmedSynced: true, reason, code: nextCode() };
    expect((await post(devicePath, revokeDevice, reporter)).statusCode).toBe(403);
    expect((await post(devicePath, { ...revokeDevice, code: nextCode() }, token)).statusCode).toBe(200);
    expect((await post(devicePath, revokeDevice, token)).statusCode).toBe(422);
    expect((await post(devicePath, { ...revokeDevice, code: nextCode() }, token)).statusCode).toBe(200);
    expect((await post('/devices', registration, reporter, randomUUID())).statusCode).toBe(409);
    const path = `/platform/clients/${organizationId}/users`;
    const revoke = { action: 'revoke_sessions', confirmed: true, reason, code: nextCode() };
    expect((await post(`${path}/${cashier!.id}/access`, revoke, reporter)).statusCode).toBe(403);
    expect((await post(`${path}/${original.json().user.sub}/access`, revoke, token)).statusCode).toBe(404);
    expect((await post(`${path}/${cashier!.id}/access`, { ...revoke, confirmed: false }, token)).statusCode).toBe(400);
    expect((await post(`${path}/${cashier!.id}/access`, { ...revoke, code: nextCode() }, token)).json()).toEqual({ revoked: 1 });
    expect((await me(cashierToken)).statusCode).toBe(401);
    const newPassword = 'synthetic-owner-recovery-2026';
    const reset = { action: 'reset_owner_password', confirmed: true, reason, password: newPassword, code: nextCode() };
    expect((await post(`${path}/${cashier!.id}/access`, reset, token)).statusCode).toBe(403);
    expect((await post(`${path}/${owner.json().user.sub}/access`, { ...reset, code: nextCode() }, token)).statusCode).toBe(200);
    expect((await me(reporter)).statusCode).toBe(401);
    expect((await me(firstToken)).statusCode).toBe(200);
    const finalDetail = await get(`/platform/clients/${organizationId}`, token);
    expect(finalDetail.json().audit).toEqual(expect.arrayContaining([
      expect.objectContaining({ action: 'platform.owner_password_reset', reason }),
      expect.objectContaining({ action: 'platform.sessions_revoked', reason }),
      expect.objectContaining({ action: 'platform.device_revoked', reason }),
      expect.objectContaining({ action: 'platform.support_incident_detected' }),
    ]));
    expect(finalDetail.body).not.toContain(newPassword);
  });

  it('rejects expired invitations and keeps existing owners able to sign into either organization', async () => {
    const post = (path: string, payload: object, accessToken?: string) => app.inject({
      method: 'POST', url: `/v1${path}`, payload,
      headers: { 'idempotency-key': randomUUID(), ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}) },
    });
    const login = await signIn(nextCode());
    const adminToken = login.json().platformToken;
    const email = 'first@platform.test';
    const created = await post('/platform/clients', { businessName: 'Usaha kedua', outletName: 'Outlet kedua', email }, adminToken);
    expect(created.statusCode, created.body).toBe(200);
    const { organizationId, invitationToken } = created.json();
    await db.client`update owner_invitations set expires_at=clock_timestamp()-interval '1 second' where organization_id=${organizationId}`;
    expect((await post('/auth/owner-invitation', { email, password, token: invitationToken })).statusCode).toBe(410);
    const reissued = await post(`/platform/clients/${organizationId}/invitation`, {}, adminToken);
    const token = reissued.json().invitationToken;
    expect((await post('/auth/owner-invitation', { email, password: 'wrong-password', token })).statusCode).toBe(401);
    const redeemed = await Promise.all([
      post('/auth/owner-invitation', { email, password, token }),
      post('/auth/owner-invitation', { email, password, token }),
    ]);
    expect(redeemed.map((response) => response.statusCode).sort()).toEqual([200, 410]);
    const [user] = await db.client`select display_name from users where email=${email}`;
    expect(user?.display_name).toBe('Pemilik pertama');
    const choices = await post('/auth/login', { email, password });
    expect(choices.json().organizations).toHaveLength(2);
    expect(choices.json().accessToken).toBeUndefined();
    const signedIn = await post('/auth/login', { email, password, organizationId });
    expect(signedIn.statusCode, signedIn.body).toBe(200);
    const me = await app.inject({ url: '/v1/auth/me', headers: { authorization: `Bearer ${signedIn.json().accessToken}` } });
    expect(me.json()).toMatchObject({ user: { organizationId }, outlets: [{ name: 'Outlet kedua' }] });

    const secondOwner = await post('/team', {
      email: 'colleague@platform.test', password, role: 'owner', displayName: 'Pemilik lain', outletId: null,
    }, firstToken);
    expect(secondOwner.statusCode, secondOwner.body).toBe(200);
    const colleague = await post('/auth/login', { email: 'colleague@platform.test', password });
    const [membership] = await db.client`select m.id from memberships m join users u on u.id=m.user_id
      where u.email=${email} and m.organization_id<>${organizationId}`;
    const reset = await app.inject({
      method: 'PUT', url: `/v1/team/${membership!.id}/password`, payload: { password: 'another-password' },
      headers: { authorization: `Bearer ${colleague.json().accessToken}`, 'idempotency-key': randomUUID() },
    });
    expect(reset.statusCode, reset.body).toBe(409);
    const otherSession = await app.inject({ url: '/v1/auth/me', headers: { authorization: `Bearer ${signedIn.json().accessToken}` } });
    expect(otherSession.statusCode).toBe(200);
  });

  it('activates paid packages once and keeps the first client outside monthly billing', async () => {
    const call = (method: 'GET' | 'POST' | 'PUT', path: string, accessToken?: string, payload?: object, key = randomUUID()) => app.inject({
      method, url: `/v1${path}`, payload,
      headers: { 'idempotency-key': key, ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}) },
    });
    const login = await signIn(nextCode());
    const adminToken = login.json().platformToken;
    const email = 'billing@platform.test';
    const client = await call('POST', '/platform/clients', adminToken, { businessName: 'Kedai paket', outletName: 'Outlet awal', email });
    const { organizationId, invitationToken } = client.json();
    const invited = await call('POST', '/auth/owner-invitation', undefined, { email, password, displayName: 'Pemilik paket', token: invitationToken });
    const owner = invited.json().accessToken;
    const outlet = (code: string) => ({ name: `Outlet ${code}`, code });
    expect((await call('GET', '/catalog', owner)).statusCode).toBe(403);
    const path = `/platform/clients/${organizationId}/payments`;
    const starter = { package: 'starter', outletLimit: 1 };
    expect((await call('POST', path, owner, starter)).statusCode).toBe(403);
    const paymentKey = randomUUID();
    const [paid, retry] = await Promise.all([
      call('POST', path, adminToken, starter, paymentKey), call('POST', path, adminToken, starter, paymentKey),
    ]);
    expect(paid.statusCode, paid.body).toBe(200);
    expect(paid.json()).toMatchObject({ package: 'starter', outletLimit: 1, amount: 149000 });
    expect(retry.json()).toEqual(paid.json());
    expect((await call('POST', path, adminToken, { package: 'pro', outletLimit: 1 })).statusCode).toBe(409);
    expect((await call('GET', '/catalog', owner)).statusCode).toBe(200);
    expect((await call('GET', '/table-orders', owner)).statusCode).toBe(403);
    expect((await call('GET', '/inventory', owner)).statusCode).toBe(403);
    expect((await call('PUT', '/features', owner, { key: 'recipes', enabled: true })).statusCode).toBe(403);
    expect((await call('POST', '/outlets', owner, outlet('DUA'))).statusCode).toBe(409);
    const menu = await call('POST', '/products', owner, { name: 'Roti', price: 10000, stockQuantity: 2 });
    expect(menu.statusCode, menu.body).toBe(200);
    const productId = menu.json().id;
    const deviceId = randomUUID();
    expect((await call('POST', '/devices', owner, { id: deviceId, name: 'Tablet Starter', platform: 'android' })).statusCode).toBe(200);
    const shift = await call('POST', '/shifts', owner, { openingCash: 20000 });
    expect(shift.statusCode, shift.body).toBe(200);
    const shiftId = shift.json().id;
    expect((await call('POST', `/shifts/${shiftId}/cash`, owner, { amount: 1000, reason: 'Kas uji' })).statusCode).toBe(403);
    const starterShift = (await call('GET', `/shifts/${shiftId}`, owner)).json();
    expect(starterShift).not.toHaveProperty('cashMovements');
    expect(starterShift.summary).not.toHaveProperty('variance');
    const cart = { items: [{ productId, quantity: 1 }], orderType: 'dine_in' };
    const quote = await call('POST', '/sales/quote', owner, cart);
    expect(quote.statusCode, quote.body).toBe(200);
    const sale = { ...cart, deviceId, expectedTotal: quote.json().grandTotal, method: 'cash', tendered: 20000 };
    const onlineSale = { ...sale, transactionId: randomUUID(), createdAt: new Date().toISOString() };
    expect((await call('POST', '/sales', owner, { ...onlineSale, method: 'mixed' })).statusCode).toBe(403);
    const sold = await call('POST', '/sales', owner, onlineSale);
    expect(sold.statusCode, sold.body).toBe(200);
    expect((await call('GET', `/sales/${onlineSale.transactionId}`, owner)).json().printTargets).toEqual(['customer']);
    expect((await call('POST', `/sales/${onlineSale.transactionId}/print`, owner, { target: 'kitchen' })).statusCode).toBe(403);
    const reportDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta', dateStyle: 'short' }).format(new Date());
    const reportPath = `/reports?from=${reportDay}&to=${reportDay}`;
    const starterReport = await call('GET', reportPath, owner);
    expect(starterReport.statusCode, starterReport.body).toBe(200);
    expect(starterReport.json().totals).toMatchObject({ orders: 1 });
    expect(starterReport.json().totals).not.toHaveProperty('grossProfit');
    const exportReport = await call('GET', `${reportPath}&format=csv`, owner);
    expect(exportReport.statusCode, exportReport.body).toBe(200);
    expect(exportReport.body).not.toContain('cost_total');
    expect((await call('PUT', '/features', owner, { key: 'offline_sales', enabled: true })).statusCode).toBe(200);
    const workspace = await call('POST', '/offline/workspace', owner, { deviceId });
    expect(workspace.statusCode, workspace.body).toBe(200);
    const { snapshot, lastEventId } = workspace.json();
    const event = { id: randomUUID(), previousId: lastEventId, path: '/sales', body: { ...sale, transactionId: randomUUID() },
      entityIds: [randomUUID(), randomUUID()], occurredAt: new Date().toISOString() };
    expect((await call('POST', path, adminToken, { package: 'bisnis', outletLimit: 2 })).json()).toMatchObject({ amount: 490000 });
    await db.client`update subscription_payments set active_until=clock_timestamp()-interval '8 days'
      where organization_id=${organizationId} and package='bisnis'`;
    expect((await call('POST', '/sales/quote', owner, cart)).statusCode).toBe(403);
    expect((await call('POST', '/offline/replay', firstToken, { workspaceId: snapshot.id, event }, event.id)).statusCode).toBe(409);
    const replay = await call('POST', '/offline/replay', owner, { workspaceId: snapshot.id, event }, event.id);
    expect(replay.statusCode, replay.body).toBe(200);
    expect((await call('POST', '/offline/replay', owner, { workspaceId: snapshot.id, event }, event.id)).json()).toEqual(replay.json());
    expect((await call('GET', '/catalog', owner)).json().products[0].stock_quantity).toBe('0');
    const report = await call('GET', reportPath, owner);
    expect(report.statusCode, report.body).toBe(200);
    expect(report.json().totals).toMatchObject({ orders: 2 });
    const reversed = await call('POST', `/sales/${onlineSale.transactionId}/reverse`, owner, {
      type: 'refund', reason: 'Tes stok kembali', restock: true,
    });
    expect(reversed.statusCode, reversed.body).toBe(200);
    expect((await call('GET', '/catalog', owner)).json().products[0].stock_quantity).toBe('1');
    expect((await call('GET', '/catalog?sellable=true', owner)).json().products.map((product: { id: string }) => product.id)).toContain(productId);
    await db.client`update subscription_payments set active_until=clock_timestamp()+interval '1 month'
      where organization_id=${organizationId} and package='bisnis'`;
    const upgradedQuote = await call('POST', '/sales/quote', owner, { ...cart, tableNumber: '1' });
    expect(upgradedQuote.statusCode, upgradedQuote.body).toBe(200);
    const bill = await call('POST', '/table-orders', owner, { ...cart, deviceId, tableNumber: '1' });
    expect(bill.statusCode, bill.body).toBe(200);
    await db.client`update subscription_payments set active_until=clock_timestamp()-interval '6 days'
      where organization_id=${organizationId} and package='bisnis'`;
    expect((await call('POST', '/sales/quote', owner, { ...cart, tableNumber: '1' })).statusCode).toBe(200);
    await db.client`update subscription_payments set active_until=clock_timestamp()-interval '8 days'
      where organization_id=${organizationId} and package='bisnis'`;
    expect((await call('POST', '/sales/quote', owner, { ...cart, tableNumber: '1' })).statusCode).toBe(403);
    expect((await call('POST', '/sales', owner, { ...onlineSale, transactionId: randomUUID(), tableNumber: '1' })).statusCode).toBe(403);
    expect((await call('POST', '/table-orders', owner, { ...cart, deviceId, tableNumber: '1' })).statusCode).toBe(403);
    expect((await call('POST', '/table-orders', owner, { ...cart, deviceId, tableNumber: '1', orderId: bill.json().id })).statusCode).toBe(403);
    const settled = await call('POST', `/table-orders/${bill.json().id}/pay`, owner, {
      deviceId, method: 'cash', tendered: 20000, expectedTotal: upgradedQuote.json().grandTotal,
    });
    expect(settled.statusCode, settled.body).toBe(200);
    expect((await call('GET', `${reportPath}&format=csv`, owner)).statusCode).toBe(200);
    expect((await call('POST', path, adminToken, { package: 'bisnis', outletLimit: 2 })).statusCode).toBe(200);
    expect((await call('POST', '/sales/quote', owner, { ...cart, tableNumber: '1' })).statusCode).toBe(200);
    expect((await call('GET', '/table-orders', owner)).statusCode).toBe(200);
    const added = await Promise.all(['DUA', 'TIGA'].map((code) => call('POST', '/outlets', owner, outlet(code))));
    expect(added.map((response) => response.statusCode).sort()).toEqual([200, 409]);
    const original = (await call('GET', '/auth/me', firstToken)).json();
    expect(original.user.subscription).toEqual({ package: 'lifetime' });
    const clients = await call('GET', '/platform/clients', adminToken);
    expect(clients.statusCode, clients.body).toBe(200);
    expect(clients.json().clients).toEqual(expect.arrayContaining([
      expect.objectContaining({ organizationId: original.user.organizationId, businessName: 'Halmit', status: 'lifetime', email: null, package: null, registeredAt: expect.any(String), ownerActivatedAt: null, activeOutletCount: 1 }),
      expect.objectContaining({ organizationId, businessName: 'Kedai paket', status: 'accepted', package: 'bisnis', ownerActivatedAt: expect.any(String), activeUserCount: 1, activeOutletCount: 2, lastPaidOrderAt: expect.any(String) }),
    ]));
    expect((await call('POST', `/platform/clients/${original.user.organizationId}/payments`, adminToken, starter)).statusCode).toBe(404);
    expect((await call('POST', '/outlets', firstToken, outlet('LEGACY'))).statusCode).toBe(200);
    const custom = { package: 'custom', outletLimit: 2, amount: 625000 };
    expect((await call('POST', path, adminToken, { ...custom, outletLimit: 1 })).statusCode).toBe(409);
    const customKey = randomUUID();
    expect((await call('POST', path, adminToken, custom, customKey)).json()).toMatchObject(custom);
    expect((await call('POST', path, adminToken, { ...custom, amount: 700000 }, customKey)).statusCode).toBe(409);
    expect((await call('POST', '/outlets', owner, outlet('EMPAT'))).statusCode).toBe(409);
    const secondOutlet = added.find((response) => response.statusCode === 200)!.json();
    const [mainOutlet] = (await call('GET', '/auth/me', owner)).json().outlets.filter((row: { id: string }) => row.id !== secondOutlet.id);
    const branchLogin = await call('POST', '/auth/switch', owner, { outletId: secondOutlet.id });
    expect(branchLogin.statusCode, branchLogin.body).toBe(200);
    const branchToken = branchLogin.json().accessToken;
    const branchMenu = await call('POST', '/products', branchToken, { name: 'Teh kemasan', price: 5000, stockQuantity: 2 });
    expect(branchMenu.statusCode, branchMenu.body).toBe(200);
    const branchDevice = randomUUID();
    expect((await call('POST', '/devices', branchToken, { id: branchDevice, name: 'Tablet Cabang', platform: 'android' })).statusCode).toBe(200);
    expect((await call('POST', '/shifts', branchToken, { openingCash: 0 })).statusCode).toBe(200);
    const branchCart = { items: [{ productId: branchMenu.json().id, quantity: 1 }], orderType: 'takeaway' };
    const branchQuote = await call('POST', '/sales/quote', branchToken, branchCart);
    expect(branchQuote.statusCode, branchQuote.body).toBe(200);
    const branchSale = await call('POST', '/sales', branchToken, {
      ...branchCart, deviceId: branchDevice, expectedTotal: branchQuote.json().grandTotal, method: 'cash', tendered: 20000,
      transactionId: randomUUID(), createdAt: new Date().toISOString(),
    });
    expect(branchSale.statusCode, branchSale.body).toBe(200);
    expect((await call('POST', '/offline/replay', branchToken, { workspaceId: snapshot.id, event }, event.id)).statusCode).toBe(409);
    const mainLogin = await call('POST', '/auth/switch', branchToken, { outletId: mainOutlet.id });
    expect(mainLogin.statusCode, mainLogin.body).toBe(200);
    const mainToken = mainLogin.json().accessToken;
    const dashboard = await call('GET', '/dashboard?days=7', mainToken);
    expect(dashboard.statusCode, dashboard.body).toBe(200);
    expect(dashboard.json().outletSummary).toMatchObject({
      revenue: Number(upgradedQuote.json().grandTotal) + Number(quote.json().grandTotal) + Number(branchQuote.json().grandTotal),
      profit: 25000,
      outlets: expect.arrayContaining([{ id: secondOutlet.id, name: secondOutlet.name, revenue: '5000.00', profit: '5000.00' }]),
    });
    expect(dashboard.json().outletSummary.outlets.map((row: { id: string }) => row.id).sort()).toEqual([mainOutlet.id, secondOutlet.id].sort());
    const manager = { displayName: 'Manajer Outlet', email: 'manager@platform.test', password, role: 'manager' };
    expect((await call('POST', '/team', mainToken, { ...manager, outletId: null })).statusCode).toBe(400);
    expect((await call('POST', '/team', mainToken, { ...manager, outletId: secondOutlet.id })).statusCode).toBe(200);
    const managerLogin = await call('POST', '/auth/login', undefined, { email: manager.email, password });
    expect(managerLogin.statusCode, managerLogin.body).toBe(200);
    const managerToken = managerLogin.json().accessToken;
    expect((await call('GET', '/auth/me', managerToken)).json().outlets).toMatchObject([{ id: secondOutlet.id }]);
    expect((await call('POST', '/auth/switch', managerToken, { outletId: mainOutlet.id })).statusCode).toBe(403);
    expect((await call('POST', '/auth/switch', managerToken, { outletId: original.user.outletId })).statusCode).toBe(403);
    expect((await call('GET', '/dashboard?days=7', managerToken)).json()).not.toHaveProperty('outletSummary');
    expect((await call('GET', reportPath, managerToken)).json().totals.orders).toBe(1);
  });
  it('reserves the last Free outlet once and only renews an expired invitation when space is available', async () => {
    const login = await signIn(nextCode(), '127.0.0.8');
    expect(login.statusCode).toBe(200);
    const post = (path: string, payload: object) => app.inject({ method: 'POST', url: `/v1/platform/clients${path}`, payload,
      headers: { authorization: `Bearer ${login.json().platformToken}`, 'idempotency-key': randomUUID() } });
    const invite = (i: number) => post('', { email: `pilot${i}@platform.test`, businessName: `Kedai ${i}`, outletName: 'Utama', package: 'free' });
    const reservations = [];
    for (let i = 0; i < 39; i++) {
      const created = await invite(i);
      expect(created.statusCode, created.body).toBe(200);
      reservations.push(created.json().organizationId);
    }
    const last = await Promise.all([invite(40), invite(41)]);
    expect(last.map(r => r.statusCode).sort()).toEqual([200, 409]);
    await db.client`update owner_invitations set expires_at=now()-interval '1 second' where organization_id=${reservations[0]}`;
    expect((await invite(42)).statusCode).toBe(200);
    expect((await post(`/${reservations[0]}/invitation`, {})).statusCode).toBe(409);
    expect((await post(`/${reservations[1]}/invitation`, {})).statusCode).toBe(200);
  });

  it('registers exactly once from a six-digit code and revokes old sessions on email recovery', async () => {
    await db.client`update owner_invitations set expires_at=clock_timestamp()-interval '1 second' where free_plan and accepted_at is null`;
    const email = 'pemilik@signup.test';
    const request = (purpose: string) => app.inject({ method: 'POST', url: '/v1/auth/email-code', payload: { email, purpose } });
    const confirm = (purpose: string, code: string) => app.inject({ method: 'POST', url: '/v1/auth/email-code/confirm', payload: { email, purpose, code, password, displayName: 'Pemilik' } });
    await Promise.all([request('register'), request('register')]);
    const codes = mailbox.get(`${email}:register`)!;
    expect(codes).toHaveLength(1);
    expect(codes[0]).toMatch(/^\d{6}$/);
    const wrong = codes[0] === '000000' ? '000001' : '000000';
    for (let i = 0; i < 5; i++) expect((await confirm('register', wrong)).statusCode).toBe(400);
    expect((await confirm('register', codes[0]!)).statusCode).toBe(400);
    await db.client`update email_codes set sent_at=clock_timestamp()-interval '61 seconds' where email=${email}`;
    expect((await request('register')).statusCode).toBe(200);
    const newest = mailbox.get(`${email}:register`)!.at(-1)!;
    const attempts = await Promise.all([confirm('register', newest), confirm('register', newest)]);
    expect(attempts.map((r) => r.statusCode).sort()).toEqual([200,400]);
    const token = attempts.find((r) => r.statusCode === 200)!.json().accessToken;
    const me = () => app.inject({ url: '/v1/auth/me', headers: { authorization: `Bearer ${token}` } });
    expect((await me()).json().user.subscription.package).toBe('free');
    const authHeaders = { authorization: `Bearer ${token}` };
    const setup = (payload: object) => app.inject({ method:'POST',url:'/v1/auth/setup-outlet',headers:{ ...authHeaders,'idempotency-key':randomUUID() },payload });
    expect((await app.inject({ method:'POST', url:'/v1/sales/quote', headers:authHeaders, payload:{} })).statusCode).toBe(409);
    const earlyShift = await app.inject({ method:'POST', url:'/v1/shifts', headers:{ ...authHeaders,'idempotency-key':randomUUID() }, payload:{ openingCash:0 } });
    expect(earlyShift.statusCode).toBe(409);
    expect(earlyShift.json().message).toContain('setup outlet');
    expect((await setup({step:'outlet',outletName:'Kopi Timur',timezone:'Asia/Jayapura',taxPercent:0,servicePercent:0})).statusCode).toBe(200);
    expect((await me()).json()).toMatchObject({setupStep:1, outlets:[{name:'Kopi Timur',timezone:'Asia/Jayapura'}]});
    expect((await setup({step:'product',productName:'Es teh',price:5000})).statusCode).toBe(200);
    expect((await me()).json().setupStep).toBe(2);
    expect((await request('recover')).statusCode).toBe(200);
    expect((await confirm('recover', mailbox.get(`${email}:recover`)![0]!)).statusCode).toBe(200);
    expect((await me()).statusCode).toBe(401);
  });
});
