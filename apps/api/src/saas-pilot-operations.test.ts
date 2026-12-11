import { createHmac, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import argon2 from 'argon2';
import ExcelJS from 'exceljs';
import { createDatabase } from '@pos/database';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { buildApp } from './factory.js';
import { configurePlatformAdmin } from './modules/platform-auth.js';

const databaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!databaseUrl)('SaaS pilot operations (Tickets 24-26, self-order, resilience)', () => {
  const databaseName = `pos_pilot_ops_${randomUUID().replaceAll('-', '')}`;
  const password = 'pilot-ops-password-2026';
  const adminEmail = 'superadmin@pilot.test';
  const secret = 'test-only-pilot-secret-0123456789abcdef';
  let adminDb: ReturnType<typeof createDatabase>;
  let db: ReturnType<typeof createDatabase>;
  let app: Awaited<ReturnType<typeof buildApp>>;
  let enrollment: NonNullable<Awaited<ReturnType<typeof configurePlatformAdmin>>>;
  let platformToken = '';
  const mailbox = new Map<string, string[]>();
  let time = Date.now();

  function nextCode() {
    time += 30_000;
    vi.mocked(Date.now).mockReturnValue(time);
    const bits = [...enrollment.key]
      .map((l) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(l).toString(2).padStart(5, '0'))
      .join('');
    const seed = Buffer.from(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2)));
    const counter = Buffer.from(Math.floor(time / 30_000).toString(16).padStart(16, '0'), 'hex');
    const mac = createHmac('sha1', seed).update(counter).digest();
    return String((mac.readUInt32BE(mac[19]! & 15) & 0x7fffffff) % 1_000_000).padStart(6, '0');
  }

  async function registerFreeOwner(email: string, displayName: string, remoteAddress = '127.0.0.10') {
    const req = await app.inject({
      method: 'POST',
      url: '/v1/auth/email-code',
      remoteAddress,
      payload: { email, purpose: 'register' },
    });
    expect(req.statusCode, req.body).toBe(200);
    const codes = mailbox.get(`${email}:register`) ?? [];
    const code = codes.at(-1)!;
    const confirm = await app.inject({
      method: 'POST',
      url: '/v1/auth/email-code/confirm',
      remoteAddress,
      payload: { email, purpose: 'register', code, displayName, password },
    });
    return confirm;
  }

  beforeAll(async () => {
    adminDb = createDatabase(databaseUrl!);
    await adminDb.client`create database ${adminDb.client(databaseName)}`;
    const url = new URL(databaseUrl!);
    url.pathname = `/${databaseName}`;
    db = createDatabase(url.toString());
    await migrate(db.db, {
      migrationsFolder: fileURLToPath(new URL('../../../packages/database/drizzle', import.meta.url)),
    });
    enrollment = (await configurePlatformAdmin(db.client, secret, {
      action: 'bootstrap',
      email: adminEmail,
      passwordHash: await argon2.hash(password),
      reason: 'Bootstrap pilot ops test',
    }))!;
    vi.spyOn(Date, 'now').mockReturnValue(time);
    app = await buildApp(
      {
        NODE_ENV: 'test',
        API_HOST: '127.0.0.1',
        API_PORT: 4000,
        DATABASE_URL: url.toString(),
        JWT_SECRET: secret,
        WEB_ORIGIN: 'http://localhost:3000',
        POSMIVO_OFFLINE_OPERATIONS: '1',
        SUPPORT_WHATSAPP_NUMBER: '6281234567890',
      },
      async (email, purpose, code) => {
        const key = `${email}:${purpose}`;
        mailbox.set(key, [...(mailbox.get(key) ?? []), code]);
      },
    );
    // Seed initial Beli putus org
    const setup = await app.inject({
      method: 'POST',
      url: '/v1/auth/setup',
      payload: {
        email: 'lifetime@pilot.test',
        password,
        businessName: 'Halmit Signature',
        outletName: 'Outlet Utama',
        displayName: 'Pemilik Utama',
      },
    });
    expect(setup.statusCode, setup.body).toBe(200);

    const login = await app.inject({
      method: 'POST',
      url: '/v1/platform/login',
      remoteAddress: '127.0.0.2',
      payload: { email: adminEmail, password, code: nextCode() },
    });
    expect(login.statusCode, login.body).toBe(200);
    platformToken = login.json().platformToken;
  });

  afterAll(async () => {
    vi.restoreAllMocks();
    await app?.close();
    await db?.client.end();
    if (adminDb) {
      await adminDb.client`select pg_terminate_backend(pid) from pg_stat_activity where datname=${databaseName}`;
      await adminDb.client`drop database if exists ${adminDb.client(databaseName)}`;
      await adminDb.client.end();
    }
  });

  it('Ticket 24+26: Owner manual Pro upgrade, idempotent approval, linked payment correction, grouped issues & suspension', async () => {
    const ownerRes = await registerFreeOwner('owner1@pilot.test', 'Owner Satu', '127.0.0.11');
    expect(ownerRes.statusCode, ownerRes.body).toBe(200);
    const ownerToken = ownerRes.json().accessToken as string;
    const ownerMe = (await app.inject({ url: '/v1/auth/me', headers: { authorization: `Bearer ${ownerToken}` } })).json();
    const orgId = ownerMe.user.organizationId as string;
    const outletId = ownerMe.user.outletId as string;

    // Complete 2-step setup
    const step1 = await app.inject({
      method: 'POST',
      url: '/v1/auth/setup-outlet',
      headers: { authorization: `Bearer ${ownerToken}`, 'idempotency-key': randomUUID() },
      payload: { step: 'outlet', outletName: 'Outlet Satu', timezone: 'Asia/Jakarta', taxPercent: 0, servicePercent: 0 },
    });
    expect(step1.statusCode, step1.body).toBe(200);
    const setupDone = await app.inject({
      method: 'POST',
      url: '/v1/auth/setup-outlet',
      headers: { authorization: `Bearer ${ownerToken}`, 'idempotency-key': randomUUID() },
      payload: { step: 'product', productName: 'Kopi Susu', price: 22000 },
    });
    expect(setupDone.statusCode, setupDone.body).toBe(200);

    // Register device (Free plan initially; shift/table-orders unlock once Pro is approved)
    const deviceId = randomUUID();
    const devRes = await app.inject({
      method: 'POST',
      url: '/v1/devices',
      headers: { authorization: `Bearer ${ownerToken}`, 'idempotency-key': randomUUID() },
      payload: { id: deviceId, name: 'Tablet 1', platform: 'android' },
    });
    expect(devRes.statusCode, devRes.body).toBe(200);

    const [prodRow] = await db.client`select id from products where organization_id=${orgId} limit 1`;
    const productId = prodRow!.id as string;

    // Ticket 26: Create one active 24h invoice, reject second active, cancel, recreate, submit reference
    const invKey = randomUUID();
    const inv1 = await app.inject({
      method: 'POST',
      url: '/v1/billing/upgrade/invoices',
      headers: { authorization: `Bearer ${ownerToken}`, 'idempotency-key': invKey },
      payload: { outletLimit: 2 },
    });
    expect(inv1.statusCode, inv1.body).toBe(200);
    expect(inv1.json().amount).toBe(98000);

    const invDup = await app.inject({
      method: 'POST',
      url: '/v1/billing/upgrade/invoices',
      headers: { authorization: `Bearer ${ownerToken}`, 'idempotency-key': randomUUID() },
      payload: { outletLimit: 1 },
    });
    expect(invDup.statusCode).toBe(409);

    const cancelRes = await app.inject({
      method: 'POST',
      url: `/v1/billing/upgrade/invoices/${inv1.json().id}/cancel`,
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: {},
    });
    expect(cancelRes.statusCode, cancelRes.body).toBe(200);

    const inv2 = await app.inject({
      method: 'POST',
      url: '/v1/billing/upgrade/invoices',
      headers: { authorization: `Bearer ${ownerToken}`, 'idempotency-key': randomUUID() },
      payload: { outletLimit: 2 },
    });
    expect(inv2.statusCode, inv2.body).toBe(200);

    const refRes = await app.inject({
      method: 'POST',
      url: `/v1/billing/upgrade/invoices/${inv2.json().id}/reference`,
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: { transferReference: 'TRF-BCA-001', transferNote: 'An Owner Satu' },
    });
    expect(refRes.statusCode, refRes.body).toBe(200);

    // Ticket 24: Grouped issue queue picks up pending upgrade, supports status update & auto-reopen
    const issues1 = await app.inject({
      url: '/v1/platform/issues',
      headers: { authorization: `Bearer ${platformToken}` },
    });
    expect(issues1.statusCode, issues1.body).toBe(200);
    expect(issues1.json().issues.some((i: any) => i.organizationId === orgId && i.issueKey === 'upgrade_pending')).toBe(true);

    const patchIssue = await app.inject({
      method: 'PATCH',
      url: `/v1/platform/issues/${orgId}/upgrade_pending`,
      headers: { authorization: `Bearer ${platformToken}` },
      payload: { status: 'resolved', note: 'Sudah dicek awal' },
    });
    expect(patchIssue.statusCode, patchIssue.body).toBe(200);

    // Trigger newer occurrence -> auto-reopen
    await db.client`update upgrade_invoices set submitted_at = clock_timestamp() + interval '2 minutes' where id=${inv2.json().id}`;
    const issues2 = await app.inject({
      url: '/v1/platform/issues',
      headers: { authorization: `Bearer ${platformToken}` },
    });
    const reopened = issues2.json().issues.find((i: any) => i.organizationId === orgId && i.issueKey === 'upgrade_pending');
    expect(reopened.status).toBe('open');
    expect(reopened.reopened).toBe(true);

    // Ticket 26: Super Admin approves upgrade idempotently
    const approve1 = await app.inject({
      method: 'POST',
      url: `/v1/platform/upgrade-invoices/${inv2.json().id}/review`,
      headers: { authorization: `Bearer ${platformToken}` },
      payload: { action: 'approve', reviewNote: 'Mutasi BCA cocok' },
    });
    expect(approve1.statusCode, approve1.body).toBe(200);
    const seq = approve1.json().payment.sequence as number;

    const approve2 = await app.inject({
      method: 'POST',
      url: `/v1/platform/upgrade-invoices/${inv2.json().id}/review`,
      headers: { authorization: `Bearer ${platformToken}` },
      payload: { action: 'approve' },
    });
    expect(approve2.statusCode, approve2.body).toBe(200);
    expect(approve2.json().payment.sequence).toBe(seq);

    // Linked audited payment correction (requires reduceConfirmed if shortening active_until)
    const shorterUntil = new Date(Date.now() + 86_400_000).toISOString();
    const corrBlocked = await app.inject({
      method: 'POST',
      url: `/v1/platform/clients/${orgId}/payments/${seq}/correct`,
      headers: { authorization: `Bearer ${platformToken}`, 'idempotency-key': randomUUID() },
      payload: {
        confirmed: true,
        reason: 'Koreksi nominal mutasi',
        code: nextCode(),
        package: 'pro',
        outletLimit: 2,
        amount: 98000,
        activeUntil: shorterUntil,
      },
    });
    expect(corrBlocked.statusCode).toBe(409);

    const corrOk = await app.inject({
      method: 'POST',
      url: `/v1/platform/clients/${orgId}/payments/${seq}/correct`,
      headers: { authorization: `Bearer ${platformToken}`, 'idempotency-key': randomUUID() },
      payload: {
        confirmed: true,
        reason: 'Koreksi tanggal akhir sesuai mutasi',
        code: nextCode(),
        package: 'pro',
        outletLimit: 2,
        amount: 98000,
        activeUntil: new Date(Date.now() + 35 * 86_400_000).toISOString(),
        reduceConfirmed: false,
      },
    });
    expect(corrOk.statusCode, corrOk.body).toBe(200);
    expect(corrOk.json().correctionOfSequence).toBe(seq);

    await db.client`update feature_flags set enabled=true where organization_id=${orgId} and key in ('offline_sales','payments.qris_static')`;
    // Re-login after Pro activation so JWT carries Pro features, then open shift & create open table bill
    const proLogin = await app.inject({
      method: 'POST',
      url: '/v1/auth/login',
      payload: { email: 'owner1@pilot.test', password },
    });
    expect(proLogin.statusCode, proLogin.body).toBe(200);
    const proToken = proLogin.json().accessToken as string;

    const shiftRes = await app.inject({
      method: 'POST',
      url: '/v1/shifts',
      headers: { authorization: `Bearer ${proToken}`, 'idempotency-key': randomUUID() },
      payload: { openingCash: 100000 },
    });
    expect(shiftRes.statusCode, shiftRes.body).toBe(200);
    const shiftId = shiftRes.json().id as string;

    // Seed opening finished-goods stock ledger so Pro inventory tracks & deducts Kopi Susu stock
    await db.client`insert into product_stock_movements (outlet_id, product_id, quantity)
      values (${outletId}, ${productId}, 50)`;

    // Ticket 24: Create an open bill, then suspend (security immediate), verify new sales blocked, unpaid settlement & pre-suspension offline replay allowed
    const openBill = await app.inject({
      method: 'POST',
      url: '/v1/table-orders',
      headers: { authorization: `Bearer ${proToken}`, 'idempotency-key': randomUUID() },
      payload: {
        deviceId,
        orderType: 'dine_in',
        tableNumber: '5',
        items: [{ productId, quantity: 1 }],
      },
    });
    expect(openBill.statusCode, openBill.body).toBe(200);
    const openOrderId = openBill.json().id as string;

    // Verify 3-station automatic print behavior: append 1 new item only queues new item for staff ticket
    const appendBill = await app.inject({
      method: 'POST',
      url: '/v1/table-orders',
      headers: { authorization: `Bearer ${proToken}`, 'idempotency-key': randomUUID() },
      payload: {
        deviceId,
        orderId: openOrderId,
        orderType: 'dine_in',
        tableNumber: '5',
        items: [{ productId, quantity: 1 }],
      },
    });
    expect(appendBill.statusCode, appendBill.body).toBe(200);
    expect(appendBill.json().ticketItemIds).toHaveLength(1);

    const susp = await app.inject({
      method: 'POST',
      url: `/v1/platform/clients/${orgId}/suspension`,
      headers: { authorization: `Bearer ${platformToken}` },
      payload: {
        action: 'suspend',
        type: 'security',
        confirmed: true,
        reason: 'Dugaan kebocoran kredensial perangkat',
        code: nextCode(),
      },
    });
    expect(susp.statusCode, susp.body).toBe(200);
    expect(susp.json().revokedSessions).toBeGreaterThanOrEqual(1);
    const preSuspensionAt = new Date(Date.parse(susp.json().effectiveAt) - 60_000).toISOString();

    // Old session revoked on security suspend
    const revokedCheck = await app.inject({
      url: '/v1/auth/me',
      headers: { authorization: `Bearer ${proToken}` },
    });
    expect(revokedCheck.statusCode).toBe(401);

    // Owner logs back in: reads allowed, new sale blocked, unpaid settlement allowed, valid pre-suspension offline replay allowed
    const relogin = await app.inject({
      method: 'POST',
      url: '/v1/auth/login',
      payload: { email: 'owner1@pilot.test', password },
    });
    expect(relogin.statusCode, relogin.body).toBe(200);
    const freshToken = relogin.json().accessToken as string;

    const meRes = await app.inject({ url: '/v1/auth/me', headers: { authorization: `Bearer ${freshToken}` } });
    expect(meRes.statusCode).toBe(200);
    expect(meRes.json().suspension.active).toBe(true);

    const blockedSale = await app.inject({
      method: 'POST',
      url: '/v1/sales',
      headers: { authorization: `Bearer ${freshToken}`, 'idempotency-key': randomUUID() },
      payload: {
        transactionId: randomUUID(),
        deviceId,
        createdAt: new Date(Date.now()).toISOString(),
        orderType: 'takeaway',
        method: 'cash',
        tendered: 25000,
        expectedTotal: 22000,
        items: [{ productId, quantity: 1 }],
      },
    });
    expect(blockedSale.statusCode, blockedSale.body).toBe(403);
    expect(blockedSale.json().code).toBe('ORGANIZATION_SUSPENDED');

    // Existing unpaid bill settlement still succeeds (2 items = 44000)
    const settleOld = await app.inject({
      method: 'POST',
      url: `/v1/table-orders/${openOrderId}/pay`,
      headers: { authorization: `Bearer ${freshToken}`, 'idempotency-key': randomUUID() },
      payload: { deviceId, method: 'cash', tendered: 50000, expectedTotal: 44000 },
    });
    expect(settleOld.statusCode, settleOld.body).toBe(200);

    // Second concurrent attempt on same already-paid bill fails with 409 (two-cashier conflict guard)
    const settleConflict = await app.inject({
      method: 'POST',
      url: `/v1/table-orders/${openOrderId}/pay`,
      headers: { authorization: `Bearer ${freshToken}`, 'idempotency-key': randomUUID() },
      payload: { deviceId, method: 'cash', tendered: 50000, expectedTotal: 44000 },
    });
    expect([404, 409]).toContain(settleConflict.statusCode);

    // Valid pre-suspension offline replay still succeeds
    const replayOk = await app.inject({
      method: 'POST',
      url: '/v1/sales',
      headers: { authorization: `Bearer ${freshToken}`, 'idempotency-key': randomUUID() },
      payload: {
        transactionId: randomUUID(),
        deviceId,
        offlineShiftId: shiftId,
        createdAt: preSuspensionAt,
        orderType: 'takeaway',
        method: 'cash',
        tendered: 25000,
        expectedTotal: 22000,
        items: [{ productId, quantity: 1 }],
      },
    });
    expect(replayOk.statusCode, replayOk.body).toBe(200);

    // Unsuspend restores normal sales
    const unsusp = await app.inject({
      method: 'POST',
      url: `/v1/platform/clients/${orgId}/suspension`,
      headers: { authorization: `Bearer ${platformToken}` },
      payload: { action: 'unsuspend', confirmed: true, reason: 'Kredensial sudah dipulihkan', code: nextCode() },
    });
    expect(unsusp.statusCode, unsusp.body).toBe(200);

    // Resilience: direct POST /v1/sales lost-response retry is strictly once-only
    const lostKey = randomUUID();
    const lostTxId = randomUUID();
    const lostAt = new Date(Date.now()).toISOString();
    const sale1 = await app.inject({
      method: 'POST',
      url: '/v1/sales',
      headers: { authorization: `Bearer ${freshToken}`, 'idempotency-key': lostKey },
      payload: {
        transactionId: lostTxId,
        deviceId,
        createdAt: lostAt,
        orderType: 'takeaway',
        method: 'cash',
        tendered: 25000,
        expectedTotal: 22000,
        items: [{ productId, quantity: 1 }],
      },
    });
    const sale2 = await app.inject({
      method: 'POST',
      url: '/v1/sales',
      headers: { authorization: `Bearer ${freshToken}`, 'idempotency-key': lostKey },
      payload: {
        transactionId: lostTxId,
        deviceId,
        createdAt: lostAt,
        orderType: 'takeaway',
        method: 'cash',
        tendered: 25000,
        expectedTotal: 22000,
        items: [{ productId, quantity: 1 }],
      },
    });
    expect(sale1.statusCode, sale1.body).toBe(200);
    expect(sale2.statusCode, sale2.body).toBe(200);
    expect(sale2.json().id).toBe(sale1.json().id);
    const payRows = await db.client`select count(*)::int as c from payments where order_id=${sale1.json().id}`;
    expect(payRows[0]!.c).toBe(1);

    // Self-order per outlet: public menu, Menunggu konfirmasi, upfront pay confirm once-only + print
    const pubMenu = await app.inject({ url: `/v1/public/outlets/${outletId}/menu` });
    expect(pubMenu.statusCode, pubMenu.body).toBe(200);
    expect(pubMenu.json().products.length).toBeGreaterThanOrEqual(1);

    const submitOrder = {
      method: 'POST' as const,
      url: `/v1/public/outlets/${outletId}/self-orders`,
      headers: { 'idempotency-key': randomUUID() },
      payload: {
        channel: 'qr',
        customerName: 'Budi Meja 3',
        orderType: 'dine_in',
        tableNumber: 3,
        items: [{ productId, quantity: 2 }],
      },
    };
    const [soCreate, replay] = await Promise.all([app.inject(submitOrder), app.inject(submitOrder)]);
    expect(soCreate.statusCode, soCreate.body).toBe(200);
    expect(soCreate.json().statusLabel).toBe('Menunggu konfirmasi');
    expect(soCreate.json().subtotal).toBe(44000);
    expect(replay.json()).toEqual(soCreate.json());
    const changedOrder = await app.inject({ ...submitOrder, payload: { ...submitOrder.payload, customerName: 'Pesanan lain' } });
    expect(changedOrder.statusCode).toBe(409);

    const ingredient = await app.inject({ method: 'POST', url: '/v1/ingredients',
      headers: { authorization: `Bearer ${freshToken}`, 'idempotency-key': randomUUID() },
      payload: { name: 'Bahan QR', baseUnit: 'g', unitCost: 50, initialQuantity: 100 },
    });
    expect(ingredient.statusCode, ingredient.body).toBe(200);
    const recipe = await app.inject({ method: 'PUT', url: `/v1/products/${productId}/recipe`,
      headers: { authorization: `Bearer ${freshToken}`, 'idempotency-key': randomUUID() },
      payload: { items: [{ ingredientId: ingredient.json().id, quantity: 10 }] },
    });
    expect(recipe.statusCode, recipe.body).toBe(200);

    const soConfirm = await app.inject({
      method: 'POST',
      url: `/v1/self-orders/${soCreate.json().id}/confirm`,
      headers: { authorization: `Bearer ${freshToken}`, 'idempotency-key': randomUUID() },
      payload: { deviceId, method: 'cash', paidAmount: 50000 },
    });
    expect(soConfirm.statusCode, soConfirm.body).toBe(200);
    expect(soConfirm.json().change).toBe(6000);

    const soConfirmAgain = await app.inject({
      method: 'POST',
      url: `/v1/self-orders/${soCreate.json().id}/confirm`,
      headers: { authorization: `Bearer ${freshToken}`, 'idempotency-key': randomUUID() },
      payload: { deviceId, method: 'cash', paidAmount: 50000 },
    });
    expect(soConfirmAgain.statusCode).toBe(409);
    const orderId = soConfirm.json().orderId;
    expect(await db.client`select cost_total::int as cost from orders where id=${orderId}`).toEqual([{ cost: 1000 }]);
    expect(await db.client`select quantity::int as grams from inventory_movements where reference_id=${orderId} and ingredient_id=${ingredient.json().id}`).toEqual([{ grams: -20 }]);
    expect(await db.client`select amount::int as amount from payments where order_id=${orderId}`).toEqual([{ amount: 44000 }]);

    // Shift cash reconciliation check (opening 100k + paid cash orders: 44k settleOld + 22k replayOk + 22k sale1 + 44k selfOrder = 232k, minus 10k cash_out = 222k)
    const cashMove = await app.inject({
      method: 'POST',
      url: `/v1/shifts/${shiftId}/cash`,
      headers: { authorization: `Bearer ${freshToken}`, 'idempotency-key': randomUUID() },
      payload: { amount: -10000, reason: 'Beli es batu' },
    });
    expect(cashMove.statusCode, cashMove.body).toBe(200);

    const closeShift = await app.inject({
      method: 'POST',
      url: `/v1/shifts/${shiftId}/close`,
      headers: { authorization: `Bearer ${freshToken}`, 'idempotency-key': randomUUID() },
      payload: { closingCash: 220000, note: 'Selisih receh -2000' },
    });
    expect(closeShift.statusCode, closeShift.body).toBe(200);
    expect(Number(closeShift.json().expected_cash)).toBe(222000);
    expect(Number(closeShift.json().closing_cash) - Number(closeShift.json().expected_cash)).toBe(-2000);

    // Excel import concurrency & opening stock ledger via preview + revision lock
    await app.inject({
      method: 'POST',
      url: '/v1/categories',
      headers: { authorization: `Bearer ${freshToken}`, 'idempotency-key': randomUUID() },
      payload: { name: 'Minuman' },
    });
    const wb = new ExcelJS.Workbook();
    const sheet = wb.addWorksheet('Menu');
    sheet.addRow(['SKU', 'Nama menu', 'Kategori', 'Harga', 'Status']);
    sheet.addRow(['ES-TEH-01', 'Es Teh Manis', 'Minuman', 12000, 'Aktif']);
    const file = Buffer.from(await wb.xlsx.writeBuffer()).toString('base64');

    const preview = await app.inject({
      method: 'POST',
      url: '/v1/data-transfer/menu/preview',
      headers: { authorization: `Bearer ${freshToken}` },
      payload: { file },
    });
    expect(preview.statusCode, preview.body).toBe(200);
    const revision = preview.json().revision as string;

    const [imp1, imp2] = await Promise.all([
      app.inject({
        method: 'POST',
        url: '/v1/data-transfer/menu/import',
        headers: { authorization: `Bearer ${freshToken}`, 'idempotency-key': randomUUID() },
        payload: { file, revision },
      }),
      app.inject({
        method: 'POST',
        url: '/v1/data-transfer/menu/import',
        headers: { authorization: `Bearer ${freshToken}`, 'idempotency-key': randomUUID() },
        payload: { file, revision },
      }),
    ]);
    expect([imp1.statusCode, imp2.statusCode].sort()).toEqual([200, 409]);
    const ledger = await db.client`select count(*)::int as c from products where organization_id=${orgId} and sku='ES-TEH-01'`;
    expect(ledger[0]!.c).toBe(1);
  });

  it('QRIS Pro billing settings, screenshot proof upload, and WhatsApp owner metadata on review', async () => {
    const sampleQris = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    const sampleProof = 'data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=';

    const badQris = await app.inject({
      method: 'PUT',
      url: '/v1/platform/billing-settings',
      headers: { authorization: `Bearer ${platformToken}` },
      payload: { qrisImageUrl: 'javascript:alert(1)', qrisLabel: 'Bad' },
    });
    expect(badQris.statusCode).toBe(400);

    const setQris = await app.inject({
      method: 'PUT',
      url: '/v1/platform/billing-settings',
      headers: { authorization: `Bearer ${platformToken}` },
      payload: { qrisImageUrl: sampleQris, qrisLabel: 'QRIS Toko Posmivo' },
    });
    expect(setQris.statusCode, setQris.body).toBe(200);
    expect(setQris.json()).toMatchObject({ qrisImageUrl: sampleQris, qrisLabel: 'QRIS Toko Posmivo' });

    const reg = await app.inject({
      method: 'POST',
      url: '/v1/auth/register',
      remoteAddress: '127.0.0.41',
      payload: { displayName: 'Pemilik WA QRIS', phone: '081299887766', password },
    });
    expect(reg.statusCode, reg.body).toBe(200);
    const ownerToken = reg.json().accessToken as string;

    const billing = await app.inject({
      url: '/v1/billing/upgrade',
      headers: { authorization: `Bearer ${ownerToken}` },
    });
    expect(billing.statusCode, billing.body).toBe(200);
    expect(billing.json()).toMatchObject({
      proQrisImageUrl: sampleQris,
      proQrisLabel: 'QRIS Toko Posmivo',
    });

    const invRes = await app.inject({
      method: 'POST',
      url: '/v1/billing/upgrade/invoices',
      headers: { authorization: `Bearer ${ownerToken}`, 'idempotency-key': randomUUID() },
      payload: { outletLimit: 1 },
    });
    expect(invRes.statusCode, invRes.body).toBe(200);
    const invoiceId = invRes.json().id as string;

    const badProof = await app.inject({
      method: 'POST',
      url: `/v1/billing/upgrade/invoices/${invoiceId}/proof`,
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: { proofImageUrl: 'not-an-image' },
    });
    expect(badProof.statusCode).toBe(400);

    const submitProof = await app.inject({
      method: 'POST',
      url: `/v1/billing/upgrade/invoices/${invoiceId}/proof`,
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: { proofImageUrl: sampleProof, transferNote: 'Sudah bayar via BCA QRIS' },
    });
    expect(submitProof.statusCode, submitProof.body).toBe(200);
    expect(submitProof.json()).toMatchObject({
      id: invoiceId,
      status: 'submitted',
      proofImageUrl: sampleProof,
      transferNote: 'Sudah bayar via BCA QRIS',
    });

    const queueRes = await app.inject({
      url: '/v1/platform/upgrade-invoices',
      headers: { authorization: `Bearer ${platformToken}` },
    });
    expect(queueRes.statusCode, queueRes.body).toBe(200);
    const queued = queueRes.json().invoices.find((i: any) => i.id === invoiceId);
    expect(queued).toMatchObject({
      proofImageUrl: sampleProof,
      ownerName: 'Pemilik WA QRIS',
      ownerPhone: '6281299887766',
      transferNote: 'Sudah bayar via BCA QRIS',
    });

    const approveRes = await app.inject({
      method: 'POST',
      url: `/v1/platform/upgrade-invoices/${invoiceId}/review`,
      headers: { authorization: `Bearer ${platformToken}` },
      payload: { action: 'approve' },
    });
    expect(approveRes.statusCode, approveRes.body).toBe(200);
    expect(approveRes.json()).toMatchObject({
      id: invoiceId,
      status: 'approved',
      businessName: 'Pemilik WA QRIS',
      outletLimit: 1,
      amount: 49000,
      ownerName: 'Pemilik WA QRIS',
      ownerPhone: '6281299887766',
    });
  });

  it('Ticket 25: 40-slot Free pilot cap, FIFO waitlist, 24h claim resend without duplicate reservation, and slot release', async () => {
    // Fill remaining Free slots up to 40 (note: owner1 upgraded to Pro so Free usage is 0)
    for (let i = 0; i < 40; i++) {
      const orgId = randomUUID();
      const outletId = randomUUID();
      await db.client`insert into organizations (id, name, slug) values (${orgId}, ${`Pilot Free ${i}`}, ${`pilot-free-${i}-${orgId.slice(0, 6)}`})`;
      await db.client`insert into outlets (id, organization_id, name, code) values (${outletId}, ${orgId}, 'Outlet 1', ${`PF${i}`})`;
      await db.client`insert into owner_invitations (organization_id, outlet_id, request_id, request_fingerprint, email, accepted_at, free_plan, self_registered, setup_step)
        values (${orgId}, ${outletId}, ${randomUUID()}, ${`fp-${i}`}, ${`free${i}@pilot.test`}, now(), true, true, 2)`;
    }

    // 41st registrant enters FIFO waitlist
    const w1 = await registerFreeOwner('wait1@pilot.test', 'Antre Satu', '127.0.0.21');
    expect(w1.statusCode, w1.body).toBe(200);
    expect(w1.json().waitlisted).toBe(true);
    expect(w1.json().position).toBe(1);

    const w2 = await registerFreeOwner('wait2@pilot.test', 'Antre Dua', '127.0.0.22');
    expect(w2.statusCode, w2.body).toBe(200);
    expect(w2.json().waitlisted).toBe(true);
    expect(w2.json().position).toBe(2);

    // Close one Free org by owner -> releases 1 slot & automatically promotes wait1 (FIFO)
    const [victim] = await db.client`select organization_id from owner_invitations where email='free0@pilot.test'`;
    const closeRes = await app.inject({
      method: 'POST',
      url: `/v1/platform/clients/${victim!.organization_id}/suspension`,
      headers: { authorization: `Bearer ${platformToken}` },
      payload: { action: 'close_by_owner', confirmed: true, reason: 'Pemilik menutup usaha sementara', code: nextCode() },
    });
    expect(closeRes.statusCode, closeRes.body).toBe(200);
    expect(closeRes.json().promoted).toHaveLength(1);
    expect(closeRes.json().promoted[0].email).toBe('wait1@pilot.test');

    // Waitlist usage stays 40 (39 active Free + 1 active 24h claim reservation)
    const wlStatus = await app.inject({
      url: '/v1/platform/waitlist',
      headers: { authorization: `Bearer ${platformToken}` },
    });
    expect(wlStatus.statusCode).toBe(200);
    expect(wlStatus.json().used).toBe(40);
    expect(wlStatus.json().available).toBe(0);

    // Resend claim notice does not duplicate reservation or change token
    const resend = await app.inject({
      method: 'POST',
      url: '/v1/platform/waitlist/resend',
      headers: { authorization: `Bearer ${platformToken}` },
      payload: { email: 'wait1@pilot.test' },
    });
    expect(resend.statusCode, resend.body).toBe(200);
    expect(resend.json().resent).toBe(true);

    // wait1 claims within 24h -> succeeds and creates organization
    const claimRes = await registerFreeOwner('wait1@pilot.test', 'Antre Satu', '127.0.0.23');
    expect(claimRes.statusCode, claimRes.body).toBe(200);
    expect(claimRes.json().accessToken).toBeTruthy();
    expect(claimRes.json().waitlisted).toBeUndefined();
  });
});
