'use client';

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { Check, ChevronDown, MoreHorizontal, Search, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';
import { useIsPhoneViewport } from '@/app/mobile-primitives';
import { useOverlayBack } from '@/lib/overlay-back';
import { resolveTransition, v8Transitions, v8Variants } from '@/lib/v8/motion';

export interface V8SelectOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
  disabled?: boolean;
}

export function V8Select<T extends string = string>({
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
}: {
  options: V8SelectOption<T>[];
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
  const filtered = searchable && query.trim()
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
      const maxHeight = Math.max(160, Math.min(300, openUp ? spaceAbove : spaceBelow));
      const top = openUp
        ? Math.max(12, rect.top - maxHeight - 6)
        : rect.bottom + 6;
      setCoords({
        top,
        left: Math.min(rect.left, window.innerWidth - Math.max(rect.width, 220) - 12),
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
      e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="option"]:not(:disabled)'),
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
        <div className="mb-1 flex items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-border-subtle)] bg-[var(--color-background-subtle)] px-2.5 py-1.5">
          <Search className="size-4 shrink-0 text-[var(--color-text-secondary)]" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full min-w-0 border-0 bg-transparent text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] focus:outline-none"
          />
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
                  'v8-ghost-control flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-full px-3 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ring)] disabled:cursor-not-allowed disabled:opacity-45',
                  active
                    ? 'bg-[var(--primary-soft)] font-semibold text-[var(--surface-tint-foreground)]'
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
                    className="size-4 shrink-0 text-[var(--primary-deep)]"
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
        aria-label={ariaLabel}
        aria-invalid={invalid || undefined}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openMenu())}
        className={cn(
          'flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-full border bg-[var(--color-background-surface)] px-3.5 py-2 text-left text-sm font-medium text-[var(--color-text-primary)] transition-[border-color,background-color] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] disabled:cursor-not-allowed disabled:opacity-55',
          invalid
            ? 'border-[var(--color-critical-foreground)]'
            : 'border-[var(--color-border-control)] hover:bg-[var(--color-background-hover)]',
        )}
      >
        <span className="min-w-0 truncate">
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={cn(
            'size-4 shrink-0 text-[var(--color-text-secondary)] transition-transform',
            open && 'rotate-180',
          )}
          aria-hidden="true"
        />
      </button>

      {open &&
        (isPhone ? (
          <div
            className="fixed inset-0 z-[var(--z-modal)] flex items-end bg-[var(--color-overlay)]"
            onClick={() => setOpen(false)}
          >
            <motion.div
              variants={v8Variants.sheet}
              initial="initial"
              animate="animate"
              transition={resolveTransition(v8Transitions.sheet, reducedMotion)}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-h-[80dvh] overflow-y-auto overscroll-contain rounded-t-[22px] border-t border-[var(--color-border-subtle)] bg-[var(--color-background-elevated)] p-4 pb-[calc(16px+env(safe-area-inset-bottom))] shadow-[var(--shadow-float)]"
            >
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
            variants={v8Variants.popover}
            initial="initial"
            animate="animate"
            transition={resolveTransition(v8Transitions.popover, reducedMotion)}
            style={{
              top: coords.top,
              left: coords.left,
              width: coords.width,
              maxHeight: coords.maxHeight,
            }}
            className="fixed z-[var(--z-popover)] overflow-y-auto overscroll-contain rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] bg-[var(--color-background-popover)] p-1.5 shadow-[var(--shadow-float)]"
          >
            {listMarkup}
          </motion.div>
        ))}
    </div>
  );
}

export interface V8MenuItem {
  id: string;
  label: string;
  icon?: ReactNode;
  tone?: 'default' | 'destructive';
  disabled?: boolean;
  onSelect: () => void;
}

export function V8DropdownActionMenu({
  label = 'Tindakan',
  items,
  align = 'end',
  className,
}: {
  label?: string;
  items: V8MenuItem[];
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
        'v8-ghost-control flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-full px-3 py-2 text-left text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ring)] disabled:cursor-not-allowed disabled:opacity-45',
        item.tone === 'destructive'
          ? 'text-[var(--color-critical-foreground)] hover:bg-[var(--color-critical-background)]'
          : 'text-[var(--color-text-primary)] hover:bg-[var(--color-background-hover)]',
      )}
    >
      {item.icon && <span className="inline-flex shrink-0">{item.icon}</span>}
      <span>{item.label}</span>
    </button>
  ));

  return (
    <div ref={rootRef} className={cn('relative inline-flex', className)}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex size-11 min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-background-surface)] text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-background-hover)] hover:text-[var(--color-text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
      >
        <MoreHorizontal className="size-4" aria-hidden="true" />
      </button>

      {open &&
        (isPhone ? (
          <div
            className="fixed inset-0 z-[var(--z-modal)] flex items-end bg-[var(--color-overlay)]"
            onClick={() => setOpen(false)}
          >
            <motion.div
              role="menu"
              variants={v8Variants.sheet}
              initial="initial"
              animate="animate"
              transition={resolveTransition(v8Transitions.sheet, reducedMotion)}
              onClick={(e) => e.stopPropagation()}
              className="w-full rounded-t-[22px] border-t border-[var(--color-border-subtle)] bg-[var(--color-background-elevated)] p-3 pb-[calc(16px+env(safe-area-inset-bottom))] shadow-[var(--shadow-float)]"
            >
              <div className="mb-2 flex items-center justify-between px-2 py-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
                  {label}
                </span>
                <button
                  type="button"
                  aria-label="Tutup menu"
                  onClick={() => setOpen(false)}
                  className="inline-flex size-11 items-center justify-center rounded-full text-[var(--color-text-secondary)]"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>
              <div className="flex flex-col gap-1">{menuItems}</div>
            </motion.div>
          </div>
        ) : (
          <motion.div
            role="menu"
            variants={v8Variants.popover}
            initial="initial"
            animate="animate"
            transition={resolveTransition(v8Transitions.popover, reducedMotion)}
            className={cn(
              'absolute top-[calc(100%+6px)] z-[var(--z-popover)] min-w-48 rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] bg-[var(--color-background-popover)] p-1.5 shadow-[var(--shadow-float)]',
              align === 'end' ? 'right-0' : 'left-0',
            )}
          >
            <div className="flex flex-col gap-0.5">{menuItems}</div>
          </motion.div>
        ))}
    </div>
  );
}
