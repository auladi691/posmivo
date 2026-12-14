// Deterministic fixture for authenticated visual regression. Never reads or copies operational data:
// it creates a throwaway database, seeds it through the public API, serves it on 4102 and starts an
// isolated Next dev server on 3002 that proxies to it. Ctrl+C drops the database.
//   pnpm visual:fixture        then, in another shell:   pnpm test:visual:auth
//   pnpm visual:fixture --demo  for expanded catalog, transaction states, and outlet switching
// The database clock is frozen: public.now() shadows pg_catalog.now() via search_path and reads one
// row in visual_clock, so every column default and SQL now() sees the same instant. The runner pins
// the browser clock, timezone and locale to the same instant (see FIXTURE_NOW in visual-regression.mjs).
// ponytail: current_date (SQL keyword) and JS new Date() inside the API still follow the real clock;
// the seed avoids the code paths that read them (no expiry batches, no discount date windows, and
// notification timestamps are pinned after the first sync).
import assert from 'node:assert/strict';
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
const historyDays = demo ? 14 : 7;
const fixtureDate = FIXTURE_NOW.slice(0, 10);
const dateAt = (daysAgo: number) => new Date(Date.parse(`${fixtureDate}T00:00:00Z`) - daysAgo * 86_400_000).toISOString().slice(0, 10);
const API_PORT = Number(process.env.VISUAL_FIXTURE_API_PORT ?? 4102);
const WEB_PORT = Number(process.env.VISUAL_FIXTURE_WEB_PORT ?? 3002);
const CREDENTIALS_FILE = process.env.VISUAL_FIXTURE_CREDENTIALS_FILE ?? '/tmp/posmivo-visual-fixture.json';

process.loadEnvFile(new URL('../.env', import.meta.url));
const base = new URL(process.env.DATABASE_URL!);
if (!['localhost', '127.0.0.1'].includes(base.hostname))
  throw Error('Visual fixture requires a local PostgreSQL admin connection');
base.pathname = '/postgres';
const admin = createDatabase(base.toString());
const name = `pos_visual_fixture_${randomUUID().replaceAll('-', '')}`;
await admin.client`create database ${admin.client(name)}`;
await admin.client.unsafe(
  `alter database ${name} set search_path = public, pg_catalog`,
);
base.pathname = `/${name}`;

let web: ReturnType<typeof spawn> | undefined;
let app: Awaited<ReturnType<typeof buildApp>> | undefined;
let db: ReturnType<typeof createDatabase> | undefined;
async function shutdown(code = 0) {
  web?.kill('SIGTERM');
  await app?.close().catch(() => {});
  await db?.close().catch(() => {});
  await admin.client`drop database if exists ${admin.client(name)} with (force)`;
  await admin.close();
  rmSync(CREDENTIALS_FILE, { force: true });
  rmSync(`${CREDENTIALS_FILE}.mail`, { force: true });
  process.exit(code);
}
process.on('SIGINT', () => void shutdown());
process.on('SIGTERM', () => void shutdown());

try {
  db = createDatabase(base.toString());
  const sql = db.client;
  // Must exist before migrations so table defaults bind to public.now().
  await sql`create table visual_clock (at timestamptz not null)`;
  await sql`insert into visual_clock values (${FIXTURE_NOW})`;
  await sql.unsafe(
    `create function public.now() returns timestamptz language sql stable as 'select at from public.visual_clock'`,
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
    WEB_ORIGIN: `http://localhost:${WEB_PORT}`,
    PLATFORM_ADMIN_EMAIL: process.env.PLATFORM_ADMIN_EMAIL,
    PLATFORM_ADMIN_PASSWORD_HASH: process.env.PLATFORM_ADMIN_PASSWORD_HASH,
    SUPPORT_WHATSAPP_NUMBER: process.env.SUPPORT_WHATSAPP_NUMBER,
  }, async (email, purpose, code) => {
    writeFileSync(`${CREDENTIALS_FILE}.mail`, JSON.stringify({ email, purpose, code }), { mode: 0o600 });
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
  const businessName = demo ? 'Kedai Demo Posmivo' : 'Kedai Contoh';
  await setClock(`${dateAt(historyDays)}T07:00:00+07:00`);
  const setup = await app.inject({
    method: 'POST',
    url: '/v1/auth/setup',
    payload: {
      businessName,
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
  const discountPresetId = demo ? randomUUID() : undefined;
  const current = await call(owner, 'GET', '/settings');
  await call(owner, 'PUT', '/settings', {
    ...(current.settings ?? current),
    name: businessName,
    address: 'Jl. Contoh No. 1, Bandung',
    paymentAccounts: [{ id: edcId, label: 'EDC Kasir 1', method: 'edc' }],
    tableCount: 12,
    ...(demo && {
      selfOrderEnabled: true,
      discountPresets: [{ id: discountPresetId, label: 'Potongan demo', type: 'fixed', value: 5000, active: true }],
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
  // White-background photos from docs/menu-photo-import-2026-11-02.json; use only in demo mode.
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
    if (!existsSync(new URL(`../apps/web/public${imageUrl}`, import.meta.url))) {
      throw Error(`Missing frozen asset ${imageUrl}`);
    }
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
  const total = (lines: Line[]) =>
    lines.reduce((s, [n, q]) => s + products[n]!.price * q, 0);
  const orderLines = new Map<string, Line[]>();
  async function sale(at: string, lines: Line[], method: 'cash' | 'edc', orderType = 'takeaway', extra = {}) {
    await setClock(at);
    const basket = { items: cart(lines), orderType, ...(orderType === 'dine_in' ? { tableNumber: '3' } : {}), ...extra };
    const t = demo ? (await call(cashier, 'POST', '/sales/quote', basket)).grandTotal as number : total(lines);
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

  // One closed shift per past day, with a varied but fixed basket mix.
  const menu = Object.keys(products);
  for (let daysAgo = historyDays; daysAgo > 0; daysAgo--) {
    const date = dateAt(daysAgo);
    const day = Number(date.slice(-2));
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
  await setClock('2026-11-28T07:45:00+07:00');
  const shift = await call(cashier, 'POST', '/shifts', { openingCash: 300000 });
  const served = await sale('2026-11-28T08:12:00+07:00', [['Americano', 1], ['Cheese roll', 1]], 'cash');
  const ready = await sale('2026-11-28T08:40:00+07:00', [['Es kopi susu aren', 2]], 'edc');
  const preparing = await sale('2026-11-28T09:05:00+07:00', [['Nasi ayam geprek', 1], ['Lychee tea', 1]], 'cash', 'dine_in');
  await sale('2026-11-28T09:50:00+07:00', [['Matcha latte', 1], ['French fries', 1]], 'cash', 'takeaway', { discountPresetId });
  if (demo) {
    for (const [id, states] of [[served, ['preparing', 'ready', 'served']], [ready, ['preparing', 'ready']], [preparing, ['preparing']]] as const) {
      for (const status of states) await call(owner, 'POST', `/sales/${id}/fulfillment`, { status });
    }
    await call(cashier, 'POST', `/shifts/${shift.id}/cash`, { amount: -25000, reason: 'Pembelian es batu (demo)' });
    const voided = await sale('2026-11-28T09:52:00+07:00', [['Dimsum', 1]], 'cash');
    await call(owner, 'POST', `/sales/${voided}/reverse`, { type: 'void', reason: 'Pesanan ganda (demo)', restock: true });
    const refunded = await sale('2026-11-28T09:55:00+07:00', [['Susu stroberi', 1]], 'edc');
    await call(owner, 'POST', `/sales/${refunded}/reverse`, { type: 'refund', reason: 'Pesanan dikembalikan (demo)', restock: false });
  }
  const openBills: [string, Line[], Record<string, unknown>][] = [
    ['2026-11-28T09:58:00+07:00', [['Taro milk', 2], ['Nasi ayam teriyaki', 2]], { orderType: 'dine_in', tableNumber: '5', guestCount: 2, customerName: 'Sinta' }],
    ['2026-11-28T10:10:00+07:00', [['Caramel macchiato', 1], ['Pisang bakar keju', 1]], { orderType: 'dine_in', tableNumber: '8', guestCount: 1 }],
    ['2026-11-28T10:22:00+07:00', [['Nasi goreng spesial', 1], ['Americano', 1]], { orderType: 'takeaway', customerName: 'Budi' }],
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
    const publicOrdersPath = `/public/outlets/${outletId}/self-orders`;
    await setClock('2026-11-28T10:24:00+07:00');
    const rejected = await call('', 'POST', publicOrdersPath, {
      customerName: 'Tamu Demo A', orderType: 'takeaway', items: cart([['Americano', 1]]),
    });
    await call(cashier, 'POST', `/self-orders/${rejected.id}/reject`, { reason: 'Tamu membatalkan (demo)' });
    await setClock('2026-11-28T10:27:00+07:00');
    await call('', 'POST', publicOrdersPath, {
      customerName: 'Tamu Demo B', tableNumber: 10, note: 'Sajikan bersama makanan',
      items: cart([['Lychee tea', 2], ['Dimsum', 1]]),
    });

    const { rows } = await call(owner, 'GET', `/reports?from=${dateAt(historyDays)}&to=${fixtureDate}`);
    const { selfOrders } = await call(cashier, 'GET', '/self-orders');
    const statuses = (entries: { status: string }[]) => new Set(entries.map(({ status }) => status));
    assert.deepEqual(statuses(rows), new Set(['paid', 'refunded', 'voided']));
    assert.deepEqual(statuses(selfOrders), new Set(['pending_confirmation', 'rejected']));
  }

  await setClock(FIXTURE_NOW);
  await call(owner, 'GET', '/notifications');
  // Inventory notifications are stamped with the API's real clock; pin them.
  await sql`update notifications set created_at=${'2026-11-28T09:00:00+07:00'},updated_at=now() where category='inventory'`;
  await sql`update outlets set settings=settings || ${sql.json({ customerAutoPrint: false, staffAutoPrint: false, barAutoPrint: false, kitchenAutoPrint: false })} where organization_id=${org}`;
  await sql`update print_jobs set status='printed',delivery_state='sent'`.catch(() => {});

  if (demo) {
    const branchName = 'Kedai Demo Posmivo Cabang Taman Kota dan Pusat Kuliner Bandung';
    const branch = await call(owner, 'POST', '/outlets', { name: branchName, code: 'DEMO-TAMAN-KOTA' });
    const { accessToken } = await call(owner, 'POST', '/auth/switch', { outletId: branch.id });
    const branchSettings = await call(accessToken, 'GET', '/settings');
    await call(accessToken, 'PUT', '/settings', { ...(branchSettings.settings ?? branchSettings), name: branchName });
    // Menus are shared; stock at the second outlet makes pictured recipes sellable there.
    for (const [ingredient, quantity] of [['Biji kopi', 2000], ['Susu segar', 16000], ['Kentang', 3500]] as const) {
      await call(accessToken, 'POST', '/inventory/movements', {
        ingredientId: ingredients[ingredient], type: 'receiving', quantity, reason: 'Stok awal cabang demo',
      });
    }
    const { products: branchMenu } = await call(accessToken, 'GET', '/catalog?sellable=true');
    assert(branchMenu.some((product: { image_url?: string; sold_out: boolean }) => product.image_url && !product.sold_out));
  }

  writeFileSync(
    CREDENTIALS_FILE,
    JSON.stringify({ database: name, baseUrl: `http://localhost:${WEB_PORT}`, now: FIXTURE_NOW, email: ownerEmail, password: ownerPassword }),
    { mode: 0o600 },
  );
  await app.listen({ host: '127.0.0.1', port: API_PORT });
  web = spawn(
    'pnpm',
    ['--filter', '@pos/web', 'exec', 'next', 'dev', '-H', '127.0.0.1', '-p', String(WEB_PORT)],
    {
      cwd: fileURLToPath(new URL('..', import.meta.url)),
      env: {
        ...process.env,
        API_URL: `http://127.0.0.1:${API_PORT}`,
        WEB_ORIGIN: `http://localhost:${WEB_PORT}`,
        NEXT_DIST_DIR: process.env.NEXT_DIST_DIR ?? '.next-visual-fixture',
      },
      stdio: 'inherit',
    },
  );
  web.on('exit', (code) => void shutdown(code ?? 1));
  console.log(
    `Visual fixture ready: API 127.0.0.1:${API_PORT}, web http://localhost:${WEB_PORT}, clock ${FIXTURE_NOW}. Credentials: ${CREDENTIALS_FILE} (0600). Operational databases were not touched.`,
  );
} catch (err) {
  console.error(err);
  await shutdown(1);
}
