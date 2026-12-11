'use client';
import {
  forwardRef,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react';
import styles from './date-range-picker.module.css';
import { Button } from '@/components/design-system/button';

export type DateRangeValue = { from: string; to: string };
type DateRangePreset = {
  label: string;
  selected: boolean;
  onSelect: () => void;
};

const weekdayLabels = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const monthNames = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];
const shortMonths = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

function parseIso(iso: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const parts = iso.split('-').map(Number);
  const y = parts[0];
  const m = parts[1];
  const d = parts[2];
  if (y === undefined || m === undefined || d === undefined) return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  )
    return null;
  return dt;
}

function toIso(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatSingleDate(
  iso?: string,
  emptyLabel = 'Pilih tanggal',
): string {
  const parsed = iso ? parseIso(iso) : null;
  if (!parsed) return emptyLabel;
  return `${parsed.getUTCDate()} ${shortMonths[parsed.getUTCMonth()]} ${parsed.getUTCFullYear()}`;
}

export function formatRangeChip(from?: string, to?: string): string {
  const a = from ? parseIso(from) : null;
  const b = to ? parseIso(to) : null;
  if (!a && !b) return 'Pilih tanggal';
  const f = a ?? b!;
  const t = b ?? a!;
  const sameYear = f.getUTCFullYear() === t.getUTCFullYear();
  const fText = `${f.getUTCDate()} ${shortMonths[f.getUTCMonth()]}${sameYear ? '' : ` ${f.getUTCFullYear()}`}`;
  const tText = `${t.getUTCDate()} ${shortMonths[t.getUTCMonth()]} ${t.getUTCFullYear()}`;
  if (toIso(f) === toIso(t)) return tText;
  return `${fText} – ${tText}`;
}

function monthMatrix(year: number, monthIndex: number) {
  const firstDay = new Date(Date.UTC(year, monthIndex, 1));
  const startOffset = (firstDay.getUTCDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const cells: ({ iso: string; day: number } | null)[] = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) {
    const iso = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    cells.push({ iso, day });
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function daySpanInclusive(from: string, to: string): number {
  const start = Date.parse(`${from}T00:00:00Z`);
  const end = Date.parse(`${to}T00:00:00Z`);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return 0;
  return Math.round(Math.abs(end - start) / 86_400_000) + 1;
}

const DatePillButton = forwardRef<
  HTMLButtonElement,
  {
    id?: string;
    text: string;
    isPlaceholder?: boolean;
    isOpen?: boolean;
    fullWidth?: boolean;
    disabled?: boolean;
    ariaLabel?: string;
    ariaLabelledBy?: string;
    ariaDescribedBy?: string;
    ariaInvalid?: boolean;
    ariaControls?: string;
    onClick: () => void;
  }
>(function DatePillButton(
  {
    id,
    text,
    isPlaceholder = false,
    isOpen = false,
    fullWidth = false,
    disabled = false,
    ariaLabel,
    ariaLabelledBy,
    ariaDescribedBy,
    ariaInvalid,
    ariaControls,
    onClick,
  },
  ref,
) {
  return (
    <button
      ref={ref}
      id={id}
      type="button"
      disabled={disabled}
      className={[
        styles.triggerPill,
        isOpen ? styles.triggerOpen : '',
        fullWidth ? styles.triggerFullWidth : '',
        isPlaceholder ? styles.triggerPlaceholder : '',
      ]
        .filter(Boolean)
        .join(' ')}
      aria-haspopup="dialog"
      aria-expanded={isOpen}
      aria-controls={ariaControls}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-describedby={ariaDescribedBy}
      aria-invalid={ariaInvalid}
      onClick={onClick}
    >
      <span className={styles.triggerText}>{text}</span>
      <span className={styles.triggerIconCircle} aria-hidden="true">
        <CalendarDays size={16} strokeWidth={1.85} />
      </span>
    </button>
  );
});

function useAdaptiveCalendarLayer({
  open,
  setOpen,
  anchorRef,
  secondaryAnchorRef,
  align = 'start',
}: {
  open: boolean;
  setOpen: (next: boolean) => void;
  anchorRef: RefObject<HTMLElement | null>;
  secondaryAnchorRef?: RefObject<HTMLElement | null>;
  align?: 'start' | 'end';
}) {
  const [isMobile, setIsMobile] = useState(false);
  const [position, setPosition] = useState<CSSProperties>({ left: 8, top: 8 });
  const popoverRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useLayoutEffect(() => {
    if (!open || isMobile) return;
    const popoverEl = popoverRef.current;
    const place = () => {
      const box = anchorRef.current?.getBoundingClientRect();
      if (!box) return;
      const vpHeight = window.visualViewport?.height ?? innerHeight;
      const vpWidth = window.visualViewport?.width ?? innerWidth;
      if (box.bottom < 0 || box.top > vpHeight) {
        setOpen(false);
        return;
      }
      const panelWidth = Math.min(336, vpWidth - 16);
      const preferredLeft =
        align === 'end' ? box.right - panelWidth : box.left;
      const left = Math.max(8, Math.min(preferredLeft, vpWidth - panelWidth - 8));
      const below = vpHeight - box.bottom - 12;
      const above = box.top - 12;
      const upward = below < 340 && above > below;
      setPosition({
        left,
        top: upward ? undefined : box.bottom + 8,
        bottom: upward ? vpHeight - box.top + 8 : undefined,
        width: panelWidth,
      });
    };

    place();
    const opener = anchorRef.current;
    if (popoverEl && typeof popoverEl.showPopover === 'function') {
      try {
        if (!popoverEl.matches?.(':popover-open')) popoverEl.showPopover();
      } catch {}
    }

    const getFocusable = () =>
      Array.from(
        popoverRef.current?.querySelectorAll<HTMLElement>(
          'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      ).filter((el) => el.offsetParent !== null || el.getClientRects().length > 0);

    const rafId = requestAnimationFrame(() => {
      const containerEl = popoverRef.current;
      if (!containerEl || containerEl.contains(document.activeElement)) return;
      const initialTarget =
        containerEl.querySelector<HTMLElement>('button[aria-pressed="true"]:not(:disabled)') ??
        containerEl.querySelector<HTMLElement>('button[data-calendar-focus]:not(:disabled)') ??
        containerEl.querySelector<HTMLElement>('button[data-date]:not(:disabled)') ??
        getFocusable()[0];
      initialTarget?.focus({ preventScroll: true });
    });

    const outside = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        popoverRef.current?.contains(target) ||
        anchorRef.current?.contains(target) ||
        secondaryAnchorRef?.current?.contains(target)
      )
        return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        opener?.focus({ preventScroll: true });
        return;
      }
      if (e.key === 'Tab' && popoverRef.current?.contains(document.activeElement)) {
        const focusables = getFocusable();
        if (!focusables.length) {
          e.preventDefault();
          return;
        }
        const first = focusables[0]!;
        const last = focusables[focusables.length - 1]!;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus({ preventScroll: true });
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus({ preventScroll: true });
        }
      }
    };
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    window.visualViewport?.addEventListener('resize', place);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', onKey, true);
    return () => {
      cancelAnimationFrame(rafId);
      const focusInsidePopover = popoverRef.current?.contains(
        document.activeElement,
      );
      try {
        if (popoverEl && typeof popoverEl.hidePopover === 'function') {
          if (popoverEl.matches?.(':popover-open')) popoverEl.hidePopover();
        }
      } catch {}
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      window.visualViewport?.removeEventListener('resize', place);
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', onKey, true);
      if (focusInsidePopover && opener?.isConnected) {
        opener.focus({ preventScroll: true });
      }
    };
  }, [open, isMobile, align, anchorRef, secondaryAnchorRef, setOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !isMobile || !dialog) return;
    const opener = anchorRef.current;
    if (!dialog.open) dialog.showModal();
    const initialDay = dialog.querySelector<HTMLButtonElement>(
      'button[data-calendar-focus]:not(:disabled)',
    ) ?? dialog.querySelector<HTMLButtonElement>('button[data-date]:not(:disabled)');
    initialDay?.focus({ preventScroll: true });
    return () => {
      if (dialog.open) dialog.close();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [open, isMobile, anchorRef]);

  const supportsPopover =
    typeof HTMLElement !== 'undefined' &&
    Object.hasOwn(HTMLElement.prototype, 'popover');

  return { isMobile, position, popoverRef, dialogRef, supportsPopover };
}

function AdaptiveCalendarOverlay({
  open,
  title,
  closeLabel,
  onClose,
  isMobile,
  position,
  popoverRef,
  dialogRef,
  supportsPopover,
  desktopAriaLabel,
  children,
  mobileChildren,
}: {
  open: boolean;
  title: string;
  closeLabel: string;
  onClose: () => void;
  isMobile: boolean;
  position: CSSProperties;
  popoverRef: RefObject<HTMLDivElement | null>;
  dialogRef: RefObject<HTMLDialogElement | null>;
  supportsPopover: boolean;
  desktopAriaLabel: string;
  children: ReactNode;
  mobileChildren: ReactNode;
}) {
  const headingId = useId();
  const mobileSheetNode =
    isMobile && open ? (
      <dialog
        ref={dialogRef}
        className="modalDialog vdCalendarSheetDialog"
        data-mobile-mode="sheet"
        aria-labelledby={headingId}
        onClick={(e) => {
          e.stopPropagation();
          if (e.target === e.currentTarget) onClose();
        }}
        onCancel={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onClose();
        }}
      >
        <div className="modalHeader">
          <div className="modalSheetHandle" aria-hidden="true" />
          <div className="modalHeaderRow">
            <h2 id={headingId}>{title}</h2>
            <button
              type="button"
              className="iconButton"
              aria-label={closeLabel}
              onClick={onClose}
            >
              <X size={18} strokeWidth={1.85} aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className="modalBody">{mobileChildren}</div>
      </dialog>
    ) : null;

  return (
    <>
      {open && !isMobile && (
        <div
          ref={popoverRef}
          popover={supportsPopover ? 'manual' : undefined}
          className={styles.popover}
          style={position}
          role="dialog"
          aria-label={desktopAriaLabel}
        >
          {children}
        </div>
      )}
      {mobileSheetNode && typeof document !== 'undefined'
        ? createPortal(mobileSheetNode, document.body)
        : mobileSheetNode}
    </>
  );
}

/** Interactive calendar supporting single-date selection and date-range selection. */
export function DateRangeCalendarPanel({
  from = '',
  to = '',
  minDate,
  maxDate,
  maxSpanDays = 90,
  mode = 'range',
  initialFocus = 'from',
  clearLabel,
  onApply,
  onCancel,
  allowClear = false,
  onClear,
  className = '',
}: {
  from?: string;
  to?: string;
  minDate?: string;
  maxDate?: string;
  maxSpanDays?: number;
  mode?: 'range' | 'single';
  initialFocus?: 'from' | 'to';
  clearLabel?: string;
  onApply: (range: DateRangeValue) => void;
  onCancel?: () => void;
  allowClear?: boolean;
  onClear?: () => void;
  className?: string;
}) {
  const focusIso =
    initialFocus === 'from' ? from || to : to || from;
  const initialDate =
    parseIso(focusIso) ?? parseIso(maxDate ?? '') ?? parseIso(minDate ?? '') ?? new Date();
  const [cursorYear, setCursorYear] = useState(initialDate.getUTCFullYear());
  const [cursorMonth, setCursorMonth] = useState(initialDate.getUTCMonth());
  const [draftStart, setDraftStart] = useState<string>(from || to || '');
  const [draftEnd, setDraftEnd] = useState<string>(to || from || '');
  const [pickingEnd, setPickingEnd] = useState(
    () => mode === 'range' && initialFocus === 'to' && Boolean(from),
  );
  const [error, setError] = useState('');

  useEffect(() => {
    setDraftStart(from || to || '');
    setDraftEnd(to || from || '');
    setPickingEnd(mode === 'range' && initialFocus === 'to' && Boolean(from));
    setError('');
    const targetDate = parseIso(initialFocus === 'from' ? from || to : to || from);
    if (targetDate) {
      setCursorYear(targetDate.getUTCFullYear());
      setCursorMonth(targetDate.getUTCMonth());
    }
  }, [from, to, mode, initialFocus]);

  const cells = useMemo(
    () => monthMatrix(cursorYear, cursorMonth),
    [cursorYear, cursorMonth],
  );
  const todayIso = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }, []);

  const todayDisabled = Boolean(
    (minDate && todayIso < minDate) || (maxDate && todayIso > maxDate),
  );

  const shiftMonth = (delta: number) => {
    const next = new Date(Date.UTC(cursorYear, cursorMonth + delta, 1));
    setCursorYear(next.getUTCFullYear());
    setCursorMonth(next.getUTCMonth());
  };

  const orderedRange: DateRangeValue | null = useMemo(() => {
    if (!draftStart) return null;
    if (mode === 'single' || !draftEnd || pickingEnd)
      return { from: draftStart, to: draftStart };
    return draftStart <= draftEnd
      ? { from: draftStart, to: draftEnd }
      : { from: draftEnd, to: draftStart };
  }, [draftStart, draftEnd, pickingEnd, mode]);

  const handleDayClick = (iso: string) => {
    if ((minDate && iso < minDate) || (maxDate && iso > maxDate)) return;
    setError('');
    if (mode === 'single') {
      setDraftStart(iso);
      setDraftEnd(iso);
      setPickingEnd(false);
      onApply({ from: iso, to: iso });
      return;
    }
    if (!pickingEnd) {
      setDraftStart(iso);
      setDraftEnd(iso);
      setPickingEnd(true);
      return;
    }
    const nextFrom = iso < draftStart ? iso : draftStart;
    const nextTo = iso < draftStart ? draftStart : iso;
    const span = daySpanInclusive(nextFrom, nextTo);
    if (maxSpanDays && span > maxSpanDays) {
      setError(`Rentang maksimal ${maxSpanDays} hari.`);
      return;
    }
    setDraftStart(nextFrom);
    setDraftEnd(nextTo);
    setPickingEnd(false);
  };

  const applySelection = () => {
    if (!orderedRange) {
      setError('Pilih tanggal terlebih dahulu.');
      return;
    }
    const span = daySpanInclusive(orderedRange.from, orderedRange.to);
    if (maxSpanDays && span > maxSpanDays) {
      setError(`Rentang maksimal ${maxSpanDays} hari.`);
      return;
    }
    setError('');
    onApply(orderedRange);
  };

  const spanCount = orderedRange
    ? daySpanInclusive(orderedRange.from, orderedRange.to)
    : 0;

  return (
    <div
      className={`${styles.calendarCard} ${className}`}
      role="group"
      aria-label={mode === 'single' ? 'Kalender tanggal' : 'Kalender rentang tanggal'}
    >
      <div className={styles.calHeader}>
        <button
          type="button"
          className={styles.navBtn}
          aria-label="Bulan sebelumnya"
          onClick={() => shiftMonth(-1)}
        >
          <ChevronLeft size={16} strokeWidth={2} aria-hidden="true" />
        </button>
        <strong className={styles.monthTitle}>
          {monthNames[cursorMonth]} {cursorYear}
        </strong>
        <button
          type="button"
          className={styles.navBtn}
          aria-label="Bulan berikutnya"
          onClick={() => shiftMonth(1)}
        >
          <ChevronRight size={16} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>

      <div className={styles.weekdays} aria-hidden="true">
        {weekdayLabels.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>

      <div
        className={styles.daysGrid}
        role="group"
        aria-label="Tanggal"
        onKeyDown={(event) => {
          const target = event.target;
          if (!(target instanceof HTMLButtonElement) || !target.dataset.date) return;
          const current = parseIso(target.dataset.date);
          if (!current) return;
          const weekday = (current.getUTCDay() + 6) % 7;
          const offsets: Record<string, number> = {
            ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7,
            Home: -weekday, End: 6 - weekday,
          };
          const offset = offsets[event.key];
          if (offset === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
          event.preventDefault();
          current.setUTCDate(current.getUTCDate() + offset);
          event.currentTarget.querySelector<HTMLButtonElement>(
            `button[data-date="${toIso(current)}"]:not(:disabled)`,
          )?.focus();
        }}
      >
        {cells.map((cell, index) => {
          if (!cell)
            return <span key={`empty-${index}`} className={styles.emptyCell} />;
          const disabled = Boolean(
            (minDate && cell.iso < minDate) || (maxDate && cell.iso > maxDate),
          );
          const isStart = orderedRange?.from === cell.iso;
          const isEnd = orderedRange?.to === cell.iso;
          const isInRange = Boolean(
            mode === 'range' &&
              orderedRange &&
              cell.iso > orderedRange.from &&
              cell.iso < orderedRange.to,
          );
          const isToday = cell.iso === todayIso;
          return (
            <button
              key={cell.iso}
              type="button"
              disabled={disabled}
              data-date={cell.iso}
              data-calendar-focus={cell.iso === focusIso ? '' : undefined}
              aria-label={`${cell.day} ${monthNames[cursorMonth]} ${cursorYear}`}
              aria-pressed={isStart || isEnd || isInRange}
              className={[
                styles.dayBtn,
                isStart || isEnd ? styles.edgeDay : '',
                mode === 'range' && isStart && !isEnd ? styles.rangeStart : '',
                mode === 'range' && isEnd && !isStart ? styles.rangeEnd : '',
                isInRange ? styles.inRange : '',
                isToday ? styles.today : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => handleDayClick(cell.iso)}
            >
              <span>{cell.day}</span>
            </button>
          );
        })}
      </div>

      {mode === 'range' && (
        <div className={styles.calSummary}>
          <span className={styles.selectionPreview}>
            {orderedRange
              ? spanCount === 1
                ? `${formatRangeChip(orderedRange.from, orderedRange.to)} · 1 hari`
                : `${formatRangeChip(orderedRange.from, orderedRange.to)} · ${spanCount} hari`
              : 'Pilih 1 tanggal atau rentang'}
          </span>
          {pickingEnd && (
            <small className={styles.calHint}>
              Pilih tanggal akhir, atau Terapkan untuk 1 hari.
            </small>
          )}
          {error && (
            <small className={styles.calError} role="alert">
              {error}
            </small>
          )}
        </div>
      )}

      <div className={styles.calFooter}>
        {allowClear && onClear && (
          <button
            type="button"
            className="ghostAction"
            onClick={onClear}
          >
            {clearLabel ?? (mode === 'single' ? 'Hapus' : 'Semua')}
          </button>
        )}
        {mode === 'single' && !todayDisabled && (
          <button
            type="button"
            className="ghostAction"
            onClick={() => onApply({ from: todayIso, to: todayIso })}
          >
            Hari ini
          </button>
        )}
        {onCancel && (
          <button type="button" className="ghostAction" onClick={onCancel}>
            Tutup
          </button>
        )}
        {mode === 'range' && (
          <Button
            type="button"
            variant="primary"
            className={styles.applyBtn}
            onClick={applySelection}
          >
            Terapkan
          </Button>
        )}
      </div>
    </div>
  );
}

/** Dual-pill adaptive range picker (`from – to`) opening popover (desktop/tablet) or mobile sheet. */
export function DateRangePicker({
  from,
  to,
  maxDate,
  maxSpanDays = 90,
  label,
  allowClear = false,
  initialOpen = false,
  onClear,
  onApply,
  align = 'start',
  singleTrigger = false,
  presets = [],
}: {
  from?: string;
  to?: string;
  maxDate?: string;
  maxSpanDays?: number;
  label?: string;
  allowClear?: boolean;
  initialOpen?: boolean;
  onClear?: () => void;
  onApply: (range: DateRangeValue) => void;
  align?: 'start' | 'end';
  singleTrigger?: boolean;
  presets?: DateRangePreset[];
}) {
  const [open, setOpen] = useState(initialOpen);
  const [activeEndpoint, setActiveEndpoint] = useState<'from' | 'to'>('from');
  const startRef = useRef<HTMLButtonElement>(null);
  const endRef = useRef<HTMLButtonElement>(null);
  const anchorRef = activeEndpoint === 'to' ? endRef : startRef;
  const secondaryAnchorRef = activeEndpoint === 'to' ? startRef : endRef;

  const overlay = useAdaptiveCalendarLayer({
    open,
    setOpen,
    anchorRef,
    secondaryAnchorRef,
    align,
  });

  const startText = formatSingleDate(from, 'Tanggal mulai');
  const endText = formatSingleDate(to, 'Tanggal akhir');
  const chipText =
    from || to ? formatRangeChip(from, to) : (label ?? 'Pilih tanggal');

  const toggleEndpoint = (endpoint: 'from' | 'to') => {
    if (open && activeEndpoint === endpoint) {
      setOpen(false);
      return;
    }
    setActiveEndpoint(endpoint);
    setOpen(true);
  };

  const renderCalendar = (sheet: boolean) => (
    <DateRangeCalendarPanel
      from={from}
      to={to}
      maxDate={maxDate}
      maxSpanDays={maxSpanDays}
      initialFocus={activeEndpoint}
      allowClear={allowClear}
      className={sheet ? styles.sheetCalendar : ''}
      onClear={() => {
        onClear?.();
        setOpen(false);
      }}
      onCancel={sheet ? undefined : () => setOpen(false)}
      onApply={(range) => {
        onApply(range);
        setOpen(false);
        if (singleTrigger) startRef.current?.focus();
      }}
    />
  );

  const renderPanel = (sheet: boolean) =>
    presets.length ? (
      <div
        className={sheet ? styles.periodSheet : styles.periodPopover}
        style={
          sheet
            ? undefined
            : {
                maxHeight: `calc(100dvh - ${Number(overlay.position.top ?? overlay.position.bottom ?? 8) + 8}px)`,
              }
        }
      >
        <div
          className={styles.pickerPresets}
          role="group"
          aria-label="Pilihan periode cepat"
        >
          {presets.map((preset) => (
            <button
              key={preset.label}
              type="button"
              aria-pressed={preset.selected}
              onClick={() => {
                preset.onSelect();
                setOpen(false);
                startRef.current?.focus();
              }}
            >
              {preset.label}
            </button>
          ))}
        </div>
        {renderCalendar(sheet)}
      </div>
    ) : (
      renderCalendar(sheet)
    );

  return (
    <div className={styles.pickerRoot}>
      {singleTrigger ? (
        <DatePillButton
          ref={startRef}
          text={chipText}
          isPlaceholder={!from && !to}
          isOpen={open}
          ariaLabel={`${label ?? 'Rentang tanggal'}: ${chipText}`}
          onClick={() => toggleEndpoint('from')}
        />
      ) : (
        <div
          className={styles.rangeGroup}
          role="group"
          aria-label={label ?? 'Rentang tanggal'}
        >
          <DatePillButton
            ref={startRef}
            text={startText}
            isPlaceholder={!from}
            isOpen={open && activeEndpoint === 'from'}
            ariaLabel={`${label ? `${label}: ${chipText}` : `Rentang tanggal: ${chipText}`}, tanggal mulai ${startText}`}
            onClick={() => toggleEndpoint('from')}
          />
          <span className={styles.rangeDash} aria-hidden="true">
            –
          </span>
          <DatePillButton
            ref={endRef}
            text={endText}
            isPlaceholder={!to}
            isOpen={open && activeEndpoint === 'to'}
            ariaLabel={`Tanggal akhir: ${endText}`}
            onClick={() => toggleEndpoint('to')}
          />
        </div>
      )}

      <AdaptiveCalendarOverlay
        open={open}
        title={label ?? 'Pilih tanggal'}
        closeLabel="Tutup kalender"
        onClose={() => setOpen(false)}
        desktopAriaLabel="Kalender rentang tanggal"
        mobileChildren={renderPanel(true)}
        {...overlay}
      >
        {renderPanel(false)}
      </AdaptiveCalendarOverlay>
    </div>
  );
}

/** Single-date pill picker compatible with HTML `<form>` (`FormData`, `reset`, and native validation). */
export function DatePickerField({
  id,
  name,
  value,
  defaultValue = '',
  min,
  max,
  required = false,
  disabled = false,
  allowClear = false,
  placeholder = 'Pilih tanggal',
  label,
  fullWidth = false,
  align = 'start',
  onChange,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
}: {
  id?: string;
  name?: string;
  value?: string;
  defaultValue?: string;
  min?: string;
  max?: string;
  required?: boolean;
  disabled?: boolean;
  allowClear?: boolean;
  placeholder?: string;
  label?: string;
  fullWidth?: boolean;
  align?: 'start' | 'end';
  onChange?: (iso: string) => void;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
}) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const [local, setLocal] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const selected = value === undefined ? local : value;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const nativeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const form = nativeRef.current?.form;
    const onReset = () =>
      queueMicrotask(() => {
        if (value === undefined) setLocal(defaultValue);
      });
    form?.addEventListener('reset', onReset);
    return () => form?.removeEventListener('reset', onReset);
  }, [defaultValue, value]);

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  const overlay = useAdaptiveCalendarLayer({
    open,
    setOpen,
    anchorRef: triggerRef,
    align,
  });

  const commitValue = (nextIso: string) => {
    if (value === undefined) setLocal(nextIso);
    const input = nativeRef.current;
    if (input) {
      input.value = nextIso;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
    onChange?.(nextIso);
    setOpen(false);
  };

  const displayText = selected
    ? formatSingleDate(selected, placeholder)
    : placeholder;

  const renderPanel = (sheet: boolean) => (
    <DateRangeCalendarPanel
      from={selected}
      to={selected}
      minDate={min}
      maxDate={max}
      mode="single"
      initialFocus="from"
      allowClear={allowClear || !required}
      clearLabel="Hapus"
      className={sheet ? styles.sheetCalendar : ''}
      onClear={() => commitValue('')}
      onCancel={sheet ? undefined : () => setOpen(false)}
      onApply={({ from: chosen }) => commitValue(chosen)}
    />
  );

  return (
    <div
      className={`${styles.pickerRoot}${fullWidth ? ` ${styles.fullWidthRoot}` : ''}`}
    >
      <DatePillButton
        ref={triggerRef}
        id={controlId}
        text={displayText}
        isPlaceholder={!selected}
        isOpen={open}
        fullWidth={fullWidth}
        disabled={disabled}
        ariaLabel={
          ariaLabelledBy
            ? undefined
            : `${label ?? 'Tanggal'}: ${displayText}`
        }
        ariaLabelledBy={ariaLabelledBy}
        ariaDescribedBy={ariaDescribedBy}
        ariaInvalid={ariaInvalid}
        onClick={() => setOpen((v) => !v)}
      />
      <input
        ref={nativeRef}
        type="date"
        name={name}
        value={selected}
        min={min}
        max={max}
        required={required}
        disabled={disabled}
        tabIndex={-1}
        aria-hidden="true"
        className={styles.nativeInput}
        onFocus={() => triggerRef.current?.focus()}
        onChange={() => {}}
      />
      <AdaptiveCalendarOverlay
        open={open}
        title={label ?? 'Pilih tanggal'}
        closeLabel="Tutup kalender"
        onClose={() => setOpen(false)}
        desktopAriaLabel={label ? `Kalender ${label}` : 'Kalender tanggal'}
        mobileChildren={renderPanel(true)}
        {...overlay}
      >
        {renderPanel(false)}
      </AdaptiveCalendarOverlay>
    </div>
  );
}
