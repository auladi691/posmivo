'use client';

import { useState } from 'react';
import { Button, Dialog, StatusBadge, SurfaceCard } from '@/components/design-system';
import { api } from '../../lib';
import { ClientDetail } from '../client-detail';
import { SourceStatus } from '../platform-data';
import { usePlatform } from '../platform-shell';
import { issueStatusLabels, jakartaDateTime, type Issue } from '../platform-types';

export default function MasalahPage() {
  const { issues, refreshAll, refreshSource } = usePlatform();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [activeClient, setActiveClient] = useState<string>();

  async function updateIssueStatus(issue: Issue, status: Issue['status']) {
    setBusy(true);
    setError('');
    try {
      await api(`/platform/issues/${issue.organizationId}/${encodeURIComponent(issue.issueKey)}`, 'PATCH', { status });
      await refreshAll();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const list = issues.status === 'ok' ? issues.data : null;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1">
          <h1 className="v8-type-page-title">Masalah</h1>
          <p className="text-[var(--vd-ink-2)]">Sinyal gangguan dari semua klien, dikelompokkan per organisasi dan sumber.</p>
        </div>
      </div>
      {error && <p role="alert" className="text-sm text-[var(--color-critical-foreground)]">{error}</p>}
      <SourceStatus source={issues} label="Masalah" onRetry={() => void refreshSource('issues')} />
      <SurfaceCard title="Antrean masalah" subtitle="Otomatis dibuka kembali bila berulang.">
        {issues.status === 'error' ? null : !list || list.length === 0 ? (
          <p className="text-sm text-[var(--vd-ink-2)]">Tidak ada sinyal masalah aktif.</p>
        ) : (
          <ul className="grid gap-3">
            {list.map((issue) => (
              <li key={`${issue.organizationId}:${issue.issueKey}`} className="grid gap-2 rounded-2xl bg-[var(--vd-subtle)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Button variant="tertiary" className="p-0 text-start font-semibold" onClick={() => setActiveClient(issue.organizationId)}>
                    {issue.businessName}
                  </Button>
                  <div className="flex flex-wrap gap-1">
                    {issue.reopened && <StatusBadge tone="critical">Berulang</StatusBadge>}
                    <StatusBadge tone={issue.status === 'resolved' ? 'success' : issue.status === 'in_progress' ? 'info' : 'warning'}>
                      {issueStatusLabels[issue.status]}
                    </StatusBadge>
                  </div>
                </div>
                <p className="text-sm font-medium">{issue.title}</p>
                <p className="text-xs text-[var(--vd-ink-2)]">
                  Sumber: {issue.source} · Dampak: {issue.impact} · {jakartaDateTime.format(new Date(issue.lastOccurredAt))} WIB
                </p>
                <div className="flex flex-wrap gap-2">
                  {issue.status !== 'in_progress' && <Button variant="secondary" disabled={busy} onClick={() => void updateIssueStatus(issue, 'in_progress')}>Tandai ditangani</Button>}
                  {issue.status !== 'resolved' && <Button variant="secondary" disabled={busy} onClick={() => void updateIssueStatus(issue, 'resolved')}>Tandai selesai</Button>}
                  <Button variant="tertiary" onClick={() => setActiveClient(issue.organizationId)}>Detail klien</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </SurfaceCard>
      <DialogAdapter activeClient={activeClient} onClose={() => setActiveClient(undefined)} onChanged={refreshAll} />
    </div>
  );
}

function DialogAdapter({ activeClient, onClose, onChanged }: { activeClient?: string; onClose: () => void; onChanged: () => Promise<void> }) {
  return (
    <Dialog open={Boolean(activeClient)} onClose={onClose} title="Detail klien" size="lg">
      {activeClient && <ClientDetail key={activeClient} organizationId={activeClient} onChanged={onChanged} />}
    </Dialog>
  );
}
