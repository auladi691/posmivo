// Isolated emulator fixture. Never imports or copies operational data.
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { writeFileSync } from 'node:fs';
import { createDatabase } from '../packages/database/src/index.ts';
import { createRequire } from 'node:module';
const { migrate } = createRequire(
  new URL('../apps/api/package.json', import.meta.url),
)('drizzle-orm/postgres-js/migrator');
import { buildApp } from '../apps/api/src/factory.ts';
process.loadEnvFile(new URL('../.env', import.meta.url));
const base = new URL(process.env.DATABASE_URL!);
if (!['localhost', '127.0.0.1'].includes(base.hostname))
  throw Error('UAT requires a local PostgreSQL admin connection');
base.pathname = '/postgres';
const admin = createDatabase(base.toString());
const name = `pos_offline_uat_${randomUUID().replaceAll('-', '')}`;
await admin.client`create database ${admin.client(name)}`;
base.pathname = `/${name}`;
const db = createDatabase(base.toString());
await migrate(db.db, {
  migrationsFolder: fileURLToPath(
    new URL('../packages/database/drizzle', import.meta.url),
  ),
});
process.env.POSMIVO_OFFLINE_OPERATIONS = '1';
const app = await buildApp({
  NODE_ENV: 'test',
  POSMIVO_OFFLINE_OPERATIONS: '1',
  API_HOST: '127.0.0.1',
  API_PORT: 4101,
  DATABASE_URL: base.toString(),
  JWT_SECRET: randomUUID() + randomUUID(),
  WEB_ORIGIN: 'http://10.0.2.2:3101',
});
let token = '';
async function call(method: string, path: string, body?: unknown) {
  const r = await app.inject({
    method: method as 'GET',
    url: `/v1${path}`,
    headers: {
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      'idempotency-key': randomUUID(),
    },
    payload: body as never,
  });
  if (r.statusCode !== 200) throw Error(`${path}: ${r.body}`);
  return r.json();
}
const password = randomUUID();
token = (
  await call('POST', '/auth/setup', {
    businessName: 'Posmivo Offline UAT',
    outletName: 'Tablet Test',
    displayName: 'Kasir UAT',
    email: 'uat@posmivo.test',
    password,
  })
).accessToken;
const bar = await call('POST', '/categories', { name: 'Minuman' }),
  kitchen = await call('POST', '/categories', { name: 'Makanan' });
const ingredient = await call('POST', '/ingredients', {
  name: 'Bahan uji',
  baseUnit: 'g',
  unitCost: 10,
  initialQuantity: 10000,
});
for (const [name, price, category] of [
  ['Kopi UAT', 20000, bar.id],
  ['Snack UAT', 15000, kitchen.id],
] as const) {
  const p = await call('POST', '/products', {
    name,
    price,
    categoryId: category,
  });
  await call('PUT', `/products/${p.id}/recipe`, {
    items: [{ ingredientId: ingredient.id, quantity: 10 }],
  });
}
await db.client`update feature_flags set enabled=true where key='offline_sales'`;
const me = await call('GET', '/auth/me');
await db.client`update organizations set settings=settings || ${db.client.json({ productionPrintMode: 'stations', barCategoryIds: [bar.id], kitchenCategoryIds: [kitchen.id], customerAutoPrint: true, barAutoPrint: true, kitchenAutoPrint: true, taxPercent: 0, servicePercent: 0 })} where id=${me.user.organizationId}`;
writeFileSync(
  '/tmp/posmivo-offline-uat-private.json',
  JSON.stringify({ database: name, email: 'uat@posmivo.test', password }),
  { mode: 0o600 },
);
await app.listen({ host: '127.0.0.1', port: 4101 });
console.log(
  'Isolated offline UAT API ready on 4101. Production/local operational databases were not touched.',
);
process.on('SIGINT', async () => {
  await app.close();
  await db.close();
  await admin.client`drop database if exists ${admin.client(name)}`;
  await admin.close();
  process.exit();
});
