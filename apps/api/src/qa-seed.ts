import { randomUUID } from 'node:crypto';
import { buildApp } from './factory.js';

// Deliberately test-only: never seed the user's operational database.
const databaseUrl = process.env.TEST_DATABASE_URL;
if (!databaseUrl || !new URL(databaseUrl).pathname.endsWith('_test'))
  throw new Error(
    'TEST_DATABASE_URL must identify a dedicated database ending in _test.',
  );
const app = await buildApp({
  NODE_ENV: 'test',
  API_HOST: '127.0.0.1',
  API_PORT: 4001,
  DATABASE_URL: databaseUrl,
  JWT_SECRET: 'test-only-012345678901234567890123456789',
  WEB_ORIGIN: 'http://localhost:3000',
});
let token = '';
async function call(
  path: string,
  body: Record<string, unknown>,
  method: 'POST' | 'PUT' = 'POST',
) {
  const response = await app.inject({
    method,
    url: '/v1' + path,
    headers: {
      authorization: 'Bearer ' + token,
      'idempotency-key': randomUUID(),
    },
    payload: body,
  });
  if (response.statusCode !== 200) throw new Error(response.body);
  return response.json();
}
try {
  const state = await app.inject('/v1/auth/setup');
  if (state.json().initialized)
    throw new Error('QA database is not empty. No data has been replaced.');
  const auth = await call('/auth/setup', {
    businessName: 'Kedai · Uji Coba',
    outletName: 'Jakarta · QA',
    displayName: 'Penguji',
    email: 'qa@example.test',
    password: 'qa-local-only-2026',
  });
  token = auth.accessToken;
  const coffee = await call('/categories', { name: 'Kopi' }),
    other = await call('/categories', { name: 'Non-kopi' });
  const beans = await call('/ingredients', {
    name: 'Espresso blend',
    sku: 'BEANS',
    baseUnit: 'g',
    unitCost: 180,
    reorderPoint: 500,
  });
  const milk = await call('/ingredients', {
    name: 'Susu segar',
    sku: 'MILK',
    baseUnit: 'ml',
    unitCost: 20,
    reorderPoint: 1000,
  });
  for (const [ingredientId, quantity] of [
    [beans.id, 5000],
    [milk.id, 10000],
  ])
    await call('/inventory/movements', {
      ingredientId,
      quantity,
      type: 'receiving',
      reason: 'Persediaan skenario pengujian',
    });
  for (const [name, sku, price, categoryId, milkQty] of [
    ['Espresso', 'ESP', 22000, coffee.id, 0],
    ['Flat white', 'FW', 32000, coffee.id, 120],
    ['Kopi susu gula aren', 'KSGA', 28000, coffee.id, 150],
    ['Iced latte', 'LATTE', 30000, coffee.id, 160],
    ['Cokelat', 'CHOCO', 28000, other.id, -1],
  ]) {
    const p = await call('/products', { name, sku, price, categoryId });
    if (Number(milkQty) >= 0)
      await call(
        '/products/' + p.id + '/recipe',
        {
          items: [
            { ingredientId: beans.id, quantity: 18 },
            ...(Number(milkQty)
              ? [{ ingredientId: milk.id, quantity: milkQty }]
              : []),
          ],
        },
        'PUT',
      );
    await call('/products/' + p.id + '/options', {
      name: 'Extra shot',
      price: 6000,
      ingredientId: beans.id,
      quantity: 18,
    });
  }
  console.log(
    'QA fixture ready. Login qa@example.test / qa-local-only-2026 (test database only).',
  );
} finally {
  await app.close();
}
