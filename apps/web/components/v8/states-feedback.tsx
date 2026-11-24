'use client';

import type { ReactNode } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  WifiOff,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { StateIllustration, type IllustrationState } from '@/app/ui-illustration';
import { V8Button } from './button';

export function V8Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse rounded-[var(--tds-radius-xs)] bg-[var(--color-background-muted)] motion-reduce:animate-none',
        className,
      )}
    />
  );
}

export function V8SkeletonCard() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col gap-3 rounded-[var(--tds-radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-background-surface)] p-[var(--v8-card-pad)] shadow-[var(--tds-elevation-01)]"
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

export function V8Spinner({
  size = 'md',
  label = 'Memuat...',
  className,
}: {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  className?: string;
}) {
  const dim = size === 'sm' ? 'size-4' : size === 'lg' ? 'size-8' : 'size-5';
  return (
    <span
      role="status"
      aria-label={label}
      className={cn('inline-flex items-center gap-2 text-sm text-[var(--color-text-secondary)]', className)}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={cn('animate-spin motion-reduce:animate-none', dim)}
        aria-hidden="true"
      >
        <circle
          cx="12"
          cy="12"
          r="9"
          stroke="var(--tds-b100, #e7f2ff)"
          strokeWidth="3"
        />
        <path
          d="M21 12a9 9 0 0 0-9-9"
          stroke="var(--primary, #0064d2)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="12" cy="3" r="1.5" fill="var(--brand-accent, #007cff)" />
      </svg>
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function V8ProgressBar({
  value,
  max = 100,
  label,
  showValue = false,
  tone = 'brand',
  indeterminate = false,
  className,
}: {
  value?: number;
  max?: number;
  label?: string;
  showValue?: boolean;
  tone?: 'brand' | 'success' | 'warning' | 'critical';
  indeterminate?: boolean;
  className?: string;
}) {
  const pct =
    typeof value === 'number' && max > 0
      ? Math.max(0, Math.min(100, Math.round((value / max) * 100)))
      : 0;

  const barColor =
    tone === 'success'
      ? 'bg-[var(--tds-g500)]'
      : tone === 'warning'
        ? 'bg-[var(--tds-o500)]'
        : tone === 'critical'
          ? 'bg-[var(--tds-r500)]'
          : 'bg-[var(--tds-b400)]';

  return (
    <div className={cn('flex w-full flex-col gap-1.5', className)}>
      {(label || showValue) && (
        <div className="flex items-center justify-between gap-2 text-xs font-semibold">
          {label && (
            <span className="text-[var(--color-text-primary)]">{label}</span>
          )}
          {showValue && !indeterminate && (
            <span className="text-[var(--color-text-secondary)] v8-tabular">
              {pct}%
            </span>
          )}
        </div>
      )}
      <div
        role="progressbar"
        aria-label={label ?? 'Progres'}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={indeterminate ? undefined : value}
        className="h-2 w-full overflow-hidden rounded-full bg-[var(--tds-b100)]"
      >
        <div
          className={cn(
            'h-full rounded-full transition-[width] duration-200',
            barColor,
            indeterminate && 'w-1/2 animate-pulse motion-reduce:animate-none',
          )}
          style={indeterminate ? undefined : { width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export type V8BannerTone =
  | 'info'
  | 'success'
  | 'warning'
  | 'error'
  | 'offline'
  | 'gradient';

/* Passport Banner Info & Notification: 8px radius, elevation-01, dismissible, action slot */
export function V8Banner({
  tone = 'info',
  title,
  message,
  action,
  onDismiss,
  dismissLabel = 'Tutup pemberitahuan',
  className,
}: {
  tone?: V8BannerTone;
  title?: string;
  message: ReactNode;
  action?: ReactNode;
  onDismiss?: () => void;
  dismissLabel?: string;
  className?: string;
}) {
  const toneStyles: Record<V8BannerTone, string> = {
    info: 'border-[var(--tds-b200)] bg-[var(--tds-b100)] text-[var(--tds-n800)]',
    success:
      'border-[var(--tds-g200)] bg-[var(--tds-g100)] text-[var(--tds-g800)]',
    warning:
      'border-[var(--tds-y300)] bg-[var(--tds-y100)] text-[var(--tds-y800)]',
    error:
      'border-[var(--tds-r200)] bg-[var(--tds-r100)] text-[var(--tds-r700)]',
    offline:
      'border-[var(--tds-y300)] bg-[var(--tds-y100)] text-[var(--tds-y800)]',
    gradient:
      'border-transparent bg-[image:var(--tds-gradient-blue)] text-[var(--tds-n0)]',
  };

  const Icon =
    tone === 'success'
      ? CheckCircle2
      : tone === 'warning'
        ? AlertTriangle
        : tone === 'error'
          ? AlertCircle
          : tone === 'offline'
            ? WifiOff
            : Info;

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      aria-live="polite"
      className={cn(
        'flex items-start justify-between gap-3 rounded-[var(--tds-radius-md)] border px-4 py-3 shadow-[var(--tds-elevation-01)]',
        toneStyles[tone],
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-2.5">
        <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          {title && <p className="text-sm font-bold leading-snug">{title}</p>}
          <div className="text-xs leading-relaxed opacity-95">{message}</div>
          {action && <div className="mt-2">{action}</div>}
        </div>
      </div>
      {onDismiss && (
        <button
          type="button"
          aria-label={dismissLabel}
          onClick={onDismiss}
          className="v8-ghost-control -mt-1 -mr-1 inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-[var(--tds-radius-sm)] opacity-80 transition-opacity hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      )}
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
        'flex flex-col items-center justify-center rounded-[var(--tds-radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-background-surface)] px-6 py-10 text-center shadow-[var(--tds-elevation-01)]',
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

export function V8SuccessState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'flex flex-col items-center justify-center rounded-[var(--tds-radius-md)] border border-[var(--tds-g200)] bg-[var(--color-background-surface)] px-6 py-8 text-center shadow-[var(--tds-elevation-01)]',
        className,
      )}
    >
      <div className="mb-3">
        <StateIllustration state="action-success" size={104} />
      </div>
      <h3 className="v8-type-section-title text-[var(--color-text-primary)]">
        {title}
      </h3>
      {description && (
        <p className="mt-1.5 max-w-md text-sm text-[var(--color-text-secondary)]">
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
        'flex flex-col items-center justify-center rounded-[var(--tds-radius-md)] border border-[var(--tds-r200)] bg-[var(--color-background-surface)] px-6 py-8 text-center shadow-[var(--tds-elevation-01)]',
        className,
      )}
    >
      <div className="mb-3">
        <StateIllustration state="general-error" size={96} />
      </div>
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
          <V8Button variant="secondary" size="md" onClick={onRetry}>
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
    <V8Banner
      tone="offline"
      title={title}
      message={message}
      action={
        typeof pendingCount === 'number' && pendingCount > 0 ? (
          <span className="inline-flex rounded-[var(--tds-radius-xs)] border border-[var(--tds-y300)] bg-[var(--tds-n0)] px-2 py-0.5 text-xs font-bold text-[var(--tds-n800)] v8-tabular">
            {pendingCount} antrean tersimpan
          </span>
        ) : undefined
      }
      className={className}
    />
  );
}
