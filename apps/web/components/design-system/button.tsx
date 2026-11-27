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
  | 'outline'
  | 'destructive'
  | 'danger-solid'
  | 'invert'
  | 'glass-floating'
  | 'link';

export type ButtonSize = 'sm' | 'md' | 'lg';

/* Velodrome button semantics (Light & Dark adaptive):
   - Primary: --primary ink fill with --primary-foreground text
   - Secondary: subtle well fill with --color-text-primary text
   - Tertiary: transparent fill, --color-text-primary text, hover well fill
   - Destructive (soft): --color-critical-background fill, --color-critical-foreground
   - Danger Solid: --color-critical-action fill, white text (#ffffff, WCAG AA >= 4.5:1)
   - Invert: surface fill, primary text (for dark/gradient surfaces)
   - Disabled: muted track fill, --color-text-muted */
const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--primary)] text-[var(--primary-foreground)] border-transparent hover:bg-[var(--primary-deep)] active:bg-[var(--primary-deep)] disabled:bg-[var(--vd-track)] disabled:text-[var(--vd-ink-3)]',
  secondary:
    'bg-[var(--color-background-well)] text-[var(--color-text-primary)] border-transparent hover:bg-[var(--color-background-hover)] active:bg-[var(--vd-track)] disabled:bg-[var(--vd-track)] disabled:text-[var(--vd-ink-3)]',
  tertiary:
    'bg-transparent text-[var(--color-text-primary)] border-transparent hover:bg-[var(--color-background-hover)] active:bg-[var(--vd-track)] disabled:bg-transparent disabled:text-[var(--vd-ink-3)]',
  outline:
    'bg-[var(--color-background-surface)] text-[var(--color-text-primary)] border-[var(--color-border-control)] hover:bg-[var(--color-background-hover)] hover:border-[var(--color-border-strong)] active:bg-[var(--color-background-well)] disabled:bg-[var(--color-background-subtle)] disabled:text-[var(--vd-ink-3)] disabled:border-[var(--color-border-subtle)]',
  destructive:
    'bg-[var(--color-critical-background)] text-[var(--color-critical-foreground)] border-transparent hover:brightness-95 active:brightness-90 disabled:bg-[var(--vd-track)] disabled:text-[var(--vd-ink-3)]',
  'danger-solid':
    'bg-[var(--color-critical-action)] text-[#ffffff] border-transparent hover:brightness-95 active:brightness-90 disabled:bg-[var(--vd-track)] disabled:text-[var(--vd-ink-3)]',
  invert:
    'bg-[var(--color-background-surface)] text-[var(--color-text-primary)] border-transparent hover:bg-[var(--color-background-hover)] active:bg-[var(--color-background-well)] disabled:bg-[var(--vd-track)] disabled:text-[var(--vd-ink-3)]',
  'glass-floating':
    'v8-glass-floating text-[var(--color-text-primary)] hover:brightness-98',
  link: 'bg-transparent text-[var(--violet-500)] border-transparent underline-offset-4 hover:underline px-1 disabled:text-[var(--vd-ink-3)]',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-11 xl:min-h-10 px-4 text-[0.8125rem] font-semibold rounded-full gap-1.5',
  md: 'min-h-11 px-4 text-sm font-semibold rounded-full gap-2',
  lg: 'min-h-12 px-5 text-base font-semibold rounded-full gap-2',
};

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
      disabled={isDisabled}
      aria-busy={loading || undefined}
      whileTap={
        isDisabled || variant === 'link'
          ? undefined
          : { scale: 0.98 }
      }
      transition={resolveTransition(dsTransitions.press, reducedMotion)}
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
  variant = 'outline',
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
      : size === 'sm'
        ? 'size-11 min-h-11 min-w-11 md:size-9 md:min-h-9 md:min-w-9'
        : 'size-11 min-h-11 min-w-11';

  return (
    <motion.button
      type={type}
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
