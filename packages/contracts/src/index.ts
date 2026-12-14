export { selectPaymentReceipt } from './payment-receipt.js';
export {
  orderTypes,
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
  posmivoBrand,
  isBrandLogoUrl,
  isImageDataUrl,
  isHttpsImageUrl,
  isProductImageUrl,
  isQrisImageUrl,
} from './brand.js';

const supportWhatsappLocal = '0895364463252';
export const posmivoSupportWhatsapp = { local: supportWhatsappLocal, international: `62${supportWhatsappLocal.slice(1)}` } as const;

export const defaultTableCount = 50;
export const maxTableCount = 100;

export function hasBasicSales(packageName?: string) {
  return packageName === 'free' || packageName === 'starter';
}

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

export {
  orderTypeSchema,
  loginSchema,
  syncStatusSchema,
  transactionEnvelopeSchema,
  type LoginInput,
  type SyncStatus,
  type TransactionEnvelope,
} from './schemas.js';

export interface ApiError {
  code: string;
  message: string;
  details?: unknown;
}
export function salesAccessEnded(activeUntil: string | undefined, at: number) {
  return activeUntil !== undefined && at >= Date.parse(activeUntil) + 7 * 86_400_000;
}

export const salesAccessEndedMessage = 'Masa akses penjualan berakhir. Sambungkan internet untuk memeriksa perpanjangan paket.';

export const monthlyOutletPrices = { starter: 149_000, bisnis: 245_000, pro: 49_000 } as const;
export const subscriptionPlanNames = { free: 'Free', pro: 'Pro', custom: 'Custom', starter: 'Starter', bisnis: 'Bisnis' } as const;
