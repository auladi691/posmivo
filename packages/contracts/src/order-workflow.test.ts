import { describe, expect, it } from 'vitest';
import {
  canAdvanceFulfillment,
  nextFulfillmentStatus,
} from './order-workflow.js';

describe('order fulfillment role boundaries', () => {
  it('allows production staff to prepare and confirm an order is ready', () => {
    expect(canAdvanceFulfillment('staff', 'queued')).toBe(true);
    expect(canAdvanceFulfillment('staff', 'preparing')).toBe(true);
    expect(canAdvanceFulfillment('cashier', 'preparing')).toBe(false);
  });

  it('allows the cashier to hand over a ready order but not prepare it', () => {
    expect(canAdvanceFulfillment('cashier', 'queued')).toBe(false);
    expect(canAdvanceFulfillment('cashier', 'ready')).toBe(true);
    expect(canAdvanceFulfillment('staff', 'ready')).toBe(false);
    expect(canAdvanceFulfillment('waiter', 'ready')).toBe(true);
    expect(canAdvanceFulfillment('waiter', 'queued')).toBe(false);
  });

  it('keeps supervisors able to handle the full ordered workflow', () => {
    for (const role of ['owner', 'manager'] as const) {
      expect(canAdvanceFulfillment(role, 'queued')).toBe(true);
      expect(canAdvanceFulfillment(role, 'preparing')).toBe(true);
      expect(canAdvanceFulfillment(role, 'ready')).toBe(true);
    }
    expect(nextFulfillmentStatus).toEqual({
      queued: 'preparing',
      preparing: 'ready',
      ready: 'served',
    });
  });
});
