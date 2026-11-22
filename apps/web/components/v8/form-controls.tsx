'use client';

import {
  Children,
  cloneElement,
  isValidElement,
  useId,
  type InputHTMLAttributes,
  type ReactElement,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react';
import { Check, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export function V8FormField({
  label,
  htmlFor,
  hint,
  error,
  required = false,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const autoId = useId();
  const child =
    Children.count(children) === 1 && isValidElement(children)
      ? (children as ReactElement<Record<string, unknown>>)
      : null;
  const childProps = child?.props ?? {};
  const childId = typeof childProps.id === 'string' ? childProps.id : undefined;
  const fieldId = htmlFor ?? childId ?? autoId;
  const errorId = `${fieldId}-error`;
  const hintId = `${fieldId}-hint`;

  const describedBy = error ? errorId : hint ? hintId : undefined;
  const childDescribedBy =
    typeof childProps['aria-describedby'] === 'string'
      ? childProps['aria-describedby']
      : undefined;
  const mergedDescribedBy =
    [childDescribedBy, describedBy].filter(Boolean).join(' ') || undefined;

  const control = child
    ? cloneElement(child, {
        id: fieldId,
        required: required || Boolean(childProps.required) || undefined,
        'aria-invalid': error ? true : childProps['aria-invalid'],
        'aria-describedby': mergedDescribedBy,
        ...(error ? { 'aria-errormessage': errorId } : {}),
      })
    : children;

  return (
    <div className={cn('flex flex-col gap-[var(--v8-form-label-gap)]', className)}>
      <label
        htmlFor={fieldId}
        className="text-sm font-semibold text-[var(--color-text-primary)]"
      >
        {label}
        {required && (
          <span
            className="ml-1 text-[var(--color-critical-foreground)]"
            aria-hidden="true"
          >
            *
          </span>
        )}
      </label>
      {control}
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="text-xs font-medium text-[var(--color-critical-foreground)]"
        >
          {error}
        </p>
      ) : hint ? (
        <p
          id={hintId}
          className="text-xs text-[var(--color-text-secondary)]"
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export interface V8TextInputProps
  extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
  leadingAddon?: ReactNode;
  trailingAddon?: ReactNode;
}

export function V8TextInput({
  invalid = false,
  leadingAddon,
  trailingAddon,
  disabled,
  className,
  ...props
}: V8TextInputProps) {
  return (
    <div
      className={cn(
        'flex min-h-11 w-full items-center gap-2 rounded-[var(--radius-control)] border bg-[var(--color-background-surface)] px-3 transition-[border-color,background-color] focus-within:border-[var(--ring)] focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-[var(--ring)]',
        invalid
          ? 'border-[var(--color-critical-foreground)]'
          : 'border-[var(--color-border-control)]',
        disabled && 'cursor-not-allowed bg-[var(--color-background-well)] opacity-60',
        className,
      )}
    >
      {leadingAddon && (
        <span className="inline-flex shrink-0 text-[var(--color-text-secondary)]">
          {leadingAddon}
        </span>
      )}
      <input
        disabled={disabled}
        aria-invalid={invalid || undefined}
        className="v8-raw-input w-full min-w-0 py-2 text-base text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] focus:outline-none disabled:cursor-not-allowed md:text-sm"
        {...props}
      />
      {trailingAddon && (
        <span className="inline-flex shrink-0 text-[var(--color-text-secondary)]">
          {trailingAddon}
        </span>
      )}
    </div>
  );
}

export function V8Textarea({
  invalid = false,
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  return (
    <textarea
      aria-invalid={invalid || undefined}
      className={cn(
        'min-h-24 w-full rounded-[var(--radius-control)] border bg-[var(--color-background-surface)] px-3.5 py-2.5 text-base text-[var(--color-text-primary)] transition-[border-color,background-color] placeholder:text-[var(--color-text-tertiary)] focus-visible:border-[var(--ring)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ring)] disabled:cursor-not-allowed disabled:bg-[var(--color-background-well)] disabled:opacity-60 md:text-sm',
        invalid
          ? 'border-[var(--color-critical-foreground)]'
          : 'border-[var(--color-border-control)]',
        className,
      )}
      {...props}
    />
  );
}

export function V8SearchField({
  value,
  onChange,
  onClear,
  placeholder = 'Cari data...',
  clearLabel = 'Hapus pencarian',
  disabled = false,
  ariaLabel,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  onClear?: () => void;
  placeholder?: string;
  clearLabel?: string;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex min-h-11 w-full items-center gap-2 rounded-full border border-[var(--color-border-control)] bg-[var(--color-background-surface)] pr-1 pl-3.5 shadow-[var(--shadow-control)] focus-within:border-[var(--ring)] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--ring)]',
        disabled && 'opacity-55',
        className,
      )}
    >
      <Search
        className="size-4 shrink-0 text-[var(--color-text-secondary)]"
        aria-hidden="true"
      />
      <input
        type="search"
        value={value}
        disabled={disabled}
        aria-label={ariaLabel ?? placeholder}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && value) {
            e.preventDefault();
            onChange('');
            onClear?.();
          }
        }}
        className="v8-raw-input w-full min-w-0 py-2 text-base text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] focus:outline-none md:text-sm [&::-webkit-search-cancel-button]:hidden"
      />
      {value && !disabled && (
        <button
          type="button"
          aria-label={clearLabel}
          onClick={() => {
            onChange('');
            onClear?.();
          }}
          className="v8-ghost-control inline-flex size-11 min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-background-hover)] hover:text-[var(--color-text-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ring)]"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export function V8Switch({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  className,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  className?: string;
}) {
  const id = useId();
  return (
    <div
      className={cn(
        'flex min-h-11 items-center justify-between gap-4 rounded-[var(--radius-control)] border border-[var(--color-border-subtle)] bg-[var(--color-background-surface)] px-3.5 py-2.5',
        disabled && 'opacity-55',
        className,
      )}
    >
      <label
        htmlFor={id}
        className="flex min-w-0 flex-1 cursor-pointer flex-col gap-0.5"
      >
        <span className="text-sm font-semibold text-[var(--color-text-primary)]">
          {label}
        </span>
        {description && (
          <span className="text-xs text-[var(--color-text-secondary)]">
            {description}
          </span>
        )}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className="v8-ghost-control inline-flex h-11 min-h-11 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full border border-transparent bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] disabled:cursor-not-allowed"
      >
        <span
          className={cn(
            'relative inline-flex h-[26px] w-[46px] shrink-0 items-center rounded-full p-0.5 transition-colors',
            checked
              ? 'bg-[var(--primary)]'
              : 'bg-[var(--color-border-strong)]',
          )}
        >
          <span
            className={cn(
              'block size-5 rounded-full bg-white shadow-xs transition-transform motion-reduce:transition-none',
              checked ? 'translate-x-5' : 'translate-x-0',
            )}
          />
        </span>
      </button>
    </div>
  );
}

export function V8Checkbox({
  checked,
  onChange,
  label,
  disabled = false,
  className,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
  className?: string;
}) {
  const id = useId();
  return (
    <label
      htmlFor={id}
      className={cn(
        'inline-flex min-h-11 cursor-pointer items-center gap-3 select-none',
        disabled && 'cursor-not-allowed opacity-55',
        className,
      )}
    >
      <span className="relative inline-flex items-center justify-center">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <span
          className={cn(
            'inline-flex size-5 items-center justify-center rounded-[5px] border transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--ring)]',
            checked
              ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)]'
              : 'border-[var(--color-border-control)] bg-[var(--color-background-surface)] text-transparent',
          )}
        >
          <Check className="size-3.5 stroke-[2.5]" aria-hidden="true" />
        </span>
      </span>
      <span className="text-sm font-medium text-[var(--color-text-primary)]">
        {label}
      </span>
    </label>
  );
}
