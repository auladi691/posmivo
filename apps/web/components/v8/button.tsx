'use client';

import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2, Minus, Plus } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';
import { resolveTransition, v8Transitions } from '@/lib/v8/motion';

export type V8ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'tertiary'
  | 'outline'
  | 'destructive'
  | 'glass-floating'
  | 'link';

export type V8ButtonSize = 'sm' | 'md' | 'lg';

/* Pill direction: every variant is a full capsule; fill and hairline do the
   work, buttons carry no shadow (elevation stays for real surfaces only). */
const variantClasses: Record<V8ButtonVariant, string> = {
  primary:
    'bg-[var(--primary)] text-[var(--primary-foreground)] border-transparent hover:brightness-95',
  secondary:
    'bg-[var(--primary-soft)] text-[var(--surface-tint-foreground)] border-[var(--primary-border)]/45 hover:brightness-97',
  tertiary:
    'bg-transparent text-[var(--color-text-primary)] border-transparent hover:bg-[var(--color-background-hover)]',
  outline:
    'bg-[var(--color-background-surface)] text-[var(--color-text-primary)] border-[var(--color-border-button)] hover:bg-[var(--color-background-hover)]',
  destructive:
    'bg-[var(--color-critical-background)] text-[var(--color-critical-foreground)] border-[var(--color-critical-border)] hover:brightness-97',
  'glass-floating':
    'v8-glass-floating text-[var(--color-text-primary)] hover:brightness-98',
  link: 'bg-transparent text-[var(--primary-deep)] border-transparent underline-offset-4 hover:underline px-1',
};

const sizeClasses: Record<V8ButtonSize, string> = {
  sm: 'min-h-11 px-4 text-sm rounded-full gap-1.5',
  md: 'min-h-11 px-[var(--pill-pad-x)] text-sm rounded-full gap-2',
  lg: 'min-h-12 px-5 text-base rounded-full gap-2',
};

export interface V8ButtonProps
  extends Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    'onAnimationStart' | 'onDrag' | 'onDragStart' | 'onDragEnd'
  > {
  variant?: V8ButtonVariant;
  size?: V8ButtonSize;
  loading?: boolean;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
  fullWidth?: boolean;
}

export function V8Button({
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
}: V8ButtonProps) {
  const reducedMotion = useReducedMotion();
  const isDisabled = disabled || loading;

  return (
    <motion.button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      whileTap={
        isDisabled || reducedMotion || variant === 'link'
          ? undefined
          : { scale: 0.98 }
      }
      transition={resolveTransition(v8Transitions.press, reducedMotion)}
      className={cn(
        variant === 'tertiary' || variant === 'link' ? 'v8-ghost-control' : '',
        'inline-flex shrink-0 cursor-pointer items-center justify-center border font-semibold whitespace-nowrap select-none transition-[background-color,border-color,color,filter,box-shadow] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
        variantClasses[variant],
        sizeClasses[size],
        fullWidth && 'w-full',
        className,
      )}
      {...props}
    >
      {loading ? (
        <Loader2 className="size-4 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden="true" />
      ) : (
        leadingIcon && <span className="inline-flex shrink-0">{leadingIcon}</span>
      )}
      <span>{children}</span>
      {!loading && trailingIcon && (
        <span className="inline-flex shrink-0">{trailingIcon}</span>
      )}
    </motion.button>
  );
}

export interface V8IconButtonProps
  extends Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    'aria-label' | 'onAnimationStart' | 'onDrag' | 'onDragStart' | 'onDragEnd'
  > {
  'aria-label': string;
  variant?: Exclude<V8ButtonVariant, 'link'>;
  size?: 'md' | 'lg';
  loading?: boolean;
}

export function V8IconButton({
  variant = 'outline',
  size = 'md',
  loading = false,
  disabled = false,
  className,
  children,
  type = 'button',
  ...props
}: V8IconButtonProps) {
  const reducedMotion = useReducedMotion();
  const isDisabled = disabled || loading;

  return (
    <motion.button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      whileTap={isDisabled || reducedMotion ? undefined : { scale: 0.95 }}
      transition={resolveTransition(v8Transitions.press, reducedMotion)}
      className={cn(
        'inline-flex shrink-0 cursor-pointer items-center justify-center border select-none transition-[background-color,border-color,color,filter] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
        size === 'lg'
          ? 'size-12 min-h-12 min-w-12 rounded-full'
          : 'size-11 min-h-11 min-w-11 rounded-full',
        variantClasses[variant],
        className,
      )}
      {...props}
    >
      {loading ? (
        <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
      ) : (
        children
      )}
    </motion.button>
  );
}

export function V8QuantityControl({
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
        'inline-flex items-center gap-1 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-background-subtle)] p-1',
        className,
      )}
    >
      <button
        type="button"
        aria-label={decrementLabel}
        disabled={disabled || value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
        className="v8-ghost-control inline-flex size-11 min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-background-surface)] text-[var(--color-text-primary)] transition-[background-color,border-color,color] duration-150 hover:border-[var(--brand-vivid)] hover:text-[var(--tinted-label)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] disabled:cursor-not-allowed disabled:opacity-45"
      >
        <Minus className="size-4" aria-hidden="true" />
      </button>
      <span
        className="min-w-9 px-1 text-center text-sm font-bold text-[var(--color-text-primary)] v8-tabular"
        aria-live="polite"
      >
        {value}
      </span>
      <button
        type="button"
        aria-label={incrementLabel}
        disabled={disabled || value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
        className="v8-ghost-control inline-flex size-11 min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-background-surface)] text-[var(--color-text-primary)] transition-[background-color,border-color,color] duration-150 hover:border-[var(--brand-vivid)] hover:text-[var(--tinted-label)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] disabled:cursor-not-allowed disabled:opacity-45"
      >
        <Plus className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
