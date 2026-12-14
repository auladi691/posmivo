'use client';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  Search,
  X,
} from 'lucide-react';
import {
  APPEARANCE_CUSTOMIZATION_ENABLED,
  resolveShellBrandAccent,
} from './brand-theme';
import { DatePickerField } from './date-range-picker';
import { SelectControl } from './select-control';
import { useIsPhoneViewport } from './mobile-primitives';
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import {
  FieldMessage,
  optionalLabel,
  useServerFieldError,
} from '@/components/design-system/form-controls';
import { posmivoBrand, isBrandLogoUrl } from '@pos/contracts';
import { fieldValidation } from './ui-copy';
import { keepDialogFocus } from './dialog-focus';
import { keepControlAboveStickyFooter } from '@/lib/design-system/scroll';
import { useOverlayBack } from '../lib/overlay-back';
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
  inputMode,
  hint,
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
  inputMode?: HTMLAttributes<HTMLInputElement>['inputMode'];
  /** Persistent help text under the control (format, units, consequence). */
  hint?: string;
}) {
  const errorId = useId();
  const [ownValidation, setValidation] = useState('');
  const server = useServerFieldError(name);
  const validation = ownValidation || server.error || '';
  const hintId = `${errorId}-hint`;
  const accessibility = {
    'aria-labelledby': `${errorId}-label`,
    'aria-invalid': validation ? true : undefined,
    'aria-describedby':
      [hint && hintId, validation && errorId].filter(Boolean).join(' ') || undefined,
  };
  // Text-like inputs only: a select always holds a value, so "(opsional)" adds noise there.
  const shownLabel = options ? label : optionalLabel(label, !required);
  const messages = (
    <>
      {hint && <FieldMessage id={hintId} tone="hint">{hint}</FieldMessage>}
      {validation && <FieldMessage id={errorId} tone="error">{validation}</FieldMessage>}
    </>
  );
  const clear = () => {
    setValidation('');
    server.clear();
  };
  if (type === 'date') {
    return (
      <div
        className="field"
        onInputCapture={clear}
        onInvalidCapture={(event) => {
          event.preventDefault();
          const input = event.target as HTMLInputElement;
          setValidation(
            fieldValidation(label, input.validity, input.min, input.max, input.minLength),
          );
          if (input.form?.querySelector(':invalid') === input) input.focus();
        }}
      >
        <label id={`${errorId}-label`} htmlFor={`${errorId}-control`}>
          {shownLabel}
        </label>
        <DatePickerField
          {...accessibility}
          id={`${errorId}-control`}
          name={name}
          defaultValue={value ? String(value) : ''}
          min={min !== undefined ? String(min) : undefined}
          max={max !== undefined ? String(max) : undefined}
          required={required}
          allowClear={!required}
          placeholder={placeholder ?? 'Pilih tanggal'}
          label={label}
          fullWidth
          onChange={(next) => {
            clear();
            onChange?.(next);
          }}
        />
        {messages}
      </div>
    );
  }
  return (
    <label
      className="field"
      onInputCapture={clear}
      onInvalidCapture={(event) => {
        event.preventDefault();
        const input = event.target as HTMLInputElement;
        setValidation(
          fieldValidation(label, input.validity, input.min, input.max, input.minLength),
        );
        if (input.form?.querySelector(':invalid') === input) input.focus();
      }}
    >
      <span id={`${errorId}-label`}>{shownLabel}</span>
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
            inputMode ??
            (type === 'number'
              ? step === 'any' || String(step).includes('.')
                ? 'decimal'
                : 'numeric'
              : type === 'tel' || type === 'email'
                ? type
                : undefined)
          }
          autoComplete={
            autoComplete ??
            (type === 'password'
              ? 'new-password'
              : type === 'tel' || type === 'email'
                ? type
                : undefined)
          }
          onChange={(e) => onChange?.(e.target.value)}
        />
      )}
      {messages}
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
  error: externalError = '',
  hint,
}: {
  hint?: string;
  label: string;
  name: string;
  value?: string | number;
  min?: number;
  required?: boolean;
  fractionDigits?: number;
  disabled?: boolean;
  onChange?: (value: string) => void;
  onErrorChange?: (error: string) => void;
  /** Rule from the caller (e.g. above subtotal), shown immediately after own format errors. */
  error?: string;
}) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const caret = useRef<number | null>(null);
  const [display, setDisplay] = useState(() =>
    formatRupiahInput(value === undefined || value === '' ? '' : Number(value)),
  );
  const [ownValidation, setValidation] = useState('');
  const server = useServerFieldError(name);
  const validation = ownValidation || externalError || server.error || '';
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
    server.clear();
    if (numeric !== null && !currencyError(numeric, 0, fractionDigits))
      onChange?.(numeric);
  };

  return (
    <div className="field">
      <label id={`${id}-label`} htmlFor={id}>
        {optionalLabel(label, !required)}
      </label>
      <input
        ref={inputRef}
        id={id}
        aria-labelledby={`${id}-label`}
        aria-describedby={
          [hint && `${id}-hint`, validation && `${id}-error`].filter(Boolean).join(' ') ||
          undefined
        }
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
      {hint && <FieldMessage id={`${id}-hint`} tone="hint">{hint}</FieldMessage>}
      {validation && (
        <FieldMessage id={`${id}-error`} tone="error">{validation}</FieldMessage>
      )}
    </div>
  );
}

export function PasswordField({ setup = false }: { setup?: boolean }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [ownValidation, setValidation] = useState('');
  const server = useServerFieldError('password');
  const validation = ownValidation || server.error || '';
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
          onInput={() => {
            setValidation('');
            server.clear();
          }}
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
          {visible ? (
            <EyeOff size={18} strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Eye size={18} strokeWidth={1.75} aria-hidden="true" />
          )}
        </button>
      </div>
      {setup && <FieldMessage id={`${id}-hint`} tone="hint">Minimal 8 karakter.</FieldMessage>}
      {validation && (
        <FieldMessage id={`${id}-error`} tone="error">{validation}</FieldMessage>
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
  color = posmivoBrand.accentColor,
}: {
  src?: string;
  name: string;
  color?: string;
}) {
  const [failedUrl, setFailedUrl] = useState('');
  const valid = !!src && isBrandLogoUrl(src) && failedUrl !== src;
  // Legacy store accents fall back to the shell ink token (light-only Velodrome).
  const resolvedColor = APPEARANCE_CUSTOMIZATION_ENABLED
    ? resolveShellBrandAccent(color)
    : 'var(--vd-ink)';
  return (
    <span
      className={`brandLogo${valid ? '' : ' brandLogoFallback'}`}
      style={{
        color: /^#[0-9a-f]{6}$/i.test(resolvedColor)
          ? resolvedColor
          : 'var(--vd-ink)',
      }}
    >
      {valid ? (
        <img
          className={src === posmivoBrand.logoUrl ? 'posmivoLogo' : undefined}
          src={src === posmivoBrand.logoUrl ? `${src}?v=h1` : src}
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
  leading,
}: {
  outlets: { id: string; name: string; code?: string }[];
  value: string;
  onChange: (id: string) => Promise<void>;
  leading?: ReactNode;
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
  const singleOutlet = outlets.length <= 1;
  const activeOutletLabel =
    outlets.find((o) => o.id === value)?.name ?? 'Pilih outlet';

  if (singleOutlet) {
    return (
      <div
        className={leading ? 'outletPicker isWithLogo isStatic' : 'outletPicker isStatic'}
        ref={root}
      >
        {!leading && <span className="outletCaption">Outlet aktif</span>}
        <div
          className="outletTrigger isStatic"
          aria-label={`Outlet aktif: ${activeOutletLabel}`}
        >
          {leading && (
            <span className="outletTriggerLogo" aria-hidden="true">
              {leading}
            </span>
          )}
          <span className="outletTriggerCopy">
            {leading && <span className="outletCaption">Outlet aktif</span>}
            <span className="outletTriggerValue">{activeOutletLabel}</span>
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={leading ? 'outletPicker isWithLogo' : 'outletPicker'}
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
      {!leading && <span className="outletCaption">Outlet aktif</span>}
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
        {leading && (
          <span className="outletTriggerLogo" aria-hidden="true">
            {leading}
          </span>
        )}
        <span className="outletTriggerCopy">
          {leading && <span className="outletCaption">Outlet aktif</span>}
          <span className="outletTriggerValue">{activeOutletLabel}</span>
        </span>
        <ChevronDown className="chevron" size={18} strokeWidth={1.75} aria-hidden="true" />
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
              <span className="outletOptionCopy">
                <span>{o.name}</span>
                {o.code && <small>{o.code}</small>}
              </span>
              {o.id === value && <Check size={16} aria-hidden="true" />}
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
export type ModalMobileMode = 'sheet' | 'fullscreen' | 'dialog';
export type ModalHeaderVariant = 'detail' | 'transaction' | 'focused';

// A trigger that disables itself while loading (busy) drops focus to <body> before the dialog
// mounts; remember the last real focus target so closing can still return focus to it.
let lastFocused: HTMLElement | null = null;
if (typeof document !== 'undefined')
  document.addEventListener(
    'focusin',
    (event) => {
      // Ignore focus inside dialogs: autofocused fields there move focus before the effect runs.
      if (
        event.target instanceof HTMLElement &&
        event.target !== document.body &&
        !event.target.closest('dialog')
      )
        lastFocused = event.target;
    },
    true,
  );

export function Modal({
  title,
  subtitle,
  children,
  onClose,
  className = '',
  mobileMode = 'sheet',
  headerVariant,
  headerAction,
  backLabel = 'Kembali',
  dismissibleByBackdrop = true,
  locked = false,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  onClose: () => void;
  className?: string;
  mobileMode?: ModalMobileMode;
  headerVariant?: ModalHeaderVariant;
  headerAction?: ReactNode;
  backLabel?: string;
  dismissibleByBackdrop?: boolean;
  locked?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const dragStartY = useRef<number | null>(null);
  const [dragY, setDragY] = useState(0);
  const titleId = useId();
  const descriptionId = useId();
  const isPhone = useIsPhoneViewport();
  const useFullscreenMobileBar = isPhone && mobileMode === 'fullscreen';
  const resolvedVariant: ModalHeaderVariant =
    headerVariant ??
    (className.includes('paymentDialog') ? 'transaction' : 'detail');
  useOverlayBack(true, onClose, locked);
  useEffect(() => {
    const active = document.activeElement;
    const opener =
      active instanceof HTMLElement &&
      active !== document.body &&
      !ref.current?.contains(active)
        ? active
        : lastFocused;
    const dialog = ref.current;
    dialog?.showModal();
    return () => {
      dialog?.close();
      if (opener && opener.isConnected && opener !== document.body) {
        // The trigger may still be disabled for one frame after busy clears.
        requestAnimationFrame(() => opener.focus({ preventScroll: true }));
      }
    };
  }, []);
  const canSwipeDismiss =
    mobileMode === 'sheet' && dismissibleByBackdrop && !locked;
  return (
    <dialog
      ref={ref}
      className={`modalDialog ${className}`}
      data-mobile-mode={mobileMode}
      data-header-variant={useFullscreenMobileBar ? resolvedVariant : undefined}
      style={dragY > 0 ? { transform: `translateY(${dragY}px)` } : undefined}
      aria-labelledby={titleId}
      aria-describedby={subtitle ? descriptionId : undefined}
      onKeyDown={keepDialogFocus}
      onClick={(e) => {
        if (dismissibleByBackdrop && !locked && e.target === e.currentTarget) {
          onClose();
        }
      }}
      onCancel={(e) => {
        e.preventDefault();
        if (!locked) onClose();
      }}
    >
      <div
        className={`modalHeader${canSwipeDismiss ? ' modalSheetDragZone' : ''}${useFullscreenMobileBar ? ' isMobileAppBarHeader' : ''}`}
        onPointerDown={(e) => {
          if (
            !canSwipeDismiss ||
            typeof window === 'undefined' ||
            window.innerWidth >= 768 ||
            (e.target as HTMLElement).closest('button')
          )
            return;
          dragStartY.current = e.clientY;
        }}
        onPointerMove={(e) => {
          if (dragStartY.current === null) return;
          const delta = Math.max(0, e.clientY - dragStartY.current);
          setDragY(delta);
        }}
        onPointerUp={() => {
          if (dragStartY.current === null) return;
          const dismissed = dragY > 84;
          dragStartY.current = null;
          setDragY(0);
          if (dismissed) onClose();
        }}
        onPointerCancel={() => {
          dragStartY.current = null;
          setDragY(0);
        }}
      >
        {mobileMode === 'sheet' && (
          <div className="modalSheetHandle" aria-hidden="true" />
        )}
        {useFullscreenMobileBar ? (
          <div className={`mtaBarRow isModalVariant is-${resolvedVariant}`}>
            <div className="mtaStart">
              <button
                type="button"
                className="mtaActionBtn is-surface"
                aria-label={backLabel}
                title={backLabel}
                disabled={locked}
                onClick={onClose}
              >
                <span className="mtaActionIconWrap" aria-hidden="true">
                  <ArrowLeft size={20} strokeWidth={2.1} />
                </span>
              </button>
              <div className="mtaTitleGroup">
                <h2 id={titleId} className="mtaTitle">
                  {title}
                </h2>
                {subtitle && <p id={descriptionId} className="mtaSubtitle">{subtitle}</p>}
              </div>
            </div>
            {headerAction && <div className="mtaTrailing">{headerAction}</div>}
          </div>
        ) : (
          <div className="modalHeaderRow">
            <div className="min-w-0">
              <h2 id={titleId}>{title}</h2>
              {subtitle && <p id={descriptionId} className="mt-1 text-sm text-[var(--vd-ink-2)]">{subtitle}</p>}
            </div>
            <button
              type="button"
              className="iconButton"
              aria-label="Tutup dialog"
              disabled={locked}
              onClick={onClose}
            >
              <X aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
      <div
        className="modalBody"
        onFocusCapture={(e) => {
          if (
            e.target instanceof HTMLElement &&
            e.target.matches('input, select, textarea')
          ) {
            keepControlAboveStickyFooter(e.target);
          }
        }}
      >
        {children}
      </div>
    </dialog>
  );
}
/** Compact search input rendered directly open for instant filtering. */
export function ExpandableSearch({
  value,
  onChange,
  label,
  placeholder = 'Cari…',
  className = '',
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder?: string;
  className?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div
      role="search"
      className={`toolbarSearchPill isExpanded${className ? ` ${className}` : ''}`}
    >
      <Search size={16} className="toolbarSearchIcon" aria-hidden="true" />
      <input
        ref={inputRef}
        type="search"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        enterKeyHint="search"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && value) {
            e.preventDefault();
            onChange('');
          }
        }}
      />
      {value && (
        <button
          type="button"
          className="toolbarSearchClear"
          aria-label={`Hapus ${label.toLowerCase()}`}
          onClick={() => {
            onChange('');
            inputRef.current?.focus();
          }}
        >
          <X size={15} strokeWidth={2} aria-hidden="true" />
        </button>
      )}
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
