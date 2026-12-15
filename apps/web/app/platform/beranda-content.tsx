'use client';

import Link from 'next/link';
import { AlertTriangle, Building2, Clock, Wallet } from 'lucide-react';
import { Button, StatusBadge, SurfaceCard } from '@/components/design-system';
import { SourceStatus } from './platform-data';
import { usePlatform } from './platform-shell';
import { accessStatus, accessLabels, issueStatusLabels, jakartaDateTime, statusLabels, type Client } from './platform-types';

/**
 * Beranda Super Admin: empat indikator dari filter server-identik, antrean yang
 * perlu ditangani, dan kondisi usaha. Satu sumber yang gagal tidak pernah
 * ditampilkan sebagai nol – kartunya menampilkan "–" dan tombol coba lagi.
 */
export function BerandaContent() {
  const { clients, issues, waitlist, refreshAll, refreshSource } = usePlatform();
  const now = Date.now();

  const clientList = clients.status === 'ok' ? clients.data : null;
  const issueList = issues.status === 'ok' ? issues.data : null;
  const openIssues = issueList?.filter((i) => i.status !== 'resolved') ?? [];
  const dueClients = clientList?.filter((c) => ['due', 'grace', 'restricted'].includes(accessStatus(c, now))) ?? [];

  const indicators = [
    {
      label: 'Masalah terbuka',
      source: issues,
      count: issueList ? openIssues.length : null,
      icon: AlertTriangle,
      href: '/platform/masalah',
    },
    {
      label: 'Klien terdaftar',
      source: clients,
      count: clientList ? clientList.length : null,
      icon: Building2,
      href: '/platform/klien',
    },
    ...(['pending', 'expired'] as const).map((status) => ({
      label: statusLabels[status],
      source: clients,
      count: clientList ? clientList.filter((c) => c.status === status).length : null,
      icon: Clock,
      href: `/platform/klien?undangan=${status}`,
    })),
    ...(['due', 'grace', 'restricted'] as const).map((status) => ({
      label: accessLabels[status],
      source: clients,
      count: clientList ? clientList.filter((c) => accessStatus(c, now) === status).length : null,
      icon: Wallet,
      href: `/platform/klien?langganan=${status}`,
    })),
  ];

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1">
          <h1 className="v8-type-page-title">Beranda</h1>
          <p className="text-[var(--vd-ink-2)]">Pekerjaan yang perlu ditangani lebih dulu, menurut dampak penjualan dan sinkronisasi.</p>
        </div>
        <Button variant="secondary" onClick={() => void refreshAll()}>Muat ulang</Button>
      </div>

      <section aria-labelledby="platform-indicators" className="grid gap-3">
        <h2 id="platform-indicators" className="v8-type-card-title">Hari ini</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {indicators.map(({ label, source, count, icon: Icon, href }) => (
            <Link key={label} href={href} className="v8-surface-solid flex min-h-11 flex-col items-start justify-start gap-3 rounded-[var(--radius-card)] p-[var(--v8-card-pad)] sm:flex-row sm:items-center">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--vd-subtle)]"><Icon size={18} aria-hidden="true" /></span>
              <span className="grid">
                <span className="text-sm text-[var(--vd-ink-2)]">{label}</span>
                <span className="v8-tabular text-2xl font-semibold">{count ?? '–'}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="platform-todo" className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="platform-todo" className="v8-type-card-title">Perlu ditangani</h2>
          <SourceStatus source={issues} label="Masalah" onRetry={() => void refreshSource('issues')} />
        </div>
        <SurfaceCard>
          {issues.status === 'error' ? null : openIssues.length === 0 ? (
            <p className="text-sm text-[var(--vd-ink-2)]">Tidak ada sinyal masalah aktif.</p>
          ) : (
            <ul className="grid gap-3">
              {openIssues.map((issue) => (
                <li key={`${issue.organizationId}:${issue.issueKey}`} className="grid gap-2 rounded-2xl bg-[var(--vd-subtle)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link className="font-semibold hover:underline" href={`/platform/klien?klien=${issue.organizationId}`}>
                      {issue.businessName}
                    </Link>
                    <div className="flex flex-wrap gap-1">
                      {issue.reopened && <StatusBadge tone="critical">Berulang</StatusBadge>}
                      <StatusBadge tone={issue.status === 'in_progress' ? 'info' : 'warning'}>{issueStatusLabels[issue.status]}</StatusBadge>
                    </div>
                  </div>
                  <p className="text-sm font-medium">{issue.title}</p>
                  <p className="text-xs text-[var(--vd-ink-2)]">
                    Sumber: {issue.source} · Dampak: {issue.impact} · {jakartaDateTime.format(new Date(issue.lastOccurredAt))} WIB
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" size="sm" onClick={() => location.assign('/platform/masalah')}>Tinjau</Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SurfaceCard>
      </section>

      <section aria-labelledby="platform-health" className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="platform-health" className="v8-type-card-title">Kondisi usaha</h2>
          <SourceStatus source={clients} label="Klien" onRetry={() => void refreshSource('clients')} />
        </div>
        <SurfaceCard>
          {clients.status === 'error' ? null : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div><p className="text-sm text-[var(--vd-ink-2)]">Organisasi aktif</p><p className="v8-tabular text-xl font-semibold">{clientList?.filter((c) => c.status === 'accepted').length ?? '–'}</p></div>
              <div><p className="text-sm text-[var(--vd-ink-2)]">Outlet aktif</p><p className="v8-tabular text-xl font-semibold">{clientList?.reduce((total, c) => total + c.activeOutletCount, 0) ?? '–'}</p></div>
              <div><p className="text-sm text-[var(--vd-ink-2)]">Jatuh tempo 7 hari</p><p className="v8-tabular text-xl font-semibold">{clientList ? dueClients.length : '–'}</p></div>
              <div>
                <p className="text-sm text-[var(--vd-ink-2)]">Slot Free tersisa</p>
                <p className="v8-tabular text-xl font-semibold">{waitlist.status === 'ok' ? waitlist.data.available : '–'}</p>
                <SourceStatus source={waitlist} label="Slot Free" onRetry={() => void refreshSource('waitlist')} />
              </div>
            </div>
          )}
        </SurfaceCard>
      </section>
    </div>
  );
}
