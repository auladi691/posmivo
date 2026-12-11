// Local visual fixture only: 12 synthetic cash sales, each retried with its original key.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const config = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const base = new URL(process.argv[3]);
assert.match(config.database, /^pos_visual_fixture_/);
assert.equal(base.origin, `http://127.0.0.1:${Number(new URL(config.baseUrl).port) + 1000}`);
const times = new Map();
let token = '';
async function call(path, data, key = crypto.randomUUID(), label) {
  const start = performance.now();
  const response = await fetch(new URL(`/v1${path}`, base), {
    method: data ? 'POST' : 'GET', redirect: 'error',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: data && JSON.stringify(data),
  });
  assert.equal(response.status, 200, `${path}: ${response.status}`);
  const result = response.headers.get('content-type')?.includes('json') ? await response.json() : await response.arrayBuffer();
  if (label) {
    if (!times.has(label)) times.set(label, []);
    times.get(label).push(performance.now() - start);
  }
  return result;
}
token = (await call('/auth/login', { email: config.email, password: config.password })).accessToken;
const { products } = await call('/catalog');
const product = products.find(p => p.sku === 'MNU-001' && p.name === 'Americano');
assert.equal(Number(product?.price), 22000);
const deviceId = crypto.randomUUID();
await call('/devices', { id: deviceId, name: 'Uji beban fixture', platform: 'web', register: true });
for (let i = 0; i < 12; i++) {
  const key = crypto.randomUUID();
  const data = { transactionId: crypto.randomUUID(), deviceId, orderType: 'takeaway', items: [{ productId: product.id, quantity: 1 }], method: 'cash', expectedTotal: 22000, tendered: 25000, createdAt: new Date().toISOString() };
  const [first, replay] = await Promise.all([
    call('/sales', data, key, 'sale'), call('/sales', data, key, 'retry'),
    call('/reports?from=2026-11-21&to=2026-11-28', undefined, undefined, 'report'),
    call('/data-transfer/menu/export', undefined, undefined, 'export'),
  ]);
  assert.equal(first.id, data.transactionId);
  assert.equal(first.change, 3000);
  assert.deepEqual(replay, first);
}
for (const [label, samples] of times) {
  samples.sort((a, b) => a - b);
  console.log(`${label}: n=${samples.length} p50=${Math.round(samples[5])}ms p95=${Math.round(samples[11])}ms`);
}
