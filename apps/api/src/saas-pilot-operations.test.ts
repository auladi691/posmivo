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

  async function registerFreeOwner(email: string, displayName: string, remoteAddress = '127.0.0.10', phone?: string) {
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
      payload: { email, purpose: 'register', code, displayName, password, phone },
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

    // Two concurrent reviews must commit one payment, period, and audit event.
    const approval = () => app.inject({
      method: 'POST',
      url: `/v1/platform/upgrade-invoices/${inv2.json().id}/review`,
      headers: { authorization: `Bearer ${platformToken}` },
      payload: { action: 'approve', reviewNote: 'Mutasi BCA cocok' },
    });
    const [approve1, concurrent] = await Promise.all([approval(), approval()]);
    expect(approve1.statusCode, approve1.body).toBe(200);
    expect(concurrent.statusCode, concurrent.body).toBe(200);
    const seq = approve1.json().payment.sequence as number;
    expect(concurrent.json().payment).toEqual(approve1.json().payment);
    const [payments] = await db.client`select count(*)::int as count from subscription_payments where organization_id=${orgId}`;
    const [audit] = await db.client`select count(*)::int as count from audit_logs where organization_id=${orgId} and entity_id=${inv2.json().id} and action='platform.upgrade_approved'`;
    expect(payments?.count).toBe(1);
    expect(audit?.count).toBe(1);

    const renewalPreview = await app.inject({
      method: 'POST', url: '/v1/platform/promotions/preview',
      headers: { authorization: `Bearer ${platformToken}` },
      payload: { organizationId: orgId, outletLimit: 2, benefit: { type: 'days', value: 7 } },
    });
    expect(renewalPreview.statusCode, renewalPreview.body).toBe(200);
    expect(renewalPreview.json()).toMatchObject({ usage: 'renewal', extensionDays: 7, simulation: true });

    const approve2 = await app.inject({
      method: 'POST',
      url: `/v1/platform/upgrade-invoices/${inv2.json().id}/review`,
      headers: { authorization: `Bearer ${platformToken}` },
      payload: { action: 'approve' },
    });
    expect(approve2.statusCode, approve2.body).toBe(200);
    expect(approve2.json().payment.sequence).toBe(seq);
    const opposingDecision = await app.inject({
      method: 'POST',
      url: `/v1/platform/upgrade-invoices/${inv2.json().id}/review`,
      headers: { authorization: `Bearer ${platformToken}` },
      payload: { action: 'reject', reviewNote: 'Keputusan lama dari tab kedua' },
    });
    expect(opposingDecision.statusCode).toBe(409);
    const day = 86_400_000;
    const from = new Date(Date.now() - day).toISOString().slice(0, 10);
    const until = new Date(Date.now() + 2 * day).toISOString().slice(0, 10);
    const cohort = await app.inject({
      url: `/v1/platform/analytics/activation?from=${from}&until=${until}`,
      headers: { authorization: `Bearer ${platformToken}` },
    });
    expect(cohort.statusCode, cohort.body).toBe(200);
    expect(cohort.json()).toMatchObject({ timezone: 'Asia/Jakarta', registered: 1, outlet: 1, product: 1, upgradedPro: 1 });
    const [period] = await db.client`select active_until =
      ((paid_at at time zone 'Asia/Jakarta') + interval '1 month') at time zone 'Asia/Jakarta' as valid
      from subscription_payments where sequence=${seq}`;
    expect(period?.valid).toBe(true);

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
        amount: 97000,
        activeUntil: new Date(Date.now() + 35 * 86_400_000).toISOString(),
        reduceConfirmed: false,
      },
    });
    expect(corrOk.statusCode, corrOk.body).toBe(200);
    expect(corrOk.json().correctionOfSequence).toBe(seq);

    const revenueUrl = `/v1/platform/analytics/revenue?from=${from}&until=${until}`;
    expect((await app.inject({ url: revenueUrl })).statusCode).toBe(403);
    const revenue = await app.inject({ url: revenueUrl, headers: { authorization: `Bearer ${platformToken}` } });
    expect(revenue.statusCode, revenue.body).toBe(200);
    expect(revenue.json()).toMatchObject({ timezone: 'Asia/Jakarta', receipts: {
      count: 1, originalAmount: '98000', correctedAmount: '97000', correctedCount: 1,
    } });
    const secondCorrection = await app.inject({
      method: 'POST',
      url: `/v1/platform/clients/${orgId}/payments/${corrOk.json().sequence}/correct`,
      headers: { authorization: `Bearer ${platformToken}`, 'idempotency-key': randomUUID() },
      payload: {
        confirmed: true, reason: 'Rekonsiliasi akhir nilai pembayaran', code: nextCode(),
        package: 'pro', outletLimit: 2, amount: 96000, activeUntil: corrOk.json().activeUntil,
      },
    });
    expect(secondCorrection.statusCode, secondCorrection.body).toBe(200);
    const afterCorrections = await app.inject({ url: revenueUrl, headers: { authorization: `Bearer ${platformToken}` } });
    expect(afterCorrections.json().receipts).toEqual({ count: 1, originalAmount: '98000', correctedAmount: '96000', correctedCount: 1 });
    const trace = await app.inject({ url: `${revenueUrl}&includeSources=true`, headers: { authorization: `Bearer ${platformToken}` } });
    expect(trace.statusCode, trace.body).toBe(200);
    expect(trace.json().sources).toEqual([{
      organizationId: orgId, paymentSequence: String(seq), originalAmount: '98000',
      effectiveSequence: String(secondCorrection.json().sequence), correctedAmount: '96000',
    }]);
    expect(trace.json().recurring).toMatchObject({ mrr: null, arr: null, missingContracts: 1 });
    const contractsUrl = `/v1/platform/clients/${orgId}/subscription-contracts`;
    const terms = {
      reference: 'UJI-017', startsOn: from, endsOn: until, billingIntervalMonths: 12,
      recurringAmount: 588_001, oneTimeAmount: 200_000, code: nextCode(), reason: 'Rekam kontrak sintetis',
    };
    const recorded = await app.inject({ method: 'POST', url: contractsUrl, headers: { authorization: `Bearer ${platformToken}` }, payload: terms });
    expect(recorded.statusCode, recorded.body).toBe(201);
    const overlap = await app.inject({ method: 'POST', url: contractsUrl, headers: { authorization: `Bearer ${platformToken}` }, payload: { ...terms, reference: 'UJI-018', code: nextCode() } });
    expect(overlap.statusCode, overlap.body).toBe(409);
    const contractual = await app.inject({ url: revenueUrl, headers: { authorization: `Bearer ${platformToken}` } });
    expect(contractual.json().recurring).toMatchObject({ contractCount: 1, missingContracts: 0, mrr: '49000.08', arr: '588001.00' });
    expect((await app.inject({ url: revenueUrl, headers: { authorization: `Bearer ${ownerToken}` } })).statusCode).toBe(403);
    expect((await app.inject({ url: `/v1/platform/analytics/revenue?from=${until}&until=${from}`, headers: { authorization: `Bearer ${platformToken}` } })).statusCode).toBe(400);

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

    // Kasir mendapat notifikasi self-order baru; pelanggan bisa melacak status dengan kode pesanan.
    const ownerAuth = { authorization: `Bearer ${freshToken}` };
    const soId = soCreate.json().id as string;
    const soCode = soCreate.json().orderCode as string;
    const notesBefore = (await app.inject({ url: '/v1/notifications', headers: ownerAuth })).json();
    expect(notesBefore.notifications.some((n: { kind: string; message: string }) => n.kind === 'self_order_new' && n.message.includes(soCode))).toBe(true);
    const statusPending = await app.inject({ url: `/v1/public/self-orders/${soId}?code=${soCode}` });
    expect(statusPending.statusCode, statusPending.body).toBe(200);
    expect(statusPending.json()).toMatchObject({ orderCode: soCode, status: 'pending_confirmation', statusLabel: 'Menunggu konfirmasi' });
    expect((await app.inject({ url: `/v1/public/self-orders/${soId}?code=SO-SALAH000` })).statusCode).toBe(404);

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
    const statusDone = (await app.inject({ url: `/v1/public/self-orders/${soId}?code=${soCode}` })).json();
    expect(statusDone).toMatchObject({ status: 'confirmed', statusLabel: 'Diterima kasir' });
    const notesAfter = (await app.inject({ url: '/v1/notifications', headers: ownerAuth })).json();
    expect(notesAfter.notifications.some((n: { kind: string; message: string }) => n.kind === 'self_order_new' && n.message.includes(soCode))).toBe(false);

    // QR meja: nomor meja dibatasi jumlah meja outlet; menu publik memberi tahu jumlah meja.
    const pubMenuAfter = (await app.inject({ url: `/v1/public/outlets/${outletId}/menu` })).json();
    expect(pubMenuAfter.outlet).toMatchObject({ usesTables: true, tableCount: 50 });
    expect(pubMenuAfter.outlet).not.toHaveProperty('selfOrderWhatsapp');
    const badTable = await app.inject({ ...submitOrder, headers: { 'idempotency-key': randomUUID() }, payload: { ...submitOrder.payload, tableNumber: 51 } });
    expect(badTable.statusCode, badTable.body).toBe(400);
    expect((await app.inject({ ...submitOrder, headers: { 'idempotency-key': randomUUID() }, payload: { ...submitOrder.payload, channel: 'whatsapp' } })).statusCode).toBe(400);

    // Bayar nanti: kasir mengonfirmasi di meja, pesanan masuk tagihan aktif meja; pesanan kedua dari meja yang sama ditambahkan ke tagihan itu.
    const later = async (customerName: string, payload: Record<string, unknown> = {}) => {
      const so = await app.inject({ ...submitOrder, headers: { 'idempotency-key': randomUUID() }, payload: { ...submitOrder.payload, tableNumber: 7, customerName, ...payload } });
      expect(so.statusCode, so.body).toBe(200);
      return { so: so.json(), confirm: await app.inject({ method: 'POST', url: `/v1/self-orders/${so.json().id}/confirm`,
        headers: { ...ownerAuth, 'idempotency-key': randomUUID() }, payload: { deviceId, mode: 'pay_later' } }) };
    };
    const firstLater = await later('Tamu Meja 7');
    expect(firstLater.confirm.statusCode, firstLater.confirm.body).toBe(200);
    const secondLater = await later('Tamu Meja 7 tambah');
    expect(secondLater.confirm.statusCode, secondLater.confirm.body).toBe(200);
    expect(secondLater.confirm.json().orderId).toBe(firstLater.confirm.json().orderId);
    const openBills = (await app.inject({ url: '/v1/table-orders', headers: ownerAuth })).json().orders;
    const bill = openBills.find((o: { id: string }) => o.id === firstLater.confirm.json().orderId);
    expect(bill).toMatchObject({ table_number: '7', status: 'open', order_type: 'dine_in', customer_name: 'Tamu Meja 7' });
    expect(Number(bill.grand_total)).toBe(88000);
    expect((await app.inject({ url: `/v1/public/self-orders/${firstLater.so.id}?code=${firstLater.so.orderCode}` })).json()).toMatchObject({ status: 'confirmed' });
    const takeawayLater = await later('Bungkus', { orderType: 'takeaway', tableNumber: undefined });
    expect(takeawayLater.confirm.statusCode).toBe(400);
    await app.inject({ method: 'POST', url: `/v1/self-orders/${takeawayLater.so.id}/reject`, headers: { ...ownerAuth, 'idempotency-key': randomUUID() }, payload: { reason: 'Uji bungkus' } });
    const cancelBill = await app.inject({ method: 'POST', url: `/v1/table-orders/${bill.id}/cancel`, headers: { ...ownerAuth, 'idempotency-key': randomUUID() }, payload: { reason: 'Uji bayar nanti selesai' } });
    expect(cancelBill.statusCode, cancelBill.body).toBe(200);

    // Menu publik hanya berisi menu yang bisa dijual kasir (Pro: punya resep / varian Hot-Ice / stok barang jadi).
    const [noRecipe] = await db.client`insert into products (organization_id,name,sku,price) values (${orgId},'Menu Tanpa Resep','NR-1',15000) returning id`;
    const [iced] = await db.client`insert into products (organization_id,name,sku,price) values (${orgId},'Kopi Hot Ice','HI-1',20000) returning id`;
    const temps = await app.inject({ method: 'PUT', url: `/v1/products/${iced!.id}/temperatures`, headers: { ...ownerAuth, 'idempotency-key': randomUUID() },
      payload: { enabled: true, variants: { hot: { price: 20000, items: [{ ingredientId: ingredient.json().id, quantity: 5 }] }, ice: { price: 23000, items: [{ ingredientId: ingredient.json().id, quantity: 5 }] } } } });
    expect(temps.statusCode, temps.body).toBe(200);
    const menuNow = (await app.inject({ url: `/v1/public/outlets/${outletId}/menu` })).json().products;
    expect(menuNow.some((p: { id: string }) => p.id === noRecipe!.id)).toBe(false);
    const icedMenu = menuNow.find((p: { id: string }) => p.id === iced!.id);
    expect(icedMenu.temperatures).toEqual({ hot: 20000, ice: 23000 });
    expect(JSON.stringify(icedMenu)).not.toContain('ingredientId');
    const takeaway = (items: unknown[]) => app.inject({ ...submitOrder, headers: { 'idempotency-key': randomUUID() }, payload: { customerName: 'Uji Menu', orderType: 'takeaway', items } });
    expect((await takeaway([{ productId: noRecipe!.id, quantity: 1 }])).statusCode).toBe(400);
    expect((await takeaway([{ productId: iced!.id, quantity: 1 }])).statusCode).toBe(400);
    expect((await takeaway([{ productId, quantity: 1, temperature: 'ice' }])).statusCode).toBe(400);
    const icedOrder = await takeaway([{ productId: iced!.id, quantity: 2, temperature: 'ice' }]);
    expect(icedOrder.statusCode, icedOrder.body).toBe(200);
    expect(icedOrder.json().subtotal).toBe(46000);
    const icedPaid = await app.inject({ method: 'POST', url: `/v1/self-orders/${icedOrder.json().id}/confirm`, headers: { ...ownerAuth, 'idempotency-key': randomUUID() }, payload: { deviceId, method: 'cash', paidAmount: 50000 } });
    expect(icedPaid.statusCode, icedPaid.body).toBe(200);
    expect(icedPaid.json().total).toBe(46000);

    // Menu habis terbaca sama di Kasir dan menu publik; pesanan mandiri berisi menu habis ditolak.
    const scarce = await app.inject({ method: 'POST', url: '/v1/ingredients', headers: { ...ownerAuth, 'idempotency-key': randomUUID() },
      payload: { name: 'Bahan Langka', baseUnit: 'g', unitCost: 10, initialQuantity: 3 } });
    expect(scarce.statusCode, scarce.body).toBe(200);
    const [rare] = await db.client`insert into products (organization_id,name,sku,price) values (${orgId},'Menu Langka','RL-1',12000) returning id`;
    expect((await app.inject({ method: 'PUT', url: `/v1/products/${rare!.id}/recipe`, headers: { ...ownerAuth, 'idempotency-key': randomUUID() },
      payload: { items: [{ ingredientId: scarce.json().id, quantity: 5 }] } })).statusCode).toBe(200);
    const publicRare = (await app.inject({ url: `/v1/public/outlets/${outletId}/menu` })).json().products.find((p: { id: string }) => p.id === rare!.id);
    expect(publicRare).toMatchObject({ soldOut: true });
    expect(icedMenu).toMatchObject({ soldOut: false });
    const kasirRare = (await app.inject({ url: '/v1/catalog?sellable=true', headers: ownerAuth })).json().products.find((p: { id: string }) => p.id === rare!.id);
    expect(kasirRare).toMatchObject({ sold_out: true });
    const rareOrder = await takeaway([{ productId: rare!.id, quantity: 1 }]);
    expect(rareOrder.statusCode).toBe(400);
    expect(rareOrder.json().message).toContain('habis');

    // Pengaturan self-order: sakelar terima pesanan.
    const currentSettings = (await app.inject({ url: '/v1/settings', headers: ownerAuth })).json().settings;
    const putSettings = (extra: Record<string, unknown>) => app.inject({ method: 'PUT', url: '/v1/settings',
      headers: { ...ownerAuth, 'idempotency-key': randomUUID() }, payload: { ...currentSettings, qrisImageUrl: currentSettings.qrisImageUrl || 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', ...extra } });
    expect((await putSettings({ selfOrderEnabled: false })).statusCode).toBe(200);
    expect((await app.inject({ url: `/v1/public/outlets/${outletId}/menu` })).json().outlet).toMatchObject({ selfOrderEnabled: false });
    expect((await app.inject({ ...submitOrder, headers: { 'idempotency-key': randomUUID() } })).statusCode).toBe(404);
    expect((await putSettings({ selfOrderEnabled: true })).statusCode).toBe(200);
    const orderId = soConfirm.json().orderId;
    expect(await db.client`select cost_total::int as cost from orders where id=${orderId}`).toEqual([{ cost: 1000 }]);
    expect(await db.client`select quantity::int as grams from inventory_movements where reference_id=${orderId} and ingredient_id=${ingredient.json().id}`).toEqual([{ grams: -20 }]);
    expect(await db.client`select amount::int as amount from payments where order_id=${orderId}`).toEqual([{ amount: 44000 }]);

    // Shift cash reconciliation check (opening 100k + paid cash orders: 44k settleOld + 22k replayOk + 22k sale1 + 44k selfOrder + 46k self-order Ice = 278k, minus 10k cash_out = 268k)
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
      payload: { closingCash: 266000, note: 'Selisih receh -2000' },
    });
    expect(closeShift.statusCode, closeShift.body).toBe(200);
    expect(Number(closeShift.json().expected_cash)).toBe(268000);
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
  }, 20_000);

  it('simulates a Pro voucher without creating invoices or payments', async () => {
    const url = '/v1/platform/promotions/preview';
    const payload = { outletLimit: 2, benefit: { type: 'percent', value: 10 } };
    const headers = { authorization: `Bearer ${platformToken}` };
    expect((await app.inject({ method: 'POST', url, payload })).statusCode).toBe(403);
    const result = await app.inject({ method: 'POST', url, payload, headers });
    expect(result.statusCode, result.body).toBe(200);
    expect(result.json()).toMatchObject({ subtotal: 98_000, discount: 9_800, payable: 88_200, extensionDays: 0, simulation: true });
    const [before] = await db.client`select (select count(*)::int from upgrade_invoices) as invoices, (select count(*)::int from subscription_payments) as payments`;
    const [amount, days] = await Promise.all([
      app.inject({ method: 'POST', url, headers, payload: { ...payload, benefit: { type: 'amount', value: 100_000 } } }),
      app.inject({ method: 'POST', url, headers, payload: { ...payload, benefit: { type: 'days', value: 7 } } }),
    ]);
    expect(amount.json()).toMatchObject({ discount: 98_000, payable: 0 });
    expect(days.json()).toMatchObject({ discount: 0, payable: 98_000, extensionDays: 7 });
    const [after] = await db.client`select (select count(*)::int from upgrade_invoices) as invoices, (select count(*)::int from subscription_payments) as payments`;
    expect(after).toEqual(before);
    const invalid = await app.inject({ method: 'POST', url, headers, payload: { ...payload, benefit: { type: 'percent', value: 101 } } });
    expect(invalid.statusCode).toBe(400);
    const missing = await app.inject({ method: 'POST', url, headers, payload: { ...payload, organizationId: randomUUID() } });
    expect(missing.statusCode).toBe(404);
  });

  it('reports live monitoring without claiming that backups or recovery were verified', async () => {
    const url = '/v1/platform/monitoring';
    expect((await app.inject({ url })).statusCode).toBe(403);
    const result = await app.inject({ url, headers: { authorization: `Bearer ${platformToken}` } });
    expect(result.statusCode, result.body).toBe(200);
    expect(result.json()).toMatchObject({
      database: { status: 'available', latencyMs: expect.any(Number) },
      process: { uptimeSeconds: expect.any(Number), residentMemoryBytes: expect.any(Number) },
      backup: { status: 'not_connected' },
      restore: { status: 'not_connected' },
    });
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

    await db.client`insert into upgrade_invoices (organization_id, request_id, package, outlet_limit, amount, status, expires_at, created_at)
      select organization_id, gen_random_uuid(), package, outlet_limit, amount, 'expired', expires_at, created_at
      from upgrade_invoices cross join generate_series(1, 105) where id=${invoiceId}`;
    const [invoice] = await db.client`select organization_id from upgrade_invoices where id=${invoiceId}`;
    const headers = { authorization: `Bearer ${platformToken}` };
    const pages = await Promise.all([1, 2].map(page => app.inject({ headers,
      url: `/v1/platform/upgrade-invoices?status=expired&organizationId=${invoice!.organization_id}&page=${page}&pageSize=100`,
    })));
    expect(pages.map(p => p.json().total)).toEqual([105, 105]);
    expect(pages.map(p => p.json().invoices.length)).toEqual([100, 5]);
    expect(new Set(pages.flatMap(p => p.json().invoices.map((i: { id: string }) => i.id))).size).toBe(105);
    const countOnly = await app.inject({ headers,
      url: `/v1/platform/upgrade-invoices?status=expired&organizationId=${invoice!.organization_id}&pageSize=0`,
    });
    expect(countOnly.statusCode, countOnly.body).toBe(200);
    expect(countOnly.json()).toMatchObject({ total: 105, invoices: [], syncedAt: expect.any(String) });
    const queueRes = await app.inject({
      url: '/v1/platform/upgrade-invoices?status=submitted',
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

    const repeated = await registerFreeOwner('wait1@pilot.test', 'Antre Satu', '127.0.0.21', '081234567891');
    expect(repeated.json()).toEqual({ waitlisted: true, position: 1 });
    expect(await db.client`select id from users where email='wait1@pilot.test'`).toHaveLength(0);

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
    const claimRes = await registerFreeOwner('wait1@pilot.test', 'Antre Satu', '127.0.0.23', '081234567891');
    expect(await db.client`select phone from users where email='wait1@pilot.test'`).toEqual([{ phone: '6281234567891' }]);
    expect(claimRes.statusCode, claimRes.body).toBe(200);
    expect(claimRes.json().accessToken).toBeTruthy();
    expect(claimRes.json().waitlisted).toBeUndefined();
  });
});
