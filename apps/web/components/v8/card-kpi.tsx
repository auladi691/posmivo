'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { StatusBadge, type StatusTone } from './badge-chip';

export type SurfaceMaterial =
  | 'solid'
  | 'form'
  | 'transaction'
  | 'table'
  | 'modal';

const materialClass: Record<SurfaceMaterial, string> = {
  solid: 'v8-surface-solid',
  form: 'v8-surface-form',
  transaction: 'v8-surface-transaction',
  table: 'v8-surface-table',
  modal: 'v8-surface-modal',
};

export function SurfaceCard({
  material = 'solid',
  title,
  subtitle,
  headerAction,
  footer,
  className,
  children,
}: {
  material?: SurfaceMaterial;
  title?: string;
  subtitle?: string;
  headerAction?: ReactNode;
  footer?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        materialClass[material],
        'flex flex-col gap-4 p-[var(--v8-card-pad)]',
        className,
      )}
    >
      {(title || subtitle || headerAction) && (
        <header className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {title && (
              <h3 className="v8-type-card-title text-[var(--color-text-primary)]">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                {subtitle}
              </p>
            )}
          </div>
          {headerAction && <div className="shrink-0">{headerAction}</div>}
        </header>
      )}
      <div className="min-w-0">{children}</div>
      {footer && (
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border-subtle)] pt-3">
          {footer}
        </footer>
      )}
    </section>
  );
}

/* KPI accent variants: the gradient marks the one hierarchy level that leads
   the screen (R-01/R-31 reason); default stays flat so accents stay scarce. */
export type KpiAccent = 'default' | 'hero' | 'insight' | 'success' | 'info' | 'amber';

const kpiAccentClass: Record<KpiAccent, string> = {
  default:
    'border-[var(--color-border-subtle)] bg-[var(--color-background-surface)] text-[var(--color-text-primary)]',
  hero: 'border-[var(--color-border-subtle)] bg-[image:var(--gradient-hero)] text-[var(--color-text-primary)]',
  insight:
    'border-transparent bg-[image:var(--gradient-insight)] text-[var(--gradient-insight-foreground)]',
  success:
    'border-[var(--color-success-border)]/55 bg-[image:var(--gradient-success)] text-[var(--color-text-primary)]',
  info: 'border-[var(--color-info-border)]/55 bg-[image:var(--gradient-info)] text-[var(--color-text-primary)]',
  amber:
    'border-[var(--color-warning-border)]/55 bg-[image:var(--gradient-amber)] text-[var(--color-text-primary)]',
};

export function KpiSummaryCard({
  label,
  value,
  prefix,
  unit,
  detail,
  icon,
  badgeText,
  badgeTone = 'neutral',
  accent = 'default',
  highlight = false,
  className,
}: {
  label: string;
  value: string;
  prefix?: string;
  unit?: string;
  detail?: string;
  icon?: ReactNode;
  badgeText?: string;
  badgeTone?: StatusTone;
  accent?: KpiAccent;
  highlight?: boolean;
  className?: string;
}) {
  const resolvedAccent: KpiAccent =
    accent !== 'default' ? accent : highlight ? 'hero' : 'default';
  const isInsight = resolvedAccent === 'insight';

  return (
    <article
      className={cn(
        'flex min-w-0 flex-col justify-between gap-3 rounded-[var(--radius-panel)] border p-[var(--v8-card-pad)]',
        kpiAccentClass[resolvedAccent],
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {icon && (
            <span
              className={cn(
                'inline-flex size-9 shrink-0 items-center justify-center rounded-full border',
                isInsight
                  ? 'border-white/15 bg-white/10 text-[var(--gradient-insight-foreground)]'
                  : 'border-[var(--primary-border)]/50 bg-[var(--primary-soft)] text-[var(--primary-deep)]',
              )}
              aria-hidden="true"
            >
              {icon}
            </span>
          )}
          <h3
            className={cn(
              'text-sm font-semibold',
              isInsight
                ? 'text-[var(--gradient-insight-muted)]'
                : 'text-[var(--color-text-secondary)]',
            )}
          >
            {label}
          </h3>
        </div>
        {badgeText && (
          <StatusBadge tone={badgeTone} showDefaultIcon={false}>
            {badgeText}
          </StatusBadge>
        )}
      </div>

      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex min-w-0 items-baseline gap-1.5">
          {prefix && (
            <span
              className={cn(
                'text-sm font-semibold',
                isInsight
                  ? 'text-[var(--gradient-insight-muted)]'
                  : 'text-[var(--color-text-secondary)]',
              )}
            >
              {prefix}
            </span>
          )}
          <strong
            className={cn(
              'v8-type-amount break-words',
              isInsight
                ? 'text-[var(--gradient-insight-foreground)]'
                : 'text-[var(--color-text-primary)]',
            )}
          >
            {value}
          </strong>
        </div>
        {unit && (
          <span
            className={cn(
              'text-xs font-medium',
              isInsight
                ? 'text-[var(--gradient-insight-muted)]'
                : 'text-[var(--color-text-secondary)]',
            )}
          >
            {unit}
          </span>
        )}
      </div>

      {detail && (
        <p
          className={cn(
            'border-t pt-2.5 text-xs leading-relaxed',
            isInsight
              ? 'border-white/12 text-[var(--gradient-insight-muted)]'
              : 'border-[var(--color-border-subtle)]/75 text-[var(--color-text-secondary)]',
          )}
        >
          {detail}
        </p>
      )}
    </article>
  );
}
