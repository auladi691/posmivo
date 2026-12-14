'use client';

import {
  Children,
  cloneElement,
  createContext,
  isValidElement,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ClipboardEvent,
  type ComponentPropsWithRef,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import {
  Check,
  CircleAlert,
  CircleCheck,
  Clock,
  TriangleAlert,
  Eye,
  EyeOff,
  FileUp,
  Minus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { fieldValidation } from '@/app/ui-copy';

export type ValidationState = 'default' | 'error' | 'warning' | 'success';

/** Server-side field errors (keyed by control `name`) shared by a form with its fields. */
const FormErrorsContext = createContext<{
  errors: Record<string, string>;
  clear: (name: string) => void;
}>({ errors: {}, clear: () => {} });
export const FormErrorsProvider = FormErrorsContext.Provider;

export function useFormErrors() {
  return useContext(FormErrorsContext);
}

export function useServerFieldError(name?: string) {
  const { errors, clear } = useContext(FormErrorsContext);
  return {
    error: name ? errors[name] : undefined,
    clear: () => {
      if (name && errors[name]) clear(name);
    },
  };
}

/** Posmivo convention: required fields stay unmarked, optional ones say "(opsional)". */
export function optionalLabel(label: string, optional?: boolean) {
  return optional && !/opsional|optional/i.test(label) ? `${label} (opsional)` : label;
}

export function FieldMessage({
  id,
  tone,
  children,
}: {
  id: string;
  tone: 'error' | 'warning' | 'success' | 'hint';
  children: ReactNode;
}) {
  const Icon = tone === 'error' ? CircleAlert : tone === 'warning' ? TriangleAlert : tone === 'success' ? CircleCheck : null;
  return (
    // span, not p: legacy `.field` wrappers are <label>, which only allows phrasing content.
    <span
      id={id}
      role={tone === 'error' ? 'alert' : tone === 'hint' ? undefined : 'status'}
      className="ds-field-message"
      data-tone={tone}
    >
      {Icon && <Icon className="size-3.5 shrink-0" aria-hidden="true" />}
      <span>{children}</span>
    </span>
  );
}

function validationBorderClass(state: ValidationState, invalid?: boolean) {
  const effective: ValidationState = invalid ? 'error' : state;
  if (effective === 'error') return 'border-[var(--color-critical-foreground)]';
  if (effective === 'warning') return 'border-[var(--color-warning-foreground)]';
  if (effective === 'success') return 'border-[var(--color-success-foreground)]';
  // Borderless at rest: the filled surface marks the field; focus ring and status borders stay.
  return 'border-transparent';
}

export function FormField({
  label,
  htmlFor,
  hint,
  error: errorProp,
  warning,
  success,
  required = false,
  optional = false,
  name,
  children,
  className,
}: {
  /** Server error key when the control has no `name` (e.g. mirrored into a hidden input). */
  name?: string;
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  warning?: string;
  success?: string;
  /** Sets native `required`; no visual marker (see `optional`). */
  required?: boolean;
  /** Appends "(opsional)" to the label. */
  optional?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const autoId = useId();
  const child =
    Children.count(children) === 1 && isValidElement(children)
      ? (children as ReactElement<Record<string, unknown>>)
      : null;
  const childProps = child?.props ?? {};
  const errorKey = name ?? (typeof childProps.name === 'string' ? childProps.name : undefined);
  const server = useServerFieldError(errorKey);
  const [clientError, setClientError] = useState('');
  const error = errorProp || clientError || server.error;
  const childId = typeof childProps.id === 'string' ? childProps.id : undefined;
  const fieldId = htmlFor ?? childId ?? autoId;
  const errorId = `${fieldId}-error`;
  const hintId = `${fieldId}-hint`;

  const statusId = `${fieldId}-status`;
  const describedBy = error ? errorId : warning || success ? statusId : undefined;
  const childDescribedBy =
    typeof childProps['aria-describedby'] === 'string'
      ? childProps['aria-describedby']
      : undefined;
  const mergedDescribedBy =
    [childDescribedBy, hint && hintId, describedBy].filter(Boolean).join(' ') || undefined;

  const derivedState: ValidationState = error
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
        ...(typeof child.type !== 'string' && derivedState !== 'default' && !childProps.validationState
          ? { validationState: derivedState }
          : {}),
        ...(error ? { 'aria-errormessage': errorId } : {}),
      })
    : children;

  return (
    <div
      className={cn('ds-field', className)}
      data-field-name={errorKey}
      onInputCapture={() => {
        setClientError('');
        server.clear();
      }}
      onInvalidCapture={(event) => {
        // Inline copy instead of the browser bubble; the Form still raises its summary toast.
        event.preventDefault();
        const input = event.target as HTMLInputElement;
        setClientError(fieldValidation(label, input.validity, input.min, input.max, input.minLength));
        if (input.form?.querySelector(':invalid') === input) input.focus();
      }}
    >
      <label htmlFor={fieldId} className="ds-field-label">
        {optionalLabel(label, optional)}
      </label>
      {control}
      {hint && <FieldMessage id={hintId} tone="hint">{hint}</FieldMessage>}
      {error ? (
        <FieldMessage id={errorId} tone="error">{error}</FieldMessage>
      ) : warning ? (
        <FieldMessage id={statusId} tone="warning">{warning}</FieldMessage>
      ) : success ? (
        <FieldMessage id={statusId} tone="success">{success}</FieldMessage>
      ) : null}
    </div>
  );
}

export function FieldGroup({ legend, children, className, ...props }: ComponentPropsWithRef<'fieldset'> & { legend: string }) {
  return <fieldset className={cn('ds-field-group', className)} {...props}><legend>{legend}</legend><div>{children}</div></fieldset>;
}

export function NativeSelect({ className, validationState = 'default', ...props }: ComponentPropsWithRef<'select'> & { validationState?: ValidationState }) {
  return <select className={cn('ds-native-select', className)} data-state={validationState} aria-invalid={validationState === 'error' || undefined} {...props} />;
}

export interface TextInputProps
  extends ComponentPropsWithRef<'input'> {
  invalid?: boolean;
  validationState?: ValidationState;
  leadingAddon?: ReactNode;
  trailingAddon?: ReactNode;
}

export function TextInput({
  invalid = false,
  validationState = 'default',
  leadingAddon,
  trailingAddon,
  disabled,
  readOnly,
  className,
  ...props
}: TextInputProps) {
  return (
    <div
      className={cn(
        'flex min-h-11 w-full items-center gap-2 rounded-[var(--radius-sm)] border px-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--ring)] transition-[border-color,background-color,box-shadow] duration-150',
        readOnly
          ? 'border-dashed border-[var(--color-border-control)] bg-transparent'
          : 'bg-[var(--vd-field)] focus-within:bg-[var(--vd-surface)]',
        !readOnly && validationBorderClass(validationState, invalid),
        disabled &&
          'cursor-not-allowed border-transparent bg-[var(--tds-n100)] text-[var(--tds-n400)]',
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
        className="v8-raw-input w-full min-w-0 py-2 text-base text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] focus:outline-none disabled:cursor-not-allowed disabled:text-[var(--tds-n400)] md:text-sm"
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

export function Textarea({
  invalid = false,
  validationState = 'default',
  readOnly,
  disabled,
  className,
  ...props
}: ComponentPropsWithRef<'textarea'> & {
  invalid?: boolean;
  validationState?: ValidationState;
}) {
  return (
    <textarea
      readOnly={readOnly}
      disabled={disabled}
      aria-invalid={invalid || validationState === 'error' || undefined}
      className={cn(
        'min-h-24 w-full rounded-[var(--radius-sm)] border px-3.5 py-2.5 text-base text-[var(--color-text-primary)] transition-[border-color,background-color,box-shadow] duration-150 placeholder:text-[var(--color-text-tertiary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] disabled:cursor-not-allowed disabled:border-transparent disabled:bg-[var(--tds-n100)] disabled:text-[var(--tds-n400)] md:text-sm',
        readOnly
          ? 'border-dashed border-[var(--color-border-control)] bg-transparent'
          : 'bg-[var(--vd-field)] focus:bg-[var(--vd-surface)]',
        !readOnly && validationBorderClass(validationState, invalid),
        className,
      )}
      {...props}
    />
  );
}

export function NumberInput({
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
}: Omit<TextInputProps, 'type' | 'value' | 'onChange'> & {
  value: number | '';
  onValueChange: (next: number | '') => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
}) {
  return (
    <TextInput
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

export function CurrencyInput({
  value,
  onValueChange,
  currencyPrefix = 'Rp',
  invalid = false,
  validationState = 'default',
  disabled = false,
  readOnly = false,
  placeholder = '0',
  ...props
}: Omit<TextInputProps, 'type' | 'value' | 'onChange'> & {
  value: number;
  onValueChange: (next: number) => void;
  currencyPrefix?: string;
}) {
  const formatted =
    value > 0 ? Math.round(value).toLocaleString('id-ID') : '';
  return (
    <TextInput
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

export function PasswordInput({
  showLabel = 'Tampilkan kata sandi',
  hideLabel = 'Sembunyikan kata sandi',
  disabled = false,
  ...props
}: Omit<TextInputProps, 'type' | 'trailingAddon'> & {
  showLabel?: string;
  hideLabel?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <TextInput
      type={visible ? 'text' : 'password'}
      disabled={disabled}
      trailingAddon={
        <button
          type="button"
          disabled={disabled}
          aria-label={visible ? hideLabel : showLabel}
          aria-pressed={visible}
          onClick={() => setVisible((prev) => !prev)}
          className="v8-ghost-control -mr-1.5 inline-flex size-11 cursor-pointer items-center justify-center rounded-[var(--tds-radius-sm)] text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-background-hover)] hover:text-[var(--color-text-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ring)] disabled:pointer-events-none"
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

export function PinInput({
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
            'size-11 rounded-[var(--radius-sm)] border bg-[var(--vd-field)] text-center text-base font-bold text-[var(--color-text-primary)] v8-tabular transition-[border-color,background-color] disabled:cursor-not-allowed disabled:bg-[var(--tds-n100)] disabled:text-[var(--tds-n400)]',
            'focus-visible:bg-[var(--vd-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]',
            invalid ? 'border-[var(--color-critical-foreground)]' : 'border-transparent',
          )}
        />
      ))}
    </div>
  );
}

export function TimeInput({
  value,
  onChange,
  invalid = false,
  validationState = 'default',
  disabled = false,
  readOnly = false,
  ...props
}: Omit<TextInputProps, 'type' | 'leadingAddon'> & {
  value: string;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <TextInput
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

export function FileUpload({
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
  id,
  'aria-describedby': describedBy,
}: {
  id?: string;
  'aria-describedby'?: string;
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
  const autoId = useId();
  const nameId = `${autoId}-name`;
  const errorId = `${autoId}-error`;

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        disabled={disabled || loading}
        aria-hidden="true"
        tabIndex={-1}
        className="sr-only"
        onChange={(e) => {
          const picked = e.target.files?.[0];
          if (picked) onSelectFile(picked);
          e.target.value = '';
        }}
      />
      <div
        className={cn(
          'flex min-h-[72px] items-center justify-between gap-3 rounded-[var(--radius-sm)] border border-dashed bg-[var(--color-background-surface)] p-3 transition-colors',
          error
            ? 'border-[var(--color-critical-foreground)] bg-[var(--color-critical-background)]'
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
              width={48}
              height={48}
              className="size-12 shrink-0 rounded-[var(--radius-sm)] border border-[var(--color-border-subtle)] object-cover"
            />
          ) : (
            <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--tds-b100)] text-[var(--primary)]">
              <FileUp className="size-5" aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0">
            <p id={nameId} className="truncate text-sm font-semibold text-[var(--color-text-primary)]">
              {fileName || label}
            </p>
            <p className="text-xs text-[var(--color-text-secondary)]" aria-live="polite">
              {loading ? 'Mengunggah berkas...' : maxSizeLabel}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            id={id}
            type="button"
            disabled={disabled || loading}
            aria-busy={loading || undefined}
            aria-describedby={[describedBy, nameId, error && errorId].filter(Boolean).join(' ')}
            onClick={() => inputRef.current?.click()}
            className="inline-flex min-h-11 cursor-pointer items-center rounded-[var(--tds-radius-sm)] bg-[var(--tds-b100)] px-3 text-xs font-bold text-[var(--primary-deep)] transition-colors hover:bg-[var(--tds-b200)]/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {fileName ? 'Ganti' : 'Unggah'}
          </button>
          {fileName && onClear && (
            <button
              type="button"
              aria-label={`Hapus ${fileName}`}
              disabled={disabled || loading}
              onClick={onClear}
              className="inline-flex size-11 cursor-pointer items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-critical-background)] text-[var(--color-critical-foreground)] transition-colors hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
      {error && <FieldMessage id={errorId} tone="error">{error}</FieldMessage>}
    </div>
  );
}

export function SearchField({
  value,
  onChange,
  onClear,
  placeholder = 'Cari data...',
  clearLabel = 'Hapus pencarian',
  appearance = 'default',
  disabled = false,
  ariaLabel,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  onClear?: () => void;
  placeholder?: string;
  clearLabel?: string;
  appearance?: 'default' | 'catalog';
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
}) {
  const catalog = appearance === 'catalog';
  const input = useRef<HTMLInputElement>(null);
  return (
    <div
      className={cn(
        catalog ? 'catalogSearch cashierTopSearch' : 'flex min-h-11 w-full items-center gap-2 rounded-full border border-[var(--color-border-control)] bg-[var(--vd-surface)] pr-1.5 pl-4 transition-shadow focus-within:ring-2 focus-within:ring-[var(--ring)]',
        disabled && 'opacity-60',
        className,
      )}
    >
      <Search
        className={catalog ? "catalogSearchIcon" : "size-4 shrink-0 text-[var(--vd-ink-3)]"}
        size={catalog ? 18 : undefined}
        strokeWidth={catalog ? 1.85 : undefined}
        aria-hidden="true"
      />
      <input
        ref={input}
        autoCorrect={catalog ? 'off' : undefined}
        autoCapitalize={catalog ? 'none' : undefined}
        spellCheck={catalog ? false : undefined}
        enterKeyHint={catalog ? 'search' : undefined}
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
        className={catalog ? undefined : "v8-raw-input min-h-11 w-full min-w-0 bg-transparent py-2 text-base text-[var(--vd-ink)] placeholder:text-[var(--vd-ink-3)] focus:outline-none md:text-sm [&::-webkit-search-cancel-button]:hidden"}
      />
      {value && !disabled && (
        <button
          type="button"
          aria-label={clearLabel}
          onClick={() => {
            onChange('');
            onClear?.();
            input.current?.focus();
          }}
          className={catalog ? "catalogSearchClear" : "v8-ghost-control inline-flex size-11 cursor-pointer items-center justify-center rounded-full bg-transparent text-[var(--vd-ink)] transition-colors hover:bg-[var(--primary-soft)] hover:text-[var(--primary-deep)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ring)]"}
        >
          <X size={catalog ? 16 : 14} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export function Switch({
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
        'flex min-h-11 items-center justify-between gap-4 rounded-[var(--radius-sm)] bg-[var(--vd-subtle)] px-3.5 py-2.5',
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
            checked ? 'bg-[var(--primary)]' : 'bg-[var(--color-border-control)]',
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

export function Checkbox({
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
              ? 'border-dashed border-[var(--color-border-control)] bg-[var(--vd-subtle)] text-[var(--vd-ink-2)]'
              : isSelected
                ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)]'
                : invalid
                  ? 'border-[var(--color-critical-foreground)] bg-[var(--vd-surface)] text-transparent'
                  : 'border-[var(--color-border-control)] bg-[var(--vd-surface)] text-transparent',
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
            ? 'text-[var(--color-critical-foreground)]'
            : 'text-[var(--color-text-primary)]',
        )}
      >
        {label}
      </span>
    </label>
  );
}

export interface RadioOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
  disabled?: boolean;
}

export function RadioGroup<T extends string = string>({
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
  options: RadioOption<T>[];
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
                  'rounded-[var(--radius-sm)] border px-3.5 py-2.5',
                  selected
                    ? 'border-[var(--primary)] bg-[var(--primary-soft)]'
                    : invalid
                      ? 'border-[var(--color-critical-foreground)] bg-[var(--color-background-surface)]'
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
                  ? 'border-[var(--primary)] bg-[var(--vd-surface)]'
                  : invalid
                    ? 'border-[var(--color-critical-foreground)] bg-[var(--vd-surface)]'
                    : 'border-[var(--color-border-control)] bg-[var(--vd-surface)]',
              )}
              aria-hidden="true"
            >
              {selected && (
                <span className="size-2.5 rounded-full bg-[var(--primary)]" />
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
