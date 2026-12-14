// Creates a new local benchmark database. Never points at an existing application database.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createDatabase, type Sql } from '../packages/database/src/index.ts';
import { buildApp } from '../apps/api/src/factory.ts';
import { provisionOrganization, assignOwner } from '../apps/api/src/modules/auth/provision.ts';
import { settingsSchema } from '../apps/api/src/core.ts';
import { issueSession } from '../apps/api/src/modules/auth/session.ts';

const adminUrl = new URL(process.env.TEST_DATABASE_URL ?? '');
assert(['localhost', '127.0.0.1', '[::1]'].includes(adminUrl.hostname), 'Use a loopback PostgreSQL server');
assert.equal(adminUrl.pathname, '/postgres', 'Connect to the maintenance database /postgres');
const database = `pos_bench_${randomUUID().replaceAll('-', '').slice(0, 12)}`;
const fixtureUrl = new URL(adminUrl);
fixtureUrl.pathname = `/${database}`;
const requireApi = createRequire(new URL('../apps/api/package.json', import.meta.url));
const { migrate } = requireApi('drizzle-orm/postgres-js/migrator');
const argon2: typeof import('../apps/api/node_modules/argon2') = requireApi('argon2');
const password = process.env.BENCH_PASSWORD ?? randomUUID();
const hash = await argon2.hash(password);
const owners = ['Kafe', 'Resto', 'Ritel', 'Kedai', 'Bistro'];
const categories = ['Kopi', 'Nonkopi', 'Makanan', 'Camilan', 'Minuman botol'];
const calendar = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: 'numeric' }).formatToParts();
const year = Number(calendar.find(p => p.type === 'year')?.value);
const month = Number(calendar.find(p => p.type === 'month')?.value);
const iso = (d: Date) => d.toISOString().slice(0, 10);
const first = iso(new Date(Date.UTC(year!, month! - 2, 1)));
const days = new Date(Date.UTC(year!, month! - 1, 0)).getUTCDate();
const last = `${first.slice(0, 8)}${days}`;
const at = (day: number, minute: number) => new Date(`${first.slice(0, 8)}${String(day).padStart(2, '0')}T00:00:00+07:00`).getTime() + minute * 60_000;
const dbAdmin = createDatabase(adminUrl.href);
try {
  await dbAdmin.client`create database ${dbAdmin.client(database)} template template0`;
} finally {
  await dbAdmin.close();
}
console.log(`Fixture database: ${database}`);
const db = createDatabase(fixtureUrl.href);
let app: Awaited<ReturnType<typeof buildApp>> | undefined;
const checks: { owner: string; outlet: string; org: string; orders: number; paid: number; revenue: number }[] = [];
let historyCount = 0;
try {
  await migrate(db.db, { migrationsFolder: fileURLToPath(new URL('../packages/database/drizzle', import.meta.url)) });
  for (const [i, label] of owners.entries()) {
    await db.client.begin(async raw => {
      const sql = raw as unknown as Sql;
      const name = `Fixture ${label}`;
      const { organizationId: org, outletId: firstOutlet } = await provisionOrganization(sql, name, 'Outlet 1');
      const [owner] = await sql`insert into users (email,display_name,password_hash) values (${`pemilik${i + 1}@fixture.test`},${`Pemilik ${name}`},${hash}) returning id`;
      await assignOwner(sql, org, owner!.id);
      await sql`insert into owner_invitations (organization_id,outlet_id,request_id,request_fingerprint,accepted_at,setup_step)
        values (${org},${firstOutlet},${randomUUID()},'benchmark-fixture',now(),2)`;
      await sql`insert into subscription_payments (organization_id,request_id,package,outlet_limit,amount,paid_at,active_until)
        values (${org},${randomUUID()},'pro',3,147000,${first}::date,now()+interval '90 days')`;
      await sql`update feature_flags set enabled=true where organization_id=${org} and key='payments.qris_static'`;
      const catalogue = [];
      for (const [c, category] of categories.entries()) {
        const [cat] = await sql`insert into categories (organization_id,name,sort_order) values (${org},${category},${c}) returning id`;
        const [ingredient] = await sql`insert into ingredients (organization_id,sku,name,base_unit,unit_cost)
          values (${org},${`BAHAN-${c + 1}`},${`Bahan ${category}`},'g',50) returning id`;
        for (let number = 1; number <= 10; number++) {
          const sku = `${c + 1}-${number}`;
          const productName = `${category} ${number}`;
          const price = 12000 + 2500 * c + 1000 * number;
          const [product] = await sql`insert into products (organization_id,category_id,sku,name,price)
            values (${org},${cat!.id},${sku},${productName},${price}) returning id`;
          const [recipe] = await sql`insert into recipes (product_id,version) values (${product!.id},1) returning id`;
          const grams = 10 + number;
          await sql`insert into recipe_items (recipe_id,ingredient_id,quantity) values (${recipe!.id},${ingredient!.id},${grams})`;
          catalogue.push({ id: product!.id as string, name: productName, price, recipe: recipe!.id as string, ingredient: ingredient!.id as string, grams });
        }
      }
      for (let j = 0; j < 3; j++) {
        const outletName = `Outlet ${j + 1}`;
        const taxPercent = i % 2 ? 10 : 0;
        const servicePercent = j === 1 ? 5 : 0;
        const settings = settingsSchema.parse({ name: `${name} · ${outletName}`, taxPercent, servicePercent, allowNegativeStock: false,
          qrisLabel: 'QRIS simulasi', paymentAccounts: [{ id: randomUUID(), method: 'edc', label: 'EDC simulasi' }] });
        const outlet = j === 0 ? firstOutlet : (await sql`insert into outlets (organization_id,name,code,settings)
          values (${org},${outletName},${`OUTLET-${j + 1}`},${sql.json(settings)}) returning id`)[0]!.id as string;
        if (j === 0) await sql`update outlets set settings=${sql.json(settings)} where id=${outlet}`;
        const device = randomUUID();
        const [cashier] = await sql`insert into users (email,display_name,password_hash)
          values (${`kasir${i + 1}-${j + 1}@fixture.test`},${`Kasir ${outletName}`},${hash}) returning id`;
        await sql`insert into memberships (organization_id,outlet_id,user_id,role_id)
          select ${org},${outlet},${cashier!.id},id from roles where organization_id=${org} and key='cashier'`;
        await sql`insert into devices (id,organization_id,outlet_id,name,platform) values (${device},${org},${outlet},'Terminal fixture','web')`;
        await sql`insert into inventory_movements (organization_id,outlet_id,ingredient_id,type,quantity,occurred_at,created_at,reason)
          select ${org},${outlet},id,'receiving',150000,${new Date(at(1, 450))},${new Date(at(1, 450))},'Stok awal sintetis' from ingredients where organization_id=${org}`;
        let orders = 0, paid = 0, revenue = 0;
        for (let day = 1; day <= days; day++) {
          const shift = randomUUID();
          const volume = 24 + 4 * i + 4 * j + (day % 7 >= 5 ? 8 : 0);
          let cash = 200000;
          const header = { organization_id: org, outlet_id: outlet, cashier_user_id: cashier!.id as string, device_id: device, shift_id: shift };
          const orderRows = [], lines = [], payments = [], reversals = [], movements = [];
          for (let sale = 0; sale < volume; sale++) {
            const id = randomUUID();
            const time = new Date(at(day, 480 + 12 * sale));
            const mode = (sale + day + i * 3 + j * 5) % 16;
            const type = mode === 4 ? 'gofood' : mode === 5 ? 'grabfood' : mode % 3 === 0 ? 'dine_in' : 'takeaway';
            const status = mode === 14 ? 'voided' : mode === 15 ? 'refunded' : 'paid';
            const picks = [catalogue[(sale + day + 7 * j) % 50]!, catalogue[(3 * sale + day + 11) % 50]!];
            const items = picks.slice(0, sale % 3 === 0 ? 1 : 2).map((p, k) => {
              const quantity = k === 0 ? 1 + sale % 3 : 1;
              movements.push({ organization_id: org, outlet_id: outlet, ingredient_id: p.ingredient, type: 'sale', quantity: -quantity * p.grams, reference_type: 'order', reference_id: id, actor_user_id: cashier!.id, occurred_at: time, created_at: time });
              if (status !== 'paid') movements.push({ ...movements.at(-1)!, type: 'adjustment', reference_type: 'reversal', quantity: quantity * p.grams });
              return { id: randomUUID(), order_id: id, product_id: p.id, recipe_id: p.recipe, product_name_snapshot: p.name, quantity, paid_quantity: quantity, unit_price: p.price, line_total: p.price * quantity };
            });
            const subtotal = items.reduce((s, row) => s + row.line_total, 0);
            const discount = mode === 6 ? 3000 : mode === 7 ? Math.round(subtotal * 0.1) : 0;
            const taxable = subtotal - discount;
            const tax = Math.round(taxable * taxPercent / 100);
            const service = type === 'dine_in' ? Math.round(taxable * servicePercent / 100) : 0;
            const order = { subtotal, discount_total: discount, discount_label: discount ? 'Promo fixture' : '', tax_total: tax, service_total: service, grand_total: taxable + tax + service };
            const { grand_total: total } = order;
            orderRows.push({ ...header, ...order, id, order_number: `BENCH-${day}-${sale + 1}`, status, order_type: type, table_number: type === 'dine_in' ? String(sale % 20 + 1) : '',
              discount_type: mode === 6 ? 'fixed' : mode === 7 ? 'percent' : '', discount_value: mode === 6 ? 3000 : mode === 7 ? 10 : 0,
              cost_total: items.reduce((s, row, k) => s + row.quantity * picks[k]!.grams * 50, 0), fulfillment: status === 'voided' ? 'queued' : type === 'dine_in' ? 'served' : 'ready',
              receipt_settings: sql.json(settings), idempotency_key: id, client_created_at: time, server_received_at: time, created_at: time, updated_at: time });
            lines.push(...items);
            const method = type === 'gofood' || type === 'grabfood' ? type : mode === 1 || mode === 8 ? 'qris_static' : mode === 2 ? 'edc' : 'cash';
            const split = mode === 8 || mode === 9;
            const parts = split ? [{ method: 'cash', amount: Math.floor(total / 2) }, { method, amount: Math.ceil(total / 2) }] : [{ method, amount: total }];
            const groupId = randomUUID();
            for (const [k, part] of parts.entries()) {
              const splitBill = mode === 9;
              payments.push({ ...part, id: randomUUID(), order_id: id, status: status === 'paid' ? 'paid' : 'refunded', tendered: part.amount,
                external_reference: ['edc', 'gofood', 'grabfood'].includes(part.method) ? `SIM-${day}-${sale + 1}` : null,
                provider_name: part.method === 'edc' ? 'EDC simulasi' : part.method === 'qris_static' ? 'QRIS simulasi' : '',
                split_mode: splitBill ? 'amount' : 'full', receipt_snapshot: sql.json({
                  groupId: splitBill ? randomUUID() : groupId, order, items: items.map(item => ({ ...item, note: '', modifiers: [] })),
                  totalAtPayment: total, paidBefore: splitBill && k ? parts[0]!.amount : 0,
                  remainingAfter: splitBill && k === 0 ? parts[1]!.amount : 0,
                }), idempotency_key: `${id}:${k}`, paid_at: time, created_at: time, updated_at: time });
              if (status === 'paid' && part.method === 'cash') cash += part.amount;
            }
            if (status === 'paid') { paid++; revenue += total; }
            else reversals.push({ order_id: id, actor_user_id: cashier!.id, type: status === 'voided' ? 'void' : 'refund', reason: 'Skenario sintetis benchmark', restock: true, created_at: time });
            orders++;
          }
          const cashExpense = day % 5 === 0 ? 15000 : 0;
          await sql`insert into shifts (id,organization_id,outlet_id,user_id,opening_cash,expected_cash,closing_cash,opened_at,closed_at,note)
            values (${shift},${org},${outlet},${cashier!.id},200000,${cash - cashExpense},${cash - cashExpense - (day % 9 === 0 ? 5000 : 0)},${new Date(at(day, 470))},${new Date(at(day, 1230))},'Shift sintetis')`;
          if (cashExpense) await sql`insert into cash_movements (shift_id,actor_user_id,amount,reason,created_at)
            values (${shift},${cashier!.id},${-cashExpense},'Kas keluar fixture',${new Date(at(day, 750))})`;
          await sql`insert into orders ${sql(orderRows)}`;
          await sql`insert into order_items ${sql(lines)}`;
          await sql`insert into payments ${sql(payments)}`;
          if (reversals.length) await sql`insert into reversals ${sql(reversals)}`;
          await sql`insert into inventory_movements ${sql(movements)}`;
        }
        await sql`insert into shifts (organization_id,outlet_id,user_id,opening_cash,note) values (${org},${outlet},${cashier!.id},200000,'Shift siap benchmark')`;
        checks.push({ owner: owner!.id, outlet, org, orders, paid, revenue });
        historyCount += orders;
      }
    });
    console.log(`Seed complete: ${label}`);
  }
  app = await buildApp({ NODE_ENV: 'test', API_HOST: '127.0.0.1', API_PORT: 4109, DATABASE_URL: fixtureUrl.href,
    WEB_ORIGIN: 'http://localhost:3109', JWT_SECRET: randomUUID() + randomUUID() });
  await app.ready();
  // Verify real reports against independent totals, one token per outlet.
  for (const check of checks) {
    const { accessToken } = await issueSession(app, db.client, check.owner, check.org, check.outlet);
    const headers = { authorization: `Bearer ${accessToken}` };
    const report = await app.inject({ url: `/v1/reports?from=${first}&to=${last}`, headers });
    assert.equal(report.statusCode, 200, report.body.slice(0, 250));
    const { rows, totals } = report.json();
    assert.equal(rows.length, check.orders);
    assert.equal(totals.orders, check.paid);
    assert.equal(totals.revenue, check.revenue);
    const me = (await app.inject({ url: '/v1/auth/me', headers })).json();
    assert.equal(me.user.subscription.package, 'pro');
    assert.equal(me.outlets.length, 3);
  }
  const [coverage] = await db.client`select (select count(*)::int from organizations) as clients,
    (select count(*)::int from outlets) as outlets, (select count(*)::int from products) as products,
    (select count(*)::int from payments) as payments, (select count(*)::int from reversals) as reversals,
    (select count(*)::int from shifts where closed_at is not null) as closed_shifts`;
  assert.equal(coverage!.clients, 5);
  assert.equal(coverage!.outlets, 15);
  assert.equal(coverage!.products, 250);
  assert.equal(coverage!.closed_shifts, 15 * days);
  console.log(JSON.stringify({ database, first, last, days, historyCount, ...coverage, reportsVerified: checks.length }));
} finally {
  await app?.close();
  await db.close();
}
