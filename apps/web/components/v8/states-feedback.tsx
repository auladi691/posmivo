'use client';

import type { ReactNode } from 'react';
import { AlertCircle, WifiOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { StateIllustration, type IllustrationState } from '@/app/ui-illustration';
import { V8Button } from './button';

export function V8Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-background-muted)] motion-reduce:animate-none',
        className,
      )}
    />
  );
}

export function V8SkeletonCard() {
  return (
    <div
      aria-hidden="true"
      className="v8-surface-solid flex flex-col gap-3 p-[var(--v8-card-pad)]"
    >
      <div className="flex items-center justify-between">
        <V8Skeleton className="h-4 w-28" />
        <V8Skeleton className="h-6 w-16 rounded-full" />
      </div>
      <V8Skeleton className="h-8 w-40" />
      <V8Skeleton className="h-3 w-full" />
    </div>
  );
}

export function V8EmptyState({
  title,
  description,
  illustration = 'empty-data',
  action,
  className,
}: {
  title: string;
  description?: string;
  illustration?: IllustrationState | null;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'v8-surface-solid flex flex-col items-center justify-center px-6 py-10 text-center',
        className,
      )}
    >
      {illustration && (
        <div className="mb-3">
          <StateIllustration state={illustration} size={112} />
        </div>
      )}
      <h3 className="v8-type-section-title text-[var(--color-text-primary)]">
        {title}
      </h3>
      {description && (
        <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[var(--color-text-secondary)]">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function V8ErrorState({
  title,
  description,
  retryLabel = 'Coba lagi',
  onRetry,
  className,
}: {
  title: string;
  description?: string;
  retryLabel?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center rounded-[var(--radius-panel)] border border-[var(--color-critical-border)] bg-[var(--color-background-surface)] px-6 py-8 text-center',
        className,
      )}
    >
      <span
        className="mb-3 inline-flex size-11 items-center justify-center rounded-full bg-[var(--color-critical-background)] text-[var(--color-critical-foreground)]"
        aria-hidden="true"
      >
        <AlertCircle className="size-5" />
      </span>
      <h3 className="v8-type-card-title text-[var(--color-text-primary)]">
        {title}
      </h3>
      {description && (
        <p className="mt-1 max-w-md text-sm text-[var(--color-text-secondary)]">
          {description}
        </p>
      )}
      {onRetry && (
        <div className="mt-4">
          <V8Button variant="outline" size="md" onClick={onRetry}>
            {retryLabel}
          </V8Button>
        </div>
      )}
    </div>
  );
}

export function V8OfflineBanner({
  title = 'Mode luring aktif',
  message = 'Koneksi terputus. Perubahan disimpan secara lokal dan disinkronkan otomatis.',
  pendingCount,
  className,
}: {
  title?: string;
  message?: string;
  pendingCount?: number;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-[var(--color-warning-border)] bg-[var(--color-warning-background)] px-4 py-3 text-[var(--color-warning-foreground)]',
        className,
      )}
    >
      <div className="flex min-w-0 items-start gap-2.5">
        <WifiOff className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-sm font-semibold">{title}</p>
          <p className="text-xs leading-relaxed opacity-90">{message}</p>
        </div>
      </div>
      {typeof pendingCount === 'number' && pendingCount > 0 && (
        <span className="rounded-full border border-[var(--color-warning-border)] bg-[var(--color-background-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--color-text-primary)] v8-tabular">
          {pendingCount} antrean
        </span>
      )}
    </div>
  );
}
