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
  it('maps reordered headers, binds confirmation to the reviewed file, and preserves leading zeroes', async () => {
    const headers = ['Harga', 'Nama menu', 'SKU', 'Status', 'Kategori'];
    const make = (price: number) => file('Menu', headers, [[price, 'Teh audit', '00042', 'Aktif', '']]);
    const original = await make(11000);
    const preview = await call('POST', '/data-transfer/menu/preview', { file: original });
    expect(preview.json().errors).toEqual([]);
    const revision = preview.json().revision;
    const changed = await call('POST', '/data-transfer/menu/import', { file: await make(20000), revision });
    expect(changed.statusCode).toBe(409);
    const saves = await Promise.all([1, 2].map(() => call('POST', '/data-transfer/menu/import', { file: original, revision })));
    expect(saves.map((response) => response.statusCode).sort()).toEqual([200, 409]);
    const exported = await call('GET', '/data-transfer/menu/export');
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(exported.rawPayload as any);
    const menu = workbook.getWorksheet('Menu')!;
    const match = menu.getRows(2, menu.rowCount - 1)?.filter(row => row.getCell(1).value === '00042');
    expect(match).toHaveLength(1);
    expect(match![0]!.getCell(4).value).toBe(11000);
    // Reimport the actual export, including Excel's numeric display format.
    const formatted = match![0]!.getCell(1);
    formatted.value = 42;
    formatted.numFmt = '00000';
    match![0]!.getCell(4).value = 12500;
    menu.addRow(['', 'Es audit', '', 7000, 'Aktif']);
    const roundTrip = Buffer.from(await workbook.xlsx.writeBuffer()).toString('base64');
    const reviewed = (await call('POST', '/data-transfer/menu/preview', { file: roundTrip })).json();
    expect(reviewed.errors).toEqual([]);
    expect(reviewed.destination).toMatchObject({ outletName: 'Test', organizationName: 'Transfer test' });
    expect(reviewed.rows.find((r: { sku: string }) => r.sku === '00042')).toMatchObject({ previousPrice: 11000, price: 12500 });
    const newSku = reviewed.rows.find((r: { name: string }) => r.name === 'Es audit').sku;
    const apply = await call('POST', '/data-transfer/menu/import', { file: roundTrip, revision: reviewed.revision });
    expect(apply.statusCode, apply.body).toBe(200);
    const after = new ExcelJS.Workbook();
    await after.xlsx.load((await call('GET', '/data-transfer/menu/export')).rawPayload as any);
    const values = after.getWorksheet('Menu')!.getSheetValues();
    expect(values).toContainEqual(expect.arrayContaining([newSku, 'Es audit', 7000]));
    expect(values).toContainEqual(expect.arrayContaining(['00042', 'Teh audit', 12500]));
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
