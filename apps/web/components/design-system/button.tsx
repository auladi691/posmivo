'use client';

import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  ReactNode,
} from 'react';
import { Loader2, Minus, Plus } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';
import { resolveTransition, dsTransitions } from '@/lib/design-system/motion';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'tertiary'
  | 'destructive'
  | 'danger-solid'
  | 'invert'
  | 'link';

export type ButtonSize = 'sm' | 'md' | 'lg';

/* Velodrome button roles (light-only). Contrast pairs are checked by scripts/audit-design-system.mjs.
   - Primary: the one main action (Simpan, Masuk, Bayar). --primary fill, --primary-foreground label.
   - Secondary: companion actions (Batal, Kembali, Coba lagi). Soft --primary-soft fill, no border.
   - Tertiary: low-emphasis actions in dense rows. Transparent, ink label, hover/pressed fill.
   - Destructive: removes or voids data (Hapus, Batalkan). Soft critical fill + critical label.
   - Danger-solid: the confirm step of a destructive dialog. --color-critical-action fill.
   - Invert: actions on photo/gradient heroes. Surface fill.
   - Link: inline navigation. --primary-deep label, underline on hover.
   Disabled uses --vd-track + --vd-ink-3; loading keeps the role colors and shows a spinner. */
const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--primary)] text-[var(--primary-foreground)] border-transparent hover:bg-[var(--primary-deep)] active:bg-[var(--primary-deep)] disabled:bg-[var(--vd-track)] disabled:text-[var(--vd-ink-3)]',
  secondary:
    'border-transparent bg-[var(--primary-soft)] text-[var(--primary-deep)] hover:bg-[var(--tds-b200)] active:bg-[var(--tds-b200)] disabled:bg-[var(--vd-track)] disabled:text-[var(--vd-ink-3)]',
  tertiary:
    'bg-transparent text-[var(--color-text-primary)] border-transparent hover:bg-[var(--color-background-hover)] active:bg-[var(--vd-track)] disabled:bg-transparent disabled:text-[var(--vd-ink-3)]',
  destructive:
    'bg-[var(--color-critical-background)] text-[var(--color-critical-foreground)] border-transparent hover:brightness-95 active:brightness-90 disabled:bg-[var(--vd-track)] disabled:text-[var(--vd-ink-3)]',
  'danger-solid':
    'bg-[var(--color-critical-action)] text-[var(--vd-ink-inverse)] border-transparent hover:brightness-95 active:brightness-90 disabled:bg-[var(--vd-track)] disabled:text-[var(--vd-ink-3)]',
  invert:
    'bg-[var(--color-background-surface)] text-[var(--color-text-primary)] border-transparent hover:bg-[var(--color-background-hover)] active:bg-[var(--color-background-well)] disabled:bg-[var(--vd-track)] disabled:text-[var(--vd-ink-3)]',
  link: 'bg-transparent text-[var(--primary-deep)] border-transparent underline-offset-4 hover:underline px-1 disabled:text-[var(--vd-ink-3)]',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-11 px-4 text-[0.8125rem] font-semibold rounded-full gap-1.5',
  md: 'min-h-11 px-4 text-sm font-semibold rounded-full gap-2',
  lg: 'min-h-12 px-5 text-base font-semibold rounded-full gap-2',
};

/** Classes for an anchor that must look like a Button (e.g. an external wa.me link). */
export function buttonClassName(variant: ButtonVariant = 'secondary', size: ButtonSize = 'md') {
  return cn(
    'inline-flex shrink-0 items-center justify-center border whitespace-nowrap no-underline transition-[background-color,border-color,color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]',
    variantClasses[variant],
    sizeClasses[size],
  );
}

export interface ButtonProps
  extends Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    'onAnimationStart' | 'onDrag' | 'onDragStart' | 'onDragEnd'
  > {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
  fullWidth?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  leadingIcon,
  trailingIcon,
  fullWidth = false,
  className,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  const reducedMotion = useReducedMotion();
  const isDisabled = disabled || loading;

  return (
    <motion.button
      type={type}
      data-button-variant={variant}
      // Loading keeps focus and role colors (no `disabled`), but swallows activation.
      disabled={disabled}
      aria-disabled={loading || undefined}
      aria-busy={loading || undefined}
      whileTap={
        isDisabled || variant === 'link'
          ? undefined
          : { scale: 0.98 }
      }
      transition={resolveTransition(dsTransitions.press, reducedMotion)}
      className={cn(
        variant === 'tertiary' || variant === 'link' ? 'v8-ghost-control' : '',
        'inline-flex shrink-0 cursor-pointer items-center justify-center border whitespace-nowrap select-none transition-[background-color,border-color,color,filter,box-shadow] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] disabled:pointer-events-none disabled:cursor-not-allowed aria-busy:cursor-progress',
        variantClasses[variant],
        sizeClasses[size],
        fullWidth && 'w-full',
        className,
      )}
      {...props}
      onClick={(event) => {
        if (loading) {
          event.preventDefault();
          return;
        }
        props.onClick?.(event);
      }}
    >
      {loading ? (
        <Loader2
          className="size-4 shrink-0 animate-spin motion-reduce:animate-none"
          aria-hidden="true"
        />
      ) : (
        leadingIcon && <span className="inline-flex shrink-0">{leadingIcon}</span>
      )}
      <span className="truncate">{children}</span>
      {!loading && trailingIcon && (
        <span className="inline-flex shrink-0">{trailingIcon}</span>
      )}
    </motion.button>
  );
}

export interface IconButtonProps
  extends Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    'aria-label' | 'onAnimationStart' | 'onDrag' | 'onDragStart' | 'onDragEnd'
  > {
  'aria-label': string;
  variant?: Exclude<ButtonVariant, 'link'>;
  size?: 'sm' | 'md' | 'lg';
  shape?: 'rounded' | 'circle';
  loading?: boolean;
}

export function IconButton({
  variant = 'secondary',
  size = 'md',
  shape = 'rounded',
  loading = false,
  disabled = false,
  className,
  children,
  type = 'button',
  ...props
}: IconButtonProps) {
  const reducedMotion = useReducedMotion();
  const isDisabled = disabled || loading;

  const iconSizeClass =
    size === 'lg'
      ? 'size-12 min-h-12 min-w-12'
      : 'size-11 min-h-11 min-w-11';

  return (
    <motion.button
      type={type}
      data-button-variant={variant}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      whileTap={isDisabled ? undefined : { scale: 0.95 }}
      transition={resolveTransition(dsTransitions.press, reducedMotion)}
      className={cn(
        'inline-flex shrink-0 cursor-pointer items-center justify-center border select-none transition-[background-color,border-color,color,filter] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] disabled:pointer-events-none disabled:cursor-not-allowed',
        iconSizeClass,
        shape === 'circle'
          ? 'rounded-full'
          : size === 'sm'
            ? 'rounded-[var(--tds-radius-sm)]'
            : 'rounded-[var(--tds-radius-md)]',
        variantClasses[variant],
        className,
      )}
      {...props}
    >
      {loading ? (
        <Loader2
          className="size-4 animate-spin motion-reduce:animate-none"
          aria-hidden="true"
        />
      ) : (
        children
      )}
    </motion.button>
  );
}

export function ButtonGroup({
  orientation = 'horizontal',
  attached = false,
  fullWidth = false,
  ariaLabel,
  className,
  children,
}: {
  orientation?: 'horizontal' | 'vertical';
  attached?: boolean;
  fullWidth?: boolean;
  ariaLabel?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex',
        orientation === 'vertical' ? 'flex-col' : 'flex-wrap items-center',
        attached
          ? orientation === 'vertical'
            ? '[&>*:not(:first-child)]:-mt-px [&>*:not(:first-child)]:rounded-t-none [&>*:not(:last-child)]:rounded-b-none'
            : 'flex-nowrap [&>*:not(:first-child)]:-ml-px [&>*:not(:first-child)]:rounded-l-none [&>*:not(:last-child)]:rounded-r-none'
          : 'gap-2',
        fullWidth && 'w-full [&>*]:flex-1',
        className,
      )}
    >
      {children}
    </div>
  );
}

export interface ActionLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'activity' | 'neutral' | 'alert' | 'invert';
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
  disabled?: boolean;
}

export function ActionLink({
  size = 'md',
  tone = 'activity',
  leadingIcon,
  trailingIcon,
  disabled = false,
  className,
  children,
  onClick,
  ...props
}: ActionLinkProps) {
  const toneClass =
    tone === 'alert'
      ? 'text-[var(--tds-text-alert)] hover:text-[var(--tds-r600)]'
      : tone === 'neutral'
        ? 'text-[var(--color-text-primary)] hover:text-[var(--primary)]'
        : tone === 'invert'
          ? 'text-[var(--tds-n0)] hover:opacity-85'
          : 'text-[var(--tds-text-activity)] hover:text-[var(--primary-deep)]';

  const textSizeClass =
    size === 'lg' ? 'text-base' : size === 'sm' ? 'text-xs' : 'text-sm';

  return (
    <a
      aria-disabled={disabled || undefined}
      tabIndex={disabled ? -1 : props.tabIndex}
      onClick={(e) => {
        if (disabled) {
          e.preventDefault();
          return;
        }
        onClick?.(e);
      }}
      className={cn(
        'inline-flex min-h-11 items-center gap-1.5 rounded-[var(--tds-radius-xs)] font-bold underline-offset-4 transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]',
        textSizeClass,
        toneClass,
        disabled && 'pointer-events-none text-[var(--tds-text-disabled)] no-underline',
        className,
      )}
      {...props}
    >
      {leadingIcon && (
        <span className="inline-flex shrink-0" aria-hidden="true">
          {leadingIcon}
        </span>
      )}
      <span>{children}</span>
      {trailingIcon && (
        <span className="inline-flex shrink-0" aria-hidden="true">
          {trailingIcon}
        </span>
      )}
    </a>
  );
}

export function QuantityControl({
  value,
  min = 0,
  max = 999,
  onChange,
  decrementLabel = 'Kurangi jumlah',
  incrementLabel = 'Tambah jumlah',
  disabled = false,
  className,
}: {
  value: number;
  min?: number;
  max?: number;
  onChange: (next: number) => void;
  decrementLabel?: string;
  incrementLabel?: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'inline-flex items-center gap-1 rounded-full bg-[var(--color-background-subtle)] p-1',
        className,
      )}
    >
      <IconButton
        type="button"
        aria-label={decrementLabel}
        disabled={disabled || value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
        variant="secondary"
        shape="circle"
      >
        <Minus className="size-4" aria-hidden="true" />
      </IconButton>
      <span
        className="min-w-9 px-1 text-center text-sm font-bold text-[var(--color-text-primary)] v8-tabular"
        aria-live="polite"
      >
        {value}
      </span>
      <IconButton
        type="button"
        aria-label={incrementLabel}
        disabled={disabled || value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
        variant="secondary"
        shape="circle"
      >
        <Plus className="size-4" aria-hidden="true" />
      </IconButton>
    </div>
  );
}
