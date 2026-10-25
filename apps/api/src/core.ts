import { createHash } from 'node:crypto';
import type { Sql } from '@pos/database';
import type { FastifyRequest } from 'fastify';
import { z } from 'zod';
import {
  defaultTableCount,
  halmitBrand,
  isBrandLogoUrl,
  isQrisImageUrl,
  maxTableCount,
} from '@pos/contracts';
export const id = z.string().uuid();
export const name = z.string().trim().min(1).max(160);
export const money = z.coerce.number().int().min(0).max(100_000_000);
export const amount = z.coerce.number().finite().min(0).max(100_000_000);
export const routeId = (request: FastifyRequest) =>
  z.object({ id }).parse(request.params).id;
export function fail(statusCode: number, message: string): never {
  throw Object.assign(new Error(message), { statusCode });
}
export function permission(request: FastifyRequest, key: string) {
  if (!request.user.permissions.includes(key as never))
    fail(403, 'Anda tidak memiliki izin untuk tindakan ini.');
}
export function feature(request: FastifyRequest, key: string) {
  if (!request.user.features.includes(key))
    fail(403, `Fitur ${key} sedang dinonaktifkan.`);
}
export async function audit(
  sql: Sql,
  request: FastifyRequest,
  action: string,
  entity: string,
  entityId: string,
  metadata: Record<string, unknown> = {},
) {
  await sql`insert into audit_logs (organization_id,outlet_id,actor_user_id,action,entity_type,entity_id,metadata,ip_address,user_agent) values (${request.user.organizationId},${request.user.outletId},${request.user.sub},${action},${entity},${entityId},${sql.json(metadata as never)},${request.ip},${request.headers['user-agent'] ?? ''})`;
}
// Serialize tenant mutations, including checkout, stock-count and refund races.
export async function mutate(
  sql: Sql,
  request: FastifyRequest,
  operation: (tx: Sql) => Promise<unknown>,
) {
  const key = z
    .string()
    .min(16)
    .max(128)
    .parse(request.headers['idempotency-key']);
  const hash = createHash('sha256')
    .update(
      JSON.stringify([
        request.user.sub,
        request.user.outletId,
        request.method,
        request.url,
        request.body,
      ]),
    )
    .digest('hex');
  return sql.begin(async (transaction) => {
    const tx = transaction as unknown as Sql;
    await tx`select pg_advisory_xact_lock(hashtextextended(${request.user.organizationId},0))`;
    const [previous] =
      await tx`select * from idempotency_records where organization_id=${request.user.organizationId} and key=${key}`;
    if (previous) {
      if (previous.request_hash !== hash)
        fail(409, 'Kunci permintaan telah digunakan untuk data berbeda.');
      return previous.response;
    }
    const result = await operation(tx);
    await tx`insert into idempotency_records (organization_id,key,request_hash,status_code,response,expires_at) values (${request.user.organizationId},${key},${hash},200,${tx.json(result as never)},now()+interval '90 days')`;
    return result as never;
  });
}
export function csvCell(value: unknown) {
  let text = String(value ?? '');
  if (/^[=+@\-\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}
export const settingsSchema = z.object({
  name,
  address: z.string().max(500).default(''),
  receiptFooter: z
    .string()
    .max(300)
    .default('Terima kasih. Sampai jumpa kembali.'),
  customerAutoPrint: z.boolean().default(false),
  staffAutoPrint: z.boolean().default(false),
  staffTicketTitle: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .default('TIKET DAPUR / BARISTA'),
  logoUrl: z
    .string()
    .max(2_000_000)
    .refine(
      (value) => value === '' || isBrandLogoUrl(value),
      'Unggah berkas logo (PNG, JPG, atau WebP) atau gunakan logo bawaan.',
    )
    .default(''),
  mapsUrl: z
    .union([z.literal(''), z.string().url().startsWith('https://')])
    .default(''),
  accentColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .default(halmitBrand.accentColor),
  taxPercent: z.number().min(0).max(30).default(0),
  servicePercent: z.number().min(0).max(30).default(0),
  qrisLabel: z.string().trim().min(2).max(60).default('QRIS utama'),
  qrisImageUrl: z
    .string()
    .max(5_000_000)
    .refine(
      (value) => isQrisImageUrl(value),
      'Gunakan berkas gambar (PNG/JPG/WebP) atau tautan HTTPS yang valid.',
    )
    .default(''),
  allowNegativeStock: z.boolean().default(false),
  paymentAccounts: z
    .array(
      z
        .object({
          id: z.string().uuid(),
          label: z.string().trim().min(2).max(60),
          method: z.enum(['qris_static', 'edc']),
          imageUrl: z.string().max(500_000).refine(isQrisImageUrl).default(''),
        })
        .refine(
          (account) =>
            account.method !== 'qris_static' || Boolean(account.imageUrl),
          'Unggah gambar QRIS untuk pilihan ini.',
        ),
    )
    .max(8)
    .default([])
    .refine(
      (accounts) =>
        new Set(accounts.map((account) => account.id)).size === accounts.length,
      'ID pilihan pembayaran harus berbeda.',
    ),
  tableCount: z
    .number()
    .int()
    .min(1)
    .max(maxTableCount)
    .default(defaultTableCount),
  discountPresets: z
    .array(
      z.object({
        id: z.string().uuid(),
        label: z.string().trim().min(2).max(80),
        type: z.enum(['fixed', 'percent']),
        value: z.number().positive().max(100_000_000),
      }),
    )
    .max(20)
    .default([])
    .superRefine((presets, context) => {
      for (const [index, preset] of presets.entries()) {
        if (preset.type === 'percent' && preset.value > 100) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Diskon persen maksimal 100%.',
            path: [index, 'value'],
          });
        }
      }
    }),
});
