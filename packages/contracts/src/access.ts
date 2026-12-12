import type { Permission, Role } from './index.js';

export const defaultRolePermissions: Record<Role, readonly Permission[]> = {
  owner: [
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
  ],
  manager: [
    'outlet.manage',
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
  ],
  cashier: [
    'catalog.read',
    'inventory.read',
    'orders.create',
    'sales.create',
    'sales.discount',
    'sales.void',
    'sales.refund',
  ],
  staff: ['catalog.read', 'inventory.read'],
  waiter: ['catalog.read', 'inventory.read', 'orders.create'],
};

export function roleHasPermission(role: Role, permission: Permission): boolean {
  return defaultRolePermissions[role].includes(permission);
}
