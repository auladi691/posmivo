import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema.js';

export type Database = ReturnType<typeof createDatabase>['db'];

export function createDatabase(databaseUrl: string) {
  const transactionPool = new URL(databaseUrl).port === '6543';
  const client = postgres(databaseUrl, {
    max: process.env.VERCEL === '1' ? 1 : 10,
    prepare: !transactionPool,
  });
  // Drizzle changes JSON serializers on its client. Keep the tagged SQL client
  // independent so sql.json still serializes structured payloads correctly.
  const drizzleClient = postgres(databaseUrl, {
    max: process.env.VERCEL === '1' ? 1 : 5,
    prepare: !transactionPool,
  });
  const db = drizzle(drizzleClient, { schema });
  return {
    db,
    client,
    close: async () => {
      await Promise.all([client.end(), drizzleClient.end()]);
    },
  };
}

export type Sql = ReturnType<typeof createDatabase>['client'];

export * from './schema.js';
