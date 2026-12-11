// Run with pnpm exec tsx scripts/local-outlet-load.ts and a loopback TEST_DATABASE_URL.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createDatabase } from '../packages/database/src/index.ts';
import { buildApp } from '../apps/api/src/factory.ts';

const url = new URL(process.env.TEST_DATABASE_URL!);
assert(['127.0.0.1', 'localhost'].includes(url.hostname));
const admin = createDatabase(url.href);
const name = `pos_load_${randomUUID().replaceAll('-', '')}`;
await admin.client`create database ${admin.client(name)}`;
url.pathname = `/${name}`;
const db = createDatabase(url.href);
let app: Awaited<ReturnType<typeof buildApp>> | undefined;
try {
  const { migrate } = createRequire(new URL('../apps/api/package.json', import.meta.url))('drizzle-orm/postgres-js/migrator');
  await migrate(db.db, { migrationsFolder: fileURLToPath(new URL('../packages/database/drizzle', import.meta.url)) });
  app = await buildApp({ NODE_ENV: 'test', API_HOST: '127.0.0.1', API_PORT: 4109, DATABASE_URL: url.href,
    WEB_ORIGIN: 'http://localhost', JWT_SECRET: randomUUID() + randomUUID() });
  const origin = await app.listen({ host: '127.0.0.1', port: 0 });
  const samples = new Map<string, number[]>();
  async function call(path: string, token = '', body?: object, label?: string, key = randomUUID()) {
    const start = performance.now();
    const response = await fetch(`${origin}/v1${path}`, { method: body ? 'POST' : 'GET', redirect: 'error',
      headers: { authorization: `Bearer ${token}`, 'idempotency-key': key, ...(body && { 'content-type': 'application/json' }) }, body: JSON.stringify(body) });
    const value = await response.json();
    assert.equal(response.status, 200, `${path}: ${response.status} ${value.message ?? ''}`);
    if (label) { const times = samples.get(label) ?? []; times.push(performance.now() - start); samples.set(label, times); }
    return value;
  }
  const credentials = { email: 'load@fixture.test', password: randomUUID() };
  const owner = (await call('/auth/setup', '', { ...credentials, businessName: 'Benchmark', outletName: 'Utama', displayName: 'Pemilik UAT' })).accessToken;
  const outlets = [(await call('/auth/me', owner)).user.outletId];
  for (const code of ['QA02', 'QA03']) outlets.push((await call('/outlets', owner, { code, name: code })).id);
  const product = await call('/products', owner, { name: 'Kopi ukur', price: 20000 });
  const ingredient = await call('/ingredients', owner, { name: 'Biji ukur', baseUnit: 'g', unitCost: 10, initialQuantity: 1000 });
  const recipe = await app.inject({ method: 'PUT', url: `/v1/products/${product.id}/recipe`, headers: { authorization: `Bearer ${owner}`, 'idempotency-key': randomUUID() }, payload: { items: [{ ingredientId: ingredient.id, quantity: 10 }] } });
  assert.equal(recipe.statusCode, 200, recipe.body);
  const clients = [];
  for (const outletId of outlets) {
    const login = await call('/auth/login', '', credentials);
    const { accessToken } = await call('/auth/switch', login.accessToken, { outletId });
    const deviceId = randomUUID();
    await call('/devices', accessToken, { id: deviceId, name: 'Kasir ukur', platform: 'web', register: true });
    await call('/shifts', accessToken, { openingCash: 0 });
    const user = (await call('/auth/me', accessToken)).user;
    assert.equal(user.outletId, outletId);
    if (outletId !== outlets[0]) await db.client`insert into inventory_movements (organization_id,outlet_id,ingredient_id,type,quantity,actor_user_id,occurred_at) values (${user.organizationId},${outletId},${ingredient.id},'receiving',1000,${user.sub},now())`;
    clients.push({ token: accessToken, deviceId });
  }
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
  const start = performance.now(), cpu = process.cpuUsage();
  let rss = process.memoryUsage.rss();
  const monitor = setInterval(() => { rss = Math.max(rss, process.memoryUsage.rss()); }, 50);
  try {
    await Promise.all(clients.map(async ({ token, deviceId }) => {
      for (let i = 0; i < 32; i++) {
        const transactionId = randomUUID(), key = randomUUID();
        const sale = { transactionId, deviceId, createdAt: new Date().toISOString(), orderType: 'takeaway', items: [{ productId: product.id, quantity: 1 }], method: 'cash', tendered: 25000, expectedTotal: 20000 };
        const [paid, retry] = await Promise.all([call('/sales', token, sale, 'sale', key), call('/sales', token, sale, 'retry', key), call(`/reports?from=${day}&to=${day}`, token, undefined, 'report')]);
        assert.equal(paid.id, transactionId); assert.equal(paid.change, 5000); assert.deepEqual(paid, retry);
      }
    }));
  } finally { clearInterval(monitor); }
  const elapsed = performance.now() - start, used = process.cpuUsage(cpu);
  const ledger = await db.client`select o.outlet_id, count(*)::int as payments, sum(p.amount)::int as amount from payments p join orders o on o.id=p.order_id group by o.outlet_id`;
  assert.equal(ledger.length, 3);
  for (const row of ledger) { assert.equal(row.payments, 32); assert.equal(row.amount, 640000); }
  for (const [label, times] of samples) {
    times.sort((a, b) => a - b);
    console.log(label, 'n/p50/p95/p99(ms)', times.length, ...[0.5, 0.95, 0.99].map(q => Math.round(times[Math.ceil(times.length * q) - 1]!)));
  }
  console.log({ requests: 288, errors: 0, seconds: elapsed / 1000, requestsPerSecond: 288000 / elapsed, nodeCpuPercentOfOneCore: (used.user + used.system) / (elapsed * 10), nodePeakRssMiB: rss / 2 ** 20 });
} finally {
  await app?.close(); await db.close();
  await admin.client`drop database ${admin.client(name)}`; await admin.close();
}
