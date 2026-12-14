// Deterministic fixture for authenticated visual regression. Never reads or copies operational data:
// it creates a throwaway database, seeds it through the public API, serves it on 4102 and starts an
// isolated Next dev server on 3002 that proxies to it. Ctrl+C drops the database.
//   pnpm visual:fixture        then, in another shell:   pnpm test:visual:auth
//   pnpm visual:fixture --demo         http://posmivo-demo.localhost:3003 with recent data
//   pnpm visual:fixture --demo --check verify seed and drop its database without serving
import assert from 'node:assert/strict';
// The database clock is frozen: public.now() shadows pg_catalog.now() via search_path and reads one
// row in visual_clock, so every column default and SQL now() sees the same instant. The runner pins
// the browser clock, timezone and locale to the same instant (see FIXTURE_NOW in visual-regression.mjs).
// ponytail: current_date (SQL keyword) and JS new Date() inside the API still follow the real clock;
// the seed avoids the code paths that read them (no expiry batches, no discount date windows, and
// notification timestamps are pinned after the first sync).
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync, writeFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { createDatabase } from '../packages/database/src/index.ts';
import { buildApp } from '../apps/api/src/factory.ts';

const { migrate } = createRequire(
  new URL('../apps/api/package.json', import.meta.url),
)('drizzle-orm/postgres-js/migrator');

export const FIXTURE_NOW = '2026-11-28T10:30:00+07:00';
const demo = process.argv.includes('--demo');
const check = process.argv.includes('--check');
const API_PORT = Number(process.env.VISUAL_FIXTURE_API_PORT ?? (demo ? 4103 : 4102));
const WEB_PORT = Number(process.env.VISUAL_FIXTURE_WEB_PORT ?? (demo ? 3003 : 3002));
// Cookies are scoped by hostname, not port. Keep demo logins separate from the normal local app.
const webOrigin = `http://${demo ? 'posmivo-demo.localhost' : 'localhost'}:${WEB_PORT}`;
const CREDENTIALS_FILE = process.env.VISUAL_FIXTURE_CREDENTIALS_FILE ?? (demo ? '/tmp/posmivo-demo.json' : '/tmp/posmivo-visual-fixture.json');
const dayOnly = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' });
const today = demo ? dayOnly.format(new Date()) : FIXTURE_NOW.slice(0, 10);
const dateAt = (daysAgo: number) => new Date(Date.parse(`${today}T00:00:00Z`) - daysAgo * 86_400_000).toISOString().slice(0, 10);
const todayAt = (time: string) => `${today}T${time}:00+07:00`;
const fixtureNow = todayAt('10:30');

const envFile = new URL('../.env', import.meta.url);
if (existsSync(envFile)) process.loadEnvFile(envFile);
const base = new URL(process.env.VISUAL_FIXTURE_DATABASE_URL ?? process.env.DATABASE_URL ?? '');
assert(['postgres:', 'postgresql:'].includes(base.protocol) && ['localhost', '127.0.0.1'].includes(base.hostname), 'Use a loopback PostgreSQL connection');
base.pathname = '/postgres';
const admin = createDatabase(base.toString());
const name = `pos_${demo ? 'demo' : 'visual_fixture'}_${randomUUID().replaceAll('-', '')}`;
base.pathname = `/${name}`;

let web: ReturnType<typeof spawn> | undefined;
let app: Awaited<ReturnType<typeof buildApp>> | undefined;
let db: ReturnType<typeof createDatabase> | undefined;
let databaseCreated = false;
let credentialsWritten = false;
let mailWritten = false;
let stopping = false;
async function shutdown(code = 0) {
  if (stopping) return;
  stopping = true;
  web?.kill('SIGTERM');
  await app?.close().catch(() => {});
  await db?.close().catch(() => {});
  try {
    if (databaseCreated) await admin.client`drop database ${admin.client(name)} with (force)`;
  } catch (err) {
    console.error(`Could not remove fixture database ${name}`, err);
    code = 1;
  } finally {
    await admin.close();
    if (credentialsWritten) rmSync(CREDENTIALS_FILE, { force: true });
    if (mailWritten) rmSync(`${CREDENTIALS_FILE}.mail`, { force: true });
  }
  process.exit(code);
}
process.on('SIGINT', () => void shutdown());
process.on('SIGTERM', () => void shutdown());

try {
  await admin.client`create database ${admin.client(name)} template template0`;
  databaseCreated = true;
  await admin.client`alter database ${admin.client(name)} set search_path = public, pg_catalog`;
  db = createDatabase(base.toString());
  const sql = db.client;
  // Must exist before migrations so table defaults bind to public.now().
  await sql`create table visual_clock (at timestamptz)`;
  await sql`insert into visual_clock values (${fixtureNow})`;
  await sql.unsafe(
    `create function public.now() returns timestamptz language sql stable as 'select coalesce(at, pg_catalog.now()) from public.visual_clock'`,
  );
  await migrate(db.db, {
    migrationsFolder: fileURLToPath(
      new URL('../packages/database/drizzle', import.meta.url),
    ),
  });
  const setClock = (iso: string) => sql`update visual_clock set at=${iso}`;

  app = await buildApp({
    NODE_ENV: 'test',
    API_HOST: '127.0.0.1',
    API_PORT,
    DATABASE_URL: base.toString(),
    JWT_SECRET: randomUUID() + randomUUID(),
    WEB_ORIGIN: webOrigin,
    ...(!demo && {
      PLATFORM_ADMIN_EMAIL: process.env.PLATFORM_ADMIN_EMAIL,
      PLATFORM_ADMIN_PASSWORD_HASH: process.env.PLATFORM_ADMIN_PASSWORD_HASH,
      SUPPORT_WHATSAPP_NUMBER: process.env.SUPPORT_WHATSAPP_NUMBER,
    }),
  }, async (email, purpose, code) => {
    writeFileSync(`${CREDENTIALS_FILE}.mail`, JSON.stringify({ email, purpose, code }), { mode: 0o600, flag: mailWritten ? 'w' : 'wx' });
    mailWritten = true;
  });

  // Stable ids keep order numbers, device ids and links identical between runs.
  let seq = 0;
  // Sequence goes first: the API derives order numbers from the first 12 hex digits.
  const uuid = () =>
    `${String(++seq).padStart(8, '0')}-0000-4000-8000-000000000000`;
  async function call(
    token: string,
    method: string,
    path: string,
    body?: unknown,
  ) {
    const r = await app!.inject({
      method: method as 'GET',
      url: `/v1${path}`,
      headers: {
        authorization: `Bearer ${token}`,
        'idempotency-key': randomUUID(),
      },
      payload: body as never,
    });
    if (r.statusCode !== 200)
      throw Error(`${method} ${path}: ${r.statusCode} ${r.body}`);
    return r.json();
  }

  const ownerEmail = 'owner@visual.posmivo.test';
  const ownerPassword = randomUUID();
  const historyDays = demo ? 14 : 7;
  await setClock(`${dateAt(historyDays)}T07:00:00+07:00`);
  const setup = await app.inject({
    method: 'POST',
    url: '/v1/auth/setup',
    payload: {
      businessName: demo ? 'Kedai Demo Posmivo' : 'Kedai Contoh',
      outletName: 'Outlet Utama',
      displayName: 'Rani Pemilik',
      email: ownerEmail,
      password: ownerPassword,
    },
  });
  if (setup.statusCode !== 200) throw Error(`setup: ${setup.body}`);
  const owner = setup.json().accessToken as string;
  const me = await call(owner, 'GET', '/auth/me');
  const org = me.user.organizationId as string;

  const edcId = uuid();
  const discountId = demo ? randomUUID() : undefined;
  const current = await call(owner, 'GET', '/settings');
  await call(owner, 'PUT', '/settings', {
    ...(current.settings ?? current),
    name: demo ? 'Kedai Demo Posmivo' : 'Kedai Contoh',
    address: 'Jl. Contoh No. 1, Bandung',
    paymentAccounts: [{ id: edcId, label: 'EDC Kasir 1', method: 'edc' }],
    tableCount: 12,
    ...(demo && {
      selfOrderEnabled: true,
      discountPresets: [{ id: discountId, label: 'Potongan demo', type: 'fixed', value: 5000, active: true }],
      customerAutoPrint: false,
      staffAutoPrint: false,
      barAutoPrint: false,
      kitchenAutoPrint: false,
    }),
  });

  const categories: Record<string, string> = {};
  for (const c of ['Kopi', 'Non-kopi', 'Makanan', 'Camilan'])
    categories[c] = (await call(owner, 'POST', '/categories', { name: c })).id;

  const ingredients: Record<string, string> = {};
  for (const [n, unit, cost, qty, reorder] of [
    ['Biji kopi', 'g', 250, 8000, 500],
    // Reorder point above what is left after the seeded sales: low-stock notification state.
    ['Susu segar', 'ml', 25, 20000, 15000],
    ['Gula aren', 'ml', 40, 6000, 300],
    ['Beras', 'g', 15, 30000, 1000],
    ['Ayam', 'g', 90, 20000, 800],
    ['Kentang', 'g', 30, 12000, 600],
  ] as const)
    ingredients[n] = (
      await call(owner, 'POST', '/ingredients', {
        name: n,
        sku: `BHN-${n.slice(0, 4).toUpperCase().replace(/\W/g, '')}`,
        baseUnit: unit,
        unitCost: cost,
        initialQuantity: qty,
        reorderPoint: reorder,
      })
    ).id;

  // Images are the frozen cashier assets, referenced by their existing public URLs.
  const products: Record<string, { id: string; price: number }> = {};
  const baselineMenu = [
    ['Americano', 22000, 'Kopi', 'americano', [['Biji kopi', 18]]],
    ['Caramel macchiato', 32000, 'Kopi', 'caramel-machiato', [['Biji kopi', 18], ['Susu segar', 150]]],
    ['Es kopi susu aren', 25000, 'Kopi', 'ice-coffee-halmit', [['Biji kopi', 18], ['Susu segar', 120], ['Gula aren', 20]]],
    ['Matcha latte', 30000, 'Non-kopi', 'matcha', [['Susu segar', 180]]],
    ['Lychee tea', 24000, 'Non-kopi', 'lychee-tea', [['Gula aren', 15]]],
    ['Taro milk', 27000, 'Non-kopi', 'taro-milk', [['Susu segar', 180]]],
    ['Nasi ayam geprek', 35000, 'Makanan', 'nasi-ayam-geprek', [['Beras', 150], ['Ayam', 120]]],
    ['Nasi ayam teriyaki', 38000, 'Makanan', 'nasi-ayam-teriyaki', [['Beras', 150], ['Ayam', 120]]],
    ['Nasi goreng spesial', 33000, 'Makanan', 'nasi-goreng-special', [['Beras', 180], ['Ayam', 60]]],
    ['French fries', 20000, 'Camilan', 'french-fries', [['Kentang', 150]]],
    ['Cheese roll', 18000, 'Camilan', 'cheese-roll', [['Kentang', 40]]],
    ['Pisang bakar keju', 22000, 'Camilan', 'pisang-bakar-keju-coklat', [['Gula aren', 10]]],
  ] as const;
  const demoMenu = [
    ['Butterscotch sea salt', 34000, 'Kopi', 'butterscoth-sea-salt', [['Biji kopi', 18], ['Susu segar', 150]]],
    ['Mint latte vanilla', 32000, 'Kopi', 'mint-latte-vanilla', [['Biji kopi', 18], ['Susu segar', 150]]],
    ['Cokelat susu', 28000, 'Non-kopi', 'chocolate', [['Susu segar', 180]]],
    ['Susu stroberi', 27000, 'Non-kopi', 'strawberry-milk', [['Susu segar', 180]]],
    ['Nasi ayam sambal matah', 36000, 'Makanan', 'nasi-ayam-sambal-matah', [['Beras', 150], ['Ayam', 120]]],
    ['Kwetiau goreng ayam', 33000, 'Makanan', 'kwetiaw-goreng-ayam', [['Ayam', 90]]],
    ['Dimsum', 24000, 'Camilan', 'dimsum-goreng-kukus', [['Ayam', 80]]],
    ['Kentang keju', 26000, 'Camilan', 'french-fries-malted-cheese', [['Kentang', 150], ['Susu segar', 30]]],
  ] as const;
  // White-background photos from docs/menu-photo-import-2026-11-02.json; use only for new demo rows.
  const demoBookPhotos: Record<string, string> = {
    'butterscoth-sea-salt': 'dc9b248c7e4780091c2f', americano: 'cf29a3a16a7743cbf398', 'caramel-machiato': '8011b44b555a60af3847',
    'ice-coffee-halmit': '6a092386c775b7119c2a', matcha: '1af3e7751e4b3baeac3e',
    'lychee-tea': 'c01b228ac9342abe6f1b', 'taro-milk': 'f9637e38b0234d372f95',
    'nasi-ayam-geprek': 'd56e93b8a2fb664a8540', 'nasi-goreng-special': '7b22da14b3105028a447',
    'french-fries': 'ab2d47cd4ca703354590', 'cheese-roll': 'a680cbce24ab9790fbaa',
    'pisang-bakar-keju-coklat': 'f34ed9316015433d4a82', chocolate: '355a00f49547924c609d',
    'strawberry-milk': '6c7d357a7c05b360b019', 'nasi-ayam-sambal-matah': '166a911adef852a06bda',
    'kwetiaw-goreng-ayam': 'a00b0587d056a690e301', 'dimsum-goreng-kukus': '4ab34c6036d30843acf6',
    'french-fries-malted-cheese': 'dc83221bac94f1a6a2e0',
  };
  for (const [n, price, cat, image, recipe] of [...baselineMenu, ...(demo ? demoMenu : [])]) {
    const p = await call(owner, 'POST', '/products', {
      name: n,
      sku: `MNU-${String(Object.keys(products).length + 1).padStart(3, '0')}`,
      price,
      categoryId: categories[cat],
    });
    const bookPhoto = demo && demoBookPhotos[image];
    const imageUrl = bookPhoto ? `/images/menu-book/halmit-${bookPhoto}.webp` : `/images/products/${image}.webp`;
    assert(existsSync(new URL(`../apps/web/public${imageUrl}`, import.meta.url)), `Missing frozen asset ${imageUrl}`);
    await sql`update products set image_url=${imageUrl} where id=${p.id}`;
    await call(owner, 'PUT', `/products/${p.id}/recipe`, {
      items: recipe.map(([ing, q]) => ({ ingredientId: ingredients[ing], quantity: q })),
    });
    products[n] = { id: p.id, price };
  }

  const cashierPassword = randomUUID();
  await call(owner, 'POST', '/team', {
    displayName: 'Dimas Kasir',
    email: 'kasir@visual.posmivo.test',
    password: cashierPassword,
    role: 'cashier',
    outletId: null,
  });
  const login = await app.inject({
    method: 'POST',
    url: '/v1/auth/login',
    payload: { email: 'kasir@visual.posmivo.test', password: cashierPassword },
  });
  if (login.statusCode !== 200) throw Error(`cashier login: ${login.body}`);
  const cashier = login.json().accessToken as string;
  // Seed sessions outlive the 14h TTL while the clock jumps across days (throwaway DB only).
  await sql`update sessions set expires_at='infinity'`;
  const deviceId = uuid();
  await call(owner, 'POST', '/devices', { id: deviceId, name: 'Kasir depan', platform: 'web', register: true });

  type Line = [string, number];
  const cart = (lines: Line[]) =>
    lines.map(([n, quantity]) => ({ productId: products[n]!.id, quantity }));
  const orderLines = new Map<string, Line[]>();
  async function sale(at: string, lines: Line[], method: 'cash' | 'edc', orderType = 'takeaway', extra = {}) {
    await setClock(at);
    const basket = { items: cart(lines), orderType, ...(orderType === 'dine_in' ? { tableNumber: '3' } : {}), ...extra };
    const t = demo ? (await call(cashier, 'POST', '/sales/quote', basket)).grandTotal as number
      : lines.reduce((s, [n, q]) => s + products[n]!.price * q, 0);
    const transactionId = uuid();
    await call(cashier, 'POST', '/sales', {
      ...basket,
      transactionId,
      deviceId,
      createdAt: new Date(at).toISOString(),
      expectedTotal: t,
      method,
      tendered: method === 'cash' ? Math.ceil(t / 50000) * 50000 : t,
      ...(method === 'edc' ? { accountId: edcId, confirmed: true } : {}),
    });
    orderLines.set(transactionId, lines);
    return transactionId;
  }

  const menu = Object.keys(products);
  for (let daysAgo = historyDays; daysAgo > 0; daysAgo--) {
    const date = dateAt(daysAgo);
    const day = 28 - daysAgo;
    await setClock(`${date}T07:30:00+07:00`);
    const shift = await call(cashier, 'POST', '/shifts', { openingCash: 300000 });
    const count = 4 + ((day * 7) % 5);
    for (let i = 0; i < count; i++) {
      const hour = String(9 + ((i * 3) % 11)).padStart(2, '0');
      const a = menu[(day + i) % menu.length]!;
      const b = menu[(day * 3 + i * 5) % menu.length]!;
      await sale(`${date}T${hour}:${String((i * 17) % 60).padStart(2, '0')}:00+07:00`,
        a === b ? [[a, 2]] : [[a, 1], [b, 1 + (i % 2)]], i % 3 === 0 ? 'edc' : 'cash',
        i % 4 === 1 ? 'dine_in' : 'takeaway');
    }
    await setClock(`${date}T21:00:00+07:00`);
    const [cash] =
      await sql`select coalesce(sum(p.amount),0)::int as total from payments p join orders o on o.id=p.order_id where o.shift_id=${shift.id} and p.method='cash' and p.status='paid'`;
    await call(cashier, 'POST', `/shifts/${shift.id}/close`, {
      closingCash: 300000 + Number(cash!.total),
      note: '',
    });
  }

  // Today: an open shift, a few paid sales and three open bills.
  await setClock(todayAt('07:45'));
  const shift = await call(cashier, 'POST', '/shifts', { openingCash: 300000 });
  const served = await sale(todayAt('08:12'), [['Americano', 1], ['Cheese roll', 1]], 'cash');
  const ready = await sale(todayAt('08:40'), [['Es kopi susu aren', 2]], 'edc');
  const preparing = await sale(todayAt('09:05'), [['Nasi ayam geprek', 1], ['Lychee tea', 1]], 'cash', 'dine_in');
  await sale(todayAt('09:50'), [['Matcha latte', 1], ['French fries', 1]], 'cash', 'takeaway', { discountPresetId: discountId });
  if (demo) {
    for (const [id, states] of [[served, ['preparing', 'ready', 'served']], [ready, ['preparing', 'ready']], [preparing, ['preparing']]] as const) {
      for (const status of states) await call(owner, 'POST', `/sales/${id}/fulfillment`, { status });
    }
    await call(cashier, 'POST', `/shifts/${shift.id}/cash`, { amount: -25000, reason: 'Pembelian es batu (demo)' });
    const voided = await sale(todayAt('09:52'), [['Dimsum', 1]], 'cash');
    await call(owner, 'POST', `/sales/${voided}/reverse`, { type: 'void', reason: 'Pesanan ganda (demo)', restock: true });
    const refunded = await sale(todayAt('09:55'), [['Susu stroberi', 1]], 'edc');
    await call(owner, 'POST', `/sales/${refunded}/reverse`, { type: 'refund', reason: 'Pesanan dikembalikan (demo)', restock: false });
  }
  const openBills: [string, Line[], Record<string, unknown>][] = [
    [todayAt('09:58'), [['Taro milk', 2], ['Nasi ayam teriyaki', 2]], { orderType: 'dine_in', tableNumber: '5', guestCount: 2, customerName: 'Sinta' }],
    [todayAt('10:10'), [['Caramel macchiato', 1], ['Pisang bakar keju', 1]], { orderType: 'dine_in', tableNumber: '8', guestCount: 1 }],
    [todayAt('10:22'), [['Nasi goreng spesial', 1], ['Americano', 1]], { orderType: 'takeaway', customerName: 'Budi' }],
  ];
  for (const [at, lines, extra] of openBills) {
    await setClock(at);
    const order = await call(cashier, 'POST', '/table-orders', { items: cart(lines), deviceId, ...extra });
    orderLines.set(order.id, lines);
  }
  // Table-order ids/numbers and item ids come from randomUUID() in the API; pin them (and every
  // reference, e.g. the audit log's "#xxxxxxxx") for stable pixels. FK checks are off only inside
  // this transaction of the throwaway database.
  const open = await sql`select id from orders where status='open' order by created_at`;
  await sql.begin(async (tx) => {
    await tx`set local session_replication_role = replica`;
    for (const [i, o] of open.entries()) {
      const pinned = `${String(900 + i).padStart(8, '0')}-0000-4000-8000-000000000000`;
      await tx`update orders set id=${pinned},order_number=${`M-${String(i + 1).padStart(4, '0')}`} where id=${o.id}`;
      for (const t of ['order_items', 'payments', 'print_jobs', 'reversals'])
        await tx.unsafe(`update ${t} set order_id=$1 where order_id=$2`, [pinned, o.id]);
      await tx`update audit_logs set entity_id=${pinned} where entity_id=${o.id}`;
      await tx`update inventory_movements set reference_id=${pinned} where reference_id=${o.id}`;
      const lines = orderLines.get(o.id);
      if (!lines) throw Error('Seeded open order has no line sequence');
      orderLines.delete(o.id);
      orderLines.set(pinned, lines);
    }
    // Both the order preview and detail sort by item ID.
    for (const [orderId, lines] of orderLines) {
      for (const [product] of lines) {
        const items = await tx`update order_items set id=${uuid()}
          where order_id=${orderId} and product_id=${products[product]!.id}
          returning id`;
        if (items.length !== 1) throw Error(`Expected one seeded line for ${product}`);
      }
    }
  });

  if (demo) {
    const outletId = me.user.outletId as string;
    await setClock(todayAt('10:24'));
    const rejected = await call('', 'POST', `/public/outlets/${outletId}/self-orders`, {
      customerName: 'Tamu Demo A', orderType: 'takeaway', items: cart([['Americano', 1]]),
    });
    await call(cashier, 'POST', `/self-orders/${rejected.id}/reject`, { reason: 'Tamu membatalkan (demo)' });
    await setClock(todayAt('10:27'));
    await call('', 'POST', `/public/outlets/${outletId}/self-orders`, {
      customerName: 'Tamu Demo B', tableNumber: 10, note: 'Sajikan bersama makanan',
      items: cart([['Lychee tea', 2], ['Dimsum', 1]]),
    });
    const menu = await call('', 'GET', `/public/outlets/${outletId}/menu`);
    const reports = await call(owner, 'GET', `/reports?from=${dateAt(historyDays)}&to=${today}`);
    const queue = await call(cashier, 'GET', '/self-orders');
    const dashboard = await call(owner, 'GET', '/dashboard');
    assert.equal(menu.products.length, 20);
    assert.deepEqual(menu.products.map((p: { imageUrl: string }) => p.imageUrl).sort(),
      [...Object.values(demoBookPhotos).map(hash => `/images/menu-book/halmit-${hash}.webp`),
        '/images/products/mint-latte-vanilla.webp', '/images/products/nasi-ayam-teriyaki.webp'].sort());
    const status = (rows: { status: string }[]) => [...new Set(rows.map((row) => row.status))].sort();
    assert.deepEqual(status(reports.rows), ['paid', 'refunded', 'voided']);
    assert.deepEqual(status(queue.selfOrders), ['pending_confirmation', 'rejected']);
    assert.equal(open.length, 3);
    assert(dashboard.sales.revenue > 0 && dashboard.lowStock.length > 0);
    assert((await sql`select 1 from orders where discount_total=5000`).length > 0);
    console.log(`Demo seed verified: ${menu.products.length} photos, ${reports.rows.length} transactions, ${open.length} open bills, ${queue.selfOrders.length} QR orders.`);
  }

  await setClock(fixtureNow);
  await call(owner, 'GET', '/notifications');
  // Inventory notifications are stamped with the API's real clock; pin them for screenshots only.
  if (!demo) await sql`update notifications set created_at=${todayAt('09:00')},updated_at=now() where category='inventory'`;
  await sql`update outlets set settings=settings || ${sql.json({ customerAutoPrint: false, staffAutoPrint: false, barAutoPrint: false, kitchenAutoPrint: false })} where organization_id=${org}`;
  await sql`update print_jobs set status='printed',delivery_state='sent'`;
  if (demo) {
    const branchName = 'Kedai Demo Posmivo Cabang Taman Kota dan Pusat Kuliner Bandung';
    const branch = await call(owner, 'POST', '/outlets', { name: branchName, code: 'DEMO-TAMAN-KOTA' });
    const { outlets } = await call(owner, 'GET', '/auth/me');
    assert.deepEqual(new Set(outlets.map((outlet: { id: string }) => outlet.id)), new Set([me.user.outletId, branch.id]));
    const { accessToken } = await call(owner, 'POST', '/auth/switch', { outletId: branch.id });
    const branchSettings = await call(accessToken, 'GET', '/settings');
    await call(accessToken, 'PUT', '/settings', { ...(branchSettings.settings ?? branchSettings), name: branchName });
    // Menus are shared across outlets. Receiving stock here makes pictured recipes sellable at this outlet.
    for (const [ingredient, quantity] of [['Biji kopi', 2000], ['Susu segar', 16000], ['Kentang', 3500]] as const) {
      await call(accessToken, 'POST', '/inventory/movements', {
        ingredientId: ingredients[ingredient], type: 'receiving', quantity, reason: 'Stok awal cabang demo',
      });
    }
    const branchMe = await call(accessToken, 'GET', '/auth/me');
    const branchMenu = await call(accessToken, 'GET', '/catalog?sellable=true');
    assert.equal(branchMe.user.outletId, branch.id);
    assert(branchMenu.products.some((p: { image_url?: string; sold_out: boolean }) => p.image_url?.startsWith('/images/products/') && !p.sold_out));
    const { accessToken: originalToken } = await call(accessToken, 'POST', '/auth/switch', { outletId: me.user.outletId });
    assert.equal((await call(originalToken, 'GET', '/auth/me')).user.outletId, me.user.outletId);
    console.log('Demo outlet switch verified in both directions, with in-stock pictured menu at second outlet.');
  }
  // Seed sessions used the frozen clock; normal demo logins should expire normally.
  if (demo) await sql.begin(async (tx) => {
    await tx`delete from sessions`;
    await tx`update visual_clock set at=null`;
  });
  if (check) await shutdown();

  await app.listen({ host: '127.0.0.1', port: API_PORT });
  writeFileSync(
    CREDENTIALS_FILE,
    JSON.stringify({ database: name, baseUrl: webOrigin, now: fixtureNow, email: ownerEmail, password: ownerPassword,
      ...(demo && { outletId: me.user.outletId, cashierEmail: 'kasir@visual.posmivo.test', cashierPassword }) }),
    { mode: 0o600, flag: 'wx' },
  );
  credentialsWritten = true;
  web = spawn(
    'pnpm',
    ['--filter', '@pos/web', 'exec', 'next', 'dev', '-H', '127.0.0.1', '-p', String(WEB_PORT)],
    {
      cwd: fileURLToPath(new URL('..', import.meta.url)),
      env: {
        ...process.env,
        API_URL: `http://127.0.0.1:${API_PORT}`,
        WEB_ORIGIN: webOrigin,
        NEXT_DIST_DIR: process.env.NEXT_DIST_DIR ?? (demo ? '.next-demo' : '.next-visual-fixture'),
      },
      stdio: 'inherit',
    },
  );
  web.on('exit', (code) => void shutdown(code ?? 1));
  console.log(
    `${demo ? 'Synthetic demo' : 'Visual fixture'} ready: API 127.0.0.1:${API_PORT}, web ${webOrigin}.${demo ? '' : ` Clock ${fixtureNow}.`} Credentials: ${CREDENTIALS_FILE} (0600).`,
  );
} catch (err) {
  console.error(err);
  await shutdown(1);
}
