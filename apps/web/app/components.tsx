'use client';
import { X } from 'lucide-react';
import { ActionMenu } from './action-menu';
import { SelectControl } from './select-control';
import {
  Children,
  isValidElement,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import { halmitBrand, isBrandLogoUrl } from '@pos/contracts';
import { fieldValidation } from './ui-copy';
import { Illustration, type IllustrationKind } from './ui-illustration';
import { keepDialogFocus } from './dialog-focus';
import {
  currencyError,
  formatRupiahInput,
  normalizeRupiahInput,
} from './currency-input';
export function Switch({
  label,
  checked,
  disabled = false,
  onChange,
}: {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <span className="switchControl">
      <input
        type="checkbox"
        role="switch"
        aria-label={label}
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="switchTrack" aria-hidden="true" />
    </span>
  );
}

export function Field({
  label,
  name,
  type = 'text',
  value,
  options,
  required = true,
  min,
  max,
  minLength,
  maxLength,
  pattern,
  step = 'any',
  placeholder,
  onChange,
  autoComplete,
}: {
  label: string;
  name: string;
  type?: string;
  value?: any;
  options?: { value: string; label: string }[];
  required?: boolean;
  min?: number | string;
  max?: number | string;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  step?: string;
  placeholder?: string;
  onChange?: (value: string) => void;
  autoComplete?: string;
}) {
  const errorId = useId();
  const [validation, setValidation] = useState('');
  const accessibility = {
    'aria-labelledby': `${errorId}-label`,
    'aria-invalid': validation ? true : undefined,
    'aria-describedby': validation ? errorId : undefined,
  };
  return (
    <label
      className="field"
      onInputCapture={() => setValidation('')}
      onInvalidCapture={(event) => {
        event.preventDefault();
        const input = event.target as HTMLInputElement;
        setValidation(
          fieldValidation(label, input.validity, input.min, input.max),
        );
        if (input.form?.querySelector(':invalid') === input) input.focus();
      }}
    >
      <span id={`${errorId}-label`}>{label}</span>
      {options ? (
        <SelectControl
          {...accessibility}
          name={name}
          defaultValue={value ?? ''}
          required={required}
          onChange={(e) => onChange?.(e.target.value)}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </SelectControl>
      ) : type === 'textarea' ? (
        <textarea
          {...accessibility}
          name={name}
          defaultValue={value ?? ''}
          required={required}
          minLength={minLength}
          maxLength={maxLength}
          placeholder={placeholder}
        />
      ) : (
        <input
          {...accessibility}
          name={name}
          type={type}
          defaultValue={value ?? ''}
          required={required}
          min={min}
          max={max}
          minLength={minLength}
          maxLength={maxLength}
          pattern={pattern}
          step={step}
          placeholder={placeholder}
          inputMode={
            type === 'number'
              ? step === 'any' || String(step).includes('.')
                ? 'decimal'
                : 'numeric'
              : undefined
          }
          autoComplete={
            autoComplete ?? (type === 'password' ? 'new-password' : undefined)
          }
          onChange={(e) => onChange?.(e.target.value)}
        />
      )}
      {validation && (
        <small className="fieldError" id={errorId}>
          {validation}
        </small>
      )}
    </label>
  );
}

export function CurrencyField({
  label,
  name,
  value,
  min = 0,
  required = true,
  fractionDigits = 0,
  disabled = false,
  onChange,
  onErrorChange,
}: {
  label: string;
  name: string;
  value?: string | number;
  min?: number;
  required?: boolean;
  fractionDigits?: number;
  disabled?: boolean;
  onChange?: (value: string) => void;
  onErrorChange?: (error: string) => void;
}) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const caret = useRef<number | null>(null);
  const [display, setDisplay] = useState(() =>
    formatRupiahInput(value === undefined || value === '' ? '' : Number(value)),
  );
  const [validation, setValidation] = useState('');
  const raw = normalizeRupiahInput(display);
  const error = currencyError(raw, min, fractionDigits);

  useEffect(() => {
    onErrorChange?.(error);
  }, [error, onErrorChange]);

  useEffect(() => {
    if (value !== undefined)
      setDisplay((current) => {
        const currentRaw = normalizeRupiahInput(current);
        return currentRaw !== null && Number(currentRaw) === Number(value)
          ? current
          : formatRupiahInput(value === '' ? '' : Number(value));
      });
  }, [value]);

  useLayoutEffect(() => {
    inputRef.current?.setCustomValidity(error);
    if (caret.current !== null) {
      inputRef.current?.setSelectionRange(caret.current, caret.current);
      caret.current = null;
    }
  }, [display, error]);

  const update = (next: string, position: number) => {
    const numeric = normalizeRupiahInput(next);
    const formatted = numeric === null ? next : formatRupiahInput(numeric);
    const charactersBefore = next.slice(0, position).replace(/\./g, '').length;
    let counted = 0;
    let target = 0;
    while (target < formatted.length && counted < charactersBefore) {
      if (formatted[target] !== '.') counted++;
      target++;
    }
    caret.current = target;
    setDisplay(formatted);
    setValidation('');
    if (numeric !== null && !currencyError(numeric, 0, fractionDigits))
      onChange?.(numeric);
  };

  return (
    <div className="field">
      <label id={`${id}-label`} htmlFor={id}>
        {label}
      </label>
      <input
        ref={inputRef}
        id={id}
        aria-labelledby={`${id}-label`}
        aria-describedby={validation ? `${id}-error` : undefined}
        aria-invalid={validation ? true : undefined}
        type="text"
        inputMode={fractionDigits === 4 ? 'decimal' : 'numeric'}
        autoComplete="off"
        required={required}
        disabled={disabled}
        value={display}
        placeholder="0"
        onChange={(event) =>
          update(
            event.target.value,
            event.target.selectionStart ?? event.target.value.length,
          )
        }
        onBlur={() => setValidation(error)}
        onKeyDown={(event) => {
          const input = event.currentTarget;
          const start = input.selectionStart ?? 0;
          if (start !== input.selectionEnd) return;
          const backspace =
            event.key === 'Backspace' && display[start - 1] === '.';
          const forward = event.key === 'Delete' && display[start] === '.';
          if (backspace || forward) {
            event.preventDefault();
            const from = backspace ? start - 2 : start;
            update(display.slice(0, from) + display.slice(from + 2), from);
          }
        }}
        onInvalid={(event) => {
          event.preventDefault();
          setValidation(error || 'Masukkan nominal.');
          if (
            event.currentTarget.form?.querySelector(':invalid') ===
            event.currentTarget
          )
            event.currentTarget.focus();
        }}
      />
      <input type="hidden" name={name} value={raw ?? ''} disabled={disabled} />
      {validation && (
        <small id={`${id}-error`} className="fieldError">
          {validation}
        </small>
      )}
    </div>
  );
}

export function PasswordField({ setup = false }: { setup?: boolean }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [validation, setValidation] = useState('');
  return (
    <div className="field passwordField">
      <label htmlFor={id}>Kata sandi</label>
      <div className="passwordInput">
        <input
          id={id}
          name="password"
          type={visible ? 'text' : 'password'}
          autoComplete={setup ? 'new-password' : 'current-password'}
          required
          minLength={setup ? 8 : undefined}
          aria-invalid={validation ? true : undefined}
          onInput={() => setValidation('')}
          onInvalid={(event) => {
            event.preventDefault();
            setValidation(
              event.currentTarget.validity.valueMissing
                ? 'Masukkan kata sandi.'
                : 'Gunakan minimal 8 karakter.',
            );
            if (
              event.currentTarget.form?.querySelector(':invalid') ===
              event.currentTarget
            )
              event.currentTarget.focus();
          }}
          placeholder={setup ? 'Buat kata sandi' : 'Masukkan kata sandi'}
          aria-describedby={
            [
              setup ? `${id}-hint` : '',
              capsLock ? `${id}-caps` : '',
              validation ? `${id}-error` : '',
            ]
              .filter(Boolean)
              .join(' ') || undefined
          }
          onKeyUp={(event) => setCapsLock(event.getModifierState('CapsLock'))}
          onBlur={() => setCapsLock(false)}
        />
        <button
          type="button"
          className="passwordToggle"
          aria-label={
            visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'
          }
          aria-pressed={visible}
          aria-controls={id}
          onClick={() => setVisible((value) => !value)}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            aria-hidden="true"
          >
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
            <circle cx="12" cy="12" r="3" />
            {visible && <path d="m3 3 18 18" />}
          </svg>
        </button>
      </div>
      {setup && <small id={`${id}-hint`}>Minimal 8 karakter.</small>}
      {validation && (
        <small className="fieldError" id={`${id}-error`}>
          {validation}
        </small>
      )}
      {capsLock && (
        <small id={`${id}-caps`} role="status">
          Caps Lock sedang aktif.
        </small>
      )}
    </div>
  );
}

export function BrandLogo({
  src,
  name,
  color = halmitBrand.accentColor,
}: {
  src?: string;
  name: string;
  color?: string;
}) {
  const [failedUrl, setFailedUrl] = useState('');
  const valid = !!src && isBrandLogoUrl(src) && failedUrl !== src;
  return (
    <span
      className={`brandLogo${valid ? '' : ' brandLogoFallback'}`}
      style={{
        color: /^#[0-9a-f]{6}$/i.test(color) ? color : halmitBrand.accentColor,
      }}
    >
      {valid ? (
        <img
          className={src === halmitBrand.logoUrl ? 'halmitLogo' : undefined}
          src={src}
          alt={`Logo ${name}`}
          width={88}
          height={88}
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(src)}
        />
      ) : (
        <span
          aria-label={
            src
              ? 'Logo tidak dapat dimuat, menampilkan inisial kedai'
              : 'Inisial kedai, logo belum diatur'
          }
        >
          {name.trim().slice(0, 1).toUpperCase() || 'K'}
        </span>
      )}
    </span>
  );
}

export function OutletPicker({
  outlets,
  value,
  onChange,
}: {
  outlets: { id: string; name: string; code?: string }[];
  value: string;
  onChange: (id: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const root = useRef<HTMLDivElement>(null),
    trigger = useRef<HTMLButtonElement>(null);
  const listId = useId();
  useEffect(() => {
    if (!open) return;
    root.current
      ?.querySelector<HTMLButtonElement>(
        '[role="option"][aria-selected="true"]',
      )
      ?.focus();
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  async function choose(id: string) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      if (id !== value) await onChange(id);
      setOpen(false);
      requestAnimationFrame(() => trigger.current?.focus());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div
      className="outletPicker"
      ref={root}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (open && e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          setOpen(false);
          trigger.current?.focus();
        }
        if (open && ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
          e.preventDefault();
          const options = Array.from(
            root.current?.querySelectorAll<HTMLButtonElement>(
              '[role="option"]',
            ) ?? [],
          );
          const index = options.indexOf(
            document.activeElement as HTMLButtonElement,
          );
          const next =
            e.key === 'Home'
              ? 0
              : e.key === 'End'
                ? options.length - 1
                : (index + (e.key === 'ArrowDown' ? 1 : -1) + options.length) %
                  options.length;
          options[next]?.focus();
        }
      }}
    >
      <span className="outletCaption">Outlet aktif</span>
      <button
        ref={trigger}
        type="button"
        className="outletTrigger"
        aria-label="Pilih outlet aktif"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        disabled={busy}
        onClick={() => setOpen(!open)}
        onKeyDown={(e) => {
          if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        <span>
          {outlets.find((o) => o.id === value)?.name ?? 'Pilih outlet'}
        </span>
        <svg className="chevron" viewBox="0 0 24 24" aria-hidden="true">
          <path d="m7 10 5 5 5-5" />
        </svg>
      </button>
      {open && (
        <div
          id={listId}
          role="listbox"
          aria-label="Daftar outlet"
          className="outletOptions"
          aria-busy={busy}
        >
          {outlets.map((o) => (
            <button
              key={o.id}
              type="button"
              role="option"
              aria-selected={o.id === value}
              tabIndex={o.id === value ? 0 : -1}
              disabled={busy}
              onClick={() => void choose(o.id)}
            >
              <span>
                {o.name}
                <small>{o.code}</small>
              </span>
              <span aria-hidden="true">{o.id === value ? '✓' : ''}</span>
            </button>
          ))}
        </div>
      )}
      {busy && <small role="status">Mengganti outlet…</small>}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </div>
  );
}
export function Modal({
  title,
  children,
  onClose,
  className = '',
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const opener =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const dialog = ref.current;
    dialog?.showModal();
    return () => {
      dialog?.close();
      if (opener?.isConnected) opener.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={`modalDialog ${className}`}
      aria-labelledby={titleId}
      onKeyDown={keepDialogFocus}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="modalHeader">
        <h2 id={titleId}>{title}</h2>
        <button
          type="button"
          className="iconButton"
          aria-label="Tutup dialog"
          onClick={onClose}
        >
          <X aria-hidden="true" />
        </button>
      </div>
      <div className="modalBody">{children}</div>
    </dialog>
  );
}
export function Empty({
  title,
  children,
  illustration = 'empty-data',
  action,
}: {
  title: string;
  children?: ReactNode;
  illustration?: IllustrationKind;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      {illustration && <Illustration kind={illustration} />}
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action && <div className="emptyAction">{action}</div>}
    </div>
  );
}
function TableActions({
  children,
  context,
}: {
  children: ReactNode;
  context: string;
}) {
  function count(nodes: ReactNode): number {
    let result = 0;
    Children.forEach(nodes, (node) => {
      if (!isValidElement<{ children?: ReactNode }>(node)) return;
      result +=
        node.type === 'button' || node.type === 'a'
          ? 1
          : count(node.props.children);
    });
    return result;
  }
  return count(children) > 1 ? (
    <ActionMenu label="Lainnya" context={context}>
      {children}
    </ActionMenu>
  ) : (
    children
  );
}
export function Table({
  columns,
  rows,
  empty = 'Belum ada data',
  loading = false,
  illustration,
  emptyDescription,
  className,
}: {
  columns: { label: string; render: (row: any) => ReactNode }[];
  rows: any[];
  empty?: string;
  loading?: boolean;
  illustration?: IllustrationKind;
  emptyDescription?: string;
  className?: string;
}) {
  if (loading) return <p role="status">Memuat data…</p>;
  if (!rows.length)
    return (
      <Empty title={empty} illustration={illustration}>
        {emptyDescription}
      </Empty>
    );
  return (
    <div
      className={`tableWrap${className ? ` ${className}` : ''}`}
      tabIndex={0}
      role="region"
      aria-label="Tabel data, dapat digeser mendatar dan vertikal"
    >
      <table>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.label}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id ?? i}>
              {columns.map((c) => (
                <td key={c.label} data-label={c.label}>
                  {c.label === 'Tindakan' ? (
                    <TableActions
                      context={r.name || r.display_name || r.order_number || ''}
                    >
                      {c.render(r)}
                    </TableActions>
                  ) : (
                    c.render(r)
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export const badge = (value: string) =>
  value ? (
    <span className={`badge ${value}`}>
      {(
        {
          open: 'Belum lunas',
          paid: 'Sudah dibayar',
          refunded: 'Pengembalian dicatat',
          voided: 'Dibatalkan',
          queued: 'Menunggu',
          preparing: 'Disiapkan',
          ready: 'Siap diambil',
          served: 'Selesai',
          cash: 'Tunai',
          qris_static: 'QRIS',
          edc: 'EDC',
          gofood: 'GoFood',
          grabfood: 'GrabFood',
          mixed: 'Gabungan',
        } as Record<string, string>
      )[value] ?? value}
    </span>
  ) : null;
