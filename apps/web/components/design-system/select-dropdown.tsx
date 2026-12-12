'use client';

import {
  useEffect,
  useId,
  useRef,
  useState,
  type AriaAttributes,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { Check, ChevronDown, MoreHorizontal, Search, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';
import { useIsPhoneViewport } from '@/app/mobile-primitives';
import { useOverlayBack } from '@/lib/overlay-back';
import { resolveTransition, dsTransitions, dsVariants } from '@/lib/design-system/motion';

/** Props injected by FormField so the visible trigger keeps label and validation semantics. */
type FieldBinding = Pick<AriaAttributes, 'aria-describedby' | 'aria-errormessage' | 'aria-invalid'> & {
  id?: string;
  required?: boolean;
  validationState?: 'default' | 'error' | 'warning' | 'success';
};

const triggerClass =
  'flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-transparent bg-[var(--vd-field)] text-left text-sm text-[var(--color-text-primary)] transition-[background-color,box-shadow] hover:bg-[var(--color-background-hover)] focus-visible:bg-[var(--vd-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] disabled:cursor-not-allowed disabled:bg-[var(--tds-n100)] disabled:text-[var(--tds-n400)] disabled:border-transparent aria-invalid:border-[var(--color-critical-foreground)]';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
  disabled?: boolean;
}

export function Select<T extends string = string>({
  options,
  value,
  onChange,
  placeholder = 'Pilih opsi',
  ariaLabel,
  searchable = false,
  searchPlaceholder = 'Cari pilihan...',
  disabled = false,
  invalid = false,
  className,
  id,
  required,
  validationState,
  'aria-describedby': describedBy,
  'aria-errormessage': errorMessage,
  'aria-invalid': ariaInvalid,
}: FieldBinding & {
  options: SelectOption<T>[];
  value: T;
  onChange: (value: T) => void;
  placeholder?: string;
  ariaLabel?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
  }>({ top: 0, left: 0, width: 220, maxHeight: 280 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const isPhone = useIsPhoneViewport();
  const reducedMotion = useReducedMotion();

  useOverlayBack(open, () => setOpen(false));

  const selected = options.find((opt) => opt.value === value);
  const filtered =
    searchable && query.trim()
      ? options.filter((opt) =>
          opt.label.toLowerCase().includes(query.trim().toLowerCase()),
        )
      : options;

  function openMenu() {
    if (disabled) return;
    setQuery('');
    if (!isPhone && triggerRef.current && typeof window !== 'undefined') {
      const rect = triggerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom - 16;
      const spaceAbove = rect.top - 16;
      const openUp = spaceBelow < 180 && spaceAbove > spaceBelow;
      const maxHeight = Math.max(
        160,
        Math.min(300, openUp ? spaceAbove : spaceBelow),
      );
      const top = openUp
        ? Math.max(12, rect.top - maxHeight - 6)
        : rect.bottom + 6;
      setCoords({
        top,
        left: Math.min(
          rect.left,
          window.innerWidth - Math.max(rect.width, 220) - 12,
        ),
        width: Math.max(rect.width, 200),
        maxHeight,
      });
    }
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  function handleListKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const items = Array.from(
      e.currentTarget.querySelectorAll<HTMLButtonElement>(
        '[role="option"]:not(:disabled)',
      ),
    );
    if (!items.length) return;
    const current = items.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      items[(current + 1) % items.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      items[(current - 1 + items.length) % items.length]?.focus();
    }
  }

  const listMarkup = (
    <div onKeyDown={handleListKeyDown} className="flex flex-col gap-1">
      {searchable && (
        <div className="mb-1 flex min-h-11 items-center gap-2 rounded-full bg-[var(--vd-subtle)] px-3 py-1.5 focus-within:shadow-[inset_0_0_0_2px_var(--primary)]">
          <Search
            className="size-4 shrink-0 text-[var(--vd-ink-3)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && query) {
                e.preventDefault();
                e.stopPropagation();
                setQuery('');
              }
            }}
            aria-label={searchPlaceholder}
            placeholder={searchPlaceholder}
            className="v8-raw-input w-full min-w-0 border-0 bg-transparent text-sm text-[var(--vd-ink)] placeholder:text-[var(--vd-ink-3)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              aria-label="Hapus pencarian"
              onClick={() => setQuery('')}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-[var(--vd-track)] text-[var(--vd-ink)] hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)]"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
      <div
        id={listId}
        role="listbox"
        aria-label={ariaLabel ?? placeholder}
        className="flex flex-col gap-0.5"
      >
        {filtered.length ? (
          filtered.map((opt) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={active}
                disabled={opt.disabled}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
                className={cn(
                  'v8-ghost-control flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-[var(--tds-radius-md)] px-3 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ring)] disabled:cursor-not-allowed disabled:opacity-45',
                  active
                    ? 'bg-[var(--primary-soft)] font-semibold text-[var(--primary-deep)]'
                    : 'text-[var(--color-text-primary)] hover:bg-[var(--color-background-hover)]',
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{opt.label}</span>
                  {opt.description && (
                    <span className="block text-xs font-normal text-[var(--color-text-secondary)]">
                      {opt.description}
                    </span>
                  )}
                </span>
                {active && (
                  <Check
                    className="size-4 shrink-0 text-[var(--primary)]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })
        ) : (
          <p className="px-3 py-3 text-center text-xs text-[var(--color-text-secondary)]">
            Tidak ada pilihan yang cocok.
          </p>
        )}
      </div>
    </div>
  );

  return (
    <div ref={rootRef} className={cn('relative inline-flex w-full', className)}>
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        id={id}
        aria-label={ariaLabel}
        aria-required={required || undefined}
        aria-describedby={describedBy}
        aria-errormessage={errorMessage}
        aria-invalid={
          invalid || validationState === 'error' || ariaInvalid || undefined
        }
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openMenu())}
        className={cn(triggerClass, 'px-4 py-2 font-medium')}
      >
        <span
          className={cn(
            'min-w-0 truncate',
            !selected && 'text-[var(--tds-n500)]',
          )}
        >
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={cn(
            'size-4 shrink-0 text-[var(--tds-icon-le)] transition-transform',
            open && 'rotate-180',
          )}
          aria-hidden="true"
        />
      </button>

      {open &&
        (isPhone ? (
          <div
            className="fixed inset-0 z-[var(--z-modal)] flex items-end bg-[var(--tds-ab40)]"
            onClick={() => setOpen(false)}
          >
            <motion.div
              variants={dsVariants.sheet}
              initial="initial"
              animate="animate"
              transition={resolveTransition(dsTransitions.sheet, reducedMotion)}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-h-[80dvh] overflow-y-auto overscroll-contain rounded-t-[var(--tds-radius-sheet)] bg-[var(--color-background-elevated)] p-4 pb-[calc(16px+env(safe-area-inset-bottom))] shadow-[var(--shadow-float)]"
            >
              <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-[var(--tds-n300)]" aria-hidden="true" />
              <div className="mb-3 flex items-center justify-between gap-2">
                <strong className="v8-type-card-title text-[var(--color-text-primary)]">
                  {ariaLabel ?? placeholder}
                </strong>
                <button
                  type="button"
                  aria-label="Tutup pilihan"
                  onClick={() => setOpen(false)}
                  className="inline-flex size-11 cursor-pointer items-center justify-center rounded-full text-[var(--color-text-secondary)] hover:bg-[var(--color-background-hover)]"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>
              {listMarkup}
            </motion.div>
          </div>
        ) : (
          <motion.div
            variants={dsVariants.popover}
            initial="initial"
            animate="animate"
            transition={resolveTransition(dsTransitions.popover, reducedMotion)}
            style={{
              top: coords.top,
              left: coords.left,
              width: coords.width,
              maxHeight: coords.maxHeight,
            }}
            className="fixed z-[var(--z-popover)] overflow-y-auto overscroll-contain rounded-[var(--radius-lg)] bg-[var(--color-background-popover)] p-1.5 shadow-[var(--tds-elevation-02)]"
          >
            {listMarkup}
          </motion.div>
        ))}
    </div>
  );
}

export function MultiSelect<T extends string = string>({
  options,
  values,
  onChange,
  placeholder = 'Pilih satu atau lebih',
  ariaLabel,
  searchable = true,
  searchPlaceholder = 'Cari pilihan...',
  disabled = false,
  invalid = false,
  className,
  id,
  required,
  validationState,
  'aria-describedby': describedBy,
  'aria-errormessage': errorMessage,
  'aria-invalid': ariaInvalid,
}: FieldBinding & {
  options: SelectOption<T>[];
  values: T[];
  onChange: (values: T[]) => void;
  placeholder?: string;
  ariaLabel?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const isPhone = useIsPhoneViewport();
  const reducedMotion = useReducedMotion();

  useOverlayBack(open, () => setOpen(false));

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleEsc = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const toggle = (val: T) => {
    if (values.includes(val)) {
      onChange(values.filter((item) => item !== val));
    } else {
      onChange([...values, val]);
    }
  };

  const filtered =
    searchable && query.trim()
      ? options.filter((opt) =>
          opt.label.toLowerCase().includes(query.trim().toLowerCase()),
        )
      : options;

  const selectedOptions = options.filter((opt) => values.includes(opt.value));

  const listMarkup = (
    <div className="flex flex-col gap-1">
      {searchable && (
        <div className="mb-1 flex min-h-11 items-center gap-2 rounded-full bg-[var(--vd-subtle)] px-3 py-1.5 focus-within:shadow-[inset_0_0_0_2px_var(--primary)]">
          <Search className="size-4 shrink-0 text-[var(--vd-ink-3)]" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && query) {
                e.preventDefault();
                e.stopPropagation();
                setQuery('');
              }
            }}
            aria-label={searchPlaceholder}
            placeholder={searchPlaceholder}
            className="v8-raw-input w-full min-w-0 border-0 bg-transparent text-sm text-[var(--vd-ink)] placeholder:text-[var(--vd-ink-3)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              aria-label="Hapus pencarian"
              onClick={() => setQuery('')}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-[var(--vd-track)] text-[var(--vd-ink)] hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)]"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
      <div
        role="listbox"
        aria-multiselectable="true"
        aria-label={ariaLabel ?? placeholder}
        className="flex flex-col gap-0.5"
      >
        {filtered.map((opt) => {
          const active = values.includes(opt.value);
          return (
            <button
              key={opt.value}
              type="button"
              role="option"
              aria-selected={active}
              disabled={opt.disabled}
              onClick={() => toggle(opt.value)}
              className={cn(
                'v8-ghost-control flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-[var(--tds-radius-md)] px-3 py-2 text-left text-sm transition-colors hover:bg-[var(--color-background-hover)] disabled:cursor-not-allowed disabled:opacity-45',
                active && 'bg-[var(--primary-soft)] font-semibold text-[var(--primary-deep)]',
              )}
            >
              <span className="min-w-0 flex-1 truncate">{opt.label}</span>
              <span
                className={cn(
                  'inline-flex size-5 shrink-0 items-center justify-center rounded-[4px] border',
                  active
                    ? 'border-[var(--tds-b400)] bg-[var(--tds-b400)] text-[var(--tds-n0)]'
                    : 'border-[var(--tds-n400)] bg-[var(--tds-n0)] text-transparent',
                )}
                aria-hidden="true"
              >
                <Check className="size-3.5 stroke-[2.75]" />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div ref={rootRef} className={cn('relative flex w-full flex-col gap-2', className)}>
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        id={id}
        aria-label={ariaLabel}
        aria-required={required || undefined}
        aria-describedby={describedBy}
        aria-errormessage={errorMessage}
        aria-invalid={
          invalid || validationState === 'error' || ariaInvalid || undefined
        }
        disabled={disabled}
        onClick={() => {
          setQuery('');
          setOpen((prev) => !prev);
        }}
        className={cn(triggerClass, 'px-3 py-1.5')}
      >
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          {selectedOptions.length > 0 ? (
            selectedOptions.map((opt) => (
              <span
                key={opt.value}
                className="inline-flex items-center gap-1 rounded-full bg-[var(--primary-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--primary-deep)]"
              >
                <span>{opt.label}</span>
                <span
                  role="button"
                  tabIndex={0}
                  aria-label={`Hapus ${opt.label}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggle(opt.value);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      e.stopPropagation();
                      toggle(opt.value);
                    }
                  }}
                  className="inline-flex cursor-pointer items-center rounded-xs hover:text-[var(--primary-deep)]"
                >
                  <X className="size-3" aria-hidden="true" />
                </span>
              </span>
            ))
          ) : (
            <span className="text-[var(--tds-n500)]">{placeholder}</span>
          )}
        </span>
        <ChevronDown
          className={cn(
            'size-4 shrink-0 text-[var(--tds-icon-le)] transition-transform',
            open && 'rotate-180',
          )}
          aria-hidden="true"
        />
      </button>

      {open &&
        (isPhone ? (
          <div
            className="fixed inset-0 z-[var(--z-modal)] flex items-end bg-[var(--tds-ab40)]"
            onClick={() => setOpen(false)}
          >
            <motion.div
              variants={dsVariants.sheet}
              initial="initial"
              animate="animate"
              transition={resolveTransition(dsTransitions.sheet, reducedMotion)}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-h-[80dvh] overflow-y-auto overscroll-contain rounded-t-[var(--tds-radius-sheet)] bg-[var(--color-background-elevated)] p-4 pb-[calc(16px+env(safe-area-inset-bottom))] shadow-[var(--shadow-float)]"
            >
              <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-[var(--tds-n300)]" aria-hidden="true" />
              <div className="mb-3 flex items-center justify-between gap-2">
                <strong className="v8-type-card-title text-[var(--color-text-primary)]">
                  {ariaLabel ?? placeholder}
                </strong>
                <button
                  type="button"
                  aria-label="Selesai memilih"
                  onClick={() => setOpen(false)}
                  className="inline-flex min-h-11 cursor-pointer items-center rounded-[var(--tds-radius-sm)] bg-[var(--primary)] px-3 text-xs font-bold text-[var(--tds-n0)]"
                >
                  Selesai
                </button>
              </div>
              {listMarkup}
            </motion.div>
          </div>
        ) : (
          <motion.div
            variants={dsVariants.popover}
            initial="initial"
            animate="animate"
            transition={resolveTransition(dsTransitions.popover, reducedMotion)}
            className="absolute top-[calc(100%+6px)] right-0 left-0 z-[var(--z-popover)] max-h-72 overflow-y-auto overscroll-contain rounded-[var(--radius-lg)] bg-[var(--color-background-popover)] p-1.5 shadow-[var(--tds-elevation-02)]"
          >
            {listMarkup}
          </motion.div>
        ))}
    </div>
  );
}

export interface MenuItem {
  id: string;
  label: string;
  icon?: ReactNode;
  tone?: 'default' | 'destructive';
  disabled?: boolean;
  onSelect: () => void;
}

export function DropdownActionMenu({
  label = 'Tindakan',
  items,
  align = 'end',
  className,
}: {
  label?: string;
  items: MenuItem[];
  align?: 'start' | 'end';
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const isPhone = useIsPhoneViewport();
  const reducedMotion = useReducedMotion();

  useOverlayBack(open, () => setOpen(false));

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleEsc = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const menuItems = items.map((item) => (
    <button
      key={item.id}
      type="button"
      role="menuitem"
      disabled={item.disabled}
      onClick={() => {
        setOpen(false);
        item.onSelect();
      }}
      className={cn(
        'v8-ghost-control flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-[var(--tds-radius-md)] px-3 py-2 text-left text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ring)] disabled:cursor-not-allowed disabled:opacity-45',
        item.tone === 'destructive'
          ? 'text-[var(--tds-r600)] hover:bg-[var(--tds-r100)]'
          : 'text-[var(--color-text-primary)] hover:bg-[var(--color-background-hover)]',
      )}
    >
      {item.icon && (
        <span className="inline-flex shrink-0" aria-hidden="true">
          {item.icon}
        </span>
      )}
      <span className="truncate">{item.label}</span>
    </button>
  ));

  return (
    <div ref={rootRef} className={cn('relative inline-flex', className)}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex size-11 min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-[var(--tds-radius-md)] border border-[var(--color-border-control)] bg-[var(--color-background-surface)] text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-background-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
      >
        <MoreHorizontal className="size-4" aria-hidden="true" />
      </button>

      {open &&
        (isPhone ? (
          <div
            className="fixed inset-0 z-[var(--z-modal)] flex items-end bg-[var(--tds-ab40)]"
            onClick={() => setOpen(false)}
          >
            <motion.div
              role="menu"
              aria-label={label}
              variants={dsVariants.sheet}
              initial="initial"
              animate="animate"
              transition={resolveTransition(dsTransitions.sheet, reducedMotion)}
              onClick={(e) => e.stopPropagation()}
              className="w-full rounded-t-[var(--tds-radius-sheet)] bg-[var(--color-background-elevated)] p-3 pb-[calc(14px+env(safe-area-inset-bottom))] shadow-[var(--shadow-float)]"
            >
              <div className="mx-auto mb-2.5 h-1 w-9 rounded-full bg-[var(--tds-n300)]" aria-hidden="true" />
              <div className="flex flex-col gap-1">{menuItems}</div>
            </motion.div>
          </div>
        ) : (
          <motion.div
            role="menu"
            aria-label={label}
            variants={dsVariants.popover}
            initial="initial"
            animate="animate"
            transition={resolveTransition(dsTransitions.popover, reducedMotion)}
            className={cn(
              'absolute top-[calc(100%+6px)] z-[var(--z-popover)] min-w-52 rounded-[var(--radius-lg)] bg-[var(--color-background-popover)] p-1.5 shadow-[var(--tds-elevation-02)]',
              align === 'end' ? 'right-0' : 'left-0',
            )}
          >
            <div className="flex flex-col gap-0.5">{menuItems}</div>
          </motion.div>
        ))}
    </div>
  );
}
