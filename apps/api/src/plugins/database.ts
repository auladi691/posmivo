import { createDatabase } from '@pos/database';
import fp from 'fastify-plugin';

export const databasePlugin = fp(async (app) => {
  const connection = createDatabase(app.config.DATABASE_URL);
  app.decorate('db', connection.db);
  app.decorate('sql', connection.client);
  app.addHook('onClose', async () => connection.close());
});

declare module 'fastify' {
  interface FastifyInstance {
    config: import('../config.js').AppConfig;
    sql: import('@pos/database').Sql;
  }
}
