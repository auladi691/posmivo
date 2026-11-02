import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import { createDatabase } from '@pos/database';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { buildApp } from './factory.js';
const url = process.env.TEST_DATABASE_URL;
describe.skipIf(!url)('Excel transfer isolated database', () => {
  let admin: ReturnType<typeof createDatabase>,
    db: ReturnType<typeof createDatabase>,
    app: Awaited<ReturnType<typeof buildApp>>,
    token = '',
    sku = 'BEAN-TEST';
  const name = `pos_transfer_test_${randomUUID().replaceAll('-', '')}`;
  const call = (
    method: string,
    path: string,
    body?: unknown,
    key = randomUUID(),
  ) =>
    app.inject({
      method: method as 'GET',
      url: '/v1' + path,
      headers: { authorization: `Bearer ${token}`, 'idempotency-key': key },
      payload: body as any,
    });
  async function file(
    sheet: string,
    headers: string[],
    values: unknown[][],
    recipe?: unknown[][],
  ) {
    const w = new ExcelJS.Workbook();
    const s = w.addWorksheet(sheet);
    s.addRow(headers);
    values.forEach((v) => s.addRow(v));
    if (recipe) {
      const r = w.addWorksheet('Resep');
      r.addRow(['SKU menu', 'SKU bahan', 'Jumlah']);
      recipe.forEach((v) => r.addRow(v));
    }
    return Buffer.from(await w.xlsx.writeBuffer()).toString('base64');
  }
  beforeAll(async () => {
    admin = createDatabase(url!);
    await admin.client`create database ${admin.client(name)}`;
    const u = new URL(url!);
    u.pathname = '/' + name;
    db = createDatabase(u.toString());
    await migrate(db.db, {
      migrationsFolder: fileURLToPath(
        new URL('../../../packages/database/drizzle', import.meta.url),
      ),
    });
    app = await buildApp({
      NODE_ENV: 'test',
      API_HOST: '127.0.0.1',
      API_PORT: 4000,
      DATABASE_URL: u.toString(),
      JWT_SECRET: 'test-only-012345678901234567890123456789',
      WEB_ORIGIN: 'http://localhost:3000',
    });
    const response = await app.inject({
      method: 'POST',
      url: '/v1/auth/setup',
      headers: { 'idempotency-key': randomUUID() },
      payload: {
        businessName: 'Transfer test',
        outletName: 'Test',
        displayName: 'Owner',
        email: 'transfer@example.test',
        password: 'test-pass-2026',
      },
    });
    expect(response.statusCode, response.body).toBe(200);
    token = response.json().accessToken;
  }, 30000);
  afterAll(async () => {
    await app?.close();
    await db?.close();
    if (admin) {
      await admin.client`drop database if exists ${admin.client(name)}`;
      await admin.close();
    }
  }, 30000);
  it('round trips templates, previews without writes, commits atomically and rejects stale previews and invalid rows', async () => {
    const template = await call('GET', '/data-transfer/menu/template');
    expect(template.statusCode, template.body).toBe(200);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(template.rawPayload as any);
    expect(workbook.getWorksheet('Menu')).toBeTruthy();
    expect(workbook.getWorksheet('Resep')).toBeTruthy();
    const bahan = await file(
      'Bahan',
      [
        'SKU',
        'Nama bahan',
        'Satuan',
        'Area',
        'Harga pokok',
        'Batas minimum',
        'Status',
      ],
      [[sku, 'Biji kopi', 'g', 'Bar', 100, 10, 'Aktif']],
    );
    const preview = await call('POST', '/data-transfer/inventory/preview', {
      file: bahan,
    });
    expect(preview.statusCode, preview.body).toBe(200);
    expect(preview.json().errors).toEqual([]);
    expect(await db.client`select * from ingredients`).toHaveLength(0);
    const body = { file: bahan, revision: preview.json().revision };
    const key = randomUUID();
    const saved = await call(
      'POST',
      '/data-transfer/inventory/import',
      body,
      key,
    );
    expect(saved.statusCode, saved.body).toBe(200);
    expect(
      (await call('POST', '/data-transfer/inventory/import', body, key)).json(),
    ).toEqual(saved.json());
    expect(await db.client`select * from ingredients`).toHaveLength(1);
    expect(await db.client`select * from inventory_movements`).toHaveLength(0);
    await call('POST', '/categories', { name: 'Coffee' });
    const menu = await file(
      'Menu',
      ['SKU', 'Nama menu', 'Kategori', 'Harga', 'Status'],
      [['COFFEE-TEST', 'Kopi test', 'Coffee', 25000, 'Aktif']],
      [['COFFEE-TEST', sku, 15]],
    );
    const p = await call('POST', '/data-transfer/menu/preview', { file: menu });
    expect(p.json().errors).toEqual([]);
    expect(p.json().recipes[0].ingredients[0].quantity).toBe(15);
    const result = await call('POST', '/data-transfer/menu/import', {
      file: menu,
      revision: p.json().revision,
    });
    expect(result.statusCode, result.body).toBe(200);
    expect(await db.client`select * from recipe_items`).toHaveLength(1);
    const stale = await call('POST', '/data-transfer/menu/import', {
      file: menu,
      revision: p.json().revision,
    });
    expect(stale.statusCode).toBe(409);
    const invalid = await file(
      'Menu',
      ['SKU', 'Nama menu', 'Kategori', 'Harga', 'Status'],
      [
        ['NEW', 'Baru', 'Tidak ada', 10000, 'Aktif'],
        ['NEW2', 'Rusak', 'Coffee', -2, 'Aktif'],
      ],
    );
    const bad = await call('POST', '/data-transfer/menu/preview', {
      file: invalid,
    });
    expect(bad.json().errors).toHaveLength(2);
    const rejected = await call('POST', '/data-transfer/menu/import', {
      file: invalid,
      revision: bad.json().revision,
    });
    expect(rejected.statusCode).toBe(400);
    expect(await db.client`select * from products`).toHaveLength(1);
    const exp = await call('GET', '/data-transfer/inventory/export');
    expect(exp.statusCode).toBe(200);
    const ew = new ExcelJS.Workbook();
    await ew.xlsx.load(exp.rawPayload as any);
    expect(ew.getWorksheet('Bahan')!.getRow(2).getCell(2).value).toBe(
      'Biji kopi',
    );
  });
  it('denies cashier imports even with a valid authenticated session', async () => {
    const me = (await call('GET', '/auth/me')).json();
    const member = await call('POST', '/team', {
      displayName: 'Transfer cashier',
      email: 'transfer-cashier@example.test',
      password: 'test-pass-2026',
      role: 'cashier',
      outletId: me.user.outletId,
    });
    expect(member.statusCode, member.body).toBe(200);
    const login = await app.inject({
      method: 'POST',
      url: '/v1/auth/login',
      headers: { 'idempotency-key': randomUUID() },
      payload: {
        email: 'transfer-cashier@example.test',
        password: 'test-pass-2026',
      },
    });
    expect(login.statusCode, login.body).toBe(200);
    const rejected = await app.inject({
      method: 'POST',
      url: '/v1/data-transfer/menu/preview',
      headers: {
        authorization: `Bearer ${login.json().accessToken}`,
        'idempotency-key': randomUUID(),
      },
      payload: { file: 'invalid' },
    });
    expect(rejected.statusCode, rejected.body).toBe(403);
  });
  it('rejects unauthenticated access and formulas rather than evaluating them', async () => {
    const noauth = await app.inject({
      method: 'GET',
      url: '/v1/data-transfer/menu/export',
    });
    expect(noauth.statusCode).toBe(401);
    const f = await file(
      'Menu',
      ['SKU', 'Nama menu', 'Kategori', 'Harga', 'Status'],
      [
        [
          'FORMULA',
          'Formula',
          'Coffee',
          { formula: '10+1', result: 11 },
          'Aktif',
        ],
      ],
    );
    const p = await call('POST', '/data-transfer/menu/preview', { file: f });
    expect(p.json().errors.join(' ')).toContain('formula');
  });
});
