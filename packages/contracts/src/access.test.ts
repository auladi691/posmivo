import { describe, expect, it } from 'vitest';
import { roleHasPermission } from './access.js';

describe('default access policy', () => {
  it('allows owner to manage roles', () => {
    expect(roleHasPermission('owner', 'roles.manage')).toBe(true);
  });

  it('prevents cashier from issuing a refund by default', () => {
    expect(roleHasPermission('cashier', 'sales.refund')).toBe(false);
  });
});
