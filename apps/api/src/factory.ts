import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import Fastify, { type FastifyInstance } from 'fastify';
import { ZodError } from 'zod';
import type { AppConfig } from './config.js';
import { adminRoutes } from './modules/admin.js';
import { authRoutes } from './modules/auth/routes.js';
import { pinRoutes } from './modules/auth/pin.js';
import { dataTransferRoutes } from './modules/data-transfer.js';
import { catalogRoutes } from './modules/catalog.js';
import { healthRoutes } from './modules/health/routes.js';
import { reportRoutes } from './modules/reports.js';
import { offlineRoutes } from './modules/offline.js';
import { salesRoutes } from './modules/sales.js';
import { printingRoutes } from './modules/printing.js';
import { notificationRoutes } from './modules/notifications.js';
import { databasePlugin } from './plugins/database.js';
import { securityPlugin } from './plugins/security.js';
import type {} from './types/fastify.js';

export async function buildApp(config: AppConfig) {
  const app = Fastify({
    logger: config.NODE_ENV !== 'test' || process.env.TEST_DEBUG === '1',
    bodyLimit: 5 * 1024 * 1024,
  });

  return configureApp(app, config);
}

export async function configureApp(app: FastifyInstance, config: AppConfig) {
  app.decorate('config', config);

  await app.register(cors, { origin: config.WEB_ORIGIN, credentials: true });
  await app.register(helmet);
  await app.register(rateLimit, { max: 600, timeWindow: '1 minute' });
  await app.register(databasePlugin);
  await app.register(securityPlugin);

  app.setErrorHandler((error, _request, reply) => {
    app.log.error(error);
    if (error instanceof ZodError)
      return reply.code(400).send({
        message: 'Data tidak valid.',
        details: error.issues.map((i) => ({
          path: i.path.join('.'),
          message: i.message,
        })),
      });
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      ['23505', '23503', '23514'].includes(String(error.code))
    )
      return reply.code(409).send({
        message:
          'Data bentrok, referensi tidak tersedia, atau nilai tidak valid.',
      });
    const statusCode =
      typeof error === 'object' && error !== null && 'statusCode' in error
        ? Number(error.statusCode)
        : 500;
    const message =
      error instanceof Error ? error.message : 'Terjadi kesalahan internal.';
    return reply.code(statusCode).send({
      code:
        statusCode === 409 &&
        typeof error === 'object' &&
        error !== null &&
        'publicCode' in error &&
        error.publicCode === 'PRINT_RESULT_UNCERTAIN'
          ? 'PRINT_RESULT_UNCERTAIN'
          : statusCode < 500
            ? 'REQUEST_FAILED'
            : 'INTERNAL_ERROR',
      message: statusCode < 500 ? message : 'Terjadi kesalahan internal.',
    });
  });

  await app.register(healthRoutes, { prefix: '/v1' });
  await app.register(authRoutes, { prefix: '/v1/auth' });
  await app.register(pinRoutes, { prefix: '/v1' });
  await app.register(catalogRoutes, { prefix: '/v1' });
  await app.register(dataTransferRoutes, { prefix: '/v1' });
  await app.register(salesRoutes, { prefix: '/v1' });
  await app.register(offlineRoutes, { prefix: '/v1' });
  await app.register(printingRoutes, { prefix: '/v1' });
  await app.register(notificationRoutes, { prefix: '/v1' });
  await app.register(adminRoutes, { prefix: '/v1' });
  await app.register(reportRoutes, { prefix: '/v1' });
  return app;
}
