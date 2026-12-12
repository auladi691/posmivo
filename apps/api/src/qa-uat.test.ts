// Functional QA (Nov 2026): independent oracle checks on a throwaway database.
// Expected values are computed here from the documented rules, never read back from the API.
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDatabase } from '@pos/database';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { buildApp } from './factory.js';

const adminUrl = process.env.TEST_DATABASE_URL;
const pw = 'qa-only-pass-2026';

// Oracle: docs/business-rules.md §2 — net = subtotal − discount; service on net; tax on net + service.
export function oracle(subtotal: number, discount: number, svc: number, tax: number) {
  const net = subtotal - discount;
  const service = Math.round((net * svc) / 100);
  const taxTotal = Math.round(((net + service) * tax) / 100);
  return { net, service, taxTotal, grand: net + service + taxTotal };
}

describe.skipIf(!adminUrl)('QA: calculations, roles, shift and cross-module consistency', () => {
  const dbName = `pos_qa_${randomUUID().replaceAll('-', '')}`;
  let admin: ReturnType<typeof createDatabase>;
  let db: ReturnType<typeof createDatabase>;
  let app: Awaited<ReturnType<typeof buildApp>>;
  const tok: Record<string, string> = {};
  let outlet = '', bean = '', espresso = '', latte = '', shot = '', device = '', shift = '';
  const call = (method: string, url: string, body?: unknown, token = tok.owner, key = randomUUID()) =>
    app.inject({
      method: method as 'GET',
      url: `/v1${url}`,
      headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), 'idempotency-key': key },
      payload: body as never,
    });
  const ok = async (method: string, url: string, body?: unknown, token?: string) => {
    const r = await call(method, url, body, token);
    expect(r.statusCode, `${method} ${url}: ${r.body}`).toBe(200);
    return r.json();
  };
  const stock = async () =>
    Number((await ok('GET', '/inventory?view=stock')).ingredients.find((i: { id: string }) => i.id === bean).balance);

  beforeAll(async () => {
    admin = createDatabase(adminUrl!);
    await admin.client`create database ${admin.client(dbName)}`;
    const url = new URL(adminUrl!);
    url.pathname = `/${dbName}`;
    db = createDatabase(url.toString());
    await migrate(db.db, { migrationsFolder: fileURLToPath(new URL('../../../packages/database/drizzle', import.meta.url)) });
    app = await buildApp({
      NODE_ENV: 'test', API_HOST: '127.0.0.1', API_PORT: 4000, DATABASE_URL: url.toString(),
      JWT_SECRET: 'qa-only-0123456789012345678901234567890', WEB_ORIGIN: 'http://localhost:3000',
    });
    const setup = await call('POST', '/auth/setup', {
      businessName: 'QA Kedai', outletName: 'QA Outlet', displayName: 'QA Owner', email: 'owner@qa.test', password: pw,
    }, '');
    expect(setup.statusCode, setup.body).toBe(200);
    tok.owner = setup.json().accessToken;
    outlet = (await ok('GET', '/auth/me')).user.outletId;
    const settings = (await ok('GET', '/settings')).settings;
    await ok('PUT', '/settings', { ...settings, taxPercent: 11, servicePercent: 5, tableCount: 10, allowNegativeStock: false });
    bean = (await ok('POST', '/ingredients', { name: 'Biji', sku: 'QA-BEAN', baseUnit: 'g', unitCost: 100, reorderPoint: 10, initialQuantity: 1000 })).id;
    espresso = (await ok('POST', '/products', { name: 'Espresso QA', sku: 'QA-ESP', price: 18333 })).id;
    latte = (await ok('POST', '/products', { name: 'Latte QA', sku: 'QA-LAT', price: 27500 })).id;
    await ok('PUT', `/products/${espresso}/recipe`, { items: [{ ingredientId: bean, quantity: 18 }] });
    await ok('PUT', `/products/${latte}/recipe`, { items: [{ ingredientId: bean, quantity: 20 }] });
    shot = (await ok('POST', `/products/${espresso}/options`, { name: 'Extra shot', price: 4000, ingredientId: bean, quantity: 9 })).id;
    for (const role of ['manager', 'cashier', 'staff', 'waiter'] as const) {
      await ok('POST', '/team', { displayName: `QA ${role}`, email: `${role}@qa.test`, password: pw, role, outletId: outlet });
      const login = await call('POST', '/auth/login', { email: `${role}@qa.test`, password: pw }, '');
      expect(login.statusCode, login.body).toBe(200);
      tok[role] = login.json().accessToken;
    }
    device = randomUUID();
    await ok('POST', '/devices', { id: device, name: 'QA register', platform: 'web', register: true });
  }, 60000);
  afterAll(async () => {
    await app?.close();
    await db?.close();
    if (admin) {
      await admin.client`drop database if exists ${admin.client(dbName)} with (force)`;
      await admin.close();
    }
  }, 30000);

  it('QA-CALC: quote matches the independent oracle across rounding, modifiers and discounts', async () => {
    const cases = [
      // [items, discount, label]
      [[{ productId: espresso, quantity: 1 }], 0],
      [[{ productId: espresso, quantity: 3 }], 0], // 54,999 — odd rounding
      [[{ productId: espresso, quantity: 2, optionIds: [shot] }, { productId: latte, quantity: 1 }], 0],
      [[{ productId: latte, quantity: 999 }], 0], // max quantity
      [[{ productId: latte, quantity: 2 }], 7777],
      [[{ productId: latte, quantity: 1 }], 27500], // discount == subtotal
    ] as const;
    for (const [items, discount] of cases) {
      const subtotal = items.reduce(
        (s, i) => s + i.quantity * ((i.productId === espresso ? 18333 : 27500) + ('optionIds' in i ? 4000 : 0)),
        0,
      );
      const exp = oracle(subtotal, discount, 5, 11);
      const q = await ok('POST', '/sales/quote', {
        items, discount, ...(discount ? { discountType: 'fixed', discountValue: discount, discountLabel: 'QA' } : {}),
      });
      expect({ subtotal: q.subtotal, discount: q.discountTotal, service: q.serviceTotal, tax: q.taxTotal, grand: q.grandTotal })
        .toEqual({ subtotal, discount, service: exp.service, tax: exp.taxTotal, grand: exp.grand });
    }
  });

  it('QA-CALC-NEG: rejects invalid quantities and over-subtotal discounts', async () => {
    for (const quantity of [0, -1, 1.5, 1000])
      expect((await call('POST', '/sales/quote', { items: [{ productId: espresso, quantity }] })).statusCode).toBe(400);
    expect((await call('POST', '/sales/quote', { items: [] })).statusCode).toBe(400);
    const over = await call('POST', '/sales/quote', { items: [{ productId: latte, quantity: 1 }], discount: 27501 });
    expect(over.statusCode).toBe(400);
    expect((await call('POST', '/sales/quote', { items: [{ productId: espresso, quantity: 1, optionIds: [shot, shot] }] })).statusCode).toBe(400);
    expect((await call('POST', '/sales/quote', { items: [{ productId: randomUUID(), quantity: 1 }] })).statusCode).toBe(409);
  });

  it('QA-ROLE: server enforces the documented role-permission matrix', async () => {
    // [method, path, body, roles that must be allowed (not 403)]
    const matrix: [string, string, unknown, string[]][] = [
      ['GET', '/settings', undefined, ['owner']],
      ['GET', '/team', undefined, ['owner']],
      ['GET', '/audit', undefined, ['owner']],
      ['GET', '/reports?from=2026-11-01&to=2026-11-30', undefined, ['owner', 'manager']],
      ['GET', '/dashboard', undefined, ['owner', 'manager']],
      ['POST', '/categories', { name: `QA cat ${randomUUID().slice(0, 6)}` }, ['owner', 'manager']],
      ['GET', '/inventory?view=stock', undefined, ['owner', 'manager', 'cashier', 'staff', 'waiter']],
      ['GET', '/shifts', undefined, ['owner', 'manager', 'cashier']],
      ['GET', '/table-orders', undefined, ['owner', 'manager', 'cashier', 'waiter']],
      ['POST', '/sales/quote', { items: [{ productId: espresso, quantity: 1 }] }, ['owner', 'manager', 'cashier', 'waiter']],
      ['GET', '/devices', undefined, ['owner']],
    ];
    const denied: string[] = [];
    for (const [method, path, body, allowed] of matrix)
      for (const role of ['owner', 'manager', 'cashier', 'staff', 'waiter']) {
        const r = await call(method, path, body, tok[role]);
        const isAllowed = r.statusCode !== 403;
        if (isAllowed !== allowed.includes(role)) denied.push(`${role} ${method} ${path} -> ${r.statusCode}`);
      }
    expect(denied).toEqual([]);
    expect((await call('GET', '/reports?from=2026-11-01&to=2026-11-30', undefined, '')).statusCode).toBe(401);
    expect((await call('GET', '/dashboard', undefined, 'not-a-token')).statusCode).toBe(401);
    // A manager cannot mint an owner.
    expect((await call('POST', '/team', { displayName: 'X', email: 'x@qa.test', password: pw, role: 'owner', outletId: null }, tok.manager)).statusCode).toBe(403);
  });

  it('QA-E2E: shift, cash/mixed/table sales, refund and reconciliation agree across modules', async () => {
    expect((await call('POST', '/sales', {
      items: [{ productId: espresso, quantity: 1 }], transactionId: randomUUID(), deviceId: device,
      createdAt: new Date().toISOString(), method: 'cash', tendered: 50000, expectedTotal: oracle(18333, 0, 5, 11).grand,
    }, tok.cashier)).statusCode).toBe(409); // no shift yet
    shift = (await ok('POST', '/shifts', { openingCash: 200000 }, tok.cashier)).id;
    expect((await call('POST', '/shifts', { openingCash: 1 }, tok.cashier)).statusCode).toBe(409);
    await ok('POST', `/shifts/${shift}/cash`, { amount: 50000, reason: 'Tambah kembalian' }, tok.cashier);
    await ok('POST', `/shifts/${shift}/cash`, { amount: -20000, reason: 'Beli es batu' }, tok.cashier);
    const before = await stock();

    // Sale A: cash, 2× espresso + extra shot → exact change checked.
    const a = oracle(2 * (18333 + 4000), 0, 5, 11);
    const saleA = randomUUID();
    const bodyA = {
      items: [{ productId: espresso, quantity: 2, optionIds: [shot] }], transactionId: saleA, deviceId: device,
      createdAt: new Date().toISOString(), method: 'cash', tendered: 100000, expectedTotal: a.grand,
    };
    const key = randomUUID();
    const [r1, r2] = await Promise.all([call('POST', '/sales', bodyA, tok.cashier, key), call('POST', '/sales', bodyA, tok.cashier, key)]);
    expect([r1.statusCode, r2.statusCode]).toEqual([200, 200]);
    expect(r1.json().change).toBe(100000 - a.grand);
    expect(r2.json()).toEqual(r1.json());
    // Stale expected total is refused without writing.
    expect((await call('POST', '/sales', { ...bodyA, transactionId: randomUUID(), expectedTotal: a.grand + 1 }, tok.cashier)).statusCode).toBe(409);

    // Sale B: mixed cash + EDC on latte.
    const settings = (await ok('GET', '/settings')).settings;
    const edc = randomUUID();
    await ok('PUT', '/settings', { ...settings, paymentAccounts: [{ id: edc, label: 'EDC QA', method: 'edc' }] });
    const b = oracle(27500, 0, 5, 11);
    const saleB = randomUUID();
    await ok('POST', '/sales', {
      items: [{ productId: latte, quantity: 1 }], transactionId: saleB, deviceId: device, createdAt: new Date().toISOString(),
      method: 'mixed', tendered: 0, expectedTotal: b.grand,
      payments: [
        { method: 'cash', amount: 10000, tendered: 20000 },
        { method: 'edc', amount: b.grand - 10000, tendered: b.grand - 10000, accountId: edc, confirmed: true, reference: 'QA-REF' },
      ],
    }, tok.cashier);

    // Sale C: dine-in table bill. Server accepts any non-empty label (e.g. 'A-7'); the documented
    // 1..tableCount range is only enforced by the web picker. QA-AMB-01, awaiting owner decision.
    const tableBody = { items: [{ productId: latte, quantity: 2 }], deviceId: device, orderType: 'dine_in', guestCount: 2 };
    const c = oracle(55000, 0, 5, 11);
    const bill = await ok('POST', '/table-orders', { ...tableBody, tableNumber: '4' }, tok.waiter);
    expect(Number(bill.grand_total)).toBe(c.grand);
    expect(await stock()).toBeCloseTo(before - 2 * (18 + 9) - 20, 6); // open bill does not consume yet
    expect((await call('POST', `/table-orders/${bill.id}/pay`, { deviceId: device, method: 'cash', tendered: c.grand, expectedTotal: c.grand }, tok.waiter)).statusCode).toBe(403);
    const half = Math.floor(c.grand / 2);
    await ok('POST', `/table-orders/${bill.id}/pay`, { deviceId: device, method: 'cash', tendered: half, expectedTotal: c.grand, splitMode: 'amount', splitAmount: half }, tok.cashier);
    expect((await call('POST', `/shifts/${shift}/close`, { closingCash: 0 }, tok.cashier)).statusCode).toBe(409); // partial bill pending
    await ok('POST', `/table-orders/${bill.id}/pay`, { deviceId: device, method: 'cash', tendered: c.grand - half, expectedTotal: c.grand, splitMode: 'full' }, tok.cashier);
    expect(await stock()).toBeCloseTo(before - 2 * (18 + 9) - 20 - 40, 6);

    // Refund A with restock: waiter denied, cashier needs a reason, then allowed exactly once.
    const reverse = { type: 'refund', reason: 'Salah pesanan QA', restock: true };
    expect((await call('POST', `/sales/${saleA}/reverse`, reverse, tok.waiter)).statusCode).toBe(403);
    expect((await call('POST', `/sales/${saleA}/reverse`, { ...reverse, reason: ' ' }, tok.cashier)).statusCode).toBe(400);
    await ok('POST', `/sales/${saleA}/reverse`, reverse, tok.cashier);
    expect((await call('POST', `/sales/${saleA}/reverse`, reverse, tok.manager)).statusCode).toBe(409);
    expect(await stock()).toBeCloseTo(before - 20 - 40, 6);

    // Shift oracle: cash in drawer = opening + cash portions of paid orders + movements.
    const cashIn = 10000 + c.grand; // sale B cash part + table bill (A refunded)
    const expectedCash = 200000 + cashIn + 30000;
    const detail = await ok('GET', `/shifts/${shift}`, undefined, tok.cashier);
    expect(detail.summary.expectedCash).toBe(expectedCash);
    expect(detail.summary.paidOrders).toBe(2);
    expect(detail.summary.refundedOrders).toBe(1);
    expect(detail.summary.refundedTotal).toBe(a.grand);

    // Reports and dashboard agree with the same source records.
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
    const rep = await ok('GET', `/reports?from=${today}&to=${today}`);
    expect(rep.totals.orders).toBe(2);
    expect(rep.totals.revenue).toBe(b.grand + c.grand);
    expect(rep.totals.tax).toBe(b.taxTotal + c.taxTotal);
    expect(rep.totals.service).toBe(b.service + c.service);
    expect(rep.totals.reversed).toBe(a.grand);
    const cashRow = rep.payments.find((p: { method: string }) => p.method === 'cash');
    const edcRow = rep.payments.find((p: { method: string }) => p.method === 'edc');
    expect(cashRow.total).toBe(10000 + c.grand);
    expect(cashRow.refundedTotal).toBe(a.grand);
    expect(edcRow.total).toBe(b.grand - 10000);
    const dash = await ok('GET', '/dashboard');
    expect(Number(dash.sales.revenue)).toBe(rep.totals.revenue);
    expect(Number(dash.sales.orders)).toBe(2);
    expect(Number(dash.reversals.total)).toBe(a.grand);

    // Persisted rows: one payment per tender, no orphans, audit trail present.
    const [counts] = await db.client`select
      (select count(*)::int from payments where order_id=${saleA}) as a_payments,
      (select count(*)::int from payments where order_id=${saleB}) as b_payments,
      (select count(*)::int from orders where id=${saleA}) as a_orders,
      (select count(*)::int from payments p left join orders o on o.id=p.order_id where o.id is null) as orphans,
      (select count(*)::int from audit_logs where entity_id=${saleA} and action='sale.refund') as refund_audit`;
    expect(counts).toEqual({ a_payments: 1, b_payments: 2, a_orders: 1, orphans: 0, refund_audit: 1 });

    const closed = await ok('POST', `/shifts/${shift}/close`, { closingCash: expectedCash - 500, note: 'QA' }, tok.cashier);
    expect(Number(closed.expected_cash)).toBe(expectedCash);
    expect((await ok('GET', `/shifts/${shift}`, undefined, tok.cashier)).summary.variance).toBe(-500);
    expect((await call('POST', `/shifts/${shift}/close`, { closingCash: 1 }, tok.cashier)).statusCode).toBe(404);
    expect((await call('POST', `/sales/${saleB}/reverse`, reverse, tok.manager)).statusCode).toBe(409); // closed shift
  });

  it('QA-TAKEAWAY-APPEND: adds menus to an open takeaway bill without a table', async () => {
    const shiftId = (await ok('POST', '/shifts', { openingCash: 100000 }, tok.cashier)).id;
    const first = await ok('POST', '/table-orders', {
      items: [{ productId: latte, quantity: 1 }], deviceId: device, orderType: 'takeaway', customerName: 'Budi',
    }, tok.cashier);
    const [before] = await db.client`select created_at from orders where id=${first.id}`;
    const added = await ok('POST', '/table-orders', {
      items: [{ productId: espresso, quantity: 2 }], deviceId: device, orderType: 'takeaway', orderId: first.id,
    }, tok.cashier);
    expect(added.id).toBe(first.id);
    expect(added.order_number).toBe(first.order_number);
    const exp = oracle(27500 + 2 * 18333, 0, 5, 11);
    expect(Number(added.grand_total)).toBe(exp.grand);
    expect(added.customer_name).toBe('Budi');
    const [after] = await db.client`select created_at,(select count(*)::int from order_items where order_id=${first.id}) as lines from orders where id=${first.id}`;
    expect(after!.created_at).toEqual(before!.created_at);
    expect(after!.lines).toBe(2);
    // Without orderId a takeaway still opens a separate bill (unchanged behaviour).
    const other = await ok('POST', '/table-orders', {
      items: [{ productId: latte, quantity: 1 }], deviceId: device, orderType: 'takeaway',
    }, tok.cashier);
    expect(other.id).not.toBe(first.id);
    // Wrong order type or unknown/closed bill is refused without writing.
    expect((await call('POST', '/table-orders', { items: [{ productId: latte, quantity: 1 }], deviceId: device, orderType: 'dine_in', tableNumber: '2', orderId: first.id }, tok.cashier)).statusCode).toBe(409);
    expect((await call('POST', '/table-orders', { items: [{ productId: latte, quantity: 1 }], deviceId: device, orderType: 'takeaway', orderId: randomUUID() }, tok.cashier)).statusCode).toBe(409);
    for (const bill of [first, other]) {
      const total = Number((await db.client`select grand_total from orders where id=${bill.id}`)[0]!.grand_total);
      await ok('POST', `/table-orders/${bill.id}/pay`, { deviceId: device, method: 'cash', tendered: total, expectedTotal: total }, tok.cashier);
    }
    expect((await call('POST', '/table-orders', { items: [{ productId: latte, quantity: 1 }], deviceId: device, orderType: 'takeaway', orderId: first.id }, tok.cashier)).statusCode).toBe(409);
    await ok('POST', `/shifts/${shiftId}/close`, { closingCash: 0 }, tok.cashier);
  });

  it('QA-REPORT-UNSOLD: lists active menus with no paid sale in the period', async () => {
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
    const idle = (await ok('POST', '/products', { name: 'Menu Sepi QA', price: 9000 })).id;
    const rep = await ok('GET', `/reports?from=${today}&to=${today}`);
    const ids = rep.unsold.map((r: { id: string }) => r.id);
    expect(ids).toContain(idle);
    expect(ids).not.toContain(latte); // sold earlier today
    // A period with no sales lists every active menu.
    const empty = await ok('GET', '/reports?from=2000-01-01&to=2000-01-01');
    expect(empty.unsold.map((r: { id: string }) => r.id)).toEqual(expect.arrayContaining([idle, latte, espresso]));
    const xlsx = await call('GET', `/reports?from=${today}&to=${today}&format=xlsx`);
    expect(xlsx.statusCode).toBe(200);
  });

  it('QA-MULTI-OUTLET: settings, printers and sales stay separate per outlet', async () => {
    const second = await ok('POST', '/outlets', { name: 'QA Cabang 2', code: 'QA-C2', timezone: 'Asia/Makassar' });
    const base = (await ok('GET', '/settings')).settings;
    // New outlet starts as a copy of the creating outlet.
    // Two independent sessions: switching revokes the session it was issued from.
    const login2 = await call('POST', '/auth/login', { email: 'owner@qa.test', password: pw }, '');
    const sw = await call('POST', '/auth/switch', { outletId: second.id }, login2.json().accessToken);
    expect(sw.statusCode, sw.body).toBe(200);
    const owner2 = sw.json().accessToken;
    const copy = (await ok('GET', '/settings', undefined, owner2)).settings;
    expect(copy.taxPercent).toBe(base.taxPercent);
    // Change outlet 2 only: printers, tax, receipt and tables.
    await ok('PUT', '/settings', { ...copy, name: 'Cabang Dua', taxPercent: 0, servicePercent: 0, tableCount: 4,
      customerAutoPrint: true, staffAutoPrint: true, receiptFooter: 'Terima kasih dari Cabang 2', paymentAccounts: [] }, owner2);
    const s1 = (await ok('GET', '/settings')).settings;
    const s2 = (await ok('GET', '/settings', undefined, owner2)).settings;
    expect([s1.taxPercent, s1.servicePercent, s1.tableCount, s1.customerAutoPrint]).toEqual([base.taxPercent, base.servicePercent, base.tableCount, base.customerAutoPrint]);
    expect([s2.taxPercent, s2.tableCount, s2.customerAutoPrint, s2.receiptFooter]).toEqual([0, 4, true, 'Terima kasih dari Cabang 2']);
    expect((await ok('GET', '/auth/me', undefined, owner2)).organization.name).toBe('Cabang Dua');
    expect((await ok('GET', '/auth/me')).organization.name).not.toBe('Cabang Dua');
    // Quotes follow the outlet's own tax/service.
    const q1 = await ok('POST', '/sales/quote', { items: [{ productId: latte, quantity: 1 }] });
    const q2 = await ok('POST', '/sales/quote', { items: [{ productId: latte, quantity: 1 }] }, owner2);
    expect(q1.grandTotal).toBe(oracle(27500, 0, base.servicePercent, base.taxPercent).grand);
    expect(q2.grandTotal).toBe(27500);
    // Shifts, open bills and print agents are outlet-scoped.
    expect((await ok('GET', '/shifts', undefined, owner2)).shifts).toHaveLength(0);
    expect((await ok('GET', '/table-orders', undefined, owner2)).orders).toHaveLength(0);
    const agents = await ok('GET', '/print-agent/status', undefined, owner2);
    expect(JSON.stringify(agents)).not.toContain(device);
    // A device registered for outlet 1 cannot sell at outlet 2.
    await ok('POST', '/shifts', { openingCash: 0 }, owner2);
    const crossDevice = await call('POST', '/sales', { items: [{ productId: latte, quantity: 1 }], transactionId: randomUUID(), deviceId: device,
      createdAt: new Date().toISOString(), method: 'cash', tendered: 27500, expectedTotal: 27500 }, owner2);
    expect(crossDevice.statusCode).toBe(403);
  });

  it('QA-SELF-ORDER-WAITER: waiter confirms a table self-order into the open bill but cannot take payment', async () => {
    if (!(await ok('GET', '/shifts', undefined, tok.cashier)).shifts.some((row: { closed_at: string | null }) => !row.closed_at))
      await ok('POST', '/shifts', { openingCash: 0 }, tok.cashier);
    const submit = await call('POST', `/public/outlets/${outlet}/self-orders`, { customerName: 'Tamu Meja 6', orderType: 'dine_in', tableNumber: 6, items: [{ productId: latte, quantity: 1 }] }, '');
    expect(submit.statusCode, submit.body).toBe(200);
    const id = submit.json().id;
    const queue = await ok('GET', '/self-orders', undefined, tok.waiter);
    expect(queue.selfOrders.some((row: { id: string }) => row.id === id)).toBe(true);
    expect((await call('GET', '/self-orders', undefined, tok.staff)).statusCode).toBe(403);
    const notes = await ok('GET', '/notifications', undefined, tok.waiter);
    expect(notes.notifications.some((n: { kind: string }) => n.kind === 'self_order_new')).toBe(true);
    expect((await call('POST', `/self-orders/${id}/confirm`, { deviceId: device, method: 'cash', paidAmount: 50000 }, tok.waiter)).statusCode).toBe(403);
    const later = await ok('POST', `/self-orders/${id}/confirm`, { deviceId: device, mode: 'pay_later' }, tok.waiter);
    const bills = (await ok('GET', '/table-orders', undefined, tok.waiter)).orders;
    expect(bills.find((bill: { id: string }) => bill.id === later.orderId)).toMatchObject({ table_number: '6', status: 'open' });
    await ok('POST', `/table-orders/${later.orderId}/cancel`, {}, tok.cashier);
  });
});
