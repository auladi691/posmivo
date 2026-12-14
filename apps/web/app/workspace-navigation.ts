import { hasBasicSales } from '@pos/contracts';

export const managementSections = [
  ['identitas', 'Pengaturan outlet'],
  ['pembayaran', 'Pembayaran, pajak & diskon'],
  ['struk', 'Printer & struk'],
  ['pesanan', 'Pesanan, meja & stok'],
  ['fitur', 'Fitur operasional'],
  ['outlet', 'Perangkat outlet'],
] as const;

export type SettingsSection = (typeof managementSections)[number][0];

export function canOpenWorkspacePage(
  id: string,
  { role, plan, offline }: { role: string; plan?: string; offline: boolean },
) {
  if (id === 'account' || id === 'notifications') return true;
  if (offline && !['cashier', 'orders', 'shifts', 'support'].includes(id)) return false;
  if (role !== 'waiter') return true;
  return id === 'orders' || id === 'support' || (id === 'cashier' && !hasBasicSales(plan));
}

export function mobileDockIds(role: string) {
  if (role === 'cashier') return ['cashier', 'orders', 'shifts'];
  if (role === 'waiter' || role === 'staff') return ['orders', 'cashier'];
  return ['dashboard', 'orders', 'cashier', 'shifts'];
}

export function workspacePageId(tab: string) {
  return tab.startsWith('settings:') ? 'settings' : tab;
}
