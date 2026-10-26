import { describe, expect, it } from 'vitest';
import { roleHasPermission } from './access.js';

describe('default access policy', () => {
  it('allows owner to manage roles', () => {
    expect(roleHasPermission('owner', 'roles.manage')).toBe(true);
  });

  it('prevents cashier from issuing a refund by default', () => {
    expect(roleHasPermission('cashier', 'sales.refund')).toBe(false);
  });

  it('allows cashier discounts without granting reversal or management access', () => {
    expect(roleHasPermission('cashier', 'sales.create')).toBe(true);
    expect(roleHasPermission('cashier', 'sales.discount')).toBe(true);
    expect(roleHasPermission('cashier', 'sales.void')).toBe(false);
    expect(roleHasPermission('cashier', 'sales.refund')).toBe(false);
    expect(roleHasPermission('cashier', 'catalog.manage')).toBe(false);
    expect(roleHasPermission('cashier', 'inventory.manage')).toBe(false);
    expect(roleHasPermission('cashier', 'settings.manage')).toBe(false);
    expect(roleHasPermission('cashier', 'users.manage')).toBe(false);
    expect(roleHasPermission('cashier', 'reports.read')).toBe(false);
  });

  it('keeps staff read-only and outside cashier operations', () => {
    expect(roleHasPermission('staff', 'catalog.read')).toBe(true);
    expect(roleHasPermission('staff', 'inventory.read')).toBe(true);
    expect(roleHasPermission('staff', 'sales.create')).toBe(false);
    expect(roleHasPermission('staff', 'sales.discount')).toBe(false);
  });

  it('lets waiters take and serve orders without payment or management access', () => {
    expect(roleHasPermission('waiter', 'catalog.read')).toBe(true);
    expect(roleHasPermission('waiter', 'inventory.read')).toBe(true);
    expect(roleHasPermission('waiter', 'orders.create')).toBe(true);
    expect(roleHasPermission('waiter', 'sales.create')).toBe(false);
    expect(roleHasPermission('waiter', 'sales.discount')).toBe(false);
    expect(roleHasPermission('waiter', 'inventory.manage')).toBe(false);
    expect(roleHasPermission('waiter', 'reports.read')).toBe(false);
    expect(roleHasPermission('waiter', 'settings.manage')).toBe(false);
  });
});
