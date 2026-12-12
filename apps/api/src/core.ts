import { createHash } from 'node:crypto';
import type { Sql } from '@pos/database';
import type { FastifyRequest } from 'fastify';
import { z } from 'zod';
import {
  defaultTableCount,
  posmivoBrand,
  isBrandLogoUrl,
  isQrisImageUrl,
  maxTableCount,
  salesAccessEnded,
  salesAccessEndedMessage,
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
export async function requireNewSales(sql: Sql, request: FastifyRequest, replayCreatedAt?: string) {
  const [org] = await sql`select suspended_at, closed_at from organizations where id=${request.user.organizationId}`;
  if (org?.closed_at)
    throw Object.assign(new Error('Organisasi sudah ditutup atas permintaan pemilik. Data riwayat tetap dapat dibaca.'), { statusCode: 403, publicCode: 'ORGANIZATION_CLOSED' });
  if (org?.suspended_at) {
    const suspendedMs = new Date(org.suspended_at).getTime();
    const replayMs = replayCreatedAt ? Date.parse(replayCreatedAt) : Number.NaN;
    const validPreSuspensionReplay = Number.isFinite(replayMs) && replayMs < suspendedMs;
    if (suspendedMs <= Date.now() && !validPreSuspensionReplay)
      throw Object.assign(new Error('Organisasi sedang ditangguhkan. Transaksi baru ditolak; riwayat, ekspor, dan pelunasan lama tetap dapat diakses.'), { statusCode: 403, publicCode: 'ORGANIZATION_SUSPENDED' });
  }
  const subscription = request.user.subscription;
  if (!subscription || !('activeUntil' in subscription)) return;
  const [payment] = await sql`select active_until from subscription_payments
    where organization_id=${request.user.organizationId} order by sequence desc limit 1`;
  if (salesAccessEnded(payment?.active_until.toISOString() ?? subscription.activeUntil, Date.now()))
    throw Object.assign(new Error(salesAccessEndedMessage), { statusCode: 403, publicCode: 'SALES_ACCESS_ENDED' });
}
export function permissionAny(request: FastifyRequest, keys: string[]) {
  if (!keys.some((key) => request.user.permissions.includes(key as never)))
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
  cacheResult: (result: unknown) => boolean = () => true,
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
    if (!cacheResult(result)) return result as never;
    await tx`insert into idempotency_records (organization_id,key,request_hash,status_code,response,expires_at) values (${request.user.organizationId},${key},${hash},200,${tx.json(result as never)},now()+interval '90 days')`;
    return result as never;
  });
}
export function csvCell(value: unknown) {
  let text = String(value ?? '');
  if (/^[=+@\-\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}
// Settings live per outlet (migration 0026). Each outlet stores a full copy; the organization row
// keeps only the server-owned operationalResetAt marker and the legacy copy used to seed new outlets.
export async function outletSettingsRow(sql: Sql, organizationId: string, outletId: string) {
  const [row] = await sql`
    select coalesce(nullif(ot.settings->>'name',''),g.name) as name,
      case when ot.settings = '{}'::jsonb then g.settings - 'operationalResetAt' else ot.settings end as settings
    from outlets ot join organizations g on g.id=ot.organization_id
    where ot.id=${outletId} and ot.organization_id=${organizationId}`;
  return row as { name: string; settings: Record<string, any> } | undefined;
}
export async function outletSettings(sql: Sql, organizationId: string, outletId: string) {
  const row = await outletSettingsRow(sql, organizationId, outletId);
  return settingsSchema.parse({ name: row?.name ?? '', ...(row?.settings ?? {}) });
}
export const settingsSchema = z.object({
  name,
  loginImageUrl: z
    .string()
    .max(500_000)
    .refine(
      (value) =>
        value === '' ||
        value === '/images/login-modern-cafe.jpg' ||
        value === '/images/login-cafe-hd.jpg' ||
        value === '/images/login-coffee-flatlay.jpg' ||
        isBrandLogoUrl(value),
      'Unggah gambar halaman masuk berformat PNG, JPG, atau WebP.',
    )
    .default(''),
  address: z.string().max(500).default(''),
  receiptHeader: z.string().max(160).default(''),
  receiptPhone: z.string().max(80).default(''),
  receiptPaidTitle: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .default('STRUK PEMBAYARAN'),
  receiptBillTitle: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .default('TAGIHAN SEMENTARA'),
  splitReceiptTitle: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .default('BUKTI PEMBAYARAN'),
  receiptFooter: z
    .string()
    .max(300)
    .default('Terima kasih. Sampai jumpa kembali.'),
  receiptUnpaidFooter: z
    .string()
    .max(200)
    .default('Tagihan ini belum dibayar.'),
  receiptShowLogo: z.boolean().default(true),
  receiptShowAddress: z.boolean().default(true),
  receiptShowCashier: z.boolean().default(true),
  receiptShowCustomer: z.boolean().default(true),
  receiptShowOrderType: z.boolean().default(true),
  receiptShowItemNotes: z.boolean().default(true),
  receiptShowPaymentBreakdown: z.boolean().default(true),
  splitShowRemaining: z.boolean().default(true),
  customerAutoPrint: z.boolean().default(false),
  staffAutoPrint: z.boolean().default(false),
  productionPrintMode: z.enum(['combined', 'stations']).default('combined'),
  barAutoPrint: z.boolean().default(false),
  kitchenAutoPrint: z.boolean().default(false),
  barCategoryIds: z.array(z.string().uuid()).max(100).default([]),
  kitchenCategoryIds: z.array(z.string().uuid()).max(100).default([]),
  staffTicketTitle: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .default('TIKET DAPUR / BARISTA'),
  kitchenTicketTitle: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .default('TIKET DAPUR'),
  barTicketTitle: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .default('TIKET BAR'),
  ticketShowCashier: z.boolean().default(true),
  ticketShowCustomer: z.boolean().default(true),
  ticketShowTableGuests: z.boolean().default(true),
  ticketShowOrderNote: z.boolean().default(true),
  ticketFooter: z.string().max(160).default(''),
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
    .default(posmivoBrand.accentColor),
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
  allowNegativeStock: z.boolean().default(true),
  selfOrderEnabled: z.boolean().default(true),
  // Nomor WhatsApp outlet untuk tautan wa.me (tanpa WhatsApp API).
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
        categoryIds: z.array(z.string().uuid()).max(50).optional(),
        autoApply: z.boolean().optional(),
        active: z.boolean().optional(),
        maxDiscount: z.number().int().min(0).max(100_000_000).optional(),
        startDate: z.union([z.literal(''), z.string().date()]).optional(),
        endDate: z.union([z.literal(''), z.string().date()]).optional(),
      }),
    )
    .max(20)
    .default([])
    .superRefine((presets, context) => {
      const seenIds = new Set<string>();
      for (const [index, preset] of presets.entries()) {
        if (seenIds.has(preset.id)) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'ID preset diskon harus berbeda.',
            path: [index, 'id'],
          });
        }
        seenIds.add(preset.id);
        if (preset.type === 'percent' && preset.value > 100) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Diskon persen maksimal 100%.',
            path: [index, 'value'],
          });
        }
        if (
          preset.startDate &&
          preset.endDate &&
          preset.startDate > preset.endDate
        ) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Tanggal mulai diskon tidak boleh melebihi tanggal akhir.',
            path: [index, 'endDate'],
          });
        }
      }
    }),
});

export type DiscountPresetRule = z.infer<
  typeof settingsSchema
>['discountPresets'][number];

export function evaluateDiscountPreset(
  preset: DiscountPresetRule,
  lines: ReadonlyArray<{ categoryId?: string | null; lineTotal: number }>,
  today = new Date().toISOString().slice(0, 10),
): {
  applicable: boolean;
  eligibleSubtotal: number;
  discountTotal: number;
} {
  if (preset.active === false) {
    return { applicable: false, eligibleSubtotal: 0, discountTotal: 0 };
  }
  if (preset.startDate && preset.startDate > today) {
    return { applicable: false, eligibleSubtotal: 0, discountTotal: 0 };
  }
  if (preset.endDate && preset.endDate < today) {
    return { applicable: false, eligibleSubtotal: 0, discountTotal: 0 };
  }
  const categoryIds = preset.categoryIds ?? [];
  const eligibleSubtotal =
    categoryIds.length > 0
      ? lines
          .filter(
            (line) =>
              Boolean(line.categoryId) &&
              categoryIds.includes(String(line.categoryId)),
          )
          .reduce((sum, line) => sum + line.lineTotal, 0)
      : lines.reduce((sum, line) => sum + line.lineTotal, 0);

  if (eligibleSubtotal <= 0) {
    return { applicable: false, eligibleSubtotal: 0, discountTotal: 0 };
  }
  const raw =
    preset.type === 'percent'
      ? Math.round((eligibleSubtotal * preset.value) / 100)
      : Math.round(preset.value);
  const capped =
    preset.maxDiscount && preset.maxDiscount > 0
      ? Math.min(raw, Math.round(preset.maxDiscount))
      : raw;
  const discountTotal = Math.max(0, Math.min(capped, eligibleSubtotal));
  return {
    applicable: discountTotal > 0,
    eligibleSubtotal,
    discountTotal,
  };
}

export function selectAutomaticDiscountPreset(
  presets: ReadonlyArray<DiscountPresetRule>,
  lines: ReadonlyArray<{ categoryId?: string | null; lineTotal: number }>,
  today = new Date().toISOString().slice(0, 10),
): {
  preset: DiscountPresetRule;
  eligibleSubtotal: number;
  discountTotal: number;
} | null {
  let best: {
    preset: DiscountPresetRule;
    eligibleSubtotal: number;
    discountTotal: number;
  } | null = null;
  for (const preset of presets) {
    if (!preset.autoApply) continue;
    const result = evaluateDiscountPreset(preset, lines, today);
    if (!result.applicable) continue;
    if (!best || result.discountTotal > best.discountTotal) {
      best = {
        preset,
        eligibleSubtotal: result.eligibleSubtotal,
        discountTotal: result.discountTotal,
      };
    }
  }
  return best;
}
