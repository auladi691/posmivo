'use client';
import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  ArrowRight,
  Calculator,
  ChartLine,
  ChevronDown,
  CreditCard,
  Flame,
  ChevronRight,
  Eye,
  EyeOff,
  History,
  LayoutGrid,
  Package,
  Power,
  Printer,
  ReceiptText,
  ShoppingBag,
  SlidersHorizontal,
  Store,
  TrendingUp,
  Users,
  UtensilsCrossed,
  Wallet,
  Wifi,
  WifiOff,
} from 'lucide-react';

const summaryIcons = {
  revenue: TrendingUp,
  orders: ReceiptText,
  average: Calculator,
  profit: Wallet,
} as const;
const summaryIcon = (key: keyof typeof summaryIcons) => {
  const Icon = summaryIcons[key];
  return <Icon size={18} strokeWidth={1.75} />;
};
import { posmivoBrand } from '@pos/contracts';
import { useOptionalI18n } from '../lib/v8/i18n';
import { Row, rupiah } from './lib';
import styles from './dashboard.module.css';
import { Illustration } from './ui-illustration';
import { DashboardChart } from './dashboard-chart';
import { ProductImage } from './product-image';
import { DateRangePicker } from './date-range-picker';
import { paymentSourceLabel } from './payment-options';
import { ActivityDetail } from './dashboard-activity';
import { orderTypeLabel } from '@pos/contracts';
import {
  MobileTopAppBar,
  MobileTopAppBarAction,
  MobileTopBarPortal,
  useIsPhoneViewport,
} from './mobile-primitives';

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
const percentLabel = (now: number, prior: number) =>
  prior > 0
    ? `${now > prior ? '↑ ' : now < prior ? '↓ ' : ''}${Math.abs(((now - prior) / prior) * 100).toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`
    : null;
// ponytail: placeholder art until home/hero-tablet.png & hero-phone.png are generated; swap the paths.
const HERO_TABLET_ART = '/images/velodrome/hero-pos.webp';
const HERO_PHONE_ART = '/images/velodrome/hero-pos.webp';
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

const hourLabel = (hour: number) => `${String(hour).padStart(2, '0')}.00`;
const compact = (value: number) =>
  new Intl.NumberFormat('id-ID', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
const compactRupiah = (value: number) => `Rp ${compact(value)}`;
const niceCeil = (value: number) => {
  if (value <= 0) return 100_000;
  const step = 10 ** Math.floor(Math.log10(value));
  return Math.ceil(value / step) * step;
};
const orderTypes = ['dine_in', 'takeaway', 'gofood', 'grabfood'] as const;
const billAge = (value: unknown) => {
  const minutes = Math.max(0, Math.round((Date.now() - Date.parse(String(value))) / 60_000));
  if (minutes < 60) return `${minutes} mnt`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} jam`;
  return `${Math.floor(minutes / 1440)} hari`;
};

function DeltaPill({ value }: { value: string | null }) {
  return (
    <span
      className={`${styles.pkDelta} ${
        value?.startsWith('↑')
          ? styles.positive
          : value?.startsWith('↓')
            ? styles.negative
            : ''
      }`}
    >
      {value ?? 'Belum terukur'}
    </span>
  );
}

// Decorative marks echoing the reference (sunburst / dot burst).
function SunMark() {
  return (
    <svg className={styles.pkMark} viewBox="0 0 32 32" aria-hidden="true">
      {Array.from({ length: 16 }, (_, i) => (
        <line
          key={i}
          x1="16"
          y1="3"
          x2="16"
          y2="9"
          transform={`rotate(${i * 22.5} 16 16)`}
        />
      ))}
    </svg>
  );
}

function DotsMark() {
  return (
    <svg className={`${styles.pkMark} ${styles.pkMarkDots}`} viewBox="0 0 32 32" aria-hidden="true">
      {Array.from({ length: 12 }, (_, i) =>
        [6, 11].map((r) => {
          const a = (i * Math.PI) / 6;
          return (
            <circle
              key={`${i}-${r}`}
              cx={16 + Math.cos(a) * r}
              cy={16 + Math.sin(a) * r}
              r={r === 6 ? 1.6 : 1.9}
            />
          );
        }),
      )}
    </svg>
  );
}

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
  walletActions: _walletActions,
  quickActions = [],
  onExportCsv: _onExportCsv,
  onNavigateTab,
  onOpenAllMenus,
  notificationTrigger,
  hourly = [],
  paymentMix = [],
  channels = [],
  reversals,
  openBills = [],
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
  hourly?: Row[];
  paymentMix?: Row[];
  channels?: Row[];
  reversals?: Row;
  openBills?: Row[];
}) {
  const isPhone = useIsPhoneViewport();
  const [metric, setMetric] = useState('revenue');
  const [metricMenuOpen, setMetricMenuOpen] = useState(false);
  const [hideBalance, setHideBalance] = useState(false);
  const [selectedBillId, setSelectedBillId] = useState<string | null>(null);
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
  const totalRevenue = amount(current, 'revenue');
  const revenuePercent = percentLabel(totalRevenue, amount(previous, 'revenue'));
  const ordersNow = amount(current, 'orders');
  const profitNow = amount(current, 'profit');
  const previousRevenue = amount(previous, 'revenue');
  const marginPercent =
    totalRevenue > 0 ? Math.round((profitNow / totalRevenue) * 100) : null;
  const scaleMax = niceCeil(Math.max(totalRevenue, previousRevenue) * 1.1);
  const meter = {
    fill: Math.min(100, (totalRevenue / scaleMax) * 100),
    hatch:
      previousRevenue > totalRevenue
        ? ((previousRevenue - totalRevenue) / scaleMax) * 100
        : 0,
    ticks: [0, 1, 2, 3, 4].map((i) => (scaleMax / 4) * i),
  };
  const hourMap = new Map(hourly.map((row) => [Number(row.hour), Number(row.orders)]));
  const peak = hourly.length
    ? hourly.reduce((best, row) =>
        Number(row.orders) > Number(best.orders) ? row : best,
      )
    : null;
  const peakHour = peak ? Number(peak.hour) : 12;
  const firstHour = Math.max(0, Math.min(peakHour - 6, 24 - 14));
  const maxHourOrders = Math.max(1, ...hourMap.values());
  const hourBars = Array.from({ length: 14 }, (_, i) => {
    const hour = firstHour + i;
    const orders = hourMap.get(hour) ?? 0;
    const ratio = orders / maxHourOrders;
    return {
      hour,
      orders,
      height: 10 + ratio * 90,
      level: orders === 0 ? 0 : ratio > 0.75 ? 3 : ratio > 0.4 ? 2 : 1,
    };
  });
  const voidCount = Number(reversals?.count ?? 0);
  const discountTotal = Number(reversals?.discount ?? 0);
  const successRate =
    ordersNow + voidCount > 0
      ? Math.round((ordersNow / (ordersNow + voidCount)) * 100)
      : null;
  const voidPercent =
    ordersNow + voidCount > 0
      ? Math.round((voidCount / (ordersNow + voidCount)) * 1000) / 10
      : 0;
  const paymentSum = paymentMix.reduce((t, row) => t + Number(row.total), 0);
  const paymentCount = paymentMix.reduce((t, row) => t + Number(row.count), 0);
  const paymentRows = paymentMix.slice(0, 6).map((row): Row => ({
    ...row,
    key: `${row.method}-${row.provider ?? ''}`,
    label: paymentSourceLabel(String(row.method), String(row.provider ?? '')),
    share: paymentSum ? Math.round((Number(row.total) / paymentSum) * 100) : 0,
  }));
  const typeTotal = channels.reduce((t, row) => t + Number(row.orders), 0);
  const typeRows = orderTypes.map((type) => {
    const row = channels.find((item) => item.order_type === type);
    const orders = Number(row?.orders ?? 0);
    return {
      type,
      label: orderTypeLabel(type),
      orders,
      revenue: Number(row?.revenue ?? 0),
      share: typeTotal ? Math.round((orders / typeTotal) * 100) : 0,
    };
  });
  const topChannel = typeTotal
    ? typeRows.reduce((a, b) => (b.orders > a.orders ? b : a)).label
    : null;
  const openBillTotal = openBills.reduce((t, row) => t + Number(row.grand_total), 0);
  const metricOptions = [
    ['revenue', 'Penjualan'],
    ['orders', 'Tagihan'],
    ['profit', 'Laba'],
  ] as const;
  const activeMetricLabel =
    metricOptions.find(([k]) => k === metric)?.[1] ?? 'Penjualan';
  const hasEditorialContext = Boolean(outletName || userName || onOpenCashier);
  const mobileQuickIcon = (id: string) => {
    switch (id) {
      case 'catalog':
        return <UtensilsCrossed size={20} strokeWidth={1.85} aria-hidden="true" />;
      case 'inventory':
        return <Package size={20} strokeWidth={1.85} aria-hidden="true" />;
      case 'reports':
        return <ChartLine size={20} strokeWidth={1.85} aria-hidden="true" />;
      case 'team':
        return <Users size={20} strokeWidth={1.85} aria-hidden="true" />;
      case 'settings':
        return <SlidersHorizontal size={20} strokeWidth={1.85} aria-hidden="true" />;
      case 'audit':
        return <History size={20} strokeWidth={1.85} aria-hidden="true" />;
      case 'device':
        return <Printer size={20} strokeWidth={1.85} aria-hidden="true" />;
      case 'outlet':
        return <Store size={20} strokeWidth={1.85} aria-hidden="true" />;
      case 'cashier':
        return <ShoppingBag size={20} strokeWidth={1.85} aria-hidden="true" />;
      case 'orders':
        return <ReceiptText size={20} strokeWidth={1.85} aria-hidden="true" />;
      case 'shifts':
        return <Power size={20} strokeWidth={1.85} aria-hidden="true" />;
      default:
        return <LayoutGrid size={20} strokeWidth={1.85} aria-hidden="true" />;
    }
  };
  const mobileShortcutItems = quickActions
    .filter((qa) => qa.id !== 'all_menus')
    .sort((a, b) => (a.id === 'reports' ? 1 : b.id === 'reports' ? -1 : 0));
  const mobilePeriodOptions = [
    [1, 'Hari ini', 'Hari ini'],
    [7, '7 hr', '7 hari terakhir'],
    [30, '30 hr', '30 hari terakhir'],
  ] as const;
  const topThreeProducts = products.slice(0, 3);
  const topProductsRevenue = topThreeProducts.reduce(
    (sumRev, item) => sumRev + Number(item.revenue ?? 0),
    0,
  );
  const topProductsQuantity = topThreeProducts.reduce(
    (sumQty, item) => sumQty + Number(item.quantity ?? 0),
    0,
  );
  const topProductsShare =
    topProductsRevenue > 0 && totalRevenue > 0
      ? Math.min(100, Math.round((topProductsRevenue / totalRevenue) * 100))
      : null;
  const topCategoryLabel = (raw: unknown) => {
    const text = String(raw ?? '').trim();
    if (!text) return '';
    return text.toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase());
  };
  const shiftIsOpen = typeof openShiftsCount === 'number' && openShiftsCount > 0;
  const shiftIsClosed = typeof openShiftsCount === 'number' && openShiftsCount === 0;
  const mobileComparisonRange = previous.length
    ? formatRange(previous, showYear)
    : 'periode lalu';
  return (
    <div className={styles.analytics}>
      {hasEditorialContext && isPhone && (
        <>
          <MobileTopBarPortal active>
            <MobileTopAppBar
              variant="home"
              sticky
              leading={
                <div className="mtaAppBrand" aria-label={posmivoBrand.name}>
                  <span className="mtaBrandMarkWrap" aria-hidden="true">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/brand/posmivo-symbol-inverse.svg"
                      alt=""
                      width={24}
                      height={24}
                      className="mtaBrandMarkLight"
                    />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/brand/posmivo-symbol.svg"
                      alt=""
                      width={24}
                      height={24}
                      className="mtaBrandMarkInk"
                    />
                  </span>
                  <span className="mtaBrandName">{posmivoBrand.name}</span>
                  {outletName && (
                    <span className="mtaScrolledOutlet">{outletName}</span>
                  )}
                </div>
              }
              trailing={
                <>
                  {onOpenConnectionInfo && (
                    <MobileTopAppBarAction
                      icon={
                        online ? (
                          <Wifi size={18} strokeWidth={2} aria-hidden="true" />
                        ) : (
                          <WifiOff size={18} strokeWidth={2} aria-hidden="true" />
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
                  {onOpenShiftAction && (
                    <MobileTopAppBarAction
                      icon={<Power size={18} strokeWidth={2} aria-hidden="true" />}
                      label={shiftIsOpen ? 'Kelola shift aktif' : 'Buka shift kasir'}
                      tone="glass"
                      statusDot={shiftIsOpen ? 'online' : shiftIsClosed ? 'warning' : undefined}
                      onClick={onOpenShiftAction}
                    />
                  )}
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
              src={HERO_PHONE_ART}
              alt=""
              width={1376}
              height={768}
              className="mobileZenithHeroArt"
              aria-hidden="true"
            />
            <div className="mobileZenithHeroScrim" aria-hidden="true" />
            <div className="mobileZenithHeroBar">
              <div className="mobileZenithHeroCopy">
                <button
                  type="button"
                  className="mobileHeroOutletChip"
                  onClick={() => {
                    if (multiOutlet && onOpenOutletPicker) {
                      onOpenOutletPicker();
                    } else if (shiftIsClosed && onOpenShifts) {
                      onOpenShifts();
                    } else if (onOpenOutletPicker) {
                      onOpenOutletPicker();
                    } else {
                      onOpenConnectionInfo?.();
                    }
                  }}
                  aria-label={
                    multiOutlet
                      ? `Outlet aktif: ${outletName || 'Kedai'}. Ketuk untuk ganti outlet`
                      : `${outletName || 'Kedai'}: ${shiftIsOpen ? 'siap melayani' : 'shift belum dibuka'}`
                  }
                >
                  <span
                    className={`mobileZenithFriendlyDot ${shiftIsOpen ? 'isActive' : 'isIdle'}`}
                    aria-hidden="true"
                  />
                  <span className="mobileHeroOutletText">
                    {outletName || 'Kedai'} ·{' '}
                    {shiftIsOpen ? 'siap melayani' : 'shift belum dibuka'}
                  </span>
                  {multiOutlet && (
                    <ChevronDown size={14} strokeWidth={2} aria-hidden="true" />
                  )}
                </button>
                <span className="mobileZenithGreetingSub">
                  {greetingForTimezone(timezone)}
                </span>
                <h2>{userName || 'Tim Kedai'}</h2>
                <ul className="mobileHeroPills" aria-label="Sorotan periode">
                  <li>
                    <ReceiptText size={13} strokeWidth={2} aria-hidden="true" />
                    <span>Transaksi</span>
                    <strong>{number(ordersNow)}</strong>
                  </li>
                  {peak && (
                    <li>
                      <Flame size={13} strokeWidth={2} aria-hidden="true" />
                      <span>Jam ramai</span>
                      <strong>{hourLabel(peak.hour)}</strong>
                    </li>
                  )}
                </ul>
              </div>
            </div>
          </section>
          <section
            className="mobileZenithWalletCard"
            aria-label="Ringkasan penjualan dan aksi utama"
          >
            <div className="mobileZenithBalanceBox">
              <div className="mobileZenithBalanceHead">
                <span className="mobileWalletTitleGroup">
                  <span className="mobileWalletChip" aria-hidden="true">
                    <Wallet size={14} strokeWidth={2} />
                  </span>
                  <span className="mobileZenithBalanceLabel">Penjualan lunas</span>
                </span>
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
                  <div className="mobileWalletValueRow">
                    <strong className="mobileZenithBalanceAmount">
                      {hideBalance ? 'Rp ••••••' : rupiah(totalRevenue)}
                    </strong>
                    {!hideBalance && <DeltaPill value={revenuePercent} />}
                  </div>
                  <small className="mobileZenithBalanceSub">
                    {hideBalance
                      ? 'Nominal disembunyikan sementara'
                      : revenuePercent
                        ? `Dibanding ${mobileComparisonRange}`
                        : 'Belum ada data pembanding'}
                  </small>
                </div>
                <button
                  type="button"
                  className="mobileZenithEyeBtn"
                  aria-label={
                    hideBalance ? 'Tampilkan nominal penjualan' : 'Sembunyikan nominal penjualan'
                  }
                  aria-pressed={hideBalance}
                  onClick={() => setHideBalance((prev) => !prev)}
                >
                  {hideBalance ? (
                    <EyeOff size={18} strokeWidth={1.9} aria-hidden="true" />
                  ) : (
                    <Eye size={18} strokeWidth={1.9} aria-hidden="true" />
                  )}
                </button>
              </div>
              <dl className="mobileWalletStats" aria-label="Metrik kunci periode">
                <div>
                  <dt>Tagihan</dt>
                  <dd>{number(ordersNow)}</dd>
                </div>
                <div>
                  <dt>Rata-rata</dt>
                  <dd>{hideBalance ? '••••' : compactRupiah(Math.round(amount(current, 'average')))}</dd>
                </div>
                <div>
                  <dt>Laba kotor</dt>
                  <dd>
                    {hideBalance
                      ? '••••'
                      : marginPercent === null
                        ? compactRupiah(profitNow)
                        : `${marginPercent}%`}
                    {!hideBalance && marginPercent !== null && (
                      <span className="mobileWalletMiniBar" aria-hidden="true">
                        <span
                          style={{
                            width: `${Math.max(0, Math.min(100, marginPercent))}%`,
                          }}
                        />
                      </span>
                    )}
                  </dd>
                </div>
              </dl>
            </div>
            <div className="mobileWalletActions">
              {onOpenCashier && (
                <button
                  type="button"
                  className="mobilePrimaryCashierCta"
                  onClick={onOpenCashier}
                >
                  <ShoppingBag size={17} strokeWidth={2} aria-hidden="true" />
                  <span>Buka kasir</span>
                  <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
                </button>
              )}
              <div className="mobileWalletDateWrap">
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
            </div>
          </section>
          {mobileShortcutItems.length > 0 && onNavigateTab && (
            <nav
              className="mobileHomeQuickCard"
              aria-label="Pintasan kelola kedai"
            >
              <div className="mobileHomeQuickHead">
                <h3>Kelola kedai</h3>
                {onOpenAllMenus && (
                  <button
                    type="button"
                    className="mobileHomeSectionLink"
                    onClick={onOpenAllMenus}
                  >
                    <span>Semua menu</span>
                    <ChevronRight size={14} strokeWidth={2.2} aria-hidden="true" />
                  </button>
                )}
              </div>
              <div className="mobileHomeQuickRail">
                {mobileShortcutItems.map((qa) => {
                  const showStockCount =
                    qa.id === 'inventory' &&
                    typeof lowStockCount === 'number' &&
                    lowStockCount > 0;
                  return (
                    <button
                      key={qa.id}
                      type="button"
                      data-action={qa.id}
                      className="mobileHomeQuickItem"
                      onClick={() =>
                        qa.id === 'device'
                          ? onOpenConnectionInfo?.()
                          : qa.id === 'outlet'
                            ? (onOpenOutletPicker ?? onOpenConnectionInfo)?.()
                            : onNavigateTab(qa.id)
                      }
                    >
                      <span className="mobileHomeQuickIcon">
                        {mobileQuickIcon(qa.id)}
                        {showStockCount && (
                          <span
                            className="mobileZenithIconBadge"
                            aria-label={`${lowStockCount} ${tx('shell.heroLowStockLabel', 'bahan menipis')}`}
                          >
                            {lowStockCount > 99 ? '99+' : lowStockCount}
                          </span>
                        )}
                      </span>
                      <span className="mobileHomeQuickLabel">{qa.label}</span>
                    </button>
                  );
                })}
              </div>
            </nav>
          )}
        </>
      )}
      {!isPhone && (
        <>
          <div className={styles.heroBackdrop} aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={HERO_TABLET_ART}
              alt=""
              width={1376}
              height={768}
              className={styles.heroArt}
            />
          </div>
          <section className={styles.hero} aria-label="Sorotan hari ini">
            <div className={styles.heroCopy}>
              <h2>
                {greetingForTimezone(timezone).replace(/,$/, '')}
                {userName ? `, ${userName.split(' ')[0]}` : ''}.
              </h2>
              <p>
                Begini performa {outletName || 'kedai'}{' '}
                {customRange
                  ? 'di rentang pilihanmu'
                  : days === 1
                    ? 'hari ini'
                    : `${days} hari terakhir`}
                .
              </p>
            </div>
            <ul className={styles.heroPills} aria-label="Sorotan periode">
              <li>
                <TrendingUp size={14} strokeWidth={2} aria-hidden="true" />
                Penjualan <strong>{compactRupiah(totalRevenue)}</strong>
              </li>
              <li>
                <ReceiptText size={14} strokeWidth={2} aria-hidden="true" />
                Transaksi <strong>{number(ordersNow)}</strong>
              </li>
              {peak && (
                <li>
                  <Flame size={14} strokeWidth={2} aria-hidden="true" />
                  Jam ramai <strong>{hourLabel(peak.hour)}</strong>
                </li>
              )}
            </ul>
            <div className={styles.heroActions}>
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
              {onOpenCashier && (
                <button
                  type="button"
                  className={styles.pillPrimary}
                  onClick={onOpenCashier}
                >
                  Buka kasir
                </button>
              )}
            </div>
          </section>
        </>
      )}

      <div
        className={styles.contentGrid}
        data-vd-reveal=""
        data-mobile-curated={isPhone ? 'true' : undefined}
      >
        {!isPhone && (
          <section
            className={`${styles.pkCard} ${styles.pkSales}`}
            aria-label="Penjualan lunas"
          >
            <header className={styles.pkCardHead}>
              <span className={styles.pkChip} aria-hidden="true">
                <Wallet size={15} strokeWidth={2} />
              </span>
              <span className={styles.pkLabel}>Penjualan lunas</span>
              <span className={styles.pkAside}>
                Rata-rata <strong>{rupiah(Math.round(totalRevenue / Math.max(1, current.length)))}</strong>/hari
              </span>
            </header>
            <div className={styles.pkValueRow}>
              <strong className={styles.pkValue}>{rupiah(totalRevenue)}</strong>
              <DeltaPill value={revenuePercent} />
              <SunMark />
            </div>
            <p className={styles.pkCaption}>
              {revenuePercent ? (
                <>
                  Penjualan <strong>{revenuePercent}</strong> vs{' '}
                  {previous.length ? formatRange(previous, showYear) : 'periode lalu'}
                </>
              ) : (
                'Belum ada data pembanding'
              )}
            </p>
            <div className={styles.pkMeter}>
              <div className={styles.pkMeterTrack} aria-hidden="true">
                <span
                  className={styles.pkMeterFill}
                  style={{ width: `${meter.fill}%` }}
                />
                {meter.hatch > 0 && (
                  <span
                    className={styles.pkMeterHatch}
                    style={{ left: `${meter.fill}%`, width: `${meter.hatch}%` }}
                  />
                )}
              </div>
              <ol className={styles.pkTicks} aria-hidden="true">
                {meter.ticks.map((tick) => (
                  <li key={tick}>{compact(tick)}</li>
                ))}
              </ol>
              <span
                className={styles.pkFloatPill}
                style={{ left: `clamp(64px, ${meter.fill}%, calc(100% - 64px))` }}
              >
                {compactRupiah(totalRevenue)}
                <em>{previousRevenue > 0 ? `target ${compactRupiah(previousRevenue)}` : 'periode ini'}</em>
              </span>
            </div>
            <dl className={styles.pkStats}>
              <div>
                <dt>Tagihan lunas</dt>
                <dd>{number(ordersNow)}</dd>
              </div>
              <div>
                <dt>Rata-rata tagihan</dt>
                <dd>{rupiah(amount(current, 'average'))}</dd>
              </div>
              <div>
                <dt>Laba kotor</dt>
                <dd>
                  {marginPercent === null ? rupiah(profitNow) : `${marginPercent}%`}
                  <span className={styles.pkMiniBar} aria-hidden="true">
                    <span style={{ width: `${Math.max(0, Math.min(100, marginPercent ?? 0))}%` }} />
                  </span>
                </dd>
              </div>
            </dl>
          </section>
        )}
        {!isPhone && (
          <section className={`${styles.pkCard} ${styles.pkTrend} ${styles.chartPanel}`}>
            <header className={styles.pkCardHead}>
              <span className={styles.pkChip} aria-hidden="true">
                <ChartLine size={15} strokeWidth={2} />
              </span>
              <h2 className={styles.pkLabel}>
                {metric === 'profit'
                  ? 'Tren laba kotor'
                  : metric === 'orders'
                    ? 'Tren tagihan lunas'
                    : 'Tren penjualan'}
              </h2>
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
            </header>
            <div className={styles.pkValueRow}>
              <strong className={styles.pkValue}>{fullValue(metric, metricNow)}</strong>
              <DeltaPill value={percentLabel(metricNow, amount(previous, metric))} />
              <DotsMark />
            </div>
            <p className={styles.pkCaption}>
              {metric === 'profit'
                ? 'Setelah diskon dan biaya bahan; sebelum biaya operasional.'
                : 'Tagihan lunas berdasarkan tanggal pesanan.'}
            </p>
            <div className={styles.chartStage}>
              {sum(current, 'orders') > 0 ? (
                <DashboardChart
                  rows={current}
                  compareRows={previous}
                  metric={metric}
                  formatValue={(value) => fullValue(metric, value)}
                />
              ) : (
                <div className={styles.pkChartEmpty}>
                  <svg viewBox="0 0 300 110" aria-hidden="true" preserveAspectRatio="none">
                    <polyline points="0,96 50,84 100,88 150,62 200,66 250,40 300,30" />
                    <polyline points="0,100 50,92 100,80 150,78 200,58 250,52 300,44" />
                  </svg>
                  <div>
                    <strong>Belum ada penjualan pada periode ini</strong>
                    <p>Grafik terisi begitu ada tagihan lunas.</p>
                    {days !== 30 && (
                      <button type="button" onClick={() => onPeriodChange(30)}>
                        Lihat 30 hari terakhir
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
            <div className={styles.pkLegend}>
              <span>
                <i className={styles.pkLegendNow} aria-hidden="true" />
                {formatRange(current, showYear) || 'Periode ini'}
              </span>
              <span>
                <i className={styles.pkLegendPrev} aria-hidden="true" />
                {formatRange(previous, showYear) || 'Periode lalu'}
              </span>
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
        )}
        {!isPhone && (
          <section className={`${styles.pkCard} ${styles.pkHours}`} aria-label="Pola jam">
            <header className={styles.pkCardHead}>
              <span className={styles.pkChip} aria-hidden="true">
                <Flame size={15} strokeWidth={2} />
              </span>
              <span className={styles.pkLabel}>Pola transaksi</span>
              <span className={styles.pkAside}>
                Void <strong>{voidPercent}%</strong>
              </span>
            </header>
            <div className={styles.pkHoursBody}>
              <div className={styles.pkHoursCopy}>
                <h2>
                  Tingkat lunas
                  {onNavigateTab && (
                    <button
                      type="button"
                      className={styles.pkArrow}
                      aria-label="Buka laporan lengkap"
                      onClick={() => onNavigateTab('reports')}
                    >
                      <ArrowRight size={18} strokeWidth={1.85} aria-hidden="true" />
                    </button>
                  )}
                </h2>
                <div className={styles.pkValueRow}>
                  <strong className={styles.pkValue}>
                    {successRate === null ? '–' : `${successRate}%`}
                  </strong>
                  <span className={styles.pkDelta}>{number(ordersNow)} lunas</span>
                </div>
                <p className={styles.pkCaption}>
                  Batal/retur <strong>{number(voidCount)}</strong>
                </p>
              </div>
              <ol className={styles.pkColumns} aria-label="Tagihan per jam">
                {hourBars.map((bar) => (
                  <li
                    key={bar.hour}
                    title={`${hourLabel(bar.hour)} · ${bar.orders} tagihan`}
                    data-level={bar.level}
                    style={{ height: `${bar.height}%` }}
                  >
                    <span className="srOnly">
                      {hourLabel(bar.hour)}: {bar.orders} tagihan
                    </span>
                  </li>
                ))}
              </ol>
            </div>
            <div className={styles.pkInset}>
              <dl>
                <div>
                  <dt>Jam ramai</dt>
                  <dd>{peak ? hourLabel(peak.hour) : '–'}</dd>
                </div>
                <div>
                  <dt>Saluran utama</dt>
                  <dd>{topChannel ?? '–'}</dd>
                </div>
                <div>
                  <dt>Diskon</dt>
                  <dd>{compactRupiah(discountTotal)}</dd>
                </div>
              </dl>
              <p>
                Lihat pola jam dan saluran lebih rinci.{' '}
                {onNavigateTab ? (
                  <button type="button" onClick={() => onNavigateTab('reports')}>
                    Buka laporan
                  </button>
                ) : null}
              </p>
            </div>
          </section>
        )}
        <section className={`${styles.pkCard} ${styles.productsPanel}`} aria-label="Menu terlaris">
          <header className={styles.pkCardHead}>
            <span className={styles.pkChip} aria-hidden="true">
              <UtensilsCrossed size={15} strokeWidth={2} />
            </span>
            <h2 className={styles.pkLabel}>Menu terlaris</h2>
            {onNavigateTab && (
              <button
                type="button"
                className={styles.pkGhostPill}
                onClick={() => onNavigateTab('catalog')}
              >
                Semua menu
                <ChevronRight size={14} strokeWidth={2} aria-hidden="true" />
              </button>
            )}
          </header>
          {topThreeProducts.length ? (
            <>
              <div className={styles.pkValueRow}>
                <strong className={styles.pkValue}>
                  {topProductsRevenue > 0
                    ? rupiah(topProductsRevenue)
                    : `${number(topProductsQuantity)} porsi`}
                </strong>
                <span
                  className={`${styles.pkDelta} ${topProductsShare !== null ? styles.positive : ''}`}
                >
                  {topProductsShare !== null
                    ? `${topProductsShare}% dari omzet`
                    : `${number(topProductsQuantity)} porsi`}
                </span>
              </div>
              <p className={styles.pkCaption}>
                Kontribusi {topThreeProducts.length} menu teratas ·{' '}
                <strong>{number(topProductsQuantity)} porsi</strong> terjual.
              </p>
              <ol className={styles.productList}>
                {topThreeProducts.map((product, i) => {
                  const share =
                    product.revenue != null && totalRevenue > 0
                      ? Math.round((Number(product.revenue) / totalRevenue) * 100)
                      : null;
                  const categoryText = topCategoryLabel(product.category);
                  return (
                    <li
                      className={styles.productRow}
                      aria-label={`Urutan ${i + 1}`}
                      key={`${product.product_id}-${i}`}
                    >
                      <span
                        className={styles.productRank}
                        data-rank={i + 1}
                        aria-hidden="true"
                      >
                        0{i + 1}
                      </span>
                      <div className={styles.productImage}>
                        <ProductImage
                          name={product.name}
                          imageUrl={product.image_url}
                        />
                      </div>
                      <div className={styles.productMeta}>
                        <strong className={styles.productNameText}>
                          {product.name}
                        </strong>
                        <span className={styles.productSubMeta}>
                          {categoryText ? `${categoryText} · ` : ''}
                          {number(Number(product.quantity))} porsi
                        </span>
                      </div>
                      <div className={styles.productMetrics}>
                        <strong className={styles.productRevenue}>
                          {product.revenue != null
                            ? rupiah(Number(product.revenue))
                            : `${number(Number(product.quantity))} porsi`}
                        </strong>
                        {share !== null && (
                          <span
                            className={styles.productSharePill}
                            data-top={i === 0 || undefined}
                          >
                            {share}%
                          </span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </>
          ) : (
            <div className={styles.empty}>
              <Illustration kind="orders" compact />
              <p>Belum ada menu terjual di rentang ini.</p>
            </div>
          )}
        </section>
        <section className={`${styles.pkCard} ${styles.pkMix}`} aria-label="Cara bayar">
          <header className={styles.pkCardHead}>
            <span className={styles.pkChip} aria-hidden="true">
              <CreditCard size={15} strokeWidth={2} />
            </span>
            <span className={styles.pkLabel}>Cara bayar</span>
            <span className={styles.pkAside}>
              <strong>{number(paymentCount)}</strong> pembayaran
            </span>
          </header>
          {paymentRows.length ? (
            <>
              <div className={styles.pkSplitBar} aria-hidden="true">
                {paymentRows.map((row, index) => (
                  <span key={row.key} data-tone={index} style={{ flexGrow: Number(row.total) }} />
                ))}
              </div>
              <ul className={styles.pkMixList}>
                {paymentRows.map((row, index) => (
                  <li key={row.key}>
                    <span className={styles.pkMixName}>
                      <i data-tone={index} aria-hidden="true" />
                      {row.label}
                      <small>{number(Number(row.count))}×</small>
                    </span>
                    <strong>{rupiah(Number(row.total))}</strong>
                    <span className={styles.pkMixShare}>{row.share}%</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className={styles.pkMuted}>Belum ada pembayaran di rentang ini.</p>
          )}
        </section>
        <section className={`${styles.pkCard} ${styles.pkTypes}`} aria-label="Pesanan per tipe">
          <header className={styles.pkCardHead}>
            <span className={styles.pkChip} aria-hidden="true">
              <ShoppingBag size={15} strokeWidth={2} />
            </span>
            <span className={styles.pkLabel}>Pesanan per tipe</span>
            <span className={styles.pkAside}>lunas</span>
          </header>
          <div className={styles.pkValueRow}>
            <strong className={styles.pkValue}>{number(typeTotal)}</strong>
            <span className={styles.pkDelta}>pesanan</span>
          </div>
          <ul className={styles.pkTypeGrid}>
            {typeRows.map((row, index) => (
              <li key={row.type} data-empty={row.orders === 0 || undefined}>
                <span className={styles.pkTypeName}>
                  <i data-tone={index} aria-hidden="true" />
                  {row.label}
                </span>
                <strong>{number(row.orders)}</strong>
                <span className={styles.pkTypeMeta}>
                  {row.share}% · {compactRupiah(row.revenue)}
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section className={`${styles.pkCard} ${styles.pkBills}`} aria-label="Tagihan terbuka">
          <header className={styles.pkCardHead}>
            <span className={styles.pkChip} aria-hidden="true">
              <ReceiptText size={15} strokeWidth={2} />
            </span>
            <span className={styles.pkLabel}>Tagihan terbuka</span>
            {onNavigateTab && (
              <button
                type="button"
                className={styles.pkGhostPill}
                onClick={() => onNavigateTab('orders')}
              >
                Lihat pesanan
                <ChevronRight size={14} strokeWidth={2} aria-hidden="true" />
              </button>
            )}
          </header>
          <div className={styles.pkValueRow}>
            <strong className={styles.pkValue}>{number(openBills.length)}</strong>
            <span className={styles.pkDelta}>
              {openBills.length ? `${rupiah(openBillTotal)} belum dibayar` : 'semua lunas'}
            </span>
          </div>
          {openBills.length ? (
            <ul className={styles.pkBillList}>
              {openBills.slice(0, 4).map((bill) => {
                const billLabel =
                  bill.order_type === 'dine_in' && bill.table_number
                    ? `Meja ${bill.table_number}`
                    : orderTypeLabel(bill.order_type);
                return (
                  <li key={String(bill.id)}>
                    <button
                      type="button"
                      className={styles.pkBillBtn}
                      aria-haspopup="dialog"
                      onClick={() => setSelectedBillId(String(bill.id))}
                    >
                      <span className={styles.pkBillName}>
                        <strong>{billLabel}</strong>
                        <small>{bill.customer_name || 'Tanpa nama'}</small>
                      </span>
                      <span className={styles.pkBillAge}>
                        {billAge(bill.created_at)}
                      </span>
                      <strong className={styles.pkBillTotal}>
                        {rupiah(Number(bill.grand_total))}
                      </strong>
                      <ChevronRight
                        size={14}
                        strokeWidth={2}
                        className={styles.pkBillChevron}
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                );
              })}
              {openBills.length > 4 && (
                <li className={styles.pkBillMore}>+{openBills.length - 4} tagihan lainnya</li>
              )}
            </ul>
          ) : (
            <p className={styles.pkMuted}>Semua tagihan sudah lunas.</p>
          )}
        </section>
        <div className={styles.ordersSlot}>{orders}</div>
        {operations && (
          <div className={styles.sideBentoColumn}>
            <div className={styles.operationsSlot}>{operations}</div>
          </div>
        )}
      </div>
      {selectedBillId && (
        <ActivityDetail
          key={selectedBillId}
          orderId={selectedBillId}
          onClose={() => setSelectedBillId(null)}
        />
      )}
      <footer className={styles.note}>
        Penjualan lunas termasuk pajak dan layanan · Laba kotor belum dikurangi
        biaya operasional
      </footer>
    </div>
  );
}
