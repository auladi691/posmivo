import cors from '@fastify/cors';
import { createHash, randomUUID } from 'node:crypto';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import Fastify, { type FastifyInstance } from 'fastify';
import { ZodError } from 'zod';
import type { AppConfig } from './config.js';
import { adminRoutes } from './modules/admin.js';
import { authRoutes } from './modules/auth/routes.js';
import { registerEmailCodes, resendEmailCode, type DeliverEmailCode } from './modules/auth/email-code.js';
import { pinRoutes } from './modules/auth/pin.js';
import { platformRoutes } from './modules/platform.js';
import { dataTransferRoutes } from './modules/data-transfer.js';
import { catalogRoutes } from './modules/catalog.js';
import { healthRoutes } from './modules/health/routes.js';
import { reportRoutes } from './modules/reports.js';
import { offlineRoutes } from './modules/offline.js';
import { salesRoutes } from './modules/sales.js';
import { selfOrderRoutes } from './modules/self-order.js';
import { printingRoutes } from './modules/printing.js';
import { notificationRoutes } from './modules/notifications.js';
import { databasePlugin } from './plugins/database.js';
import { securityPlugin } from './plugins/security.js';
import type {} from './types/fastify.js';

export async function buildApp(config: AppConfig, deliverEmailCode?: DeliverEmailCode) {
  const app = Fastify({
    genReqId: () => randomUUID(),
    requestIdHeader: false,
    logger: config.NODE_ENV !== 'test' || process.env.TEST_DEBUG === '1',
    bodyLimit: 5 * 1024 * 1024,
  });

  return configureApp(app, config, deliverEmailCode);
}

export async function configureApp(app: FastifyInstance, config: AppConfig, deliverEmailCode?: DeliverEmailCode) {
  app.decorate('config', config);

  await app.register(cors, { origin: config.WEB_ORIGIN, credentials: true });
  await app.register(helmet);
  await app.register(rateLimit, { max: 600, timeWindow: '1 minute' });
  await app.register(databasePlugin);
  await app.register(securityPlugin);

  app.addHook('onResponse', async (request, reply) => {
    if (request.method !== 'POST' || !request.user?.role) return;
    const route = request.routeOptions.url;
    const replay = route === '/v1/offline/replay';
    const category = replay ? 'sync' :
      route === '/v1/sales' || route === '/v1/table-orders/:id/pay' ? 'payment' : undefined;
    if (!category || (reply.statusCode < 500 && !(replay && reply.statusCode === 409))) return;
    const key = request.headers['idempotency-key'];
    if (typeof key !== 'string' || key.length < 16 || key.length > 128) return;
    const hash = createHash('sha256').update(`${route}:${key}`).digest('hex');
    try {
      // ponytail: prune on writes; move retention off the request path if volume grows.
      await app.sql`with expired as (
        delete from support_failure_signals where detected_at < clock_timestamp()-interval '7 days'
      ) insert into support_failure_signals (organization_id,category,operation_hash)
        values (${request.user.organizationId},${category},${hash}) on conflict do nothing`;
    } catch {
      request.log.warn({ route }, 'Support telemetry unavailable');
    }
  });

  app.setErrorHandler((error, request, reply) => {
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
    if (statusCode >= 500) {
      const errorCode = (error as { code?: unknown }).code;
      request.log.error({ referenceCode: request.id, route: request.routeOptions.url, statusCode,
        errorCode: typeof errorCode === 'string' && /^[A-Z0-9_]{1,64}$/.test(errorCode) ? errorCode : undefined,
      }, 'Internal request failure');
    }
    const message =
      error instanceof Error ? error.message : 'Terjadi kesalahan internal.';
    const publicCode = typeof error === 'object' && error !== null && 'publicCode' in error
      ? error.publicCode
      : undefined;
    return reply.code(statusCode).send({
      code: (statusCode === 409 && (publicCode === 'PRINT_RESULT_UNCERTAIN' || publicCode === 'FREE_PILOT_FULL')) ||
        (statusCode === 403 && ['SALES_ACCESS_ENDED', 'ORGANIZATION_SUSPENDED', 'ORGANIZATION_CLOSED'].includes(String(publicCode)))
        ? publicCode
        : statusCode < 500 ? 'REQUEST_FAILED' : 'INTERNAL_ERROR',
      message: statusCode < 500 ? message : 'Terjadi kesalahan internal.',
      ...(statusCode >= 500 ? { referenceCode: request.id } : {}),
    });
  });

  await app.register(healthRoutes, { prefix: '/v1' });
  await app.register(authRoutes, { prefix: '/v1/auth' });
  registerEmailCodes(app, deliverEmailCode ?? (config.RESEND_API_KEY && config.EMAIL_FROM
    ? resendEmailCode(config.RESEND_API_KEY, config.EMAIL_FROM) : undefined));
  await app.register(platformRoutes, { prefix: '/v1' });
  await app.register(pinRoutes, { prefix: '/v1' });
  await app.register(catalogRoutes, { prefix: '/v1' });
  await app.register(dataTransferRoutes, { prefix: '/v1' });
  await app.register(salesRoutes, { prefix: '/v1' });
  await app.register(selfOrderRoutes, { prefix: '/v1' });
  await app.register(offlineRoutes, { prefix: '/v1' });
  await app.register(printingRoutes, { prefix: '/v1' });
  await app.register(notificationRoutes, { prefix: '/v1' });
  await app.register(adminRoutes, { prefix: '/v1' });
  await app.register(reportRoutes, { prefix: '/v1' });
  return app;
}
