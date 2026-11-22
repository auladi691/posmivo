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
  | 'brand';

const badgeStyles: Record<StatusTone, string> = {
  neutral:
    'bg-[var(--color-neutral-background)] text-[var(--color-neutral-foreground)] border-[var(--color-neutral-border)]',
  info: 'bg-[var(--color-info-background)] text-[var(--color-info-foreground)] border-[var(--color-info-border)]',
  success:
    'bg-[var(--color-success-background)] text-[var(--color-success-foreground)] border-[var(--color-success-border)]',
  warning:
    'bg-[var(--color-warning-background)] text-[var(--color-warning-foreground)] border-[var(--color-warning-border)]',
  critical:
    'bg-[var(--color-critical-background)] text-[var(--color-critical-foreground)] border-[var(--color-critical-border)]',
  brand:
    'bg-[var(--primary-soft)] text-[var(--surface-tint-foreground)] border-[var(--primary-border)]/55',
};

const defaultToneIcons: Record<StatusTone, ReactNode> = {
  neutral: null,
  info: <Info className="size-3.5 shrink-0" aria-hidden="true" />,
  success: <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />,
  warning: <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" />,
  critical: <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />,
  brand: <Sparkles className="size-3.5 shrink-0" aria-hidden="true" />,
};

export function StatusBadge({
  tone = 'neutral',
  icon,
  showDefaultIcon = true,
  children,
  className,
}: {
  tone?: StatusTone;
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
        'inline-flex min-h-6 w-fit shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap',
        badgeStyles[tone],
        className,
      )}
    >
      {resolvedIcon}
      <span>{children}</span>
    </span>
  );
}

export interface FilterChipProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-pressed'> {
  selected?: boolean;
  count?: number;
  icon?: ReactNode;
}

export function FilterChip({
  selected = false,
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
        'inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] disabled:cursor-not-allowed disabled:opacity-50',
        selected
          ? 'border-[1.5px] border-[var(--brand-vivid)] bg-[var(--color-background-surface)] font-semibold text-[var(--tinted-label)]'
          : 'border-transparent bg-[var(--color-background-subtle)] text-[var(--color-text-secondary)] hover:bg-[var(--color-background-hover)] hover:text-[var(--color-text-primary)]',
        className,
      )}
      {...props}
    >
      {icon && <span className="inline-flex shrink-0">{icon}</span>}
      <span>{children}</span>
      {typeof count === 'number' && (
        <span
          className={cn(
            'inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-xs font-semibold v8-tabular',
            selected
              ? 'bg-[var(--color-background-surface)] text-[var(--color-text-primary)]'
              : 'bg-[var(--color-background-well)] text-[var(--color-text-secondary)]',
          )}
        >
          {count}
        </span>
      )}
    </button>
  );
}
