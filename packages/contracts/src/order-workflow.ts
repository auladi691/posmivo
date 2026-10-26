import type { Role } from './index.js';

export type FulfillmentStatus = 'queued' | 'preparing' | 'ready' | 'served';

export const nextFulfillmentStatus: Record<
  Exclude<FulfillmentStatus, 'served'>,
  Exclude<FulfillmentStatus, 'queued'>
> = {
  queued: 'preparing',
  preparing: 'ready',
  ready: 'served',
};

export function canAdvanceFulfillment(
  role: Role,
  current: FulfillmentStatus,
): boolean {
  if (current === 'served') return false;
  if (current === 'ready')
    return ['owner', 'manager', 'cashier', 'waiter'].includes(role);
  return ['owner', 'manager', 'staff'].includes(role);
}
