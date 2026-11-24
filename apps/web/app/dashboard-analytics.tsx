'use client';
import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { posmivoBrand } from '@pos/contracts';
import { MobileServiceIcon } from './mobile-home-icons';
import { useOptionalI18n } from '../lib/v8/i18n';
import { Row, categoryTagBucket, rupiah } from './lib';
import styles from './dashboard.module.css';
import { SummaryCard } from './summary-card';
import { Illustration } from './ui-illustration';
import { DashboardChart } from './dashboard-chart';
import { ProductImage } from './product-image';
import { DateRangePicker } from './date-range-picker';
import {
  MobileTopAppBar,
  MobileTopAppBarAction,
  MobileTopBarPortal,
  useIsPhoneViewport,
} from './mobile-primitives';

const metrics = [
  { key: 'revenue', label: 'Penjualan lunas' },
  {
    key: 'orders',
    label: 'Tagihan lunas',
  },
  {
    key: 'average',
    label: 'Rata-rata tagihan',
  },
  {
    key: 'profit',
    label: 'Laba kotor',
  },
] as const;
const sum = (rows: Row[], key: string) =>
  rows.reduce((total, row) => total + Number(row[key] || 0), 0);
const amount = (rows: Row[], key: string) =>
  key === 'average'
    ? sum(rows, 'orders')
      ? sum(rows, 'revenue') / sum(rows, 'orders')
      : 0
    : sum(rows, key);
const number = (value: number) =>
  value.toLocaleString('id-ID', { maximumFractionDigits: 0 });
const fullValue = (key: string, value: number) =>
  key === 'orders' ? number(value) : rupiah(value);
const shortDate = (day?: string, withYear = false) =>
  day
    ? new Date(`${day}T12:00:00Z`).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        ...(withYear ? { year: 'numeric' as const } : {}),
      })
    : '';
const formatRange = (rows: Row[], withYear = false) => {
  const start = rows[0]?.day;
  const end = rows.at(-1)?.day;
  if (!start) return '';
  if (start !== end && end && start.slice(0, 7) === end.slice(0, 7)) {
    return `${Number(start.slice(8, 10))}–${shortDate(end, withYear)}`;
  }
  return start === end
    ? shortDate(start, withYear)
    : `${shortDate(start, withYear)} – ${shortDate(end, withYear)}`;
};

const greetingForTimezone = (timezone: string) => {
  try {
    const hour = Number(
      new Intl.DateTimeFormat('en-GB', {
        hour: 'numeric',
        hour12: false,
        timeZone: timezone,
      }).format(new Date()),
    );
    if (hour >= 4 && hour < 11) return 'Selamat pagi,';
    if (hour >= 11 && hour < 15) return 'Selamat siang,';
    if (hour >= 15 && hour < 18) return 'Selamat sore,';
    return 'Selamat malam,';
  } catch {
    return 'Selamat beraktivitas,';
  }
};

export function DashboardAnalytics({
  trend = [],
  products = [],
  days,
  onPeriodChange,
  customRange,
  onCustomRangeChange = () => undefined,
  operations,
  orders,
  action,
  updatedAt: _updatedAt,
  timezone = 'Asia/Jakarta',
  outletName,
  userName,
  online = true,
  offlineQueue = 0,
  multiOutlet = false,
  openShiftsCount,
  lowStockCount,
  onOpenCashier,
  onOpenShifts,
  onOpenOutletPicker,
  onOpenConnectionInfo,
  onOpenShiftAction,
  walletActions,
  quickActions = [],
  onExportCsv,
  onNavigateTab,
  onOpenAllMenus,
  notificationTrigger,
}: {
  trend?: Row[];
  products?: Row[];
  days: number;
  onPeriodChange: (days: number) => void;
  customRange?: { from: string; to: string } | null;
  onCustomRangeChange?: (from: string, to: string) => void;
  operations?: ReactNode;
  orders?: ReactNode;
  action?: ReactNode;
  updatedAt?: string;
  timezone?: string;
  outletName?: string;
  userName?: string;
  online?: boolean;
  offlineQueue?: number;
  multiOutlet?: boolean;
  openShiftsCount?: number;
  lowStockCount?: number;
  onOpenCashier?: () => void;
  onOpenShifts?: () => void;
  onOpenOutletPicker?: () => void;
  onOpenConnectionInfo?: () => void;
  onOpenShiftAction?: () => void;
  walletActions?: { id: string; label: string }[];
  quickActions?: { id: string; label: string }[];
  onExportCsv?: () => void;
  onNavigateTab?: (tab: string) => void;
  onOpenAllMenus?: () => void;
  notificationTrigger?: ReactNode;
}) {
  const isPhone = useIsPhoneViewport();
  const [metric, setMetric] = useState('revenue');
  const [metricMenuOpen, setMetricMenuOpen] = useState(false);
  const [hideBalance, setHideBalance] = useState(false);
  const i18n = useOptionalI18n();
  const tx = (key: string, fallback: string) => (i18n ? i18n.t(key) : fallback);
  const metricMenuRef = useRef<HTMLDivElement>(null);
  const metricTriggerRef = useRef<HTMLButtonElement>(null);
  const metricOptionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const metricListboxId = useId();
  useEffect(() => {
    if (!metricMenuOpen) return;
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (metricMenuOpen && !metricMenuRef.current?.contains(target)) {
        setMetricMenuOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMetricMenuOpen(false);
        metricTriggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [metricMenuOpen]);
  const current = trend.slice(-days),
    previous = trend.slice(0, days);
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  const recentRangeForDays = (count: number) => {
    const end = new Date(`${today}T12:00:00Z`);
    const start = new Date(end);
    start.setUTCDate(start.getUTCDate() - Math.max(0, count - 1));
    return {
      from: start.toISOString().slice(0, 10),
      to: end.toISOString().slice(0, 10),
    };
  };
  const presetOptions = [
    [1, 'Hari ini'],
    [7, '7 hari'],
    [30, '30 hari'],
  ] as const;
  const activeFallbackRange = recentRangeForDays(days);
  const activeRangeFrom =
    customRange?.from ||
    (current[0]?.day ? String(current[0].day) : activeFallbackRange.from);
  const activeRangeTo =
    customRange?.to ||
    (current.at(-1)?.day
      ? String(current.at(-1)!.day)
      : activeFallbackRange.to);
  const showYear = [
    current[0]?.day,
    current.at(-1)?.day,
    previous[0]?.day,
  ].some((day) => day && day.slice(0, 4) !== today.slice(0, 4));
  const metricNow = amount(current, metric);
  const metricPrior = amount(previous, metric);
  const metricChange = metricNow - metricPrior;
  const metricPercent =
    metricPrior > 0 ? (metricChange / metricPrior) * 100 : null;
  const totalRevenue = amount(current, 'revenue');
  const totalOrders = amount(current, 'orders');
  const totalProfit = amount(current, 'profit');
  const grossMarginRatio =
    totalRevenue > 0
      ? Math.max(0, Math.min(100, (totalProfit / totalRevenue) * 100))
      : 0;
  const metricOptions = [
    ['revenue', 'Penjualan'],
    ['orders', 'Tagihan'],
    ['profit', 'Laba'],
  ] as const;
  const activeMetricLabel =
    metricOptions.find(([k]) => k === metric)?.[1] ?? 'Penjualan';
  const hasEditorialContext = Boolean(outletName || userName || onOpenCashier);
  const walletQuickActions = (
    walletActions && walletActions.length > 0
      ? walletActions
      : quickActions.filter((qa) =>
          ['cashier', 'orders', 'shifts', 'inventory'].includes(qa.id),
        )
  ).slice(0, 4);
  const mobilePeriodOptions = [
    [1, 'Hari ini', 'Hari ini'],
    [7, '7 hr', '7 hari terakhir'],
    [30, '30 hr', '30 hari terakhir'],
  ] as const;
  return (
    <div className={styles.analytics}>
      {hasEditorialContext && isPhone && (
        <>
          <MobileTopBarPortal active>
            <MobileTopAppBar
              variant="home"
              sticky={false}
              leading={
                <div className="mtaAppBrand" aria-label={posmivoBrand.name}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/posmivo-symbol-color.svg?v=zenith3"
                    alt=""
                    width={26}
                    height={26}
                    aria-hidden="true"
                  />
                  <span>{posmivoBrand.name}</span>
                </div>
              }
              trailing={
                <>
                  {onOpenConnectionInfo && (
                    <MobileTopAppBarAction
                      icon={
                        online ? (
                          <Wifi size={18} strokeWidth={2.1} aria-hidden="true" />
                        ) : (
                          <WifiOff size={18} strokeWidth={2.1} aria-hidden="true" />
                        )
                      }
                      label={
                        online
                          ? offlineQueue > 0
                            ? `Online, ${offlineQueue} antrean offline`
                            : 'Koneksi dan info perangkat'
                          : 'Sedang offline'
                      }
                      tone="glass"
                      badgeCount={offlineQueue}
                      statusDot={online ? 'online' : 'offline'}
                      onClick={onOpenConnectionInfo}
                    />
                  )}
                  {notificationTrigger}
                </>
              }
            >
              <h1 className="srOnly">Beranda: {outletName || 'posmivo'}</h1>
            </MobileTopAppBar>
          </MobileTopBarPortal>
          <section
            className="mobileZenithHero"
            aria-label="Sorotan operasional hari ini"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/mobile-home-hero.png"
              alt=""
              width={1376}
              height={768}
              className="mobileZenithHeroArt"
              aria-hidden="true"
            />
            <div className="mobileZenithHeroScrim" aria-hidden="true" />
            <div className="mobileZenithHeroBar">
              <div className="mobileZenithHeroCopy">
                <span className="mobileZenithGreetingSub">
                  {greetingForTimezone(timezone)}
                </span>
                <h2>{userName || 'Tim Kedai'}</h2>
                <p className="mobileZenithFriendlyNote">
                  <span
                    className={`mobileZenithFriendlyDot ${typeof openShiftsCount === 'number' && openShiftsCount > 0 ? 'isActive' : 'isIdle'}`}
                    aria-hidden="true"
                  />
                  <span>
                    {typeof openShiftsCount === 'number' && openShiftsCount > 0
                      ? `${outletName || 'Kedai'} siap melayani`
                      : `Yuk, buka shift ${outletName || 'kedai'}`}
                  </span>
                </p>
              </div>
            </div>
          </section>
          <section
            className="mobileZenithWalletCard"
            aria-label="Ringkasan omzet dan akses cepat"
          >
            <div className="mobileZenithBalanceBox">
              <div className="mobileZenithBalanceHead">
                <span className="mobileZenithBalanceLabel">Omzet</span>
                <div
                  className="mobileZenithPeriodPills"
                  role="group"
                  aria-label="Pilih periode ringkasan"
                >
                  {mobilePeriodOptions.map(([value, shortLabel, fullLabel]) => {
                    const isSelected = !customRange && days === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        className={`mobileZenithPeriodBtn ${isSelected ? 'isActive' : ''}`}
                        aria-label={fullLabel}
                        aria-pressed={isSelected}
                        onClick={() => onPeriodChange(value)}
                      >
                        {shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="mobileZenithBalanceBody">
                <div className="mobileZenithBalanceInfo">
                  <strong className="mobileZenithBalanceAmount">
                    {hideBalance ? 'Rp ••••••' : rupiah(totalRevenue)}
                  </strong>
                  <small className="mobileZenithBalanceSub">
                    {hideBalance
                      ? 'Nominal disembunyikan'
                      : `Laba ${rupiah(totalProfit)} · ${number(totalOrders)} tagihan`}
                  </small>
                </div>
                <button
                  type="button"
                  className="mobileZenithEyeBtn"
                  aria-label={
                    hideBalance ? 'Tampilkan nominal omzet' : 'Sembunyikan nominal omzet'
                  }
                  aria-pressed={hideBalance}
                  onClick={() => setHideBalance((prev) => !prev)}
                >
                  {hideBalance ? (
                    <EyeOff size={18} strokeWidth={2} aria-hidden="true" />
                  ) : (
                    <Eye size={18} strokeWidth={2} aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
            {walletQuickActions.length > 0 && (onNavigateTab || onExportCsv) && (
              <div className="mobileZenithQuickBlock">
                <span className="mobileZenithQuickHeading">Akses cepat</span>
                <div className="mobileZenithQuickRow">
                  {walletQuickActions.map((qa) => {
                    const showShiftActive =
                      qa.id === 'shifts' &&
                      typeof openShiftsCount === 'number' &&
                      openShiftsCount > 0;
                    return (
                      <button
                        key={qa.id}
                        type="button"
                        data-quick-action={qa.id}
                        className="mobileZenithQuickBtn"
                        onClick={() =>
                          qa.id === 'export_csv'
                            ? onExportCsv?.()
                            : onNavigateTab?.(qa.id)
                        }
                      >
                        <span className="mobileZenithIconWrap">
                          <MobileServiceIcon id={qa.id} size={46} variant="quick" />
                          {showShiftActive && (
                            <span
                              className="mobileZenithIconDot isOk"
                              aria-hidden="true"
                            />
                          )}
                        </span>
                        <span>{qa.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
          {quickActions.length > 0 && onNavigateTab && (
            <nav
              className="mobileZenithMenuCard"
              aria-label="Semua layanan operasional"
            >
              <div className="mobileZenithMenuGrid">
                {quickActions.map((qa) => {
                  const showStockCount =
                    qa.id === 'inventory' &&
                    typeof lowStockCount === 'number' &&
                    lowStockCount > 0;
                  return (
                    <button
                      key={qa.id}
                      type="button"
                      data-action={qa.id}
                      className="mobileZenithMenuTile"
                      onClick={() =>
                        qa.id === 'all_menus'
                          ? onOpenAllMenus?.()
                          : qa.id === 'device'
                            ? onOpenConnectionInfo?.()
                            : qa.id === 'outlet'
                              ? (onOpenOutletPicker ?? onOpenConnectionInfo)?.()
                              : onNavigateTab(qa.id)
                      }
                    >
                      <span className="mobileZenithIconWrap">
                        <MobileServiceIcon id={qa.id} size={50} variant="service" />
                        {showStockCount && (
                          <span
                            className="mobileZenithIconBadge"
                            aria-hidden="true"
                          >
                            {lowStockCount > 99 ? '99+' : lowStockCount}
                          </span>
                        )}
                      </span>
                      <span>{qa.label}</span>
                    </button>
                  );
                })}
              </div>
            </nav>
          )}
          {lowStockCount && lowStockCount > 0 ? (
            <button
              type="button"
              className="mobileZenithStatusCard"
              onClick={() => onNavigateTab?.('inventory')}
            >
              <MobileServiceIcon id="alert_stock" size={44} />
              <span className="mobileZenithStatusCopy">
                <strong>
                  {lowStockCount} {tx('shell.heroLowStockLabel', 'bahan menipis')}
                </strong>
                <span className="mobileZenithStatusPill isWarn">
                  Pantau &amp; isi ulang stok
                </span>
              </span>
              <ChevronRight
                size={18}
                strokeWidth={2.2}
                className="mobileZenithStatusChevron"
                aria-hidden="true"
              />
            </button>
          ) : (
            <div className="mobileZenithStatusCard isStatic">
              <MobileServiceIcon id="ok_stock" size={44} />
              <span className="mobileZenithStatusCopy">
                <strong>Operasional siap</strong>
                <span className="mobileZenithStatusPill isOk">
                  Semua bahan baku dalam kondisi aman
                </span>
              </span>
            </div>
          )}
          <div className="mobileHomeSectionHead">
            <h3>Performa {customRange ? 'periode' : `${days} hari`}</h3>
            {onNavigateTab && (
              <button
                type="button"
                className="mobileHomeSectionLink"
                onClick={() => onNavigateTab('reports')}
              >
                <span>Lihat laporan</span>
                <ChevronRight size={14} strokeWidth={2.3} aria-hidden="true" />
              </button>
            )}
          </div>
        </>
      )}
      {!isPhone && (
        <div className={styles.toolbar}>
          <div className={styles.periodControls}>
            <div className={styles.dateControls}>
              <DateRangePicker
                singleTrigger
                presets={presetOptions.map(([value, label]) => {
                  const presetRange = recentRangeForDays(value);
                  return {
                    label,
                    selected: customRange
                      ? customRange.from === presetRange.from &&
                        customRange.to === presetRange.to
                      : days === value,
                    onSelect: () => onPeriodChange(value),
                  };
                })}
                from={activeRangeFrom}
                to={activeRangeTo}
                maxDate={today}
                maxSpanDays={90}
                label="Rentang tanggal"
                onApply={(range) => onCustomRangeChange(range.from, range.to)}
              />
            </div>
            {current.length > 0 && previous.length > 0 && (
              <div className={styles.periodMeta} aria-live="polite">
                <span className={styles.comparisonChip}>
                  <span className={styles.comparisonBadge}>vs</span>
                  <span>{formatRange(previous, showYear)}</span>
                </span>
              </div>
            )}
          </div>
          {action && <div className={styles.toolbarActions}>{action}</div>}
        </div>
      )}

      {isPhone ? (
        <div className="mobileHomeKpiGrid" aria-label="Ringkasan performa periode">
          {metrics.map((card) => {
            const now = amount(current, card.key),
              prior = amount(previous, card.key),
              change = now - prior;
            const tone =
              prior <= 0
                ? 'isNeutral'
                : change > 0
                  ? 'isPositive'
                  : change < 0
                    ? 'isNegative'
                    : 'isNeutral';
            const compactCaption =
              prior > 0
                ? `${change > 0 ? '↑' : change < 0 ? '↓' : ''} ${Math.abs((change / prior) * 100).toLocaleString('id-ID', { maximumFractionDigits: 1 })}% vs periode lalu`
                : 'Belum ada pembanding';
            const formattedVal =
              card.key === 'orders' ? number(now) : rupiah(now);
            return (
              <article key={card.key} className="mobileHomeKpiCard">
                <span className="mobileHomeKpiLabel">{card.label}</span>
                <div className="mobileHomeKpiValueRow">
                  <strong className="mobileHomeKpiValue">{formattedVal}</strong>
                  {card.key === 'orders' && (
                    <span className="mobileHomeKpiUnit">tagihan</span>
                  )}
                </div>
                <span className={`mobileHomeKpiDelta ${tone}`}>
                  {compactCaption}
                </span>
              </article>
            );
          })}
        </div>
      ) : (
        <div className={styles.cards}>
          {metrics.map((card) => {
            const now = amount(current, card.key),
              prior = amount(previous, card.key),
              change = now - prior;
            const toneClass =
              prior <= 0
                ? styles.neutral
                : change < 0
                  ? styles.negative
                  : change > 0
                    ? styles.positive
                    : styles.neutral;
            const deltaText =
              prior <= 0
                ? 'Belum terukur'
                : `${change > 0 ? '+ ' : change < 0 ? '− ' : ''}${fullValue(card.key, Math.abs(change))}`;
            const percentText =
              prior > 0
                ? `${Math.abs((change / prior) * 100).toLocaleString('id-ID', { maximumFractionDigits: 1 })}% ${change > 0 ? '↑' : change < 0 ? '↓' : ''}`
                : `dari ${fullValue(card.key, prior)}`;
            return (
              <SummaryCard
                key={card.key}
                className={styles.kpiCard}
                title={card.label}
                icon={card.key}
                value={number(now)}
                unit={card.key === 'orders' ? 'Tagihan' : 'IDR'}
              >
                <div className={styles.cardFooter}>
                  <span className={toneClass}>{deltaText}</span>
                  <span className={prior > 0 ? toneClass : styles.previous}>
                    {percentText}
                  </span>
                  <span className="srOnly">
                    {prior > 0
                      ? `, dibanding periode lalu: ${fullValue(card.key, prior)}`
                      : ', persentase tidak tersedia karena nilai pembanding nol atau negatif'}
                  </span>
                </div>
              </SummaryCard>
            );
          })}
        </div>
      )}

      <div
        className={styles.contentGrid}
        data-mobile-curated={isPhone ? 'true' : undefined}
      >
        {!isPhone && (
          <div className={styles.mainColumn}>
              <section className={styles.chartPanel}>
                <svg
                  width="0"
                  height="0"
                  aria-hidden="true"
                  className={styles.chartPatternDefs}
                >
                  <defs>
                    <pattern
                      id="chartAreaStripe"
                      width="8"
                      height="8"
                      patternTransform="rotate(38)"
                      patternUnits="userSpaceOnUse"
                    >
                      <rect
                        width="8"
                        height="8"
                        fill="var(--brand-vivid, #007cff)"
                        fillOpacity={0.06}
                      />
                      <line
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="8"
                        stroke="var(--brand-vivid, #007cff)"
                        strokeOpacity={0.22}
                        strokeWidth="3"
                      />
                    </pattern>
                  </defs>
                </svg>
                <div className={styles.panelTitle}>
                  <div className={styles.panelHeading}>
                    <h2>
                      {metric === 'profit'
                        ? 'Tren laba kotor'
                        : metric === 'orders'
                          ? 'Tren tagihan lunas'
                          : 'Tren penjualan'}
                    </h2>
                    <div className={styles.chartHeroStatRow}>
                      <strong className={styles.chartHeroValue}>
                        {fullValue(metric, metricNow)}
                      </strong>
                      <p className={styles.caption}>
                        {metric === 'profit'
                          ? 'Setelah diskon dan biaya bahan; sebelum biaya operasional.'
                          : 'Tagihan lunas berdasarkan tanggal pesanan.'}
                      </p>
                    </div>
                  </div>
                  <div className={styles.dropdownWrap} ref={metricMenuRef}>
                    <button
                      ref={metricTriggerRef}
                      type="button"
                      className={styles.dropdownTrigger}
                      role="combobox"
                      aria-label="Metrik grafik"
                      aria-expanded={metricMenuOpen}
                      aria-haspopup="listbox"
                      aria-controls={metricMenuOpen ? metricListboxId : undefined}
                      aria-activedescendant={
                        metricMenuOpen ? `${metricListboxId}-${metric}` : undefined
                      }
                      onClick={() => setMetricMenuOpen((open) => !open)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape' && metricMenuOpen) {
                          e.preventDefault();
                          setMetricMenuOpen(false);
                          return;
                        }
                        if (
                          e.key === 'ArrowDown' ||
                          e.key === 'ArrowUp' ||
                          e.key === 'Home' ||
                          e.key === 'End'
                        ) {
                          e.preventDefault();
                          const idx = metricOptions.findIndex(
                            ([k]) => k === metric,
                          );
                          const targetIdx =
                            e.key === 'Home'
                              ? 0
                              : e.key === 'End'
                                ? metricOptions.length - 1
                                : !metricMenuOpen
                                  ? Math.max(0, idx)
                                  : e.key === 'ArrowDown'
                                    ? (idx + 1) % metricOptions.length
                                    : (idx - 1 + metricOptions.length) %
                                      metricOptions.length;
                          if (!metricMenuOpen) {
                            setMetricMenuOpen(true);
                            requestAnimationFrame(() =>
                              metricOptionRefs.current[targetIdx]?.focus(),
                            );
                            return;
                          }
                          const nextOpt = metricOptions[targetIdx];
                          if (nextOpt) setMetric(nextOpt[0]);
                          metricOptionRefs.current[targetIdx]?.focus();
                        }
                      }}
                    >
                      <span>{activeMetricLabel}</span>
                      <ChevronDown
                        size={16}
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </button>
                    {metricMenuOpen && (
                      <div
                        className={styles.dropdownBackdrop}
                        aria-hidden="true"
                        onClick={() => setMetricMenuOpen(false)}
                      />
                    )}
                    {metricMenuOpen && (
                      <div
                        id={metricListboxId}
                        className={styles.dropdownMenu}
                        role="listbox"
                        aria-label="Pilih metrik grafik"
                        onKeyDown={(e) => {
                          if (e.key === 'Tab') {
                            setMetricMenuOpen(false);
                            return;
                          }
                          if (e.key === 'Escape') {
                            e.preventDefault();
                            setMetricMenuOpen(false);
                            metricTriggerRef.current?.focus();
                            return;
                          }
                          const focusedIdx = metricOptionRefs.current.findIndex(
                            (el) => el === document.activeElement,
                          );
                          if (
                            e.key === 'ArrowDown' ||
                            e.key === 'ArrowUp' ||
                            e.key === 'Home' ||
                            e.key === 'End'
                          ) {
                            e.preventDefault();
                            const nextIdx =
                              e.key === 'Home'
                                ? 0
                                : e.key === 'End'
                                  ? metricOptions.length - 1
                                  : e.key === 'ArrowDown'
                                    ? (Math.max(0, focusedIdx) + 1) %
                                      metricOptions.length
                                    : (Math.max(0, focusedIdx) -
                                        1 +
                                        metricOptions.length) %
                                      metricOptions.length;
                            metricOptionRefs.current[nextIdx]?.focus();
                          }
                        }}
                      >
                        {metricOptions.map(([key, label], optIndex) => (
                          <button
                            ref={(el) => {
                              metricOptionRefs.current[optIndex] = el;
                            }}
                            id={`${metricListboxId}-${key}`}
                            key={key}
                            type="button"
                            role="option"
                            aria-selected={metric === key}
                            className={
                              metric === key ? styles.dropdownSelected : undefined
                            }
                            onClick={() => {
                              setMetric(key);
                              setMetricMenuOpen(false);
                              metricTriggerRef.current?.focus();
                            }}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className={styles.chartStage}>
                  {sum(current, 'orders') > 0 ? (
                    <DashboardChart
                      rows={current}
                      metric={metric}
                      formatValue={(value) => fullValue(metric, value)}
                    />
                  ) : (
                    <div className={styles.chartEmpty}>
                      <Illustration kind="sales" compact />
                      <div>
                        <strong>Belum ada penjualan pada periode ini</strong>
                        <p>
                          Grafik muncul setelah ada tagihan lunas. Silakan pilih
                          periode lain.
                        </p>
                        {days !== 30 && (
                          <button
                            type="button"
                            onClick={() => onPeriodChange(30)}
                          >
                            Lihat 30 hari terakhir
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
                <div className={styles.chartSummaryStrip}>
                  <div className={styles.chartStatBox}>
                    <span>
                      {metric === 'profit'
                        ? 'Laba periode'
                        : metric === 'orders'
                          ? 'Tagihan periode'
                          : 'Total periode'}
                    </span>
                    <div className={styles.chartStatValueRow}>
                      <strong>{number(metricNow)}</strong>
                      <small className={styles.chartStatUnit}>
                        {metric === 'orders' ? 'Tagihan' : 'IDR'}
                      </small>
                    </div>
                  </div>
                  <div className={styles.chartStatBox}>
                    <span>Pertumbuhan</span>
                    <div className={styles.chartStatValueRow}>
                      <strong
                        className={
                          metricPrior <= 0
                            ? undefined
                            : metricChange > 0
                              ? styles.upText
                              : metricChange < 0
                                ? styles.downText
                                : undefined
                        }
                      >
                        {metricPrior > 0
                          ? `${metricChange > 0 ? '+ ' : metricChange < 0 ? '− ' : ''}${number(Math.abs(metricChange))}`
                          : '0'}
                      </strong>
                      <small className={styles.chartStatUnit}>
                        {metric === 'orders' ? 'Tagihan' : 'IDR'}
                      </small>
                    </div>
                  </div>
                  <div className={styles.chartStatBox}>
                    <span>Persentase</span>
                    <div className={styles.chartStatValueRow}>
                      <strong
                        className={
                          metricPercent === null
                            ? undefined
                            : metricChange > 0
                              ? styles.upText
                              : metricChange < 0
                                ? styles.downText
                                : undefined
                        }
                      >
                        {metricPercent !== null
                          ? `${metricChange > 0 ? '↑ ' : metricChange < 0 ? '↓ ' : ''}${Math.abs(metricPercent).toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`
                          : 'Belum terukur'}
                      </strong>
                      <small className={styles.chartStatUnit}>Persen (%)</small>
                    </div>
                  </div>
                </div>
                <details className={styles.details}>
                  <summary>Rincian grafik per hari</summary>
                  <div
                    className={styles.tableScroll}
                    tabIndex={0}
                    role="region"
                    aria-label="Rincian grafik per hari, dapat digeser mendatar"
                  >
                    <table>
                      <thead>
                        <tr>
                          <th>
                            <span className="thPill">Tanggal</span>
                          </th>
                          <th className="num">
                            <span className="thPill">Penjualan lunas</span>
                          </th>
                          <th className="num">
                            <span className="thPill">Tagihan lunas</span>
                          </th>
                          <th className="num">
                            <span className="thPill">Laba kotor</span>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {current.map((row) => (
                          <tr key={row.day}>
                            <td>{shortDate(row.day, showYear)}</td>
                            <td>{rupiah(row.revenue)}</td>
                            <td>{row.orders}</td>
                            <td>{rupiah(row.profit)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </details>
              </section>
          </div>
        )}

        {!isPhone && (
          <div className={styles.sideBentoColumn}>
            <div className={styles.operationsSlot}>{operations}</div>
          </div>
        )}
        <section className={styles.productsPanel}>
          <div className={styles.panelTitle}>
            <div className={styles.panelHeading}>
              <h2>Menu terlaris</h2>
            </div>
          </div>
          <div className={styles.productHeader} aria-hidden="true">
            <span>Foto</span>
            <span>Nama Menu</span>
            <span>Terjual</span>
          </div>
          {products.length ? (
            <ol className={styles.productList}>
              {products.slice(0, 3).map((product, i) => (
                <li
                  className={styles.productRow}
                  aria-label={`Urutan ${i + 1}`}
                  key={`${product.product_id}-${i}`}
                >
                  <div className={styles.productThumbCell}>
                    <div className={styles.productImage}>
                      <ProductImage
                        name={product.name}
                        imageUrl={product.image_url}
                      />
                    </div>
                  </div>
                  <div className={styles.productName}>
                    <strong>{product.name}</strong>
                    {product.category && (
                      <span
                        className={`${styles.productCategoryTag} productTag tag-${categoryTagBucket(String(product.category))}`}
                      >
                        {product.category}
                      </span>
                    )}
                  </div>
                  <span className={styles.productQuantity}>
                    {number(Number(product.quantity))}
                    <small> porsi</small>
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className={styles.empty}>
              Menu terlaris muncul setelah ada tagihan lunas pada periode ini.
            </p>
          )}
        </section>
        <div className={styles.ordersSlot}>{orders}</div>
      </div>
      <p className={styles.note}>
        Penjualan lunas termasuk pajak dan layanan. Laba kotor belum dikurangi
        biaya operasional.
      </p>
    </div>
  );
}
