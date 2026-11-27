'use client';

import type { ButtonHTMLAttributes, ReactNode } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export type StatusTone =
  | 'neutral'
  | 'info'
  | 'success'
  | 'warning'
  | 'critical'
  | 'brand'
  | 'usp';

const labelTintStyles: Record<StatusTone, string> = {
  neutral:
    'bg-[var(--color-background-subtle)] text-[var(--color-text-secondary)] border-[var(--color-border-subtle)]',
  info: 'bg-[var(--color-info-background)] text-[var(--color-info-foreground)] border-[var(--color-info-border)]',
  success:
    'bg-[var(--color-success-background)] text-[var(--color-success-foreground)] border-[var(--color-success-border)]',
  warning:
    'bg-[var(--color-warning-background)] text-[var(--color-warning-foreground)] border-[var(--color-warning-border)]',
  critical:
    'bg-[var(--color-critical-background)] text-[var(--color-critical-foreground)] border-[var(--color-critical-border)]',
  brand:
    'bg-[var(--color-info-background)] text-[var(--color-info-foreground)] border-[var(--color-info-border)]',
  usp: 'bg-[var(--color-success-background)] text-[var(--color-success-foreground)] border-[var(--color-success-border)]',
};

const labelSolidStyles: Record<StatusTone, string> = {
  neutral: 'bg-[var(--primary)] text-[var(--primary-foreground)] border-transparent',
  info: 'bg-[var(--violet-700)] text-[#ffffff] border-transparent',
  success: 'bg-[var(--lime-500)] text-[var(--vd-accent-ink)] border-transparent',
  warning: 'bg-[var(--color-warning-foreground)] text-[var(--vd-ink-inverse)] border-transparent',
  critical: 'bg-[var(--color-critical-action)] text-[#ffffff] border-transparent',
  brand: 'bg-[var(--primary)] text-[var(--primary-foreground)] border-transparent',
  usp: 'bg-[var(--lime-500)] text-[var(--vd-accent-ink)] border-transparent',
};

const defaultToneIcons: Record<StatusTone, ReactNode> = {
  neutral: null,
  info: <Info className="size-3.5 shrink-0" aria-hidden="true" />,
  success: <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />,
  warning: <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" />,
  critical: <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />,
  brand: <Sparkles className="size-3.5 shrink-0" aria-hidden="true" />,
  usp: <Sparkles className="size-3.5 shrink-0" aria-hidden="true" />,
};

/* Passport Label / Status Tag: 4px radius, Body 3 / Small, solid & tint variants */
export function StatusBadge({
  tone = 'neutral',
  variant = 'tint',
  size = 'md',
  icon,
  showDefaultIcon = true,
  children,
  className,
}: {
  tone?: StatusTone;
  variant?: 'tint' | 'solid';
  size?: 'sm' | 'md';
  icon?: ReactNode;
  showDefaultIcon?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const resolvedIcon =
    icon !== undefined ? icon : showDefaultIcon ? defaultToneIcons[tone] : null;

  return (
    <span
      data-slot="v8-status-badge"
      data-tone={tone}
      className={cn(
        'inline-flex w-fit shrink-0 items-center gap-1 rounded-[var(--tds-radius-xs)] border font-semibold whitespace-nowrap',
        size === 'sm'
          ? 'min-h-5 px-1.5 py-0.5 text-[10px] leading-tight'
          : 'min-h-6 px-2 py-0.5 text-xs leading-tight',
        variant === 'solid' ? labelSolidStyles[tone] : labelTintStyles[tone],
        className,
      )}
    >
      {resolvedIcon}
      <span>{children}</span>
    </span>
  );
}

export const StatusLabel = StatusBadge;

/* Passport Notification Badge: fixed 18px height, 999px radius, 2px N0 outline */
export function Badge({
  count,
  label,
  tone = 'critical',
  dot = false,
  outlined = true,
  className,
}: {
  count?: number;
  label?: string;
  tone?: 'critical' | 'success' | 'neutral' | 'brand';
  dot?: boolean;
  outlined?: boolean;
  className?: string;
}) {
  const toneClass =
    tone === 'success'
      ? 'bg-[var(--lime-500)] text-[var(--vd-accent-ink)]'
      : tone === 'neutral'
        ? 'bg-[var(--color-text-muted)] text-[var(--vd-ink-inverse)]'
        : tone === 'brand'
          ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
          : 'bg-[var(--color-critical-action)] text-[#ffffff]';

  if (dot) {
    return (
      <span
        data-slot="v8-badge"
        className={cn(
          'inline-block size-2.5 shrink-0 rounded-full',
          outlined && 'ring-2 ring-[var(--color-background-surface)]',
          toneClass,
          className,
        )}
        aria-hidden="true"
      />
    );
  }

  const display =
    label ??
    (typeof count === 'number' ? (count > 99 ? '99+' : String(count)) : '');

  return (
    <span
      data-slot="v8-badge"
      className={cn(
        'inline-flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full px-1.5 text-[10px] leading-none font-bold whitespace-nowrap v8-tabular',
        outlined && 'ring-2 ring-[var(--color-background-surface)]',
        toneClass,
        className,
      )}
    >
      {display}
    </span>
  );
}

/* Passport Status Indicator: crisp dot + optional pulse + supporting text */
export function StatusIndicator({
  tone = 'neutral',
  label,
  pulse = false,
  className,
}: {
  tone?: 'success' | 'warning' | 'critical' | 'info' | 'neutral';
  label: string;
  pulse?: boolean;
  className?: string;
}) {
  const dotColor =
    tone === 'success'
      ? 'bg-[var(--tds-g500)]'
      : tone === 'warning'
        ? 'bg-[var(--tds-o500)]'
        : tone === 'critical'
          ? 'bg-[var(--tds-r500)]'
          : tone === 'info'
            ? 'bg-[var(--tds-b400)]'
            : 'bg-[var(--tds-n400)]';

  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 text-xs font-semibold text-[var(--color-text-secondary)]',
        className,
      )}
    >
      <span className="relative inline-flex size-2 shrink-0" aria-hidden="true">
        {pulse && (
          <span
            className={cn(
              'absolute inline-flex h-full w-full animate-ping rounded-full opacity-55 motion-reduce:animate-none',
              dotColor,
            )}
          />
        )}
        <span className={cn('relative inline-flex size-2 rounded-full', dotColor)} />
      </span>
      <span>{label}</span>
    </span>
  );
}

export interface FilterChipProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-pressed'> {
  selected?: boolean;
  invalid?: boolean;
  count?: number;
  icon?: ReactNode;
}

/* Passport Chips: 4px radius, N0/N200 inactive, B100/B400 selected, R400 error, N100 disabled */
export function FilterChip({
  selected = false,
  invalid = false,
  count,
  icon,
  className,
  children,
  type = 'button',
  ...props
}: FilterChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={cn(
        'inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-[var(--tds-radius-xs)] border px-3 text-sm font-medium whitespace-nowrap transition-[background-color,border-color,color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] disabled:cursor-not-allowed disabled:border-transparent disabled:bg-[var(--tds-n100)] disabled:text-[var(--tds-n400)] md:min-h-8',
        selected
          ? 'border-[var(--tds-b400)] bg-[var(--tds-b100)] font-bold text-[var(--primary)]'
          : invalid
            ? 'border-[var(--tds-r400)] bg-[var(--color-background-surface)] text-[var(--color-text-primary)]'
            : 'border-[var(--color-border-subtle)] bg-[var(--color-background-surface)] text-[var(--color-text-primary)] hover:border-[var(--tds-b200)] hover:bg-[var(--color-background-hover)]',
        className,
      )}
      {...props}
    >
      {icon && (
        <span
          className={cn(
            'inline-flex shrink-0',
            selected ? 'text-[var(--primary)]' : 'text-[var(--tds-icon-le)]',
          )}
          aria-hidden="true"
        >
          {icon}
        </span>
      )}
      <span>{children}</span>
      {typeof count === 'number' && (
        <span
          className={cn(
            'inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] leading-none font-bold v8-tabular',
            selected
              ? 'bg-[var(--color-background-surface)] text-[var(--primary)]'
              : 'bg-[var(--tds-n100)] text-[var(--color-text-secondary)]',
          )}
        >
          {count}
        </span>
      )}
    </button>
  );
}
