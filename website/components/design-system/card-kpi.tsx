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
  default: 'bg-[var(--vd-surface)] text-[var(--vd-ink)]',
  hero: 'bg-[var(--vd-surface)] text-[var(--vd-ink)] shadow-[inset_0_-4px_0_var(--lime-300)]',
  insight:
    'bg-[image:var(--gradient-insight)] text-[var(--gradient-insight-foreground)]',
  success: 'bg-[var(--lime-50)] text-[var(--vd-ink)]',
  info: 'bg-[var(--violet-50)] text-[var(--vd-ink)]',
  amber: 'bg-[var(--color-warning-background)] text-[var(--vd-ink)]',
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
  tone,
  onClick,
  pressed,
  children,
  className,
}: {
  label: string;
  value: ReactNode;
  prefix?: string;
  unit?: string;
  detail?: string;
  icon?: ReactNode;
  badgeText?: string;
  badgeTone?: StatusTone;
  accent?: KpiAccent;
  highlight?: boolean;
  /** Icon color for status tiles. */
  tone?: 'success' | 'warning' | 'critical' | 'info';
  /** Makes the tile a filter toggle button. */
  onClick?: () => void;
  pressed?: boolean;
  /** Footer slot, e.g. period comparison. */
  children?: ReactNode;
  className?: string;
}) {
  const resolvedAccent: KpiAccent =
    accent !== 'default' ? accent : highlight ? 'hero' : 'default';
  const isInsight = resolvedAccent === 'insight';
  const Root = onClick ? 'button' : 'section';
  const toneClass = tone
    ? {
        success: 'bg-[var(--lime-50)] text-[var(--lime-ink)]',
        warning: 'bg-[var(--color-warning-background)] text-[var(--color-warning-foreground)]',
        critical: 'bg-[var(--color-critical-background)] text-[var(--color-critical-foreground)]',
        info: 'bg-[var(--violet-50)] text-[var(--violet-700)]',
      }[tone]
    : null;

  return (
    <Root
      {...(onClick
        ? { type: 'button' as const, onClick, 'aria-pressed': !!pressed }
        : { 'aria-label': label })}
      className={cn(
        'v8-kpi flex min-w-0 flex-col items-stretch justify-between gap-3 rounded-[var(--radius-panel)] border-0 p-[var(--v8-card-pad)] text-left shadow-[var(--shadow-card)]',
        kpiAccentClass[resolvedAccent],
        onClick &&
          'v8-kpi-toggle cursor-pointer transition-[border-color,box-shadow] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]',
        pressed && 'shadow-[inset_0_0_0_2px_var(--vd-ink)]',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {icon && (
            <span
              className={cn(
                'inline-flex size-9 shrink-0 items-center justify-center rounded-full [&_svg]:size-[18px]',
                isInsight
                  ? 'bg-white/12 text-[var(--gradient-insight-foreground)]'
                  : (toneClass ?? 'bg-[var(--vd-subtle)] text-[var(--vd-ink)]'),
              )}
              aria-hidden="true"
            >
              {icon}
            </span>
          )}
          <span
            className={cn(
              'text-sm font-medium',
              isInsight
                ? 'text-[var(--gradient-insight-muted)]'
                : 'text-[var(--vd-ink-3)]',
            )}
          >
            {label}
          </span>
        </div>
        {badgeText && (
          <StatusBadge tone={badgeTone} showDefaultIcon={false}>
            {badgeText}
          </StatusBadge>
        )}
      </div>

      <div className="kpiValueRow flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex min-w-0 items-baseline gap-1.5">
          {prefix && (
            <span
              className={cn(
                'text-base font-medium tracking-[-0.01em]',
                isInsight
                  ? 'text-[var(--gradient-insight-muted)]'
                  : 'text-[var(--vd-ink-2,#55585f)]',
              )}
            >
              {prefix}
            </span>
          )}
          <strong
            className={cn(
              'v8-type-amount min-w-0 font-medium tabular-nums tracking-[-0.03em]',
              isInsight
                ? 'text-[var(--gradient-insight-foreground)]'
                : 'text-[var(--color-text-primary)]',
            )}
          >
            {value}
          </strong>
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
      </div>

      {children && <div className="min-w-0">{children}</div>}
      {detail && (
        <p
          className={cn(
            'border-t pt-2.5 text-xs leading-relaxed',
            isInsight
              ? 'border-white/12 text-[var(--gradient-insight-muted)]'
              : 'border-[var(--vd-subtle)] text-[var(--vd-ink-3)]',
          )}
        >
          {detail}
        </p>
      )}
    </Root>
  );
}
