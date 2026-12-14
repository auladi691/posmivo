import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createDatabase } from '@pos/database';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from './factory.js';
import { FREE_PILOT_LIMIT } from './modules/platform.js';
import { normalizePhone, phone as phoneSchema } from './modules/auth/phone.js';

describe('normalisasi nomor HP Indonesia', () => {
  it('menormalisasi format lokal, awalan 8, 620, dan +62 serta menolak format tidak valid', () => {
    expect(normalizePhone('0812-3456-7890')).toBe('6281234567890');
    expect(normalizePhone('+62 812 3456 7890')).toBe('6281234567890');
    expect(normalizePhone('62081234567890')).toBe('6281234567890');
    expect(normalizePhone('006281234567890')).toBe('6281234567890');
    expect(normalizePhone('81234567890')).toBe('6281234567890');
    expect(phoneSchema.parse('0812 3456 7890')).toBe('6281234567890');
    expect(phoneSchema.parse('+62 812-3456-7890')).toBe('6281234567890');
    expect(phoneSchema.safeParse('12345').success).toBe(false);
    expect(phoneSchema.safeParse('6201234').success).toBe(false);
    expect(phoneSchema.safeParse('181234567890').success).toBe(false);
  });
});

const databaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!databaseUrl)('pendaftaran dan login nomor HP serta profil email opsional', () => {
  const databaseName = `pos_phone_auth_${randomUUID().replaceAll('-', '')}`;
  const password = 'phone-auth-password-2026';
  let adminDb: ReturnType<typeof createDatabase>;
  let db: ReturnType<typeof createDatabase>;
  let app: Awaited<ReturnType<typeof buildApp>>;

  beforeAll(async () => {
    adminDb = createDatabase(databaseUrl!);
    await adminDb.client`create database ${adminDb.client(databaseName)}`;
    const url = new URL(databaseUrl!);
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
      JWT_SECRET: 'test-only-phone-auth-secret-0123456789abcdef',
      WEB_ORIGIN: 'http://localhost:3000',
    });

    const setup = await app.inject({
      method: 'POST',
      url: '/v1/auth/setup',
      payload: {
        email: 'legacy-owner@posmivo.test',
        password,
        businessName: 'Kedai Legacy',
        outletName: 'Outlet Lama',
        displayName: 'Pemilik Lama',
      },
    });
    expect(setup.statusCode, setup.body).toBe(200);
  });

  afterAll(async () => {
    await app?.close();
    await db?.client.end();
    if (adminDb) {
      await adminDb.client`select pg_terminate_backend(pid) from pg_stat_activity where datname=${databaseName}`;
      await adminDb.client`drop database if exists ${adminDb.client(databaseName)}`;
      await adminDb.client.end();
    }
  });

  it('menegakkan constraint users_contact dan users_phone_key di PostgreSQL', async () => {
    await expect(
      db.client`insert into users (email, phone, display_name, password_hash)
        values (null, null, 'Tanpa Kontak', 'hash')`,
    ).rejects.toMatchObject({ code: '23514' });

    const u1 = await db.client`insert into users (email, phone, display_name, password_hash)
      values ('legacy1@posmivo.test', null, 'Legacy 1', 'hash') returning id`;
    const u2 = await db.client`insert into users (email, phone, display_name, password_hash)
      values ('legacy2@posmivo.test', null, 'Legacy 2', 'hash') returning id`;
    expect(u1[0]?.id).toBeTruthy();
    expect(u2[0]?.id).toBeTruthy();

    await db.client`insert into users (email, phone, display_name, password_hash)
      values (null, '628110000001', 'Phone 1', 'hash')`;
    await expect(
      db.client`insert into users (email, phone, display_name, password_hash)
        values (null, '628110000001', 'Phone 2', 'hash')`,
    ).rejects.toMatchObject({ code: '23505' });
  });

  it('mendaftarkan pemilik tanpa email dan mengizinkan login format lokal dan +62', async () => {
    const reg = await app.inject({
      method: 'POST',
      url: '/v1/auth/register',
      remoteAddress: '127.0.1.1',
      payload: {
        displayName: 'Rina Pemilik',
        phone: '0812-3456-7890',
        password,
      },
    });
    expect(reg.statusCode, reg.body).toBe(200);
    const token = reg.json().accessToken as string;
    const me = await app.inject({
      url: '/v1/auth/me',
      headers: { authorization: `Bearer ${token}` },
    });
    expect(me.statusCode, me.body).toBe(200);
    expect(me.json()).toMatchObject({
      setupStep: 0,
      user: {
        displayName: 'Rina Pemilik',
        phone: '6281234567890',
        email: null,
        subscription: { package: 'free', outletLimit: 1 },
      },
    });

    const localLogin = await app.inject({
      method: 'POST',
      url: '/v1/auth/login',
      remoteAddress: '127.0.1.2',
      payload: { phone: '0812 3456 7890', password },
    });
    expect(localLogin.statusCode, localLogin.body).toBe(200);

    const step1 = await app.inject({
      method: 'POST',
      url: '/v1/auth/setup-outlet',
      headers: {
        authorization: `Bearer ${token}`,
        'idempotency-key': randomUUID(),
      },
      payload: {
        step: 'outlet',
        outletName: 'Outlet Rina',
        timezone: 'Asia/Jakarta',
        taxPercent: 0,
        servicePercent: 0,
      },
    });
    expect(step1.statusCode, step1.body).toBe(200);

    const step2 = await app.inject({
      method: 'POST',
      url: '/v1/auth/setup-outlet',
      headers: {
        authorization: `Bearer ${token}`,
        'idempotency-key': randomUUID(),
      },
      payload: {
        step: 'product',
        productName: 'Kopi Susu Audit',
        price: 22000,
      },
    });
    expect(step2.statusCode, step2.body).toBe(200);

    const catalog = await app.inject({
      url: '/v1/catalog',
      headers: { authorization: `Bearer ${token}` },
    });
    expect(catalog.statusCode, catalog.body).toBe(200);
    expect(catalog.json().products[0].sku).toMatch(/^KOPI-SUSU-AUDIT-[0-9A-F]{6}$/);

    const plus62Login = await app.inject({
      method: 'POST',
      url: '/v1/auth/login',
      remoteAddress: '127.0.1.3',
      payload: { phone: '+62 812-3456-7890', password },
    });
    expect(plus62Login.statusCode, plus62Login.body).toBe(200);

    const badPass = await app.inject({
      method: 'POST',
      url: '/v1/auth/login',
      remoteAddress: '127.0.1.4',
      payload: { phone: '081234567890', password: 'wrong-password' },
    });
    expect(badPass.statusCode).toBe(401);
  });

  it('mendaftarkan pemilik dengan email opsional dan menolak nomor atau email duplikat', async () => {
    const reg = await app.inject({
      method: 'POST',
      url: '/v1/auth/register',
      remoteAddress: '127.0.1.5',
      payload: {
        displayName: 'Budi Pemilik',
        phone: '+62 813-9876-5432',
        email: 'Budi@Kedai.test',
        password,
      },
    });
    expect(reg.statusCode, reg.body).toBe(200);
    const token = reg.json().accessToken as string;
    const me = await app.inject({
      url: '/v1/auth/me',
      headers: { authorization: `Bearer ${token}` },
    });
    expect(me.json().user).toMatchObject({
      phone: '6281398765432',
      email: 'budi@kedai.test',
    });

    const dupPhone = await app.inject({
      method: 'POST',
      url: '/v1/auth/register',
      remoteAddress: '127.0.1.6',
      payload: {
        displayName: 'Duplikat HP',
        phone: '081398765432',
        password,
      },
    });
    expect(dupPhone.statusCode).toBe(409);

    const dupLegacyEmail = await app.inject({
      method: 'POST',
      url: '/v1/auth/register',
      remoteAddress: '127.0.1.7',
      payload: {
        displayName: 'Duplikat Email Legacy',
        phone: '081511223344',
        email: 'legacy-owner@posmivo.test',
        password,
      },
    });
    expect(dupLegacyEmail.statusCode).toBe(409);
  });

  it('mengelola profil email opsional dan melindungi satu-satunya identifier login', async () => {
    const reg = await app.inject({
      method: 'POST',
      url: '/v1/auth/register',
      remoteAddress: '127.0.1.8',
      payload: {
        displayName: 'Sari Profil',
        phone: '081712345678',
        password,
      },
    });
    expect(reg.statusCode, reg.body).toBe(200);
    const token = reg.json().accessToken as string;
    const headers = { authorization: `Bearer ${token}` };

    const clearAll = await app.inject({
      method: 'PUT',
      url: '/v1/auth/me',
      headers,
      payload: {
        displayName: 'Sari Profil',
        phone: null,
        email: null,
      },
    });
    expect(clearAll.statusCode).toBe(400);

    const addEmail = await app.inject({
      method: 'PUT',
      url: '/v1/auth/me',
      headers,
      payload: {
        displayName: 'Sari Update',
        phone: '081712345678',
        email: 'sari@posmivo.test',
      },
    });
    expect(addEmail.statusCode, addEmail.body).toBe(200);
    expect(addEmail.json()).toMatchObject({
      displayName: 'Sari Update',
      phone: '6281712345678',
      email: 'sari@posmivo.test',
    });

    const removeEmail = await app.inject({
      method: 'PUT',
      url: '/v1/auth/me',
      headers,
      payload: {
        displayName: 'Sari Update',
        phone: '081712345678',
        email: null,
      },
    });
    expect(removeEmail.statusCode, removeEmail.body).toBe(200);
    expect(removeEmail.json().email).toBeNull();

    const phoneConflict = await app.inject({
      method: 'PUT',
      url: '/v1/auth/me',
      headers,
      payload: {
        displayName: 'Sari Update',
        phone: '081234567890',
        email: null,
      },
    });
    expect(phoneConflict.statusCode).toBe(409);
  });

  it('mempertahankan login email akun lama tanpa HP dan profilnya', async () => {
    const login = await app.inject({
      method: 'POST',
      url: '/v1/auth/login',
      remoteAddress: '127.0.1.9',
      payload: {
        email: 'legacy-owner@posmivo.test',
        password,
      },
    });
    expect(login.statusCode, login.body).toBe(200);
    const token = login.json().accessToken as string;
    const headers = { authorization: `Bearer ${token}` };

    const removeOnlyEmail = await app.inject({
      method: 'PUT',
      url: '/v1/auth/me',
      headers,
      payload: {
        displayName: 'Pemilik Lama',
        email: null,
        phone: null,
      },
    });
    expect(removeOnlyEmail.statusCode).toBe(400);

    const updateNameOnly = await app.inject({
      method: 'PUT',
      url: '/v1/auth/me',
      headers,
      payload: {
        displayName: 'Pemilik Lama Baru',
        email: 'legacy-owner@posmivo.test',
        phone: null,
      },
    });
    expect(updateNameOnly.statusCode, updateNameOnly.body).toBe(200);
    expect(updateNameOnly.json()).toMatchObject({
      displayName: 'Pemilik Lama Baru',
      email: 'legacy-owner@posmivo.test',
      phone: null,
    });

    const addPhone = await app.inject({
      method: 'PUT',
      url: '/v1/auth/me',
      headers,
      payload: {
        displayName: 'Pemilik Lama Baru',
        email: 'legacy-owner@posmivo.test',
        phone: '081899887766',
      },
    });
    expect(addPhone.statusCode, addPhone.body).toBe(200);

    const loginWithNewPhone = await app.inject({
      method: 'POST',
      url: '/v1/auth/login',
      remoteAddress: '127.0.1.10',
      payload: { phone: '+6281899887766', password },
    });
    expect(loginWithNewPhone.statusCode, loginWithNewPhone.body).toBe(200);
  });

  it('membatasi rate limit /v1/auth/register dan menolak registrasi saat slot Free penuh', async () => {
    const rateIp = '127.0.9.99';
    for (let i = 0; i < 5; i++) {
      const attempt = await app.inject({
        method: 'POST',
        url: '/v1/auth/register',
        remoteAddress: rateIp,
        payload: {
          displayName: `Rate ${i}`,
          phone: `08190000010${i}`,
          password,
        },
      });
      expect(attempt.statusCode, attempt.body).toBe(200);
    }
    const sixth = await app.inject({
      method: 'POST',
      url: '/v1/auth/register',
      remoteAddress: rateIp,
      payload: {
        displayName: 'Rate Blocked',
        phone: '081900000199',
        password,
      },
    });
    expect(sixth.statusCode).toBe(429);

    const [slotRow] = await db.client`select count(*)::int as count
      from owner_invitations i join organizations g on g.id=i.organization_id
      where i.free_plan and g.closed_at is null
        and (i.accepted_at is not null or i.expires_at > clock_timestamp())`;
    const remaining = Math.max(0, FREE_PILOT_LIMIT - Number(slotRow?.count ?? 0));
    for (let i = 0; i < remaining; i++) {
      const slug = `slot-${i}-${randomUUID().slice(0, 8)}`;
      const [org] = await db.client`insert into organizations (name, slug) values (${`Slot ${i}`}, ${slug}) returning id`;
      const [outlet] = await db.client`insert into outlets (organization_id, name, code) values (${org!.id}, 'Outlet 1', ${`S-${i}`}) returning id`;
      await db.client`insert into owner_invitations (organization_id, outlet_id, request_id, request_fingerprint, email, free_plan, self_registered, setup_step, accepted_at)
        values (${org!.id}, ${outlet!.id}, ${randomUUID()}, 'slot-fill', null, true, true, 2, clock_timestamp())`;
    }

    const full = await app.inject({
      method: 'POST',
      url: '/v1/auth/register',
      remoteAddress: '127.0.1.20',
      payload: {
        displayName: 'Kuota Penuh',
        phone: '082112345678',
        password,
      },
    });
    expect(full.statusCode).toBe(409);
    expect(full.json().code).toBe('FREE_PILOT_FULL');
    const [notCreated] = await db.client`select id from users where phone='6282112345678'`;
    expect(notCreated).toBeUndefined();
  });
});
