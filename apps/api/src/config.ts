import { z } from 'zod';

const configSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  POSMIVO_OFFLINE_OPERATIONS: z.enum(['0', '1']).optional(),
  API_HOST: z.string().default('0.0.0.0'),
  API_PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(32),
  PIN_LOOKUP_SECRET: z.string().min(32).optional(),
  SUPPORT_WHATSAPP_NUMBER: z.string().regex(/^[1-9]\d{7,14}$/).optional(),
  PRO_QRIS_IMAGE_URL: z.string().trim().min(1).optional(),
  RESEND_API_KEY: z.string().trim().min(1).optional(),
  EMAIL_FROM: z.string().email().optional(),
  WEB_ORIGIN: z.string().url().default('http://localhost:3000'),
});

export type AppConfig = z.infer<typeof configSchema>;

export function loadConfig(
  environment: NodeJS.ProcessEnv = process.env,
): AppConfig {
  const config = configSchema.parse(environment);
  if (Boolean(config.RESEND_API_KEY) !== Boolean(config.EMAIL_FROM))
    throw new Error('Set RESEND_API_KEY and EMAIL_FROM together for verification emails.');
  if (
    config.NODE_ENV === 'production' &&
    (/replace|development|test-only|local-pos/i.test(config.JWT_SECRET) ||
      config.JWT_SECRET.length < 48)
  )
    throw new Error(
      'Production JWT_SECRET must be random, at least 48 characters, and not a development/example secret.',
    );
  if (
    config.NODE_ENV === 'production' &&
    !config.WEB_ORIGIN.startsWith('https://')
  )
    throw new Error('Production WEB_ORIGIN must use HTTPS.');
  return config;
}
