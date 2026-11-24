'use client';

import {
  Children,
  cloneElement,
  isValidElement,
  useEffect,
  useId,
  useRef,
  useState,
  type ClipboardEvent,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react';
import {
  Check,
  Clock,
  Eye,
  EyeOff,
  FileUp,
  Minus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export type V8ValidationState = 'default' | 'error' | 'warning' | 'success';

function validationBorderClass(state: V8ValidationState, invalid?: boolean) {
  const effective: V8ValidationState = invalid ? 'error' : state;
  if (effective === 'error') {
    return 'border-[var(--tds-r400)] focus-within:border-[var(--tds-r500)] focus-within:ring-2 focus-within:ring-[var(--tds-r100)]';
  }
  if (effective === 'warning') {
    return 'border-[var(--tds-o500)] focus-within:border-[var(--tds-o600)] focus-within:ring-2 focus-within:ring-[var(--tds-o100)]';
  }
  if (effective === 'success') {
    return 'border-[var(--tds-g500)] focus-within:border-[var(--tds-g600)] focus-within:ring-2 focus-within:ring-[var(--tds-g100)]';
  }
  return 'border-[var(--color-border-control)] focus-within:border-[var(--primary)] focus-within:ring-2 focus-within:ring-[var(--tds-b100)]';
}

export function V8FormField({
  label,
  htmlFor,
  hint,
  error,
  warning,
  success,
  required = false,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  warning?: string;
  success?: string;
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

  const hasStatusMsg = Boolean(error || warning || success || hint);
  const describedBy = error ? errorId : hasStatusMsg ? hintId : undefined;
  const childDescribedBy =
    typeof childProps['aria-describedby'] === 'string'
      ? childProps['aria-describedby']
      : undefined;
  const mergedDescribedBy =
    [childDescribedBy, describedBy].filter(Boolean).join(' ') || undefined;

  const derivedState: V8ValidationState = error
    ? 'error'
    : warning
      ? 'warning'
      : success
        ? 'success'
        : 'default';

  const control = child
    ? cloneElement(child, {
        id: fieldId,
        required: required || Boolean(childProps.required) || undefined,
        'aria-invalid': error ? true : childProps['aria-invalid'],
        'aria-describedby': mergedDescribedBy,
        ...(derivedState !== 'default' && !childProps.validationState
          ? { validationState: derivedState }
          : {}),
        ...(error ? { 'aria-errormessage': errorId } : {}),
      })
    : children;

  return (
    <div className={cn('flex flex-col gap-[var(--v8-form-label-gap)]', className)}>
      <label
        htmlFor={fieldId}
        className="text-xs font-bold tracking-[0.005em] text-[var(--color-text-primary)]"
      >
        {label}
        {required && (
          <span
            className="ml-1 text-[var(--tds-text-alert)]"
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
          className="text-xs font-medium text-[var(--tds-text-alert)]"
        >
          {error}
        </p>
      ) : warning ? (
        <p
          id={hintId}
          className="text-xs font-medium text-[var(--tds-text-analytic)]"
        >
          {warning}
        </p>
      ) : success ? (
        <p
          id={hintId}
          className="text-xs font-medium text-[var(--tds-text-positive)]"
        >
          {success}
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
  validationState?: V8ValidationState;
  leadingAddon?: ReactNode;
  trailingAddon?: ReactNode;
}

export function V8TextInput({
  invalid = false,
  validationState = 'default',
  leadingAddon,
  trailingAddon,
  disabled,
  readOnly,
  className,
  ...props
}: V8TextInputProps) {
  return (
    <div
      className={cn(
        'flex min-h-11 w-full items-center gap-2 rounded-[var(--tds-radius-md)] border px-3 transition-[border-color,background-color,box-shadow] duration-150',
        readOnly
          ? 'border-[var(--tds-n400)] bg-[var(--tds-n50)]'
          : 'bg-[var(--color-background-surface)]',
        !readOnly && validationBorderClass(validationState, invalid),
        disabled &&
          'cursor-not-allowed border-[var(--tds-n200)] bg-[var(--tds-n100)] text-[var(--tds-n400)]',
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
        readOnly={readOnly}
        aria-invalid={invalid || validationState === 'error' || undefined}
        className="v8-raw-input w-full min-w-0 py-2 text-base text-[var(--color-text-primary)] placeholder:text-[var(--tds-n500)] focus:outline-none disabled:cursor-not-allowed disabled:text-[var(--tds-n400)] md:text-sm"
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
  validationState = 'default',
  readOnly,
  disabled,
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & {
  invalid?: boolean;
  validationState?: V8ValidationState;
}) {
  return (
    <textarea
      readOnly={readOnly}
      disabled={disabled}
      aria-invalid={invalid || validationState === 'error' || undefined}
      className={cn(
        'min-h-24 w-full rounded-[var(--tds-radius-md)] border px-3.5 py-2.5 text-base text-[var(--color-text-primary)] transition-[border-color,background-color,box-shadow] duration-150 placeholder:text-[var(--tds-n500)] focus-visible:outline-none disabled:cursor-not-allowed disabled:border-[var(--tds-n200)] disabled:bg-[var(--tds-n100)] disabled:text-[var(--tds-n400)] md:text-sm',
        readOnly
          ? 'border-[var(--tds-n400)] bg-[var(--tds-n50)]'
          : 'bg-[var(--color-background-surface)]',
        !readOnly && validationBorderClass(validationState, invalid),
        className,
      )}
      {...props}
    />
  );
}

export function V8NumberInput({
  value,
  onValueChange,
  min,
  max,
  step = 1,
  unit,
  invalid = false,
  validationState = 'default',
  disabled = false,
  readOnly = false,
  placeholder = '0',
  ...props
}: Omit<V8TextInputProps, 'type' | 'value' | 'onChange'> & {
  value: number | '';
  onValueChange: (next: number | '') => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
}) {
  return (
    <V8TextInput
      type="number"
      inputMode="decimal"
      min={min}
      max={max}
      step={step}
      value={value}
      placeholder={placeholder}
      invalid={invalid}
      validationState={validationState}
      disabled={disabled}
      readOnly={readOnly}
      trailingAddon={
        unit ? (
          <span className="text-xs font-semibold text-[var(--color-text-secondary)]">
            {unit}
          </span>
        ) : undefined
      }
      onChange={(e) => {
        const raw = e.target.value;
        if (raw === '') {
          onValueChange('');
          return;
        }
        const parsed = Number(raw);
        if (!Number.isNaN(parsed)) {
          onValueChange(parsed);
        }
      }}
      className="v8-tabular"
      {...props}
    />
  );
}

export function V8CurrencyInput({
  value,
  onValueChange,
  currencyPrefix = 'Rp',
  invalid = false,
  validationState = 'default',
  disabled = false,
  readOnly = false,
  placeholder = '0',
  ...props
}: Omit<V8TextInputProps, 'type' | 'value' | 'onChange'> & {
  value: number;
  onValueChange: (next: number) => void;
  currencyPrefix?: string;
}) {
  const formatted =
    value > 0 ? Math.round(value).toLocaleString('id-ID') : '';
  return (
    <V8TextInput
      type="text"
      inputMode="numeric"
      value={formatted}
      placeholder={placeholder}
      invalid={invalid}
      validationState={validationState}
      disabled={disabled}
      readOnly={readOnly}
      leadingAddon={
        <span className="text-xs font-bold text-[var(--color-text-secondary)]">
          {currencyPrefix}
        </span>
      }
      onChange={(e) => {
        const digits = e.target.value.replace(/\D/g, '');
        onValueChange(digits ? Number(digits) : 0);
      }}
      className="v8-tabular"
      {...props}
    />
  );
}

export function V8PasswordInput({
  showLabel = 'Tampilkan kata sandi',
  hideLabel = 'Sembunyikan kata sandi',
  disabled = false,
  ...props
}: Omit<V8TextInputProps, 'type' | 'trailingAddon'> & {
  showLabel?: string;
  hideLabel?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <V8TextInput
      type={visible ? 'text' : 'password'}
      disabled={disabled}
      trailingAddon={
        <button
          type="button"
          disabled={disabled}
          aria-label={visible ? hideLabel : showLabel}
          aria-pressed={visible}
          onClick={() => setVisible((prev) => !prev)}
          className="v8-ghost-control -mr-1.5 inline-flex size-9 cursor-pointer items-center justify-center rounded-[var(--tds-radius-sm)] text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-background-hover)] hover:text-[var(--color-text-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ring)] disabled:pointer-events-none"
        >
          {visible ? (
            <EyeOff className="size-4" aria-hidden="true" />
          ) : (
            <Eye className="size-4" aria-hidden="true" />
          )}
        </button>
      }
      {...props}
    />
  );
}

export function V8PinInput({
  value,
  onChange,
  length = 6,
  masked = true,
  invalid = false,
  disabled = false,
  ariaLabel = 'Kode PIN',
  className,
}: {
  value: string;
  onChange: (next: string) => void;
  length?: number;
  masked?: boolean;
  invalid?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
}) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length }, (_, idx) => value[idx] ?? '');

  function updateAt(index: number, char: string) {
    const clean = char.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[index] = clean;
    onChange(next.join('').slice(0, length));
    if (clean && index < length - 1) {
      refs.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(index: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      e.preventDefault();
      const next = [...digits];
      next[index - 1] = '';
      onChange(next.join(''));
      refs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      refs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < length - 1) {
      e.preventDefault();
      refs.current[index + 1]?.focus();
    }
  }

  function handlePaste(e: ClipboardEvent<HTMLInputElement>) {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (!pasted) return;
    e.preventDefault();
    onChange(pasted);
    refs.current[Math.min(pasted.length, length - 1)]?.focus();
  }

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn('inline-flex items-center gap-2', className)}
    >
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            refs.current[index] = el;
          }}
          type={masked ? 'password' : 'text'}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={1}
          disabled={disabled}
          value={digit}
          aria-label={`${ariaLabel} digit ${index + 1}`}
          aria-invalid={invalid || undefined}
          onChange={(e) => updateAt(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
          className={cn(
            'size-11 rounded-[var(--tds-radius-md)] border bg-[var(--color-background-surface)] text-center text-base font-bold text-[var(--color-text-primary)] v8-tabular transition-[border-color,box-shadow] focus:outline-none disabled:cursor-not-allowed disabled:bg-[var(--tds-n100)] disabled:text-[var(--tds-n400)]',
            invalid
              ? 'border-[var(--tds-r400)] focus:border-[var(--tds-r500)] focus:ring-2 focus:ring-[var(--tds-r100)]'
              : 'border-[var(--color-border-control)] focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--tds-b100)]',
          )}
        />
      ))}
    </div>
  );
}

export function V8TimeInput({
  value,
  onChange,
  invalid = false,
  validationState = 'default',
  disabled = false,
  readOnly = false,
  ...props
}: Omit<V8TextInputProps, 'type' | 'leadingAddon'> & {
  value: string;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <V8TextInput
      type="time"
      value={value}
      onChange={onChange}
      invalid={invalid}
      validationState={validationState}
      disabled={disabled}
      readOnly={readOnly}
      leadingAddon={<Clock className="size-4" aria-hidden="true" />}
      className="v8-tabular"
      {...props}
    />
  );
}

export function V8FileUpload({
  accept = 'image/*',
  maxSizeLabel = 'Maks. 2 MB (PNG, JPG, WebP)',
  fileName,
  previewUrl,
  loading = false,
  error,
  disabled = false,
  onSelectFile,
  onClear,
  label = 'Pilih berkas',
  className,
}: {
  accept?: string;
  maxSizeLabel?: string;
  fileName?: string | null;
  previewUrl?: string | null;
  loading?: boolean;
  error?: string;
  disabled?: boolean;
  onSelectFile: (file: File) => void;
  onClear?: () => void;
  label?: string;
  className?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        disabled={disabled || loading}
        className="sr-only"
        onChange={(e) => {
          const picked = e.target.files?.[0];
          if (picked) onSelectFile(picked);
          e.target.value = '';
        }}
      />
      <div
        className={cn(
          'flex min-h-[72px] items-center justify-between gap-3 rounded-[var(--tds-radius-md)] border border-dashed bg-[var(--color-background-surface)] p-3 transition-colors',
          error
            ? 'border-[var(--tds-r400)] bg-[var(--tds-r100)]/20'
            : 'border-[var(--color-border-control)] hover:border-[var(--tds-b400)]',
          disabled && 'opacity-55',
        )}
      >
        <div className="flex min-w-0 items-center gap-3">
          {previewUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={previewUrl}
              alt={fileName ?? 'Pratinjau berkas'}
              className="size-12 shrink-0 rounded-[var(--tds-radius-sm)] border border-[var(--color-border-subtle)] object-cover"
            />
          ) : (
            <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-[var(--tds-radius-md)] bg-[var(--tds-b100)] text-[var(--primary)]">
              <FileUp className="size-5" aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[var(--color-text-primary)]">
              {fileName || label}
            </p>
            <p className="text-xs text-[var(--color-text-secondary)]">
              {loading ? 'Mengunggah berkas...' : maxSizeLabel}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            disabled={disabled || loading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex min-h-9 cursor-pointer items-center rounded-[var(--tds-radius-sm)] bg-[var(--tds-b100)] px-3 text-xs font-bold text-[var(--primary)] transition-colors hover:bg-[var(--tds-b200)]/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {fileName ? 'Ganti' : 'Unggah'}
          </button>
          {fileName && onClear && (
            <button
              type="button"
              aria-label="Hapus berkas"
              disabled={disabled || loading}
              onClick={onClear}
              className="inline-flex size-9 cursor-pointer items-center justify-center rounded-[var(--tds-radius-sm)] bg-[var(--tds-r100)] text-[var(--tds-r600)] transition-colors hover:bg-[var(--tds-r200)]/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
      {error && (
        <p role="alert" className="text-xs font-medium text-[var(--tds-text-alert)]">
          {error}
        </p>
      )}
    </div>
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
        'flex min-h-11 w-full items-center gap-2 rounded-[var(--tds-radius-md)] border border-[var(--color-border-control)] bg-[var(--color-background-surface)] pr-1 pl-3.5 transition-[border-color,box-shadow] focus-within:border-[var(--primary)] focus-within:ring-2 focus-within:ring-[var(--tds-b100)]',
        disabled && 'bg-[var(--tds-n100)] opacity-60',
        className,
      )}
    >
      <Search
        className="size-4 shrink-0 text-[var(--tds-icon-le)]"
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
        className="v8-raw-input w-full min-w-0 py-2 text-base text-[var(--color-text-primary)] placeholder:text-[var(--tds-n500)] focus:outline-none md:text-sm [&::-webkit-search-cancel-button]:hidden"
      />
      {value && !disabled && (
        <button
          type="button"
          aria-label={clearLabel}
          onClick={() => {
            onChange('');
            onClear?.();
          }}
          className="v8-ghost-control inline-flex size-10 min-h-10 min-w-10 cursor-pointer items-center justify-center rounded-[var(--tds-radius-sm)] text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-background-hover)] hover:text-[var(--color-text-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ring)]"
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
        'flex min-h-11 items-center justify-between gap-4 rounded-[var(--tds-radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-background-surface)] px-3.5 py-2.5',
        disabled && 'bg-[var(--tds-n100)] opacity-60',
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
            checked ? 'bg-[var(--tds-b400)]' : 'bg-[var(--tds-n300)]',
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
  indeterminate = false,
  onChange,
  label,
  disabled = false,
  readOnly = false,
  invalid = false,
  className,
}: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
  className?: string;
}) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate = indeterminate;
    }
  }, [indeterminate]);

  const isSelected = checked || indeterminate;
  const isLocked = disabled || readOnly;

  return (
    <label
      htmlFor={id}
      className={cn(
        'inline-flex min-h-11 cursor-pointer items-center gap-3 select-none',
        isLocked && 'cursor-not-allowed',
        disabled && 'opacity-55',
        className,
      )}
    >
      <span className="relative inline-flex items-center justify-center">
        <input
          ref={inputRef}
          id={id}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          readOnly={readOnly}
          aria-invalid={invalid || undefined}
          onChange={(e) => {
            if (readOnly) return;
            onChange(e.target.checked);
          }}
          className="peer sr-only"
        />
        <span
          className={cn(
            'inline-flex size-5 items-center justify-center rounded-[4px] border transition-[background-color,border-color,transform] duration-100 active:scale-85 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--ring)]',
            readOnly
              ? 'border-[var(--tds-n400)] bg-[var(--tds-n100)] text-[var(--tds-n600)]'
              : isSelected
                ? 'border-[var(--tds-b400)] bg-[var(--tds-b400)] text-[var(--tds-n0)]'
                : invalid
                  ? 'border-[var(--tds-r400)] bg-[var(--tds-n0)] text-transparent'
                  : 'border-[var(--tds-n400)] bg-[var(--tds-n0)] text-transparent',
          )}
        >
          {indeterminate ? (
            <Minus className="size-3.5 stroke-[2.75]" aria-hidden="true" />
          ) : (
            <Check className="size-3.5 stroke-[2.75]" aria-hidden="true" />
          )}
        </span>
      </span>
      <span
        className={cn(
          'text-sm font-medium',
          invalid
            ? 'text-[var(--tds-text-alert)]'
            : 'text-[var(--color-text-primary)]',
        )}
      >
        {label}
      </span>
    </label>
  );
}

export interface V8RadioOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
  disabled?: boolean;
}

export function V8RadioGroup<T extends string = string>({
  name,
  value,
  options,
  onChange,
  orientation = 'vertical',
  variant = 'list',
  disabled = false,
  invalid = false,
  ariaLabel,
  className,
}: {
  name: string;
  value: T;
  options: V8RadioOption<T>[];
  onChange: (value: T) => void;
  orientation?: 'vertical' | 'horizontal';
  variant?: 'list' | 'card';
  disabled?: boolean;
  invalid?: boolean;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      aria-invalid={invalid || undefined}
      className={cn(
        'flex gap-2',
        orientation === 'horizontal' ? 'flex-wrap items-center' : 'flex-col',
        className,
      )}
    >
      {options.map((opt) => {
        const selected = opt.value === value;
        const optDisabled = disabled || opt.disabled;
        return (
          <label
            key={opt.value}
            className={cn(
              'inline-flex min-h-11 cursor-pointer items-center gap-3 select-none transition-colors',
              variant === 'card' &&
                cn(
                  'rounded-[var(--tds-radius-md)] border px-3.5 py-2.5',
                  selected
                    ? 'border-[var(--tds-b400)] bg-[var(--tds-b100)]/45'
                    : invalid
                      ? 'border-[var(--tds-r400)] bg-[var(--color-background-surface)]'
                      : 'border-[var(--color-border-subtle)] bg-[var(--color-background-surface)] hover:bg-[var(--color-background-hover)]',
                ),
              optDisabled && 'cursor-not-allowed opacity-55',
            )}
          >
            <input
              type="radio"
              name={name}
              value={opt.value}
              checked={selected}
              disabled={optDisabled}
              onChange={() => onChange(opt.value)}
              className="peer sr-only"
            />
            <span
              className={cn(
                'inline-flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--ring)]',
                selected
                  ? 'border-[var(--tds-b400)] bg-[var(--tds-n0)]'
                  : invalid
                    ? 'border-[var(--tds-r400)] bg-[var(--tds-n0)]'
                    : 'border-[var(--tds-n400)] bg-[var(--tds-n0)]',
              )}
              aria-hidden="true"
            >
              {selected && (
                <span className="size-2.5 rounded-full bg-[var(--tds-b400)]" />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-[var(--color-text-primary)]">
                {opt.label}
              </span>
              {opt.description && (
                <span className="block text-xs text-[var(--color-text-secondary)]">
                  {opt.description}
                </span>
              )}
            </span>
          </label>
        );
      })}
    </div>
  );
}
