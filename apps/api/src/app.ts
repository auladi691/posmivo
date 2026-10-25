import { loadConfig } from './config.js';
import { buildApp } from './factory.js';

const config = loadConfig();
const app = await buildApp(config);

app.listen({ host: config.API_HOST, port: config.API_PORT });
