import { salesAccessEnded, subscriptionPlanNames as packageLabels } from '@pos/contracts';

export type Client = {
  organizationId: string;
  businessName: string;
  outletName: string | null;
  email: string | null;
  phone?: string | null;
  status: 'pending' | 'expired' | 'accepted' | 'lifetime';
  selfRegistered?: boolean;
  setupStep?: number;
  suspensionType?: 'standard' | 'security' | null;
  suspensionReason?: string | null;
  suspendedAt?: string | null;
  closedAt?: string | null;
  pendingUpgradeCount?: number;
  openSupportCount?: number;
  package: keyof typeof packageLabels | null;
  outletLimit: number | null;
  activeUntil: string | null;
  registeredAt: string;
  ownerActivatedAt: string | null;
  activeOutletCount: number;
  activeUserCount: number;
  lastPaidOrderAt: string | null;
};

export type Issue = {
  organizationId: string;
  businessName: string;
  issueKey: string;
  category: string;
  title: string;
  source: string;
  impact: string;
  count: number;
  lastOccurredAt: string;
  status: 'open' | 'in_progress' | 'resolved';
  reopened: boolean;
  note: string | null;
};

export type Waitlist = { limit: number; used: number; available: number; waitlist: Record<string, unknown>[] };

export const statusLabels = { pending: 'Menunggu pemilik', expired: 'Undangan kedaluwarsa', accepted: 'Undangan diterima', lifetime: 'Beli putus' } as const;
export const accessLabels = { free: packageLabels.free, unpaid: 'Belum ada pembayaran', due: 'Segera jatuh tempo', grace: 'Masa tenggang', restricted: 'Penjualan baru dibatasi', active: 'Langganan aktif', lifetime: 'Beli putus' } as const;
export const issueStatusLabels: Record<Issue['status'], string> = { open: 'Terbuka', in_progress: 'Ditangani', resolved: 'Selesai' };

export const jakartaDate = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'Asia/Jakarta' });
export const jakartaDateTime = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' });

export function accessStatus(client: Client, now: number): keyof typeof accessLabels {
  if (client.status === 'lifetime') return 'lifetime';
  if (client.package === 'free') return 'free';
  if (!client.activeUntil) return 'unpaid';
  if (salesAccessEnded(client.activeUntil, now)) return 'restricted';
  const remaining = Date.parse(client.activeUntil) - now;
  if (remaining <= 0) return 'grace';
  return remaining <= 7 * 86_400_000 ? 'due' : 'active';
}

export function setupLabel(client: Client) {
  if (client.status === 'lifetime') return 'Klien lama';
  if (!client.selfRegistered) return statusLabels[client.status];
  return (client.setupStep ?? 2) >= 2 ? 'Setup selesai' : `Setup ${client.setupStep ?? 0}/2`;
}

export function suspensionLabel(client: Client, now: number) {
  if (client.closedAt) return 'Ditutup pemilik';
  if (!client.suspendedAt) return 'Aktif';
  return Date.parse(client.suspendedAt) <= now
    ? `Ditangguhkan (${client.suspensionType ?? 'standard'})`
    : 'Pemberitahuan 24 jam';
}

export function exportClients(clients: Client[], now: number) {
  const cell = (value: string | number | null | undefined) => {
    const text = String(value ?? '');
    return `"${(/^[\s]*[=+\-@]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`;
  };
  const rows = [
    ['Klien', 'Paket', 'Status langganan', 'Status setup', 'Status operasional', 'Email undangan', 'Outlet aktif', 'Pengguna aktif', 'Terdaftar', 'Aktivasi pemilik', 'Penjualan terakhir', 'Dibayar sampai'],
    ...clients.map((client) => [
      client.businessName,
      client.package ? packageLabels[client.package] : null,
      accessLabels[accessStatus(client, now)],
      setupLabel(client),
      suspensionLabel(client, now),
      client.email,
      client.activeOutletCount,
      client.activeUserCount,
      client.registeredAt,
      client.ownerActivatedAt,
      client.lastPaidOrderAt,
      client.activeUntil,
    ]),
  ];
  const url = URL.createObjectURL(new Blob(['﻿', rows.map((row) => row.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'posmivo-klien.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
