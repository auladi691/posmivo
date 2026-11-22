'use client';

import {
  ArrowLeft,
  Calendar,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { useOverlayBack } from '../lib/overlay-back';
import { keepDialogFocus } from './dialog-focus';

/**
 * Restores keyboard focus cleanly to the element that launched a dialog/sheet,
 * scheduling in `requestAnimationFrame` so top-layer close / DOM unmount completes first.
 */
function restoreFocusToOpener(opener: HTMLElement | null) {
  if (!opener || !opener.isConnected || opener === document.body) return;
  opener.focus({ preventScroll: true });
  requestAnimationFrame(() => {
    if (opener.isConnected && document.activeElement === document.body) {
      opener.focus({ preventScroll: true });
    }
  });
}

export type MobileTopAppBarVariant =
  | 'home'
  | 'main'
  | 'detail'
  | 'search'
  | 'transaction'
  | 'focused';

/**
 * Circular `44×44px` hit-target action button (or link when `href` is passed)
 * for native-like Mobile Top App Bars (`IMG_5317`, `IMG_5318`, `IMG_5322`).
 */
export function MobileTopAppBarAction({
  icon,
  label,
  onClick,
  href,
  tone = 'surface',
  badgeCount = 0,
  statusDot,
  active = false,
  disabled = false,
  className = '',
}: {
  icon: ReactNode;
  label: string;
  onClick?: () => void;
  href?: string;
  tone?: 'surface' | 'glass' | 'blue';
  badgeCount?: number;
  statusDot?: 'online' | 'offline' | 'warning' | 'blue';
  active?: boolean;
  disabled?: boolean;
  className?: string;
}) {
  const classes = `mtaActionBtn is-${tone}${active ? ' isActive' : ''}${className ? ` ${className}` : ''}`;
  const inner = (
    <>
      <span className="mtaActionIconWrap" aria-hidden="true">
        {icon}
      </span>
      {statusDot && (
        <span className={`mtaStatusDot is-${statusDot}`} aria-hidden="true" />
      )}
      {badgeCount > 0 && (
        <span className="mtaBadgeCount" aria-hidden="true">
          {badgeCount > 9 ? '9+' : badgeCount}
        </span>
      )}
    </>
  );

  if (href) {
    return (
      <a href={href} className={classes} aria-label={label} title={label}>
        {inner}
      </a>
    );
  }

  return (
    <button
      type="button"
      className={classes}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
    >
      {inner}
    </button>
  );
}

/**
 * Compact `44px`-tall pill action button for contextual primary actions inside
 * Mobile Top App Bars (`+ Menu`, `+ Stok`, `+ Anggota`, `Simpan`, `Buka shift`).
 */
export function MobileTopAppBarPill({
  icon,
  label,
  onClick,
  tone = 'primary',
  type = 'button',
  form,
  disabled = false,
  className = '',
}: {
  icon?: ReactNode;
  label: string;
  onClick?: () => void;
  tone?: 'primary' | 'secondary' | 'glass';
  type?: 'button' | 'submit';
  form?: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type={type}
      form={form}
      className={`mtaPillBtn is-${tone}${className ? ` ${className}` : ''}`}
      disabled={disabled}
      onClick={onClick}
    >
      {icon && (
        <span className="mtaPillIcon" aria-hidden="true">
          {icon}
        </span>
      )}
      <span>{label}</span>
    </button>
  );
}

/**
 * Reusable consumer-grade Smartphone Top App Bar system supporting all 6 Posmivo
 * mobile header variants: `home`, `main`, `detail`, `search`, `transaction`, `focused`.
 * Rendered only on `< 768px` (Desktop & Tablet keep their editorial shell headers).
 */
export function MobileTopAppBar({
  variant = 'main',
  title,
  subtitle,
  leading,
  trailing,
  secondaryContent,
  sticky = true,
  headingTag = 'h1',
  className = '',
  children,
}: {
  variant?: MobileTopAppBarVariant;
  title?: ReactNode;
  subtitle?: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
  secondaryContent?: ReactNode;
  sticky?: boolean;
  headingTag?: 'h1' | 'h2' | 'span';
  className?: string;
  children?: ReactNode;
}) {
  const Heading = headingTag;
  return (
    <header
      className={`mtaHost is-${variant}${sticky ? ' isSticky' : ''}${className ? ` ${className}` : ''}`}
      data-variant={variant}
    >
      <div className="mtaSurface">
        <div className="mtaBarRow">
          <div className="mtaStart">
            {leading}
            {(title || subtitle) && (
              <div className="mtaTitleGroup">
                {title && <Heading className="mtaTitle">{title}</Heading>}
                {subtitle && <p className="mtaSubtitle">{subtitle}</p>}
              </div>
            )}
          </div>
          {trailing && <div className="mtaTrailing">{trailing}</div>}
        </div>
        {children}
        {secondaryContent && (
          <div className="mtaSecondary">{secondaryContent}</div>
        )}
      </div>
    </header>
  );
}

/**
 * Portals a contextual `MobileTopAppBar` into `#mobile-topbar-portal` at the top
 * of `.workspace` when the workspace is active on smartphone viewports (`< 768px`).
 */
export function MobileTopBarPortal({
  active = true,
  children,
}: {
  active?: boolean;
  children: ReactNode;
}) {
  const isPhone = useIsPhoneViewport();
  const [host, setHost] = useState<HTMLElement | null>(null);

  useLayoutEffect(() => {
    if (!isPhone || !active) {
      setHost(null);
      return;
    }
    setHost(document.getElementById('mobile-topbar-portal'));
  }, [isPhone, active]);

  if (!isPhone || !active || !host) return null;
  return createPortal(children, host);
}

/**
 * Standalone removable chip strip for active search keywords and bottom-sheet
 * filter summaries when search/filter triggers live inside `MobileTopAppBar`.
 */
export function MobileActiveFilterStrip({
  searchValue = '',
  onClearSearch,
  summaries = [],
  onResetAll,
}: {
  searchValue?: string;
  onClearSearch?: () => void;
  summaries?: FilterChipSummary[];
  onResetAll?: () => void;
}) {
  if (!searchValue && summaries.length === 0) return null;
  return (
    <div className="mobileActiveFilterChips isStandalone" role="region" aria-label="Filter aktif">
      {searchValue && onClearSearch && (
        <button
          type="button"
          className="mobileSummaryChip isBlue"
          onClick={onClearSearch}
        >
          <span>Cari: &ldquo;{searchValue}&rdquo;</span>
          <X size={13} strokeWidth={2.2} aria-hidden="true" />
        </button>
      )}
      {summaries.map((chip) => (
        <button
          key={chip.id}
          type="button"
          className="mobileSummaryChip"
          onClick={chip.onRemove}
          disabled={!chip.onRemove}
        >
          <span>{chip.label}</span>
          {chip.onRemove && <X size={13} strokeWidth={2.2} aria-hidden="true" />}
        </button>
      ))}
      {onResetAll && (summaries.length > 1 || (summaries.length >= 1 && Boolean(searchValue))) && (
        <button
          type="button"
          className="mobileSummaryResetChip"
          onClick={onResetAll}
        >
          Reset semua
        </button>
      )}
    </div>
  );
}

/**
 * Hydration-safe client detector for smartphone viewports (`< 768px`).
 * Returns `false` during SSR and default desktop test environments (`1024px`).
 */
export function useIsPhoneViewport() {
  const [isPhone, setIsPhone] = useState(false);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return;
    }
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsPhone(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  return isPhone;
}

/**
 * Reusable consumer-grade bottom sheet built on native `<dialog showModal()>`.
 * Follows Gojek/tiket V4 anatomy: scrim, external floating circular `X` button
 * (with inside header fallback on short/keyboard screens), optional drag handle,
 * scrollable body, and sticky footer anchored clear of safe-area insets.
 */
export function MobileBottomSheet({
  open,
  onClose,
  title,
  subtitle,
  headerTone = 'plain',
  headerAction,
  footer,
  children,
  locked = false,
  dismissibleByBackdrop = true,
  className = '',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  headerTone?: 'plain' | 'blue';
  headerAction?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  locked?: boolean;
  dismissibleByBackdrop?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const dragStartY = useRef<number | null>(null);
  const [dragY, setDragY] = useState(0);
  const titleId = useId();

  useOverlayBack(open, onClose, locked);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open) {
      const opener =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      if (!dialog.open) dialog.showModal();
      sheetRef.current?.focus({ preventScroll: true });
      return () => {
        if (dialog.open) dialog.close();
        restoreFocusToOpener(opener);
      };
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  if (!open) return null;

  const canSwipe = dismissibleByBackdrop && !locked;

  return (
    <dialog
      ref={ref}
      className={`mbsDialog${className ? ` ${className}` : ''}`}
      aria-labelledby={titleId}
      onKeyDown={keepDialogFocus}
      onClick={(e) => {
        if (
          dismissibleByBackdrop &&
          !locked &&
          (e.target === e.currentTarget ||
            (e.target as HTMLElement).classList.contains('mbsBackdropTap'))
        ) {
          onClose();
        }
      }}
      onCancel={(e) => {
        e.preventDefault();
        if (!locked) onClose();
      }}
    >
      <div className="mbsBackdropTap">
        <div
          className="mbsOuterStack"
          style={dragY > 0 ? { transform: `translateY(${dragY}px)` } : undefined}
        >
          <button
            type="button"
            className="mbsExternalClose"
            aria-label={`Tutup ${title}`}
            disabled={locked}
            onClick={onClose}
          >
            <X size={20} strokeWidth={2.2} aria-hidden="true" />
          </button>
          <section ref={sheetRef} className="mbsSheet" data-tone={headerTone} tabIndex={-1}>
            <div
              className={`mbsSheetHeader${headerTone === 'blue' ? ' isBlueBanner' : ''}`}
              onPointerDown={(e) => {
                if (
                  !canSwipe ||
                  (e.target as HTMLElement).closest('button, a, input')
                )
                  return;
                dragStartY.current = e.clientY;
              }}
              onPointerMove={(e) => {
                if (dragStartY.current === null) return;
                setDragY(Math.max(0, e.clientY - dragStartY.current));
              }}
              onPointerUp={() => {
                if (dragStartY.current === null) return;
                const shouldDismiss = dragY > 84;
                dragStartY.current = null;
                setDragY(0);
                if (shouldDismiss) onClose();
              }}
              onPointerCancel={() => {
                dragStartY.current = null;
                setDragY(0);
              }}
            >
              <div className="mbsDragHandle" aria-hidden="true" />
              <div className="mbsHeaderRow">
                <div className="mbsTitleGroup">
                  <h2 id={titleId}>{title}</h2>
                  {subtitle && <p className="mbsSubtitle">{subtitle}</p>}
                </div>
                <div className="mbsHeaderActions">
                  {headerAction}
                  <button
                    type="button"
                    className="mbsHeaderFallbackClose"
                    aria-label={`Tutup ${title}`}
                    disabled={locked}
                    onClick={onClose}
                  >
                    <X size={18} strokeWidth={2.2} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
            <div className="mbsBody">{children}</div>
            {footer && <div className="mbsFooter">{footer}</div>}
          </section>
        </div>
      </div>
    </dialog>
  );
}

export type FilterChipSummary = {
  id: string;
  label: string;
  onRemove?: () => void;
};

/**
 * Compact mobile filter & search entry row: pill search bar + compact
 * `Filter & Urutkan` trigger with active count badge + active summary pills.
 */
export function MobileFilterTriggerBar({
  searchValue,
  searchPlaceholder,
  searchLabel,
  onOpenSearch,
  onSearchChange,
  filterCount = 0,
  onOpenFilter,
  filterButtonLabel = 'Filter',
  summaries = [],
  onResetAll,
  trailingAction,
}: {
  searchValue: string;
  searchPlaceholder: string;
  searchLabel: string;
  onOpenSearch?: () => void;
  onSearchChange: (next: string) => void;
  filterCount?: number;
  onOpenFilter: () => void;
  filterButtonLabel?: string;
  summaries?: FilterChipSummary[];
  onResetAll?: () => void;
  trailingAction?: ReactNode;
}) {
  return (
    <div className="mobileFilterBarWrap">
      <div className="mobileFilterSearchRow">
        {onOpenSearch ? (
          <button
            type="button"
            className="mobileSearchTriggerPill"
            aria-label={searchLabel}
            onClick={onOpenSearch}
          >
            <Search size={17} strokeWidth={2} aria-hidden="true" />
            <span className={searchValue ? 'hasValue' : undefined}>
              {searchValue || searchPlaceholder}
            </span>
            {searchValue && (
              <span
                className="mobileSearchClearTag"
                aria-hidden="true"
              >
                Aktif
              </span>
            )}
          </button>
        ) : (
          <div className="mobileSearchInlineWrap" role="search">
            <Search size={17} strokeWidth={2} aria-hidden="true" />
            <input
              type="search"
              enterKeyHint="search"
              aria-label={searchLabel}
              placeholder={searchPlaceholder}
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
            />
            {searchValue && (
              <button
                type="button"
                className="mobileSearchClearBtn"
                aria-label={`Hapus ${searchLabel.toLowerCase()}`}
                onClick={() => onSearchChange('')}
              >
                <X size={15} strokeWidth={2.2} aria-hidden="true" />
              </button>
            )}
          </div>
        )}
        <button
          type="button"
          className={`mobileFilterBtn${filterCount > 0 ? ' isActive' : ''}`}
          aria-haspopup="dialog"
          onClick={onOpenFilter}
        >
          <SlidersHorizontal size={16} strokeWidth={2} aria-hidden="true" />
          <span>{filterButtonLabel}</span>
          {filterCount > 0 && (
            <span className="mobileFilterCount" aria-label={`${filterCount} filter aktif`}>
              {filterCount}
            </span>
          )}
        </button>
        {trailingAction}
      </div>
      {(summaries.length > 0 || (searchValue && onResetAll)) && (
        <div className="mobileActiveFilterChips" role="region" aria-label="Filter aktif">
          {searchValue && (
            <button
              type="button"
              className="mobileSummaryChip isBlue"
              onClick={() => onSearchChange('')}
            >
              <span>Cari: &ldquo;{searchValue}&rdquo;</span>
              <X size={13} strokeWidth={2.2} aria-hidden="true" />
            </button>
          )}
          {summaries.map((chip) => (
            <button
              key={chip.id}
              type="button"
              className="mobileSummaryChip"
              onClick={chip.onRemove}
              disabled={!chip.onRemove}
            >
              <span>{chip.label}</span>
              {chip.onRemove && <X size={13} strokeWidth={2.2} aria-hidden="true" />}
            </button>
          ))}
          {onResetAll && (summaries.length > 1 || (summaries.length >= 1 && searchValue)) && (
            <button
              type="button"
              className="mobileSummaryResetChip"
              onClick={onResetAll}
            >
              Reset semua
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export type FilterOptionItem = {
  value: string;
  label: string;
  description?: string;
};

/**
 * Gojek-inspired full-row radio list (`IMG_5319(1)`).
 */
export function MobileRadioFilterGroup({
  title,
  name,
  value,
  options,
  onChange,
}: {
  title: string;
  name: string;
  value: string;
  options: FilterOptionItem[];
  onChange: (next: string) => void;
}) {
  return (
    <div className="mfsSection" role="group" aria-label={title}>
      <h3 className="mfsSectionTitle">{title}</h3>
      <div className="mfsRadioList">
        {options.map((opt) => {
          const checked = value === opt.value;
          return (
            <label
              key={opt.value}
              className={`mfsRadioRow${checked ? ' isSelected' : ''}`}
            >
              <span className="mfsRowText">
                <strong>{opt.label}</strong>
                {opt.description && <small>{opt.description}</small>}
              </span>
              <input
                type="radio"
                name={name}
                value={opt.value}
                checked={checked}
                onChange={() => onChange(opt.value)}
              />
            </label>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Gojek-inspired multi-select checkbox list for bottom sheets.
 */
export function MobileCheckboxFilterGroup({
  title,
  values,
  options,
  onToggle,
}: {
  title: string;
  values: string[];
  options: FilterOptionItem[];
  onToggle: (value: string) => void;
}) {
  return (
    <div className="mfsSection" role="group" aria-label={title}>
      <h3 className="mfsSectionTitle">{title}</h3>
      <div className="mfsRadioList">
        {options.map((opt) => {
          const checked = values.includes(opt.value);
          return (
            <label
              key={opt.value}
              className={`mfsRadioRow${checked ? ' isSelected' : ''}`}
            >
              <span className="mfsRowText">
                <strong>{opt.label}</strong>
                {opt.description && <small>{opt.description}</small>}
              </span>
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onToggle(opt.value)}
              />
            </label>
          );
        })}
      </div>
    </div>
  );
}

export type DateRangePresetOption = {
  id: string;
  label: string;
  description: string;
  from: string;
  to: string;
};

/**
 * Computes inclusive ISO date range presets (7/30/90 days + optional all-dates)
 * anchored to `todayIso` (`YYYY-MM-DD`) so Orders, Reports, and Inventory share one helper.
 */
export function buildDateRangePresets(
  todayIso: string,
  options?: { includeAll?: boolean; includeToday?: boolean; includeNinety?: boolean },
): DateRangePresetOption[] {
  const shiftIso = (daysBack: number) => {
    const d = new Date(`${todayIso}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - daysBack + 1);
    return d.toISOString().slice(0, 10);
  };
  const list: DateRangePresetOption[] = [];
  if (options?.includeAll) {
    list.push({
      id: 'all',
      label: 'Semua tanggal',
      description: 'Tampilkan seluruh riwayat tanpa batas tanggal',
      from: '',
      to: '',
    });
  }
  if (options?.includeToday) {
    list.push({
      id: '1d',
      label: 'Hari ini',
      description: todayIso,
      from: todayIso,
      to: todayIso,
    });
  }
  list.push(
    {
      id: '7d',
      label: '7 hari terakhir',
      description: `${shiftIso(7)} s.d. ${todayIso}`,
      from: shiftIso(7),
      to: todayIso,
    },
    {
      id: '30d',
      label: '30 hari terakhir',
      description: `${shiftIso(30)} s.d. ${todayIso}`,
      from: shiftIso(30),
      to: todayIso,
    },
  );
  if (options?.includeNinety) {
    list.push({
      id: '90d',
      label: '90 hari terakhir',
      description: `${shiftIso(90)} s.d. ${todayIso}`,
      from: shiftIso(90),
      to: todayIso,
    });
  }
  return list;
}

/**
 * Gojek date filter radio presets + side-by-side Dari/Sampai inputs (`IMG_5321`).
 */
export function MobileDateFilterGroup({
  title = 'Pilih tanggal',
  from,
  to,
  maxDate,
  presets,
  onChange,
}: {
  title?: string;
  from: string;
  to: string;
  maxDate: string;
  presets: DateRangePresetOption[];
  onChange: (next: { from: string; to: string }) => void;
}) {
  const matchedPreset = presets.find((p) => p.from === from && p.to === to)?.id;
  const [customMode, setCustomMode] = useState(
    Boolean((from || to) && !matchedPreset),
  );
  const activeMode =
    !from && !to && presets.some((p) => p.from === '' && p.to === '')
      ? presets.find((p) => p.from === '' && p.to === '')!.id
      : customMode
        ? 'custom'
        : matchedPreset ?? (from || to ? 'custom' : '');

  useEffect(() => {
    if (matchedPreset && from && to) setCustomMode(false);
    else if ((from || to) && !matchedPreset) setCustomMode(true);
  }, [from, to, matchedPreset]);

  return (
    <div className="mfsSection" role="group" aria-label={title}>
      <h3 className="mfsSectionTitle">{title}</h3>
      <div className="mfsRadioList">
        {presets.map((preset) => {
          const checked = activeMode === preset.id;
          return (
            <label
              key={preset.id}
              className={`mfsRadioRow${checked ? ' isSelected' : ''}`}
            >
              <span className="mfsRowText">
                <strong>{preset.label}</strong>
                <small>{preset.description}</small>
              </span>
              <input
                type="radio"
                name="mobile-date-preset"
                value={preset.id}
                checked={checked}
                onChange={() => {
                  setCustomMode(false);
                  onChange({ from: preset.from, to: preset.to });
                }}
              />
            </label>
          );
        })}
        <label
          className={`mfsRadioRow${activeMode === 'custom' ? ' isSelected' : ''}`}
        >
          <span className="mfsRowText">
            <strong>Atur tanggal sendiri</strong>
            <small>
              {from && to ? `${from} s.d. ${to}` : 'Pilih tanggal Dari dan Sampai'}
            </small>
          </span>
          <input
            type="radio"
            name="mobile-date-preset"
            value="custom"
            checked={activeMode === 'custom'}
            onChange={() => setCustomMode(true)}
          />
        </label>
      </div>
      {activeMode === 'custom' && (
        <div className="mfsDateInputsGrid">
          <label className="mfsDateCard">
            <span>
              <Calendar size={13} strokeWidth={2} aria-hidden="true" />
              Dari
            </span>
            <input
              type="date"
              value={from}
              max={to || maxDate}
              onChange={(e) =>
                onChange({ from: e.target.value, to: to || e.target.value })
              }
            />
          </label>
          <label className="mfsDateCard">
            <span>
              <Calendar size={13} strokeWidth={2} aria-hidden="true" />
              Sampai
            </span>
            <input
              type="date"
              value={to}
              min={from || undefined}
              max={maxDate}
              onChange={(e) =>
                onChange({ from: from || e.target.value, to: e.target.value })
              }
            />
          </label>
        </div>
      )}
    </div>
  );
}

/**
 * Full-screen keyboard-aware search view modeled after Gojek Search (`IMG_5323`):
 * circular back arrow button, large pill search box, recent history chips, and
 * optional instant 2-column result cards directly in flow.
 */
export function MobileSearchSheet({
  open,
  onClose,
  value,
  onChange,
  storageKey,
  label,
  placeholder,
  suggestions = [],
  resultSummary,
  loading = false,
  error = '',
  emptyText,
  children,
}: {
  open: boolean;
  onClose: () => void;
  value: string;
  onChange: (next: string) => void;
  storageKey: string;
  label: string;
  placeholder: string;
  suggestions?: string[];
  resultSummary?: string;
  loading?: boolean;
  error?: string;
  emptyText?: string;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [recent, setRecent] = useState<string[]>([]);

  useOverlayBack(open, onClose);

  useEffect(() => {
    if (!open) return;
    try {
      const raw = sessionStorage.getItem(`posmivo:recent-search:${storageKey}`);
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      if (Array.isArray(parsed)) {
        setRecent(parsed.filter((s): s is string => typeof s === 'string').slice(0, 6));
      }
    } catch {
      setRecent([]);
    }
  }, [open, storageKey]);

  const recordQuery = (q: string) => {
    const clean = q.trim();
    if (!clean) return;
    setRecent((prev) => {
      const next = [clean, ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
      try {
        sessionStorage.setItem(`posmivo:recent-search:${storageKey}`, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open) {
      const opener =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      if (!dialog.open) dialog.showModal();
      const t = setTimeout(() => inputRef.current?.focus(), 40);
      return () => {
        clearTimeout(t);
        if (dialog.open) dialog.close();
        restoreFocusToOpener(opener);
      };
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const uniqueSuggestions = useMemo(() => {
    const seen = new Set(recent.map((r) => r.toLowerCase()));
    return suggestions.filter((s) => !seen.has(s.toLowerCase())).slice(0, 8);
  }, [recent, suggestions]);

  if (!open) return null;

  return (
    <dialog
      ref={ref}
      className="mobileSearchDialog"
      aria-label={label}
      onKeyDown={keepDialogFocus}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="mobileSearchPage">
        <header className="mobileSearchTopBar">
          <button
            type="button"
            className="mobileSearchBackBtn"
            aria-label="Kembali"
            onClick={() => {
              recordQuery(value);
              onClose();
            }}
          >
            <ArrowLeft size={20} strokeWidth={2.1} aria-hidden="true" />
          </button>
          <form
            className="mobileSearchFormPill"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              recordQuery(value);
              onClose();
            }}
          >
            <input
              ref={inputRef}
              type="search"
              enterKeyHint="search"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              aria-label={label}
              placeholder={placeholder}
              value={value}
              onChange={(e) => onChange(e.target.value)}
            />
            {value ? (
              <button
                type="button"
                className="mobileSearchInnerClear"
                aria-label="Bersihkan kata kunci"
                onClick={() => {
                  onChange('');
                  inputRef.current?.focus();
                }}
              >
                <X size={16} strokeWidth={2.2} aria-hidden="true" />
              </button>
            ) : null}
            <button
              type="submit"
              className="mobileSearchSubmitBtn"
              aria-label="Terapkan pencarian"
            >
              <Search size={18} strokeWidth={2.1} aria-hidden="true" />
            </button>
          </form>
        </header>
        <div className="mobileSearchBody">
          {recent.length > 0 && (
            <section className="mobileSearchChipGroup" aria-label="Pencarian terakhir">
              <h3>Pernah dicari</h3>
              <div className="mobileSearchChipWrap">
                {recent.map((term) => (
                  <button
                    key={term}
                    type="button"
                    className={`mobileSearchSuggestionPill${value === term ? ' isSelected' : ''}`}
                    onClick={() => {
                      onChange(term);
                      onClose();
                    }}
                  >
                    {term}
                  </button>
                ))}
              </div>
            </section>
          )}
          {uniqueSuggestions.length > 0 && (
            <section className="mobileSearchChipGroup" aria-label="Saran pencarian cepat">
              <h3>Pencarian cepat</h3>
              <div className="mobileSearchChipWrap">
                {uniqueSuggestions.map((term) => (
                  <button
                    key={term}
                    type="button"
                    className={`mobileSearchSuggestionPill${value === term ? ' isSelected' : ''}`}
                    onClick={() => {
                      onChange(term);
                      recordQuery(term);
                      onClose();
                    }}
                  >
                    {term}
                  </button>
                ))}
              </div>
            </section>
          )}
          {error && (
            <p className="mobileSearchError" role="alert">
              {error}
            </p>
          )}
          {!error && loading && (
            <p className="mobileSearchStatus" role="status">
              Memuat data…
            </p>
          )}
          {resultSummary && <p className="mobileSearchCount">{resultSummary}</p>}
          {!loading && !error && emptyText ? (
            <p className="mobileSearchEmpty">{emptyText}</p>
          ) : (
            children
          )}
        </div>
      </div>
    </dialog>
  );
}
