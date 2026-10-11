import { buildApp } from './app.js';
import type {} from './types/fastify.js';
import { loadConfig } from './config.js';

try {
  process.loadEnvFile(new URL('../../../.env', import.meta.url));
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
}

const config = loadConfig();
const app = await buildApp(config);

if (process.env.VERCEL !== '1') {
  await app.listen({ host: config.API_HOST, port: config.API_PORT });

  for (const signal of ['SIGTERM', 'SIGINT'])
    process.on(signal, async () => {
      await app.close();
      process.exit(0);
    });
}

export default app;
