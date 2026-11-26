'use client';

import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  ReactNode,
} from 'react';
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
  | 'danger-solid'
  | 'invert'
  | 'glass-floating'
  | 'link';

export type V8ButtonSize = 'sm' | 'md' | 'lg';

/* Passport (tiket.design / TDS) button semantics:
   - Primary: TDS_B500 (#0064D2, WCAG AA 5.6:1 with white text), hover/pressed B600
   - Secondary: TDS_B100 (#E7F2FF) fill, text B500, pressed B200
   - Tertiary: transparent, text B500, hover/pressed B100
   - Destructive (soft): TDS_R100 fill, text R500, pressed R200
   - Danger Solid: TDS_R500 fill, text N0
   - Invert: N0 fill, text B500 (for dark/gradient surfaces)
   - Disabled: TDS_N200 fill, text TDS_N400 */
const variantClasses: Record<V8ButtonVariant, string> = {
  primary:
    'bg-[var(--primary)] text-[var(--primary-foreground)] border-transparent hover:bg-[var(--primary-deep)] active:bg-[var(--primary-deep)] disabled:bg-[var(--tds-n200)] disabled:text-[var(--vd-ink-3,#6b6e75)]',
  secondary:
    'bg-[var(--tds-b100)] text-[var(--primary)] border-transparent hover:bg-[var(--tds-b200)]/65 active:bg-[var(--tds-b200)] disabled:bg-[var(--tds-n200)] disabled:text-[var(--vd-ink-3,#6b6e75)]',
  tertiary:
    'bg-transparent text-[var(--primary)] border-transparent hover:bg-[var(--tds-b100)] active:bg-[var(--tds-b200)]/55 disabled:bg-transparent disabled:text-[var(--vd-ink-3,#6b6e75)]',
  outline:
    'bg-[var(--color-background-surface)] text-[var(--color-text-primary)] border-[var(--color-border-control)] hover:bg-[var(--color-background-hover)] hover:border-[var(--tds-b300)] active:bg-[var(--tds-b100)]/55 disabled:bg-[var(--tds-n100)] disabled:text-[var(--vd-ink-3,#6b6e75)] disabled:border-[var(--tds-n200)]',
  destructive:
    'bg-[var(--tds-r100)] text-[var(--tds-r600)] border-transparent hover:bg-[var(--tds-r200)]/70 active:bg-[var(--tds-r200)] disabled:bg-[var(--tds-n200)] disabled:text-[var(--vd-ink-3,#6b6e75)]',
  'danger-solid':
    'bg-[var(--tds-r500)] text-[var(--tds-n0)] border-transparent hover:bg-[var(--tds-r600)] active:bg-[var(--tds-r700)] disabled:bg-[var(--tds-n200)] disabled:text-[var(--vd-ink-3,#6b6e75)]',
  invert:
    'bg-[var(--tds-n0)] text-[var(--primary)] border-transparent hover:bg-[var(--tds-b100)] active:bg-[var(--tds-b200)]/60 disabled:bg-[var(--tds-n200)] disabled:text-[var(--vd-ink-3,#6b6e75)]',
  'glass-floating':
    'v8-glass-floating text-[var(--color-text-primary)] hover:brightness-98',
  link: 'bg-transparent text-[var(--primary)] border-transparent underline-offset-4 hover:underline px-1 disabled:text-[var(--vd-ink-3,#6b6e75)]',
};

const sizeClasses: Record<V8ButtonSize, string> = {
  sm: 'min-h-11 xl:min-h-9 px-3.5 text-xs font-semibold rounded-full gap-1.5',
  md: 'min-h-11 px-4 text-sm font-semibold rounded-full gap-2',
  lg: 'min-h-12 px-5 text-base font-semibold rounded-full gap-2',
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
        'inline-flex shrink-0 cursor-pointer items-center justify-center border whitespace-nowrap select-none transition-[background-color,border-color,color,filter,box-shadow] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] disabled:pointer-events-none disabled:cursor-not-allowed',
        variantClasses[variant],
        sizeClasses[size],
        fullWidth && 'w-full',
        className,
      )}
      {...props}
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

export interface V8IconButtonProps
  extends Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    'aria-label' | 'onAnimationStart' | 'onDrag' | 'onDragStart' | 'onDragEnd'
  > {
  'aria-label': string;
  variant?: Exclude<V8ButtonVariant, 'link'>;
  size?: 'sm' | 'md' | 'lg';
  shape?: 'rounded' | 'circle';
  loading?: boolean;
}

export function V8IconButton({
  variant = 'outline',
  size = 'md',
  shape = 'rounded',
  loading = false,
  disabled = false,
  className,
  children,
  type = 'button',
  ...props
}: V8IconButtonProps) {
  const reducedMotion = useReducedMotion();
  const isDisabled = disabled || loading;

  const iconSizeClass =
    size === 'lg'
      ? 'size-12 min-h-12 min-w-12'
      : size === 'sm'
        ? 'size-11 min-h-11 min-w-11 md:size-9 md:min-h-9 md:min-w-9'
        : 'size-11 min-h-11 min-w-11';

  return (
    <motion.button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      whileTap={isDisabled || reducedMotion ? undefined : { scale: 0.95 }}
      transition={resolveTransition(v8Transitions.press, reducedMotion)}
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

export function V8ButtonGroup({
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

export interface V8LinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'activity' | 'neutral' | 'alert' | 'invert';
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
  disabled?: boolean;
}

export function V8Link({
  size = 'md',
  tone = 'activity',
  leadingIcon,
  trailingIcon,
  disabled = false,
  className,
  children,
  onClick,
  ...props
}: V8LinkProps) {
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
        'inline-flex min-h-8 items-center gap-1.5 rounded-[var(--tds-radius-xs)] font-bold underline-offset-4 transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]',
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
        'inline-flex items-center gap-1 rounded-[var(--tds-radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-background-subtle)] p-1',
        className,
      )}
    >
      <button
        type="button"
        aria-label={decrementLabel}
        disabled={disabled || value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
        className="v8-ghost-control inline-flex size-11 min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-[var(--tds-radius-sm)] border border-[var(--color-border-subtle)] bg-[var(--color-background-surface)] text-[var(--color-text-primary)] transition-[background-color,border-color,color] duration-150 hover:border-[var(--tds-b400)] hover:bg-[var(--tds-b100)]/45 hover:text-[var(--primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] disabled:cursor-not-allowed disabled:bg-[var(--tds-n100)] disabled:text-[var(--tds-n400)] md:size-9 md:min-h-9 md:min-w-9"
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
        className="v8-ghost-control inline-flex size-11 min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-[var(--tds-radius-sm)] border border-[var(--color-border-subtle)] bg-[var(--color-background-surface)] text-[var(--color-text-primary)] transition-[background-color,border-color,color] duration-150 hover:border-[var(--tds-b400)] hover:bg-[var(--tds-b100)]/45 hover:text-[var(--primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] disabled:cursor-not-allowed disabled:bg-[var(--tds-n100)] disabled:text-[var(--tds-n400)] md:size-9 md:min-h-9 md:min-w-9"
      >
        <Plus className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
