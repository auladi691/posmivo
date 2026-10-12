'use client';
import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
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
  maxLength,
  pattern,
  step = 'any',
  placeholder,
  autoComplete,
  autoFocus,
  hint,
  showPasswordToggle = false,
  onChange,
}: {
  label: string;
  name: string;
  type?: string;
  value?: any;
  options?: { value: string; label: string }[];
  required?: boolean;
  min?: number;
  max?: number;
  maxLength?: number;
  pattern?: string;
  step?: string;
  placeholder?: string;
  autoComplete?: string;
  autoFocus?: boolean;
  hint?: string;
  showPasswordToggle?: boolean;
  onChange?: (value: string) => void;
}) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const resolvedType = isPassword && showPassword ? 'text' : type;

  return (
    <label className="field">
      <span>{label}</span>
      {options ? (
        <select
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
        </select>
      ) : type === 'textarea' ? (
        <textarea
          name={name}
          defaultValue={value ?? ''}
          required={required}
          maxLength={maxLength}
          placeholder={placeholder}
        />
      ) : isPassword && showPasswordToggle ? (
        <div className="inputWithToggle">
          <input
            name={name}
            type={resolvedType}
            defaultValue={value ?? ''}
            required={required}
            min={min}
            max={max}
            maxLength={maxLength}
            pattern={pattern}
            step={step}
            placeholder={placeholder}
            autoFocus={autoFocus}
            autoComplete={autoComplete ?? 'current-password'}
            onChange={(e) => onChange?.(e.target.value)}
          />
          <button
            type="button"
            className="passwordToggleBtn"
            aria-label={
              showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'
            }
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                <line x1="1" y1="1" x2="23" y2="23" />
              </svg>
            ) : (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            )}
          </button>
        </div>
      ) : (
        <input
          name={name}
          type={type}
          defaultValue={value ?? ''}
          required={required}
          min={min}
          max={max}
          maxLength={maxLength}
          pattern={pattern}
          step={step}
          placeholder={placeholder}
          autoFocus={autoFocus}
          autoComplete={
            autoComplete ?? (type === 'password' ? 'new-password' : undefined)
          }
          onChange={(e) => onChange?.(e.target.value)}
        />
      )}
      {hint && <small className="fieldHint">{hint}</small>}
    </label>
  );
}

export function BrandLogo({
  src,
  name,
  color = '#2d71f8',
}: {
  src?: string;
  name: string;
  color?: string;
}) {
  const [failedUrl, setFailedUrl] = useState('');
  const valid = !!src && src.startsWith('https://') && failedUrl !== src;
  return (
    <span
      className="brandLogo"
      style={{ borderColor: /^#[0-9a-f]{6}$/i.test(color) ? color : '#2d71f8' }}
    >
      {valid ? (
        <img
          src={src}
          alt={`Logo ${name}`}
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
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="modalHeader">
        <h2>{title}</h2>
        <button
          type="button"
          className="iconButton"
          aria-label="Tutup dialog"
          onClick={onClose}
        >
          ×
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Empty({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}
export function Table({
  columns,
  rows,
  empty = 'Belum ada data',
}: {
  columns: { label: string; render: (row: any) => ReactNode }[];
  rows: any[];
  empty?: string;
}) {
  if (!rows.length) return <Empty title={empty} />;
  return (
    <div className="tableWrap">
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
                <td key={c.label}>{c.render(r)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export const badge = (value: string) => (
  <span className={`badge ${value}`}>
    {(
      {
        paid: 'Dibayar',
        refunded: 'Refund',
        voided: 'Void',
        queued: 'Menunggu',
        preparing: 'Disiapkan',
        ready: 'Siap',
        served: 'Selesai',
        cash: 'Tunai',
        qris_static: 'QRIS',
      } as Record<string, string>
    )[value] ?? value}
  </span>
);
