import Fastify from 'fastify';
import { loadConfig } from './config.js';
import { buildApp } from './factory.js';

const config = loadConfig();
const app = await buildApp(config, Fastify);

await app.listen({ host: config.API_HOST, port: config.API_PORT });

export default app;
