import Fastify from 'fastify';
import { loadConfig } from './config.js';
import { configureApp } from './factory.js';

const config = loadConfig();
const app = Fastify({ logger: config.NODE_ENV !== 'test' });

await configureApp(app, config);

app.listen({ host: config.API_HOST, port: config.API_PORT });

export default app;
