import type { FastifyPluginAsync } from 'fastify';
import { sql } from 'drizzle-orm';

export const healthRoutes: FastifyPluginAsync = async (app) => {
  app.get('/health', async () => ({ status: 'ok', service: 'pos-api' }));
  app.get('/ready', async () => {
    await app.db.execute(sql`select 1`);
    return { status: 'ready' };
  });
};
