import { z } from 'zod';
export {
  orderTypeSchema,
  orderTypeLabels,
  orderTypeLabel,
  isDeliveryOrder,
} from './order-channels.js';
export {
  printTargets,
  printerStations,
  printTargetLabels,
  availablePrintTargets,
  type PrintRoutingSettings,
  type PrintTarget,
} from './printing.js';
export {
  halmitBrand,
  posmivoBrand,
  isBrandLogoUrl,
  isImageDataUrl,
  isProductImageUrl,
  isQrisImageUrl,
} from './brand.js';

export const defaultTableCount = 50;
export const maxTableCount = 100;

export const roles = [
  'owner',
  'manager',
  'cashier',
  'staff',
  'waiter',
] as const;
export type Role = (typeof roles)[number];
export {
  canAdvanceFulfillment,
  nextFulfillmentStatus,
  type FulfillmentStatus,
} from './order-workflow.js';

export const permissions = [
  'organization.manage',
  'outlet.manage',
  'users.manage',
  'roles.manage',
  'catalog.read',
  'catalog.manage',
  'inventory.read',
  'inventory.manage',
  'orders.create',
  'sales.create',
  'sales.discount',
  'sales.void',
  'sales.refund',
  'reports.read',
  'settings.manage',
  'audit.read',
] as const;
export type Permission = (typeof permissions)[number];

export const featureKeys = [
  'catalog',
  'recipes',
  'inventory',
  'payments.cash',
  'payments.qris_static',
  'payments.qris_dynamic',
  'receipts',
  'shifts',
  'reports',
  'offline_sales',
] as const;
export type FeatureKey = (typeof featureKeys)[number];

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  deviceId: z.string().uuid().optional(),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const syncStatusSchema = z.enum([
  'pending',
  'synced',
  'failed',
  'conflict',
]);
export type SyncStatus = z.infer<typeof syncStatusSchema>;

export const transactionEnvelopeSchema = z.object({
  transactionId: z.string().uuid(),
  deviceId: z.string().uuid(),
  outletId: z.string().uuid(),
  createdAt: z.string().datetime(),
  idempotencyKey: z.string().min(16).max(128),
  syncStatus: syncStatusSchema.default('pending'),
});
export type TransactionEnvelope = z.infer<typeof transactionEnvelopeSchema>;

export interface ApiError {
  code: string;
  message: string;
  details?: unknown;
}
