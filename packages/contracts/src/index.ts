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
