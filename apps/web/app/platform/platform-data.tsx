'use client';

import { Button } from '@/components/design-system';
import { jakartaDateTime } from './platform-types';

/**
 * One data source (issues, invoices, waitlist, …) tracked independently so a
 * failed fetch never reads as an empty list. `ok` carries the payload; `error`
 * shows a retry instead of pretending there is nothing to show.
 */
export type SourceState<T> =
  | { status: 'loading' }
  | { status: 'ok'; data: T; syncedAt: number }
  | { status: 'error'; message: string };

export const sourceLoading = <T,>(): SourceState<T> => ({ status: 'loading' });
export const sourceOk = <T,>(data: T): SourceState<T> => ({ status: 'ok', data, syncedAt: Date.now() });
export const sourceError = <T,>(e: unknown): SourceState<T> => ({ status: 'error', message: e instanceof Error ? e.message : String(e) });

export function SourceStatus<T>({ source, label, onRetry }: { source: SourceState<T>; label: string; onRetry?: () => void }) {
  if (source.status === 'ok') {
    return (
      <p className="text-xs text-[var(--vd-ink-2)]">
        Diperbarui {jakartaDateTime.format(new Date(source.syncedAt))} WIB
      </p>
    );
  }
  if (source.status === 'loading') {
    return <p role="status" className="text-xs text-[var(--vd-ink-2)]">Memuat {label}…</p>;
  }
  return (
    <div role="alert" className="flex flex-wrap items-center gap-2 text-sm">
      <span className="text-[var(--color-critical-foreground)]">{label} gagal dimuat. {source.message}</span>
      {onRetry && <Button variant="secondary" size="sm" onClick={onRetry}>Coba lagi</Button>}
    </div>
  );
}
