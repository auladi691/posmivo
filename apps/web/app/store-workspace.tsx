'use client';
import { useNativeOffline } from './native-offline';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  Banner,
  OfflineBanner,
} from '../components/design-system/states-feedback';
import {
  applyPwaUpdate,
  clearServiceWorkerRuntimeCaches,
  probeServerHealth,
  usePwaState,
  usePwaUpdateDeferReason,
} from './pwa-lifecycle';
import {
  initialServerSnapshot,
  serverSnapshot,
  subscribeServer,
} from './server-connection';
import type { FormEvent, ReactNode } from 'react';
import { DashboardOutlets } from './dashboard-outlets';
import { DashboardQueue } from './dashboard-queue';
import { hasBasicSales } from '@pos/contracts';
import { applyOperationalReset } from './operational-reset';
import {
  api,
  resolveProductImage,
  Row,
  setReauthenticationHandler,
  announceAuthChange,
  today,
} from './lib';
import {
  offlineQueueKey,
  offlineQueueSummary,
  readOfflineOrders,
  syncOfflineOrders,
  type OfflineQueueSummary,
} from './offline-queue';
import { AuthFrame } from './auth-frame';
import { PinLogin } from './pin-login';
import { UpgradePanel } from './upgrade-panel';
import { AllFeatures, FirstLaunch, HomeCoachMarks, PackageSummary, UpgradePrompt, type FeatureGroup, type FeatureItem } from './all-features';
import { canOpenWorkspacePage, managementSections, mobileDockIds, workspacePageId } from './workspace-navigation';
import {
  APPEARANCE_CUSTOMIZATION_ENABLED,
  brandTheme,
  applyBrandTheme,
  resolveShellBrandAccent,
} from './brand-theme';
import { roleLabels } from './ui-copy';
import { cashierDraftKey, readCashierDraft } from './cashier-draft';
import { DashboardAnalytics } from './dashboard-analytics';
import dashboardStyles from './dashboard.module.css';
import {
  AccountControl,
  ConnectionInfoSheet,
  ConnectionStatus,
  TopbarClock,
} from './workspace-header';
import {
  shiftStatus,
  ShiftActionModal,
  ShiftStatusPill,
  type ShiftModalMode,
} from './shift-control';
import { useOptionalI18n } from '../lib/design-system/i18n';
import {
  FloatingLiquidDock,
  Button,
  FormErrorsProvider,
  useTopbarScrollState,
} from '../components/design-system';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '../components/ui/tooltip';
import {
  AlertTriangle,
  ArrowLeftRight,
  Banknote,
  Bell,
  BellOff,
  BellRing,
  CheckCircle2,
  Clock,
  FileText,
  Hourglass,
  PlayCircle,
  Power,
  Printer,
  ReceiptText,
  RotateCcw,
  Store,
  Volume2,
  VolumeX,
  ArrowLeft,
  Wifi,
  WifiOff,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import { useOverlayBack } from '../lib/overlay-back';
import {
  MobileBottomSheet,
  MobileRadioFilterGroup,
  MobileTopAppBar,
  MobileTopAppBarAction,
  MobileTopAppBarActionsContext,
  useIsPhoneViewport,
} from './mobile-primitives';
import { NavIcon } from './navigation-icon';
import { SupportTickets, useSupportOutbox } from './support';
import { DashboardOperations } from './dashboard-operations';
import { DashboardActivity } from './dashboard-activity';
import { Cashier, Orders, Shifts } from './sales';
import { Catalog } from './stock';
import { Inventory } from './inventory';
import { Audit, Reports, Settings, Team } from './settings';
import {
  dashboardPeriodKey,
  dashboardPeriodStorage,
  readDashboardPeriod,
  saveDashboardPeriod,
  type DashboardPeriod,
} from './dashboard-period';
import { Notice, useFeedback, useOptionalFeedback } from './feedback';
import {
  Field,
  OutletPicker,
  PasswordField,
  Modal,
} from './components';
import { EmptyBlock as Empty } from '../components/design-system/data-table';
import { SelfOrderAlert } from './self-order-alert';

const dataCache = new Map<string, { data: Row; updatedAt: number }>();
const pendingRequests = new Map<string, Promise<Row>>();
const lastPersistedAt = new Map<string, number>();
const dataCacheTtl = 180_000;
const sessionCacheMaxAge = 30 * 60_000;
const sessionCachePrefix = 'posmivo:data:v1:';
let dataCacheGeneration = 0;

export function readCachedData(cacheKey: string) {
  const memory = dataCache.get(cacheKey);
  if (memory) return memory;
  if (typeof window === 'undefined') return undefined;
  try {
    const raw = sessionStorage.getItem(`${sessionCachePrefix}${cacheKey}`);
    if (!raw) return undefined;
    const cached = JSON.parse(raw) as { data: Row; updatedAt: number };
    if (
      !cached?.updatedAt ||
      Date.now() - cached.updatedAt > sessionCacheMaxAge
    ) {
      sessionStorage.removeItem(`${sessionCachePrefix}${cacheKey}`);
      return undefined;
    }
    dataCache.set(cacheKey, cached);
    return cached;
  } catch {
    return undefined;
  }
}

export function writeCachedData(cacheKey: string, data: Row) {
  const cached = { data, updatedAt: Date.now() };
  dataCache.set(cacheKey, cached);
  if (typeof window === 'undefined') return;
  // Throttled writes drop the persisted copy so a reload refetches instead of showing older data.
  if (cached.updatedAt - (lastPersistedAt.get(cacheKey) ?? 0) < 30_000) {
    try {
      sessionStorage.removeItem(`${sessionCachePrefix}${cacheKey}`);
    } catch {}
    return;
  }
  try {
    const serialized = JSON.stringify(cached);
    if (serialized.length <= 750_000) {
      sessionStorage.setItem(`${sessionCachePrefix}${cacheKey}`, serialized);
      lastPersistedAt.set(cacheKey, cached.updatedAt);
    }
  } catch {}
}

function clearDataCache() {
  dataCacheGeneration++;
  dataCache.clear();
  pendingRequests.clear();
  lastPersistedAt.clear();
  if (typeof window === 'undefined') return;
  try {
    for (let index = sessionStorage.length - 1; index >= 0; index--) {
      const key = sessionStorage.key(index);
      if (key?.startsWith(sessionCachePrefix)) sessionStorage.removeItem(key);
    }
  } catch {}
}

function prepareOperationalContext(context: Row) {
  if (applyOperationalReset(context, localStorage, sessionStorage)) {
    clearDataCache();
    if ('caches' in window)
      void caches
        .keys()
        .then((names) =>
          Promise.all(
            names
              .filter((name) => name.startsWith('posmivo-images-'))
              .map((name) => caches.delete(name)),
          ),
        )
        .catch(() => {});
  }
  return context;
}

const prewarmedCatalogUrls = new Set<string>();

function prewarmProductImages(products: unknown) {
  if (typeof Image === 'undefined' || !Array.isArray(products)) return;
  const run = () => {
    let warmed = 0;
    for (const product of products) {
      if (warmed >= 12) break;
      if (!product || product.active === false) continue;
      const url = resolveProductImage(
        typeof product.name === 'string' ? product.name : undefined,
        typeof product.image_url === 'string' ? product.image_url : null,
      );
      warmed++;
      if (prewarmedCatalogUrls.has(url)) continue;
      prewarmedCatalogUrls.add(url);
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
    }
  };
  if (typeof window === 'undefined') return;
  const idle = (
    window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    }
  ).requestIdleCallback;
  if (typeof idle === 'function') {
    idle(run, { timeout: 2000 });
  } else {
    window.setTimeout(run, 400);
  }
}

function warmPageData(tab: string, me: Row) {
  tab = workspacePageId(tab);
  const paths: Record<string, string[]> = {
    dashboard: ['/dashboard?days=7'],
    cashier: hasBasicSales(me.user.subscription?.package)
      ? ['/catalog?sellable=true']
      : ['/catalog?sellable=true', '/table-orders'],
    orders: ['/sales'],
    shifts: ['/shifts'],
    catalog: ['/catalog'],
    inventory: ['/inventory?view=stock'],
    reports: [`/reports?from=${today()}&to=${today()}`],
    team: ['/team'],
    settings: [
      '/settings',
      ...(me.user.permissions?.includes('catalog.read')
        ? ['/catalog?categoriesOnly=true']
        : []),
    ],
    audit: ['/audit'],
  };
  for (const path of paths[tab] ?? []) {
    const key = `${me.user.sub}:${me.user.outletId}:${path}`;
    if (
      pendingRequests.has(key) ||
      Date.now() - (readCachedData(key)?.updatedAt ?? 0) < dataCacheTtl
    )
      continue;
    const generation = dataCacheGeneration;
    const request = api(path);
    pendingRequests.set(key, request);
    void request
      .then((data) => {
        if (generation === dataCacheGeneration) {
          writeCachedData(key, data);
          if (path === '/catalog?sellable=true') {
            prewarmProductImages(data?.products);
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        if (pendingRequests.get(key) === request) pendingRequests.delete(key);
      });
  }
}

type Context = {
  me: Row;
  refresh: () => Promise<void>;
  version: number;
  changed: (prefixes?: string[]) => void;
  goTo: (tab: string) => void;
  can: (key: string) => boolean;
  has: (key: string) => boolean;
  online: boolean;
  connectionOnline?: boolean;
  offlineQueue: OfflineQueueSummary;
  refreshOfflineQueue: () => void;
  syncOfflineQueue: () => Promise<void>;
  openAllMenus?: () => void;
  openWorkMenus?: () => void;
  workspacePages?: readonly string[];
  dockPages?: readonly string[];
  backFromMobilePage?: () => void;
  shiftControl?: ReactNode;
  openConnectionInfo?: () => void;
  openOutletPicker?: () => void;
  openShiftModal?: (mode: ShiftModalMode | 'auto') => void;
  notificationsControl?: ReactNode;
  notificationsHomeControl?: ReactNode;
  openUpgrade?: () => void;
};

export const AppContext = createContext<Context>(null!);
export const useApp = () => useContext(AppContext);
export function useData(path: string, interval = 0) {
  const { version, me } = useApp();
  const cacheKey = `${me.user.sub}:${me.user.outletId}:${path}`;
  const activeKey = useRef(cacheKey);
  activeKey.current = cacheKey;
  const lastDataKey = useRef(cacheKey);
  const [data, setData] = useState<Row | null>(
      () => (path ? readCachedData(cacheKey)?.data : null) ?? null,
    ),
    [error, setError] = useState('');
  const reload = useCallback(async () => {
    if (!path) return false;
    const generation = dataCacheGeneration;
    let request = pendingRequests.get(cacheKey);
    if (!request) {
      request = api(path);
      pendingRequests.set(cacheKey, request);
    }
    try {
      const next = await request;
      if (generation !== dataCacheGeneration) return false;
      writeCachedData(cacheKey, next);
      if (activeKey.current === cacheKey) {
        setData(next);
        setError('');
      }
      return true;
    } catch (e) {
      if (activeKey.current === cacheKey) setError((e as Error).message);
      return false;
    } finally {
      if (pendingRequests.get(cacheKey) === request)
        pendingRequests.delete(cacheKey);
    }
  }, [cacheKey, path]);
  useEffect(() => {
    if (!path) {
      setData(null);
      setError('');
      lastDataKey.current = cacheKey;
      return;
    }
    const cached = readCachedData(cacheKey);
    if (cached) setData(cached.data);
    else if (lastDataKey.current !== cacheKey) setData(null);
    lastDataKey.current = cacheKey;
    if (!cached || Date.now() - cached.updatedAt >= dataCacheTtl) void reload();
    const timer = interval
      ? setInterval(() => {
          if (document.visibilityState === 'visible') void reload();
        }, interval)
      : undefined;
    return () => clearInterval(timer);
  }, [cacheKey, path, reload, interval, version]);
  return { data, error, reload };
}
export function ErrorLine({ error }: { error: string }) {
  const feedback = useOptionalFeedback();
  const previous = useRef('');
  useEffect(() => {
    if (error && error !== previous.current) feedback?.notify(error, 'error');
    previous.current = error;
  }, [error, feedback]);
  return error && !feedback ? <Notice>{error}</Notice> : null;
}
export function Form({
  id,
  children,
  submit,
  label = 'Simpan',
  busyLabel = 'Menyimpan…',
  onDone,
  onBusyChange,
  inlineFeedback = false,
  successMessage = 'Perubahan tersimpan.',
}: {
  id?: string;
  children: ReactNode;
  submit: (data: Row) => Promise<unknown>;
  label?: string;
  busyLabel?: string;
  onDone?: () => void | Promise<void>;
  onBusyChange?: (busy: boolean) => void;
  inlineFeedback?: boolean;
  successMessage?: string | null;
}) {
  const { notify } = useFeedback();
  const [success, setSuccess] = useState('');
  const sending = useRef(false);
  const saved = useRef(false);
  const [refreshOnly, setRefreshOnly] = useState(false);
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const formRef = useRef<HTMLFormElement>(null);
  const clearFieldError = useCallback(
    (name: string) =>
      setFieldErrors(({ [name]: _cleared, ...rest }) => rest),
    [],
  );
  useEffect(() => {
    // Server rejected specific fields: move focus to the first one so long forms stay navigable.
    const first = Object.keys(fieldErrors)[0];
    const form = formRef.current;
    if (!first || !form) return;
    const control =
      'input:not([type=hidden]), select, textarea, [data-slot="select-trigger"], button';
    // Next frame: a section may first need to reveal the field (e.g. switch a hidden tab).
    const frame = requestAnimationFrame(() => {
      const key = CSS.escape(first);
      const named = form.querySelector<HTMLElement>(`[name="${key}"]`);
      const target =
        named && named.getAttribute('type') !== 'hidden'
          ? named
          : (form.querySelector(`[data-field-name="${key}"]`) ??
              named?.closest('.field, .ds-field'))?.querySelector<HTMLElement>(control);
      target?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [fieldErrors]);
  const focusBeforeSubmit = useRef<HTMLElement | null>(null);
  useEffect(() => {
    // The submit button is disabled while saving, which drops focus to <body>; put it back.
    if (!busy && document.activeElement === document.body)
      focusBeforeSubmit.current?.focus();
  }, [busy]);
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending.current) return;
    sending.current = true;
    const form = e.currentTarget;
    focusBeforeSubmit.current =
      (e.nativeEvent as SubmitEvent).submitter ?? (document.activeElement as HTMLElement | null);
    setBusy(true);
    setError('');
    setFieldErrors({});
    setSuccess('');
    try {
      onBusyChange?.(true);
      if (!saved.current) {
        await submit(Object.fromEntries(new FormData(form)));
        saved.current = true;
      }
      await onDone?.();
      saved.current = false;
      setRefreshOnly(false);
      if (successMessage) {
        if (inlineFeedback) setSuccess(successMessage);
        else notify(successMessage);
      }
    } catch (e) {
      setRefreshOnly(saved.current);
      // Inputs are uncontrolled and never reset here, so the user's entries survive a failed save.
      if (!saved.current)
        setFieldErrors((e as { fieldErrors?: Record<string, string> }).fieldErrors ?? {});
      setError(
        saved.current
          ? 'Data sudah tersimpan. Muat ulang tampilan tanpa menyimpan lagi.'
          : (e as Error).message,
      );
    } finally {
      setBusy(false);
      sending.current = false;
      onBusyChange?.(false);
    }
  }
  return (
    <form
      ref={formRef}
      id={id}
      onSubmit={send}
      aria-busy={busy}
      noValidate={refreshOnly}
      onInvalidCapture={(event) => {
        if (inlineFeedback) event.preventDefault();
        const input = event.target as HTMLInputElement;
        const firstInvalid = Array.from(event.currentTarget.elements).find(
          (element) => 'willValidate' in element && element.willValidate &&
            'validity' in element && !(element.validity as ValidityState).valid,
        );
        if (input !== firstInvalid) return;
        const focusInvalid = () => {
          const target = input.closest('.field')?.querySelector<HTMLElement>(
            '[data-slot="select-trigger"]',
          ) ?? input;
          target.focus();
        };
        if (inlineFeedback) {
          setSuccess('');
          focusInvalid();
          return;
        }
        notify(
          'Lengkapi kolom yang ditandai, ya.',
          'warning',
          undefined,
          { title: 'Isian belum lengkap', onDismiss: focusInvalid },
        );
      }}
    >
      <FormErrorsProvider value={{ errors: fieldErrors, clear: clearFieldError }}>
        {children}
      </FormErrorsProvider>
      {error && <Notice>{error}</Notice>}
      {inlineFeedback && success && <Notice tone="success">{success}</Notice>}
      <div className="formFooter">
        <Button type="submit" loading={busy}>
          {busy
            ? refreshOnly
              ? 'Memuat ulang…'
              : busyLabel
            : refreshOnly
              ? 'Muat ulang tampilan'
              : label}
        </Button>
      </div>
    </form>
  );
}
const nav = [
  ['dashboard', 'Ringkasan', '01', 'reports.read', 'reports'],
  ['cashier', 'Kasir', '02', 'orders.create', 'catalog'],
  ['orders', 'Pesanan', '03', 'catalog.read', ''],
  ['shifts', 'Shift & kas', '04', 'sales.create', ''],
  ['catalog', 'Menu & resep', '05', 'catalog.read', 'catalog'],
  ['inventory', 'Persediaan', '06', 'inventory.read', 'inventory'],
  ['reports', 'Laporan', '07', 'reports.read', 'reports'],
  ['team', 'Tim & akses', '08', 'users.manage', ''],
  ['manage', 'Kelola toko', '09', '', ''],
  ['settings', 'Pengaturan outlet', '09', 'settings.manage', ''],
  ['subscription', 'Langganan', '13', 'settings.manage', ''],
  ['audit', 'Jejak aktivitas', '10', 'audit.read', ''],
  ['support', 'Bantuan', '11', '', ''],
  ['account', 'Akun', '', '', ''],
  ['notifications', 'Notifikasi', '', '', ''],
] as const;
function heroGreeting() {
  const hour = new Date().getHours();
  if (hour >= 4 && hour < 11) return 'Selamat pagi';
  if (hour >= 11 && hour < 15) return 'Selamat siang';
  if (hour >= 15 && hour < 18) return 'Selamat sore';
  return 'Selamat malam';
}

function defaultTabForRole(role: string) {
  if (role === 'cashier') return 'cashier';
  if (role === 'waiter' || role === 'staff') return 'orders';
  return 'dashboard';
}
type NavIconName =
  | 'dashboard'
  | 'cashier'
  | 'orders'
  | 'shifts'
  | 'catalog'
  | 'inventory'
  | 'reports'
  | 'team'
  | 'settings'
  | 'audit'
  | 'support'
  | 'manage'
  | 'subscription'
  | 'account'
  | 'notifications';
const navCompactLabels: Record<NavIconName, string> = {
  dashboard: 'Beranda',
  cashier: 'Kasir',
  orders: 'Pesanan',
  shifts: 'Shift',
  catalog: 'Menu',
  inventory: 'Stok',
  reports: 'Laporan',
  team: 'Tim',
  settings: 'Pengaturan outlet',
  audit: 'Jejak',
  support: 'Bantuan',
  manage: 'Kelola toko',
  subscription: 'Langganan',
  account: 'Akun',
  notifications: 'Notifikasi',
};
const navGroups: ReadonlyArray<{
  label: string;
  ids: readonly NavIconName[];
}> = [
  { label: 'Utama', ids: ['dashboard', 'cashier', 'orders'] },
  { label: 'Operasional', ids: ['shifts', 'catalog', 'inventory'] },
  { label: 'Pengelolaan', ids: ['reports', 'manage'] },
];
const notificationCategoryLabels: Record<string, string> = {
  all: 'Semua',
  unread: 'Belum dibaca',
  orders: 'Pesanan',
  inventory: 'Stok',
  operations: 'Operasional',
  device: 'Perangkat',
};

function NotificationGlyph({
  category,
  kind,
}: {
  category: string;
  kind: string;
}) {
  const iconProps = { size: 18, strokeWidth: 1.75, 'aria-hidden': true as const };
  if (kind === 'order_new') return <ReceiptText {...iconProps} />;
  if (kind === 'order_ready') return <BellRing {...iconProps} />;
  if (kind === 'order_served') return <CheckCircle2 {...iconProps} />;
  if (kind === 'payment_partial' || kind === 'payment_paid')
    return <Banknote {...iconProps} />;
  if (kind === 'stock_expiry') return <Hourglass {...iconProps} />;
  if (kind === 'stock_low') return <AlertTriangle {...iconProps} />;
  if (
    kind === 'print_agent_offline' ||
    kind === 'print_failed' ||
    category === 'device'
  )
    return <Printer {...iconProps} />;
  if (kind === 'shift.opened') return <PlayCircle {...iconProps} />;
  if (kind === 'shift.closed') return <Clock {...iconProps} />;
  if (kind === 'shift.cash_movement') return <ArrowLeftRight {...iconProps} />;
  if (kind === 'sale_reversal') return <RotateCcw {...iconProps} />;
  return <FileText {...iconProps} />;
}

function SoundIcon({ enabled }: { enabled: boolean }) {
  return enabled ? (
    <Volume2 size={18} strokeWidth={1.75} aria-hidden="true" />
  ) : (
    <VolumeX size={18} strokeWidth={1.75} aria-hidden="true" />
  );
}

function DeviceNotificationIcon({ enabled }: { enabled: boolean }) {
  return enabled ? (
    <Bell size={18} strokeWidth={1.75} aria-hidden="true" />
  ) : (
    <BellOff size={18} strokeWidth={1.75} aria-hidden="true" />
  );
}

function notificationTime(value: string) {
  const delta = new Date(value).getTime() - Date.now();
  const minute = Math.round(delta / 60_000);
  const formatter = new Intl.RelativeTimeFormat('id-ID', { numeric: 'auto' });
  if (Math.abs(minute) < 60) return formatter.format(minute, 'minute');
  const hour = Math.round(minute / 60);
  if (Math.abs(hour) < 24) return formatter.format(hour, 'hour');
  return formatter.format(Math.round(hour / 24), 'day');
}

function notificationDayLabel(value: string) {
  const format = (date: Date) =>
    new Intl.DateTimeFormat('en-CA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      timeZone: 'Asia/Jakarta',
    }).format(date);
  const current = format(new Date(value));
  if (current === format(new Date())) return 'Hari ini';
  if (current === format(new Date(Date.now() - 86_400_000))) return 'Kemarin';
  return 'Sebelumnya';
}

export function playNotificationTone(kind: 'order' | 'alert' = 'order') {
  const AudioContextClass =
    window.AudioContext ??
    (window as typeof window & { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioContextClass) return;
  const context = new AudioContextClass();
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = kind === 'order' ? 'sine' : 'triangle';
  oscillator.frequency.value = kind === 'order' ? 660 : 440;
  gain.gain.setValueAtTime(0.0001, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.08, context.currentTime + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.16);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + 0.17);
  oscillator.addEventListener('ended', () => void context.close());
}

const announcedNotificationIds = new Set<string>();
let notificationBaselineLoaded = false;

function NotificationCenter({
  variant = 'default',
  currentPage = false,
}: {
  variant?: 'default' | 'mobile' | 'home' | 'page';
  currentPage?: boolean;
} = {}) {
  const { goTo } = useApp();
  const { notify } = useFeedback();
  const { data, error, reload } = useData('/notifications', 30_000);
  const popoverWrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState('all');
  const [readError, setReadError] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [devicePermission, setDevicePermission] = useState<
    NotificationPermission | 'unsupported'
  >('unsupported');

  const isPhone = useIsPhoneViewport();
  const isPage = variant === 'page';
  const opensPage = isPhone || variant === 'mobile' || variant === 'home';

  useOverlayBack(open && !opensPage, () => setOpen(false));

  useEffect(() => {
    setSoundEnabled(localStorage.getItem('pos-notification-sound') === 'on');
    setDevicePermission(
      typeof Notification === 'undefined'
        ? 'unsupported'
        : Notification.permission,
    );
  }, []);
  /* Panel popover: tutup saat klik di luar atau Escape, fokus kembali ke lonceng */
  useEffect(() => {
    if (!open || opensPage) return;
    const onPointerDown = (event: PointerEvent) => {
      if (
        popoverWrapRef.current &&
        !popoverWrapRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus({ preventScroll: true });
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, opensPage]);
  useEffect(() => {
    if (!data?.notifications) return;
    const ids = (data.notifications as Row[]).map((item) => String(item.id));
    if (notificationBaselineLoaded) {
      const newItems = (data.notifications as Row[]).filter(
        (item) => !item.read_at && !announcedNotificationIds.has(String(item.id)),
      );
      for (const id of ids) announcedNotificationIds.add(id);
      const latest = newItems[0];
      // Pesanan mandiri sudah punya popup + bunyi sendiri (SelfOrderAlert); hindari dialog ganda.
      const inApp = newItems.filter((item) => item.kind !== 'self_order_new');
      const hasNewHighPriority = inApp.some(
        (item) => item.priority === 'high',
      );
      if (soundEnabled && hasNewHighPriority) {
        const highPriorityItem = inApp.find(
          (item) => item.priority === 'high',
        );
        playNotificationTone(
          highPriorityItem?.category === 'orders' ? 'order' : 'alert',
        );
      }
      if (inApp[0])
        notify(
          String(inApp[0].title),
          inApp[0].kind === 'order_ready'
            ? 'success'
            : inApp[0].priority === 'high' && inApp[0].category !== 'orders'
              ? 'error'
              : 'info',
        );
      if (latest) {
        if (
          devicePermission === 'granted' &&
          typeof Notification !== 'undefined' &&
          document.visibilityState !== 'visible'
        ) {
          const systemNotification = new Notification(String(latest.title), {
            body: String(latest.message),
            tag: String(latest.id),
          });
          systemNotification.onclick = () => {
            window.focus();
            if (latest.route) goTo(String(latest.route));
            systemNotification.close();
          };
        }
      }
    } else {
      for (const id of ids) announcedNotificationIds.add(id);
      notificationBaselineLoaded = true;
    }
  }, [data?.notifications, devicePermission, goTo, notify, soundEnabled]);

  const items: Row[] = (data?.notifications ?? []).filter((item: Row) => {
    if (category === 'all') return true;
    if (category === 'unread') return !item.read_at;
    return item.category === category;
  });
  const unreadCount = Number(data?.unreadCount ?? 0);
  const availableCategories = ['all', 'unread'].concat(
    ['orders', 'inventory', 'operations', 'device'].filter((key) =>
      (data?.notifications ?? []).some((item: Row) => item.category === key),
    ),
  );
  const groupedItems = items.reduce<Array<{ label: string; items: Row[] }>>(
    (groups, item) => {
      const label = notificationDayLabel(String(item.created_at));
      const current = groups.find((group) => group.label === label);
      if (current) current.items.push(item);
      else groups.push({ label, items: [item] });
      return groups;
    },
    [],
  );

  async function markRead(item?: Row) {
    setReadError('');
    try {
      if (!item || !item.read_at) {
        await api(item ? `/notifications/${item.id}/read` : '/notifications/read-all', 'POST', {});
        await reload();
      }
      if (item?.route) goTo(String(item.route));
      if (item) setOpen(false);
    } catch {
      setReadError('Notifikasi belum bisa ditandai dibaca. Coba lagi.');
    }
  }

  return (
    <div className="notificationCenter topbarPopoverWrap" ref={popoverWrapRef}>
      {!isPage && <button
        ref={triggerRef}
        type="button"
        className={
          variant === 'default'
            ? 'notificationTrigger'
            : `mtaActionBtn${variant === 'home' ? ' is-glass' : ''}`
        }
        aria-label={
          unreadCount ? `Notifikasi, ${unreadCount} belum dibaca` : 'Notifikasi'
        }
        aria-expanded={opensPage ? undefined : open}
        aria-current={currentPage ? 'page' : undefined}
        data-unread={unreadCount > 0 ? '' : undefined}
        title="Notifikasi"
        onClick={() => {
          if (currentPage) return;
          if (opensPage) goTo('notifications');
          else setOpen(true);
        }}
      >
        {variant === 'default' ? (
          <Bell size={20} strokeWidth={1.75} aria-hidden="true" />
        ) : (
          <span className="mtaActionIconWrap">
            <Bell size={18} strokeWidth={2.1} aria-hidden="true" />
          </span>
        )}
      </button>}
      {isPage ? (
            <section className="notificationPanel isPage" aria-label="Aktivitas terbaru">
              <header className="notificationPageSummary">
                <p>{unreadCount > 0 ? `${unreadCount} belum dibaca` : 'Semua aktivitas terbaru kedai'}</p>
              </header>
              <div className="notificationTools">
                <div className="notificationTabs" aria-label="Filter notifikasi">
                  {availableCategories.map((key) => {
                    const count =
                      key === 'all'
                        ? (data?.notifications ?? []).length
                        : key === 'unread'
                          ? unreadCount
                          : (data?.notifications ?? []).filter(
                              (item: Row) => item.category === key,
                            ).length;
                    return (
                      <button
                        type="button"
                        key={key}
                        aria-pressed={category === key}
                        onClick={() => setCategory(key)}
                      >
                        {notificationCategoryLabels[key]}
                        {count > 0 && (
                          <span className="notificationTabCount">
                            {count > 99 ? '99+' : count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <div className="notificationToolIcons">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      className="notificationMarkAll"
                      onClick={() => void markRead()}
                    >
                      Tandai dibaca
                    </button>
                  )}
                  <button
                    type="button"
                    className="notificationIconControl"
                    aria-label={
                      soundEnabled
                        ? 'Matikan suara notifikasi'
                        : 'Aktifkan suara notifikasi'
                    }
                    aria-pressed={soundEnabled}
                    title={soundEnabled ? 'Suara aktif' : 'Suara mati'}
                    onClick={() => {
                      const next = !soundEnabled;
                      setSoundEnabled(next);
                      localStorage.setItem(
                        'pos-notification-sound',
                        next ? 'on' : 'off',
                      );
                      if (next) playNotificationTone('order');
                    }}
                  >
                    <SoundIcon enabled={soundEnabled} />
                  </button>
                  {devicePermission !== 'unsupported' && (
                    <button
                      type="button"
                      className="notificationIconControl"
                      aria-label={
                        devicePermission === 'granted'
                          ? 'Notifikasi perangkat aktif'
                          : devicePermission === 'denied'
                            ? 'Notifikasi perangkat diblokir'
                            : 'Aktifkan notifikasi perangkat'
                      }
                      aria-pressed={devicePermission === 'granted'}
                      title={
                        devicePermission === 'granted'
                          ? 'Perangkat aktif'
                          : devicePermission === 'denied'
                            ? 'Diblokir oleh browser'
                            : 'Aktifkan di perangkat'
                      }
                      disabled={devicePermission === 'denied'}
                      onClick={async () => {
                        if (typeof Notification === 'undefined') return;
                        const permission = await Notification.requestPermission();
                        setDevicePermission(permission);
                        notify(
                          permission === 'granted'
                            ? 'Notifikasi perangkat aktif.'
                            : 'Notifikasi perangkat belum diizinkan.',
                          permission === 'granted' ? 'success' : 'info',
                        );
                      }}
                    >
                      <DeviceNotificationIcon
                        enabled={devicePermission === 'granted'}
                      />
                    </button>
                  )}
                </div>
              </div>
              {(readError || error) && <Notice>{readError || error}</Notice>}
              <div className="notificationList" aria-live="polite">
                {!data && !error && (
                  <p className="loadingState" role="status">
                    Memuat notifikasi…
                  </p>
                )}
                {data && items.length === 0 && (
                  <Empty title="Belum ada notifikasi" illustration="no-activity">
                    Aktivitas baru kedai akan muncul di sini.
                  </Empty>
                )}
                {groupedItems.map((group) => (
                  <section className="notificationGroup" key={group.label}>
                    {isPage ? <h2>{group.label}</h2> : <h3>{group.label}</h3>}
                    {group.items.map((item) => (
                      <button
                        type="button"
                        key={item.id}
                        className={`notificationItem ${item.read_at ? 'read' : 'unread'} ${item.priority === 'high' ? 'high' : ''}`}
                        onClick={() => void markRead(item)}
                      >
                        <span
                          className="notificationTypeIcon"
                          data-kind={String(item.kind)}
                          aria-hidden="true"
                        >
                          <NotificationGlyph
                            category={String(item.category)}
                            kind={String(item.kind)}
                          />
                        </span>
                        <span className="notificationItemContent">
                          <span className="notificationItemTitle">
                            <strong>{item.title}</strong>
                          </span>
                          <small>{item.message}</small>
                          <time dateTime={item.created_at}>
                            {notificationTime(item.created_at)}
                          </time>
                        </span>
                        {!item.read_at && (
                          <span className="notificationUnreadDot"><span className="srOnly">Belum dibaca</span></span>
                        )}
                      </button>
                    ))}
                  </section>
                ))}
              </div>
            </section>
        ) : open && !opensPage ? (
          <div
            className="topbarPopover notificationPopover"
            role="region"
            aria-labelledby="notification-title"
          >
            <section className="notificationPanel">
              <header>
                <h2 id="notification-title">Notifikasi</h2>
                <div className="notificationHeaderActions">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      className="notificationMarkAll"
                      onClick={() => void markRead()}
                    >
                      Tandai semua dibaca
                    </button>
                  )}
                  <button
                    type="button"
                    className="notificationIconControl"
                    aria-label="Tutup notifikasi"
                    title="Tutup"
                    onClick={() => setOpen(false)}
                  >
                    <X size={18} strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </div>
              </header>
              <div className="notificationTools">
                <div className="notificationTabs" aria-label="Filter notifikasi">
                  {availableCategories.map((key) => {
                    const count =
                      key === 'all'
                        ? (data?.notifications ?? []).length
                        : key === 'unread'
                          ? unreadCount
                          : (data?.notifications ?? []).filter(
                              (item: Row) => item.category === key,
                            ).length;
                    return (
                      <button
                        type="button"
                        key={key}
                        aria-pressed={category === key}
                        onClick={() => setCategory(key)}
                      >
                        {notificationCategoryLabels[key]}
                        {count > 0 && (
                          <span className="notificationTabCount">
                            {count > 99 ? '99+' : count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <div className="notificationToolIcons">
                  <button
                    type="button"
                    className="notificationIconControl"
                    aria-label={
                      soundEnabled
                        ? 'Matikan suara notifikasi'
                        : 'Aktifkan suara notifikasi'
                    }
                    aria-pressed={soundEnabled}
                    title={soundEnabled ? 'Suara aktif' : 'Suara mati'}
                    onClick={() => {
                      const next = !soundEnabled;
                      setSoundEnabled(next);
                      localStorage.setItem(
                        'pos-notification-sound',
                        next ? 'on' : 'off',
                      );
                      if (next) playNotificationTone('order');
                    }}
                  >
                    <SoundIcon enabled={soundEnabled} />
                  </button>
                  {devicePermission !== 'unsupported' && (
                    <button
                      type="button"
                      className="notificationIconControl"
                      aria-label={
                        devicePermission === 'granted'
                          ? 'Notifikasi perangkat aktif'
                          : devicePermission === 'denied'
                            ? 'Notifikasi perangkat diblokir'
                            : 'Aktifkan notifikasi perangkat'
                      }
                      aria-pressed={devicePermission === 'granted'}
                      title={
                        devicePermission === 'granted'
                          ? 'Perangkat aktif'
                          : devicePermission === 'denied'
                            ? 'Diblokir oleh browser'
                            : 'Aktifkan di perangkat'
                      }
                      disabled={devicePermission === 'denied'}
                      onClick={async () => {
                        if (typeof Notification === 'undefined') return;
                        const permission = await Notification.requestPermission();
                        setDevicePermission(permission);
                        notify(
                          permission === 'granted'
                            ? 'Notifikasi perangkat aktif.'
                            : 'Notifikasi perangkat belum diizinkan.',
                          permission === 'granted' ? 'success' : 'info',
                        );
                      }}
                    >
                      <DeviceNotificationIcon
                        enabled={devicePermission === 'granted'}
                      />
                    </button>
                  )}
                </div>
              </div>
              {(readError || error) && <Notice>{readError || error}</Notice>}
              <div className="notificationList v8-scroll-y" aria-live="polite">
                {!data && !error && (
                  <p className="loadingState" role="status">
                    Memuat notifikasi…
                  </p>
                )}
                {data && items.length === 0 && (
                  <Empty title="Belum ada notifikasi" illustration="no-activity">
                    Aktivitas baru kedai akan muncul di sini.
                  </Empty>
                )}
                {groupedItems.map((group) => (
                  <section className="notificationGroup" key={group.label}>
                    {isPage ? <h2>{group.label}</h2> : <h3>{group.label}</h3>}
                    {group.items.map((item) => (
                      <button
                        type="button"
                        key={item.id}
                        className={`notificationItem ${item.read_at ? 'read' : 'unread'} ${item.priority === 'high' ? 'high' : ''}`}
                        onClick={() => void markRead(item)}
                      >
                        <span
                          className="notificationTypeIcon"
                          data-kind={String(item.kind)}
                          aria-hidden="true"
                        >
                          <NotificationGlyph
                            category={String(item.category)}
                            kind={String(item.kind)}
                          />
                        </span>
                        <span className="notificationItemContent">
                          <span className="notificationItemTitle">
                            <strong>{item.title}</strong>
                          </span>
                          <small>{item.message}</small>
                          <time dateTime={item.created_at}>
                            {notificationTime(item.created_at)}
                          </time>
                        </span>
                        {!item.read_at && (
                          <span className="notificationUnreadDot"><span className="srOnly">Belum dibaca</span></span>
                        )}
                      </button>
                    ))}
                  </section>
                ))}
              </div>
            </section>
          </div>
        ) : null}
    </div>
  );
}
export default function Home() {
  const [proSignup, setProSignup] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [directSignup, setDirectSignup] = useState<boolean | null>(null);
  const [setupBusy, setSetupBusy] = useState(false);
  const [setupError, setSetupError] = useState('');
  useEffect(() => {
    const plan = new URLSearchParams(window.location.search).get('daftar');
    setDirectSignup(plan === 'free' || plan === 'pro');
    setProSignup(plan === 'pro');
  }, []);
  const nativeOffline = useNativeOffline();
  const { notify, confirm } = useFeedback();
  const [me, setMe] = useState<Row | null>(null),
    [initialized, setInitialized] = useState<boolean | null>(null),
    [brand, setBrand] = useState<{
      name?: string;
      logoUrl?: string;
      accentColor?: string;
      mapsUrl?: string;
    } | null>(null),
    [error, setError] = useState(''),
    [tab, setTab] = useState('dashboard'),
    [version, setVersion] = useState(0),
    [online, setOnline] = useState(true),
    [offlineQueue, setOfflineQueue] = useState<OfflineQueueSummary>({
      pending: 0,
      failed: 0,
      conflict: 0,
      total: 0,
    }),
    [connectionInfoOpen, setConnectionInfoOpen] = useState(false),
    [outletPickerOpen, setOutletPickerOpen] = useState(false),
    [outletSwitchBusy, setOutletSwitchBusy] = useState(false),
    [outletSwitchError, setOutletSwitchError] = useState(''),
    [shiftModalRequest, setShiftModalRequest] = useState<ShiftModalMode | 'auto'>(''),
    [visitedCashier, setVisitedCashier] = useState(false),
    [updateBannerDismissed, setUpdateBannerDismissed] = useState(false);
  const pwaState = usePwaState();
  const updateDeferReason = usePwaUpdateDeferReason();
  const serverConnection = useSyncExternalStore(
    subscribeServer,
    serverSnapshot,
    initialServerSnapshot,
  );
  const isPhoneViewport = useIsPhoneViewport();
  const showSidebar = !isPhoneViewport;

  const i18n = useOptionalI18n();
  const tx = (key: string, fallback: string) => {
    if (!i18n) return fallback;
    const translated = i18n.t(key);
    return !translated || translated === key ? fallback : translated;
  };
  const activeAccent = resolveShellBrandAccent(
    me?.organization?.settings?.accentColor ?? brand?.accentColor,
  );
  useEffect(() => {
    applyBrandTheme(activeAccent);
  }, [activeAccent]);
  const [signingOut, setSigningOut] = useState(false);
  const [allMenusOpen, setAllMenusOpen] = useState(false);
  const [reauthOpen, setReauthOpen] = useState(false);
  const reauthResolve = useRef<{
    resolve: () => void;
    reject: (e: Error) => void;
  } | null>(null);
  const lockSending = useRef(false);
  const authGeneration = useRef(0);
  const tabHistory = useRef<string[]>([]);
  const currentTab = useRef(tab);
  currentTab.current = tab;
  const navigateTo = useCallback((nextTab: string) => {
    if (currentTab.current !== nextTab) {
      tabHistory.current = [...tabHistory.current, currentTab.current].slice(-20);
      currentTab.current = nextTab;
      setTab(nextTab);
    }
    setError('');
  }, []);
  const committedTab = useRef(tab);
  useLayoutEffect(() => {
    if (committedTab.current === tab) return;
    committedTab.current = tab;
    if (tab === 'cashier') return;
    // Reset after the new page commits, not while the outgoing page is still mounted.
    if (window.scrollY) window.scrollTo({ top: 0, behavior: 'instant' });
    document.documentElement.removeAttribute('data-hero-scrolled');
    document.documentElement.removeAttribute('data-page-scrolled');
  }, [tab]);
  useEffect(() => {
    tabHistory.current = [];
  }, [me?.user.sub, me?.user.outletId]);
  const goBack = useCallback(() => {
    const previous = tabHistory.current.pop();
    if (!previous) return false;
    currentTab.current = previous;
    setTab(previous);
    setError('');
    return true;
  }, []);
  useEffect(() => {
    const back = (event: Event) => { if (goBack()) event.preventDefault(); };
    window.addEventListener('posmivo:back', back);
    return () => window.removeEventListener('posmivo:back', back);
  }, [goBack]);
  useTopbarScrollState();
  useEffect(() => {
    const root = document.documentElement;
    const editableFocused = () => {
      const el = document.activeElement as HTMLElement | null;
      if (!el) return false;
      if (el.tagName === 'TEXTAREA') return true;
      if (el.tagName === 'INPUT') {
        const type = (el as HTMLInputElement).type;
        return !['checkbox', 'radio', 'range', 'file', 'button', 'submit', 'reset'].includes(type);
      }
      return el.isContentEditable;
    };
    const updateViewport = () => {
      const vv = window.visualViewport;
      if (!vv) {
        root.style.removeProperty('--visual-viewport-height');
        delete root.dataset.keyboardOpen;
        return;
      }
      root.style.setProperty('--visual-viewport-height', `${Math.round(vv.height)}px`);
      const shrunk =
        window.innerHeight - vv.height > 140 ||
        (vv.height < window.screen.height * 0.72 && editableFocused());
      if (window.innerWidth < 1024 && shrunk && editableFocused()) {
        root.dataset.keyboardOpen = 'true';
      } else {
        delete root.dataset.keyboardOpen;
      }
    };
    const onFocusIn = (event: FocusEvent) => {
      updateViewport();
      const target = event.target as HTMLElement | null;
      if (window.innerWidth < 768 && target && editableFocused()) {
        window.requestAnimationFrame(() => {
          target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        });
      }
    };
    const onFocusOut = () => {
      window.setTimeout(updateViewport, 80);
    };
    updateViewport();
    window.visualViewport?.addEventListener('resize', updateViewport);
    window.addEventListener('resize', updateViewport);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    return () => {
      window.visualViewport?.removeEventListener('resize', updateViewport);
      window.removeEventListener('resize', updateViewport);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
      root.style.removeProperty('--visual-viewport-height');
      delete root.dataset.keyboardOpen;
    };
  }, []);
  const refresh = useCallback(async () => {
    const generation = authGeneration.current;
    const context = await api('/auth/me');
    if (generation !== authGeneration.current) return;
    clearDataCache();
    setMe(prepareOperationalContext(context));
    if (context.organization) {
      setBrand({
        name: context.organization.name,
        logoUrl: context.organization.settings?.logoUrl,
        accentColor: context.organization.settings?.accentColor,
        mapsUrl: context.organization.settings?.mapsUrl,
      });
    }
  }, []);
  const refreshOfflineQueue = useCallback(() => {
    if (!me) return;
    setOfflineQueue(
      offlineQueueSummary(
        readOfflineOrders(offlineQueueKey(me.user.sub, me.user.outletId)),
      ),
    );
  }, [me]);
  const syncOfflineQueue = useCallback(async () => {
    if (!me || !navigator.onLine || serverSnapshot().state === 'unavailable') {
      return;
    }
    const key = offlineQueueKey(me.user.sub, me.user.outletId);
    const queued = readOfflineOrders(key);
    if (!queued.some((item) => item.syncStatus === 'pending')) {
      refreshOfflineQueue();
      return;
    }
    const result = await syncOfflineOrders(key, async (item) => {
      const deviceId = String(item.body.deviceId ?? '');
      await api('/devices', 'POST', {
        id: deviceId,
        name: 'Kasir web',
        platform: 'web',
      });
      await api(item.kind === 'paid_sale' ? '/sales' : '/table-orders', 'POST', item.body, item.idempotencyKey);
    });
    setOfflineQueue(result.summary);
    if (result.synced) {
      clearDataCache();
      setVersion((value) => value + 1);
      notify(
        `${result.synced} pesanan yang tersimpan di perangkat telah dikirim.`,
      );
    }
  }, [me, notify, refreshOfflineQueue]);
  useEffect(() => {
    refreshOfflineQueue();
  }, [refreshOfflineQueue]);
  useEffect(() => {
    if (
      online &&
      serverConnection.state !== 'unavailable' &&
      offlineQueue.pending &&
      !window.__posmivoNative?.offline
    )
      void syncOfflineQueue();
  }, [
    online,
    serverConnection.state,
    offlineQueue.pending,
    syncOfflineQueue,
  ]);
  useEffect(() => {
    if (!me || window.__posmivoNative?.offline) return;
    const triggerProbe = (force = false) => {
      if (document.visibilityState !== 'visible' || !navigator.onLine) return;
      const snap = serverSnapshot();
      const age =
        Date.now() -
        (snap.state === 'connected' ? snap.lastSuccess : snap.lastAttempt);
      if (
        !force &&
        age < (snap.state === 'connected' ? 45_000 : 15_000)
      )
        return;
      void probeServerHealth(force);
    };
    const onOnline = () => triggerProbe(true);
    const onResume = () => triggerProbe(false);
    const timer = window.setInterval(onResume, 20_000);
    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onResume);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onResume);
    };
  }, [me]);
  const signOut = useCallback(async (inlineFeedback = false) => {
    if (lockSending.current) return;
    if (inlineFeedback) setSetupError('');
    lockSending.current = true;
    setSigningOut(true);
    authGeneration.current++;
    reauthResolve.current?.reject(
      new Error('Kamu sudah keluar. Masuk lagi untuk lanjut.'),
    );
    reauthResolve.current = null;
    setReauthOpen(false);

    try {
      await api('/auth/logout', 'POST', {});
      try {
        if (me)
          localStorage.removeItem(
            cashierDraftKey(me.user.sub, me.user.outletId),
          );
      } catch {}
      setMe(null);
      setProSignup(false);
      setUpgradeOpen(false);
      clearDataCache();
      clearServiceWorkerRuntimeCaches();
      setError('');
      announceAuthChange();
    } catch (cause) {
      const message = (cause as Error).message ||
        'Belum dapat keluar. Periksa koneksi, lalu coba lagi.';
      if (inlineFeedback) setSetupError(message);
      else notify(message, 'error');
    } finally {
      lockSending.current = false;
      setSigningOut(false);
    }
  }, [me, notify]);
  const requestSignOut = () => {
    const draft =
      me &&
      readCashierDraft(
        localStorage,
        cashierDraftKey(me.user.sub, me.user.outletId),
      );
    let hasPendingVerification = false;
    try {
      hasPendingVerification = Boolean(
        me && localStorage.getItem(`pos-pending-${me.user.sub}-${me.user.outletId}`),
      );
    } catch {}
    const queuedCount = offlineQueue.total;
    if (!draft && !queuedCount && !hasPendingVerification) {
      void signOut();
      return;
    }
    const notes: string[] = [];
    if (draft) {
      notes.push('Draft pesanan di keranjang aktif akan dihapus saat keluar.');
    }
    if (queuedCount > 0) {
      notes.push(
        `${queuedCount} pesanan offline di perangkat tetap disimpan terpisah untuk akun dan outlet ini sampai dikirim.`,
      );
    }
    if (hasPendingVerification) {
      notes.push(
        'Ada transaksi yang statusnya belum terkonfirmasi di perangkat dan tetap tersimpan per akun sampai diperiksa.',
      );
    }
    confirm({
      title: draft ? 'Keluar dan hapus draft?' : 'Keluar saat ada data lokal?',
      description: notes.join(' '),
      actionLabel: 'Keluar',
      successMessage: 'Kamu sudah keluar.',
      action: signOut,
    });
  };
  useEffect(() => {
    if (!me) {
      setReauthenticationHandler(undefined);
      return;
    }
    setReauthenticationHandler(
      () =>
        new Promise<void>((resolve, reject) => {
          reauthResolve.current = { resolve, reject };
          setReauthOpen(true);
        }),
    );
    return () => {
      setReauthenticationHandler(undefined);
    };
  }, [Boolean(me)]);
  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (e.key !== 'pos-auth-event') return;
      const generation = ++authGeneration.current;
      reauthResolve.current?.reject(
        new Error('Akun pada tablet berubah. Masuk kembali untuk melanjutkan.'),
      );
      reauthResolve.current = null;
      setReauthOpen(false);
      clearDataCache();
      setMe(null);
      void api('/auth/me')
        .then((context) => {
          if (generation === authGeneration.current)
            setMe(prepareOperationalContext(context));
        })
        .catch(() => {});
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  useEffect(() => {
    const generation = authGeneration.current;
    api('/auth/setup')
      .then((s) => {
        setInitialized(s.initialized);
        if (s.organization) setBrand(s.organization);
      })
      .catch((e) => setError(e.message));
    api('/auth/me')
      .then((context) => {
        if (generation !== authGeneration.current) return;
        setMe(prepareOperationalContext(context));
        if (context.offlineResumed) setTab('cashier');
        if (context.organization) {
          setBrand({
            name: context.organization.name,
            logoUrl: context.organization.settings?.logoUrl,
            accentColor: context.organization.settings?.accentColor,
            mapsUrl: context.organization.settings?.mapsUrl,
          });
        }
      })
      .catch(() => {});
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  useEffect(() => {
    if (!me) return;
    let checking = false;
    let lastCheckedAt = Date.now();
    const checkSession = async (minimumAge = 5 * 60_000) => {
      if (
        checking ||
        document.visibilityState !== 'visible' ||
        Date.now() - lastCheckedAt < minimumAge
      )
        return;
      checking = true;
      lastCheckedAt = Date.now();
      const generation = authGeneration.current;
      try {
        const context = await api('/auth/me');
        if (generation !== authGeneration.current) return;
        setMe(prepareOperationalContext(context));
        if (context.offlineResumed) setTab('cashier');
        if (context.organization) {
          setBrand({
            name: context.organization.name,
            logoUrl: context.organization.settings?.logoUrl,
            accentColor: context.organization.settings?.accentColor,
            mapsUrl: context.organization.settings?.mapsUrl,
          });
        }
      } catch (e) {
        if (generation !== authGeneration.current) return;
        if ((e as Error & { status?: number }).status === 401) {
          setMe(null);
          setError('Sesimu habis. Yuk masuk kembali.');
        }
      } finally {
        checking = false;
      }
    };
    const resume = () => void checkSession(60_000);
    const timer = window.setInterval(() => void checkSession(), 60_000);
    window.addEventListener('focus', resume);
    document.addEventListener('visibilitychange', resume);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', resume);
      document.removeEventListener('visibilitychange', resume);
    };
  }, [Boolean(me)]);
  const [browserOnline, setBrowserOnline] = useState(true);
  useEffect(() => {
    const update = () => setBrowserOnline(navigator.onLine);
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  const supportOnline = browserOnline && (!nativeOffline.ready || nativeOffline.online);
  const supportOutbox = useSupportOutbox(me ? `${me.user.organizationId}:${me.user.outletId}:${me.user.sub}` : undefined, supportOnline);
  const can = (key: string) => !!me?.user.permissions.includes(key),
    has = (key: string) => !!me?.user.features.includes(key);
  const workspaceAccess = {
    role: me?.user.role,
    plan: me?.user.subscription?.package,
    offline: nativeOffline.ready && !nativeOffline.online,
  };
  const accessible = nav.filter(([id, , , permission, feature]) =>
    canOpenWorkspacePage(id, workspaceAccess) &&
    (!permission || can(permission)) &&
    (!feature || has(feature)) &&
    (id !== 'subscription' || workspaceAccess.role === 'owner') &&
    (id !== 'manage' || can('settings.manage') || can('users.manage') || can('audit.read')),
  );
  const active = accessible.find(([id]) => id === workspacePageId(tab)) ??
    accessible.find(([id]) => id === defaultTabForRole(workspaceAccess.role)) ?? accessible[0];
  const visibleDockPrimary = mobileDockIds(workspaceAccess.role)
    .flatMap((id) => accessible.filter(([entry]) => entry === id));
  const dashboardInDock = visibleDockPrimary.some(([id]) => id === 'dashboard');
  const canAccessCashier = accessible.some((n) => n[0] === 'cashier');
  const keepCashierMounted =
    Boolean(me) &&
    canAccessCashier &&
    (visitedCashier || active?.[0] === 'cashier');
  useEffect(() => {
    if (!me || !canAccessCashier) {
      setVisitedCashier(false);
      return;
    }
    if (active?.[0] === 'cashier') setVisitedCashier(true);
  }, [me?.user.sub, me?.user.outletId, canAccessCashier, active?.[0]]);
  useEffect(() => {
    if (!me || !canAccessCashier || visitedCashier) return;
    let cancelled = false;
    const mountWarm = () => {
      if (!cancelled) setVisitedCashier(true);
    };
    const idleId =
      typeof window !== 'undefined' && 'requestIdleCallback' in window
        ? (
            window as unknown as {
              requestIdleCallback: (
                cb: () => void,
                opts?: { timeout: number },
              ) => number;
            }
          ).requestIdleCallback(mountWarm, { timeout: 1200 })
        : undefined;
    const timer =
      idleId === undefined ? window.setTimeout(mountWarm, 600) : undefined;
    return () => {
      cancelled = true;
      if (idleId !== undefined && 'cancelIdleCallback' in window) {
        (
          window as unknown as { cancelIdleCallback: (id: number) => void }
        ).cancelIdleCallback(idleId);
      }
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [me?.user.sub, me?.user.outletId, canAccessCashier, visitedCashier]);
  const accessibleTabsKey = accessible
    .map((item) => item[0])
    .filter((item) => item !== active?.[0])
    .join('|');
  useEffect(() => {
    if (!me) return;
    const connection = (
      navigator as Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string };
      }
    ).connection;
    if (connection?.saveData || connection?.effectiveType === 'slow-2g') return;

    const tabs = accessibleTabsKey ? accessibleTabsKey.split('|') : [];
    const timers: number[] = [];

    // Staggered API data pre-warm for instant tab switches without blocking initial paint.
    const batchA = tabs.filter((t) => ['cashier', 'orders', 'shifts'].includes(t));
    const batchB = tabs.filter((t) => ['catalog', 'inventory'].includes(t));
    const batchC = tabs.filter((t) => ['reports', 'team', 'settings'].includes(t));

    if (batchA.length) {
      timers.push(
        window.setTimeout(() => {
          if (document.visibilityState === 'visible') {
            batchA.forEach((t) => warmPageData(t, me));
          }
        }, 140),
      );
    }
    if (batchB.length) {
      timers.push(
        window.setTimeout(() => {
          if (document.visibilityState === 'visible') {
            batchB.forEach((t) => warmPageData(t, me));
          }
        }, 420),
      );
    }
    if (batchC.length) {
      timers.push(
        window.setTimeout(() => {
          if (document.visibilityState === 'visible') {
            batchC.forEach((t) => warmPageData(t, me));
          }
        }, 820),
      );
    }

    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [Boolean(me), me?.user.sub, me?.user.outletId, accessibleTabsKey]);
  if (!me) {
    if (directSignup === null) return null;
    const login = (
      <PinLogin
        brand={brand}
        initialized={initialized}
        error={error}
        signingOut={signingOut}
        onPlanIntentChange={setProSignup}
        onSignedIn={async () => {
          authGeneration.current++;
          setInitialized(true);
          setError('');
          const context = await api('/auth/me');
          clearDataCache();
          setTab(defaultTabForRole(context.user.role));
          setMe(prepareOperationalContext(context));
          if (context.organization) {
            setBrand({
              name: context.organization.name,
              logoUrl: context.organization.settings?.logoUrl,
              accentColor: context.organization.settings?.accentColor,
              mapsUrl: context.organization.settings?.mapsUrl,
            });
          }
          announceAuthChange();
        }}
      />
    );
    return directSignup ? login : <FirstLaunch>{login}</FirstLaunch>;
  }
  const needsSetup = me.setupStep === 0 || me.setupStep === 1;
  if ((proSignup || upgradeOpen) && me.user.role === 'owner' && me.user.subscription?.package === 'free') {
    const description = [me.organization?.name, me.user.phone || me.user.email].filter(Boolean).join(' · ');
    const content = <>
      <UpgradePanel initialSubscription={me.user.subscription} />
      <Button variant="secondary" onClick={() => {
        if (proSignup) {
          const url = new URL(window.location.href);
          url.searchParams.delete('daftar');
          window.history.replaceState(window.history.state, '', url);
          setProSignup(false);
        }
        setUpgradeOpen(false);
      }}>{needsSetup ? 'Lanjut siapkan outlet' : 'Kembali ke aplikasi'}</Button>
    </>;
    return proSignup ? (
      <AuthFrame title="Langganan Pro" description={description}>{content}</AuthFrame>
    ) : (
      <main className="mx-auto grid max-w-xl gap-4 p-4 sm:p-6">
        <h1 className="v8-type-page-title">Langganan Pro</h1>
        <p>{description}</p>
        {content}
      </main>
    );
  }
  if (needsSetup)
    return <AuthFrame
      title={me.setupStep === 0 ? 'Siapkan outlet' : 'Tambahkan produk pertama'}
      description={me.setupStep === 0 ? 'Langkah 1 dari 2. Periksa pengaturan yang akan dipakai pada struk.' : 'Langkah 2 dari 2. Tambahkan produk pertama untuk mulai berjualan.'}
    >
      <Form key={me.setupStep} inlineFeedback onBusyChange={setSetupBusy} label={me.setupStep === 0 ? 'Simpan pengaturan outlet' : 'Simpan produk dan lanjut ke shift'} successMessage={null}
        submit={(data) => api('/auth/setup-outlet', 'POST', me.setupStep === 0
          ? { step: 'outlet', ...data, taxPercent: Number(data.taxPercent), servicePercent: Number(data.servicePercent) }
          : { step: 'product', productName: data.productName, price: Number(data.price) })}
        onDone={async () => { await refresh(); if (me.setupStep === 1) navigateTo('shifts'); }}>
        {me.setupStep === 0 ? <>
          <Field label="Nama outlet" name="outletName" value={me.outlets[0]?.name} />
          <Field label="Zona waktu outlet" name="timezone" options={['Asia/Jakarta','Asia/Makassar','Asia/Jayapura'].map(value => ({ value, label: value }))} />
          <Field label="Pajak (%)" name="taxPercent" type="number" min={0} max={30} value="0" />
          <Field label="Biaya layanan (%)" name="servicePercent" type="number" min={0} max={30} value="0" />
        </> : <>
          <Field label="Nama produk pertama" name="productName" />
          <Field label="Harga jual (Rp)" name="price" type="number" min={1} max={100000000} step="1" />
        </>}
      </Form>
      {setupError && <Notice>{setupError}</Notice>}
      <Button variant="secondary" disabled={setupBusy} loading={signingOut} onClick={() => void signOut(true)}>Keluar dan lanjut nanti</Button>
    </AuthFrame>;
  if (me.user.subscription?.package === 'pending')
    return (
      <AuthFrame title="Paket belum aktif" description="Hubungi Admin Platform untuk mencatat pembayaran. Paket akan muncul setelah pembayaran tercatat.">
        <SupportTickets key={`${me.user.sub}:${me.user.outletId}`} online={supportOnline} outbox={supportOutbox} />
        {setupError && <Notice>{setupError}</Notice>}
        <div className="flex flex-wrap gap-3">
          <Button disabled={signingOut} onClick={() => location.reload()}>Periksa status paket</Button>
          <Button variant="secondary" loading={signingOut} onClick={() => void signOut(true)}>Keluar</Button>
        </div>
      </AuthFrame>
    );
  const connectionOnline = nativeOffline.ready
    ? nativeOffline.online
    : online && serverConnection.state !== 'unavailable';
  const cashierDockMenu = me.user.role === 'cashier';
  const openAllMenus = () => setAllMenusOpen(true);
  const inAccount = active?.[0] === 'account';
  const inNotifications = active?.[0] === 'notifications';
  const inManagementSection = ['settings', 'subscription', 'team', 'audit'].includes(active?.[0] ?? '');
  const backToMenus = () => {
    backFromMobilePage();
    openAllMenus();
  };
  const mobileSubpage = Boolean(active && !visibleDockPrimary.some(([id]) => id === active[0]));
  const backFromMobilePage = () => {
    const fallback = visibleDockPrimary.find(([id]) => id === defaultTabForRole(me.user.role)) ?? visibleDockPrimary[0];
    if (!goBack() && fallback) navigateTo(fallback[0]);
  };
  const backToManage = () => {
    if (tabHistory.current.at(-1) === 'manage') goBack();
    else navigateTo('manage');
  };
  const context = {
    me,
    refresh,
    version,
    changed: (prefixes?: string[]) => {
      const matchesPrefix = (key: string) => {
        if (!prefixes?.length) return true;
        const pathIdx = key.indexOf(':/');
        const path = pathIdx >= 0 ? key.slice(pathIdx + 1) : key;
        return prefixes.some((prefix) => path.startsWith(prefix));
      };
      dataCacheGeneration++;
      for (const [key] of pendingRequests) {
        if (matchesPrefix(key)) pendingRequests.delete(key);
      }
      for (const [key] of lastPersistedAt) {
        if (matchesPrefix(key)) lastPersistedAt.delete(key);
      }
      for (const [key, cached] of dataCache.entries()) {
        if (matchesPrefix(key)) cached.updatedAt = 0;
      }
      try {
        for (let index = sessionStorage.length - 1; index >= 0; index--) {
          const key = sessionStorage.key(index);
          if (
            key?.startsWith(sessionCachePrefix) &&
            matchesPrefix(key.slice(sessionCachePrefix.length))
          )
            sessionStorage.removeItem(key);
        }
      } catch {}
      setVersion((v) => v + 1);
    },
    goTo: navigateTo,
    can,
    has,
    online,
    connectionOnline,
    offlineQueue,
    refreshOfflineQueue,
    syncOfflineQueue,
    openAllMenus: isPhoneViewport ? openAllMenus : undefined,
    openWorkMenus: isPhoneViewport && !dashboardInDock && !cashierDockMenu ? openAllMenus : undefined,
    workspacePages: accessible.map(([id]) => id),
    dockPages: visibleDockPrimary.map(([id]) => id),
    backFromMobilePage: isPhoneViewport && mobileSubpage ? backFromMobilePage : undefined,
    openConnectionInfo: () => setConnectionInfoOpen(true),
    openOutletPicker: () => {
      setOutletSwitchError('');
      setOutletPickerOpen(true);
    },
    openShiftModal: (mode: ShiftModalMode | 'auto') => setShiftModalRequest(mode),
    shiftControl: <ShiftHeaderControl />,
    notificationsControl: <NotificationCenter variant="mobile" />,
    notificationsHomeControl: <NotificationCenter variant="home" />,
    openUpgrade: me.user.role === 'owner' && me.user.subscription?.package === 'free' ? () => setUpgradeOpen(true) : undefined,
  };
  const currentOutletName =
    me.outlets.find((o: Row) => o.id === me.user.outletId)?.name ??
    me.organization.name;
  const switchOutlet = async (outletId: string) => {
    await api('/auth/switch', 'POST', { outletId });
    await refresh();
    setVersion((v) => v + 1);
  };
  const navLabelFor = (n: (typeof nav)[number]) => {
    if (me.user.role === 'waiter' && n[0] === 'cashier') {
      return tx('shell.navWaiterOrder', 'Pesanan baru');
    }
    const keyMap: Record<NavIconName, string> = {
      dashboard: 'shell.navDashboard',
      cashier: 'shell.navCashier',
      orders: 'shell.navOrders',
      shifts: 'shell.navShifts',
      catalog: 'shell.navCatalog',
      inventory: 'shell.navInventory',
      reports: 'shell.navReports',
      team: 'shell.navTeam',
      settings: 'shell.navSettings',
      audit: 'shell.navAudit',
      support: 'shell.navSupport',
      manage: 'shell.navManage',
      subscription: 'shell.navSubscription',
      account: 'shell.navAccount',
      notifications: 'shell.navNotifications',
    };
    return tx(keyMap[n[0]], n[1]);
  };
  const compactLabelFor = (id: NavIconName, fallback: string) => {
    if (me.user.role === 'waiter' && id === 'cashier') {
      return tx('shell.compactWaiter', 'Pesan');
    }
    const keyMap: Record<NavIconName, string> = {
      dashboard: 'shell.compactDashboard',
      cashier: 'shell.compactCashier',
      orders: 'shell.compactOrders',
      shifts: 'shell.compactShifts',
      catalog: 'shell.compactCatalog',
      inventory: 'shell.compactInventory',
      reports: 'shell.compactReports',
      team: 'shell.compactTeam',
      settings: 'shell.compactSettings',
      audit: 'shell.compactAudit',
      support: 'shell.compactSupport',
      manage: 'shell.navManage',
      subscription: 'shell.navSubscription',
      account: 'shell.navAccount',
      notifications: 'shell.navNotifications',
    };
    return tx(keyMap[id], fallback);
  };
  const groupLabelFor = (label: string) => {
    const keyMap: Record<string, string> = {
      Utama: 'shell.groupMain',
      Operasional: 'shell.groupOps',
      'Laporan & Tim': 'shell.groupReportsTeam',
      Sistem: 'shell.groupSystem',
    };
    const key = keyMap[label];
    return key ? tx(key, label) : label;
  };
  const renderNavButton = (n: (typeof nav)[number]) => {
    const fullLabel = navLabelFor(n);
    const isCurrent = active?.[0] === n[0] || (n[0] === 'manage' &&
      ['settings', 'subscription', 'team', 'audit'].some((id) => active?.[0] === id));
    const buttonEl = (
      <button
        key={n[0]}
        type="button"
        data-nav-id={n[0]}
        className={`navItem ${isCurrent ? 'active' : ''}`}
        aria-current={isCurrent ? 'page' : undefined}
        aria-label={fullLabel}
        onPointerEnter={(event) => {
          if (event.pointerType === 'mouse') warmPageData(n[0], me);
        }}
        onFocus={(event) => {
          if (event.currentTarget.matches(':focus-visible')) warmPageData(n[0], me);
        }}
        onClick={() => navigateTo(n[0])}
      >
        <span className="navIcon">
          <NavIcon name={n[0] === 'account' ? 'profile' : n[0] === 'notifications' ? 'features' : n[0]} />
        </span>
        <span className="vdNavLabel">{fullLabel}</span>
      </button>
    );
    return buttonEl;
  };
  const renderGroupedNav = () =>
    navGroups
      .map((group) => {
        const items = group.ids
          .map((id) => accessible.find((item) => item[0] === id))
          .filter((item): item is (typeof nav)[number] => Boolean(item));
        if (!items.length) return null;
        return (
          <div key={group.label} className="navGroup">
            <p className="navGroupLabel">{groupLabelFor(group.label)}</p>
            {items.map((item) => (
              <Tooltip key={item[0]}>
                <TooltipTrigger asChild>{renderNavButton(item)}</TooltipTrigger>
                <TooltipContent side="right" sideOffset={10}>{navLabelFor(item)}</TooltipContent>
              </Tooltip>
            ))}
          </div>
        );
      })
      .filter(Boolean);
  const account = (showHelp = false, inline = false) => (
    <AccountControl
      inline={inline}
      name={me.user.displayName}
      role={roleLabels[me.user.role] ?? me.user.role}
      outlet={currentOutletName}
      email={me.user.email}
      phone={me.user.phone}
      avatarUrl={me.user.avatarUrl}
      onSignOut={requestSignOut}
      onProfileSaved={refresh}
      onHelp={showHelp ? () => navigateTo('support') : undefined}
      packageSummary={!inline && me.user.role !== 'waiter' && me.user.subscription && <PackageSummary subscription={me.user.subscription} />}
    />
  );
  return (
    <AppContext.Provider value={context}>
      <SelfOrderAlert />
      <HomeCoachMarks key={me.user.sub} userId={me.user.sub} role={me.user.role} />
      <TooltipProvider delayDuration={180}>
        <MobileTopAppBarActionsContext.Provider value={isPhoneViewport && cashierDockMenu ? (
          <>
            <NotificationCenter variant="mobile" currentPage={inNotifications} />
            <ShiftHeaderControl placement="mobile-icon" />
          </>
        ) : null}>
        <main
        data-mobile-subpage={mobileSubpage ? '' : undefined}
        className={`shell vdShell ${active?.[0] === 'cashier' ? 'cashierShell' : ''} ${active?.[0] === 'dashboard' ? 'vdHome' : ''}`}
        style={
          APPEARANCE_CUSTOMIZATION_ENABLED
            ? (brandTheme(
                resolveShellBrandAccent(me.organization.settings?.accentColor),
              ) as React.CSSProperties)
            : undefined
        }
      >
        {showSidebar && (
          <WorkspaceSidebar tab={tab} tx={tx} navContent={renderGroupedNav()} footer={account(true)} outlet={
            <OutletPicker
              outlets={me.outlets}
              value={me.user.outletId}
              onChange={switchOutlet}
              leading={<Store size={18} strokeWidth={1.9} />}
            />
          } />
        )}
        <section className="workspace">
          {active?.[0] !== 'cashier' && (
            <header
              className={`topbar desktopTabletTopbar ${active?.[0] === 'dashboard' ? 'vdHero' : 'vdTopbar'}`}
              data-section={active?.[0] ?? ''}
            >
              {active?.[0] === 'dashboard' && (
                <span className="vdHeroScene vdHeroSceneDesktop" aria-hidden="true">
                  <span className="vdHeroMotion" />
                </span>
              )}
              <div className="vdHeroTop">
                <div className="vdHeroOutlet">
                  {active?.[0] === 'dashboard' && <TopbarClock plain />}
                </div>
                <div className="vdHeroAccount">
                  {active?.[0] === 'dashboard' && <>
                <ConnectionStatus
                  online={online}
                  queue={offlineQueue}
                  externalOpen={!isPhoneViewport && connectionInfoOpen}
                  onExternalOpenChange={setConnectionInfoOpen}
                />
                <NotificationCenter />
                  </>}
                  {account(true)}
                </div>
              </div>
              <div className="topbarStart">
                {inManagementSection ? (
                  <MobileTopAppBarAction icon={<ArrowLeft size={18} />} label="Kembali ke Kelola toko" onClick={backToManage} />
                ) : inAccount || inNotifications ? (
                  <MobileTopAppBarAction icon={<ArrowLeft size={18} />} label={inAccount ? 'Kembali ke Semua menu' : 'Kembali'} onClick={inAccount ? backToMenus : backFromMobilePage} />
                ) : null}
                <span className="topbarIdentity">
                  {active?.[0] === 'dashboard' && <small className="topbarOutlet">{heroGreeting()},</small>}
                  <h1 className="topbarTitle">
                    {active?.[0] === 'dashboard'
                      ? me.user.displayName || 'Beranda'
                      : active
                        ? managementSections.find(([id]) => tab === `settings:${id}`)?.[1] ?? navLabelFor(active)
                        : ''}
                  </h1>
                </span>
                {active?.[0] === 'dashboard' && (
                  <>
                    {!isPhoneViewport && has('shifts') && can('sales.create') && (
                      <div className={dashboardStyles.heroShift}>
                        <ShiftHeaderControl placement="dashboard-hero" />
                      </div>
                    )}
                    <div id="dashboard-hero-controls" />
                  </>
                )}
              </div>
              <div className="topbarMeta">
                <div id="topbar-actions" className="topbarActions" />
                {active?.[0] !== 'dashboard' && <>
                <TopbarClock showTime={false} />
                <ConnectionStatus
                  online={online}
                  queue={offlineQueue}
                  externalOpen={!isPhoneViewport && connectionInfoOpen}
                  onExternalOpenChange={setConnectionInfoOpen}
                />
                <NotificationCenter />
                <ShiftHeaderControl /></>}
              </div>
            </header>
          )}
          <div className="mobileTopBarHost">
            <div id="mobile-topbar-portal" className="mobileTopBarPortal" />
            <div className="mobileTopBarFallback">
              <MobileTopAppBar
                variant={active?.[0] === 'dashboard' ? 'home' : 'main'}
                title={
                  active?.[0] === 'dashboard'
                    ? undefined
                    : active
                      ? navLabelFor(active)
                      : 'Posmivo'
                }
                headingTag={active?.[0] === 'dashboard' ? 'span' : 'h1'}
                leading={
                  active?.[0] === 'dashboard' ? (
                    me.outlets.length > 1 ? <MobileTopAppBarAction icon={<Store size={18} />} label={tx('shell.switchOutlet', 'Ganti outlet')} onClick={() => context.openOutletPicker?.()} /> : undefined
                  ) : mobileSubpage ? (
                    <MobileTopAppBarAction
                      icon={<ArrowLeft size={18} />}
                      label={inManagementSection ? 'Kembali ke Kelola toko' : inAccount || active?.[0] === 'manage' ? 'Kembali ke Semua menu' : 'Kembali'}
                      onClick={inManagementSection ? backToManage : inAccount || active?.[0] === 'manage' ? backToMenus : backFromMobilePage}
                    />
                  ) : undefined
                }
                trailing={
                  <>
                    {active?.[0] === 'dashboard' ? (
                      <MobileTopAppBarAction
                        icon={<NavIcon name="features" />}
                        label="Lihat semua menu"
                        onClick={openAllMenus}
                      />
                    ) : context.openWorkMenus && !mobileSubpage ? (
                      <MobileTopAppBarAction
                        icon={<NavIcon name="features" />}
                        label="Semua menu"
                        onClick={context.openAllMenus}
                      />
                    ) : null}
                    {!cashierDockMenu && (
                      <>
                        {!inNotifications && <NotificationCenter
                          variant={active?.[0] === 'dashboard' ? 'home' : 'mobile'}
                        />}
                        {inNotifications ? null : active?.[0] !== 'dashboard' && has('shifts') && can('sales.create') ? (
                          <MobileTopAppBarAction
                            icon={<Power size={18} strokeWidth={2.1} aria-hidden="true" />}
                            label="Kelola shift kasir"
                            tone="surface"
                            onClick={() => setShiftModalRequest('auto')}
                          />
                        ) : (
                          <MobileTopAppBarAction
                            icon={
                              connectionOnline ? (
                                <Wifi size={18} strokeWidth={2.1} aria-hidden="true" />
                              ) : (
                                <WifiOff size={18} strokeWidth={2.1} aria-hidden="true" />
                              )
                            }
                            label={
                              connectionOnline
                                ? offlineQueue.total > 0
                                  ? `Koneksi online, ${offlineQueue.total} antrean offline`
                                  : 'Koneksi dan info perangkat'
                                : 'Sedang offline'
                            }
                            tone={active?.[0] === 'dashboard' ? 'glass' : 'surface'}
                            className={connectionOnline ? '' : 'connectionIconError'}
                            onClick={() => setConnectionInfoOpen(true)}
                          />
                        )}
                      </>
                    )}
                  </>
                }
              >
                {active?.[0] === 'dashboard' && (
                  <h1 className="srOnly">Beranda: {currentOutletName}</h1>
                )}
              </MobileTopAppBar>
            </div>
          </div>
          <ErrorLine error={error} />
          {(() => {
            const showConnectionBanner =
              !nativeOffline.ready &&
              (!online || serverConnection.state === 'unavailable');
            const showPendingSyncBanner =
              online &&
              serverConnection.state === 'connected' &&
              offlineQueue.conflict + offlineQueue.failed > 0 &&
              active?.[0] !== 'cashier';
            const showUpdateBanner =
              pwaState.updateAvailable && !updateBannerDismissed;
            if (
              !showConnectionBanner &&
              !showPendingSyncBanner &&
              !showUpdateBanner
            ) {
              return null;
            }
            return (
              <div className="workspacePwaBanners relative z-10 flex flex-col gap-2 px-4 pt-2 pb-1 md:px-6">
                {showConnectionBanner && (
                  <OfflineBanner
                    title={
                      !online
                        ? 'Perangkat sedang offline'
                        : 'Server belum dapat dihubungi'
                    }
                    message={
                      !online
                        ? 'Menu yang sudah dimuat tetap tersedia. Pesanan yang tersimpan akan dikirim saat koneksi kembali.'
                        : 'Jaringan tersedia, tetapi server Posmivo belum menjawab. Draf pesanan tetap aman di perangkat.'
                    }
                    pendingCount={offlineQueue.pending}
                  />
                )}
                {showPendingSyncBanner && (
                  <Banner
                    tone="warning"
                    title="Ada pesanan offline yang perlu ditinjau"
                    message={`${offlineQueue.conflict + offlineQueue.failed} pesanan tertahan saat sinkronisasi. Buka Kasir untuk memeriksa dan mengirim ulang.`}
                    action={
                      canAccessCashier ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => navigateTo('cashier')}
                        >
                          Buka Kasir
                        </Button>
                      ) : undefined
                    }
                  />
                )}
                {showUpdateBanner && (
                  <Banner
                    tone="info"
                    title="Pembaruan Posmivo siap dipasang"
                    message={
                      updateDeferReason
                        ? `Versi baru sudah siap. ${updateDeferReason}`
                        : 'Versi terbaru Posmivo sudah diunduh di perangkat ini. Muat ulang sekarang saat tidak ada transaksi aktif.'
                    }
                    action={
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant="primary"
                          disabled={Boolean(updateDeferReason)}
                          onClick={() => {
                            applyPwaUpdate(updateDeferReason);
                          }}
                        >
                          Muat ulang sekarang
                        </Button>
                      </div>
                    }
                    onDismiss={() => setUpdateBannerDismissed(true)}
                  />
                )}
              </div>
            );
          })()}
          {keepCashierMounted && (
            <div
              className="pageContent cashierContent"
              hidden={active?.[0] !== 'cashier'}
              aria-hidden={active?.[0] !== 'cashier' || undefined}
              inert={active?.[0] !== 'cashier' ? true : undefined}
              key={`cashier-${me.user.sub}-${me.user.outletId}`}
            >
              <Cashier isActive={active?.[0] === 'cashier'} />
            </div>
          )}
          {active?.[0] !== 'cashier' && (
            <div
              className="pageContent"
              key={`${active?.[0]}-${me.user.sub}-${me.user.outletId}`}
            >
              {active?.[0] === 'dashboard' ? (
                <Dashboard />
              ) : active?.[0] === 'orders' ? (
                <Orders />
              ) : active?.[0] === 'shifts' ? (
                <Shifts />
              ) : active?.[0] === 'catalog' ? (
                <Catalog />
              ) : active?.[0] === 'inventory' ? (
                <Inventory />
              ) : active?.[0] === 'reports' ? (
                <Reports />
              ) : active?.[0] === 'team' ? (
                <Team onBack={backToManage} />
              ) : inAccount ? (
                <div className="mobileAccountStack">
                  {me.user.role !== 'waiter' && me.user.subscription && <PackageSummary subscription={me.user.subscription} />}
                  {account(false, true)}
                </div>
              ) : inNotifications ? (
                <NotificationCenter variant="page" />
              ) : active?.[0] === 'manage' ? (
                <ManageStore />
              ) : active?.[0] === 'settings' ? (
                <Settings key={tab} initialSection={managementSections.find(([id]) => tab === `settings:${id}`)?.[0]} onBack={backToManage} />
              ) : active?.[0] === 'subscription' ? (
                me.user.subscription?.package === 'lifetime' ? (
                  <PackageSummary subscription={me.user.subscription} />
                ) : (
                  <UpgradePanel initialSubscription={me.user.subscription} />
                )
              ) : active?.[0] === 'audit' ? (
                <Audit onBack={backToManage} />
              ) : active?.[0] === 'support' ? (
                <SupportTickets online={supportOnline} outbox={supportOutbox} />
              ) : (
                <Empty title="Belum ada menu yang bisa diakses" illustration="empty-data">
                  Hubungi pemilik kedai untuk mengatur aksesmu.
                </Empty>
              )}
            </div>
          )}
        </section>
        {!showSidebar && !mobileSubpage && (
          <FloatingLiquidDock
            items={[...visibleDockPrimary.map((n) => {
              const isCurrent = active?.[0] === n[0];
              const isCenterCashier = dashboardInDock && n[0] === 'cashier';
              const label = compactLabelFor(
                n[0],
                navCompactLabels[n[0]] ?? n[1],
              );
              return {
                id: n[0],
                label,
                icon: <NavIcon name={n[0] === 'account' ? 'profile' : n[0] === 'notifications' ? 'features' : n[0]} />,
                active: isCurrent,
                isCenterCta: isCenterCashier,
                onPrefetch: () => warmPageData(n[0], me),
                onSelect: () => navigateTo(n[0]),
              };
            }), ...(cashierDockMenu ? [{
              id: 'more',
              label: tx('shell.navMore', 'Lainnya'),
              icon: <NavIcon name="more" />,
              active: false,
              onSelect: openAllMenus,
            }] : [])]}
          />
        )}
      </main>
        </MobileTopAppBarActionsContext.Provider>
      <MobileBottomSheet
        open={isPhoneViewport && allMenusOpen}
        title="Semua menu"
        onClose={() => setAllMenusOpen(false)}
        footer={<Button type="button" variant="secondary" onClick={() => {
          setAllMenusOpen(false);
          requestSignOut();
        }}>Keluar</Button>}
      >
        <WorkspaceMenus onClose={() => setAllMenusOpen(false)} />
      </MobileBottomSheet>
      <ConnectionInfoSheet
        open={isPhoneViewport && connectionInfoOpen}
        onClose={() => setConnectionInfoOpen(false)}
        online={connectionOnline}
        queue={offlineQueue}
      />
      <ShiftModalHost
        key={me.user.outletId}
        request={shiftModalRequest}
        onClose={() => setShiftModalRequest('')}
      />
      <MobileBottomSheet
        open={outletPickerOpen}
        title="Pilih outlet aktif"
        subtitle="Semua transaksi, stok, dan laporan akan mengikuti outlet yang dipilih."
        onClose={() => {
          if (!outletSwitchBusy) {
            setOutletPickerOpen(false);
          }
        }}
      >
        {outletSwitchError && <ErrorLine error={outletSwitchError} />}
        <MobileRadioFilterGroup
          name="mobile-active-outlet"
          title="Daftar outlet"
          value={me.user.outletId}
          options={me.outlets.map((outlet: Row) => ({
            value: outlet.id,
            label: outlet.name,
            description:
              outlet.id === me.user.outletId
                ? 'Sedang digunakan'
                : 'Ketuk untuk beralih ke outlet ini',
          }))}
          onChange={async (nextOutletId) => {
            if (!nextOutletId || nextOutletId === me.user.outletId || outletSwitchBusy) {
              setOutletPickerOpen(false);
              return;
            }
            setOutletSwitchBusy(true);
            setOutletSwitchError('');
            try {
              await switchOutlet(nextOutletId);
              setOutletPickerOpen(false);
            } catch (e) {
              setOutletSwitchError(
                e instanceof Error ? e.message : 'Gagal mengganti outlet',
              );
            } finally {
              setOutletSwitchBusy(false);
            }
          }}
        />
      </MobileBottomSheet>
      {reauthOpen && (
        <Modal
          title="Konfirmasi kata sandi"
          mobileMode="sheet"
          dismissibleByBackdrop={false}
          onClose={() => {
            reauthResolve.current?.reject(
              new Error('Konfirmasi dibatalkan. Perubahan belum disimpan.'),
            );
            reauthResolve.current = null;
            setReauthOpen(false);
          }}
        >
          <p>
            Konfirmasi akun {me.user.displayName} untuk mengubah pengaturan atau
            akses tim.
          </p>
          <Form
            label="Konfirmasi"
            successMessage={null}
            submit={(d) => api('/auth/reauthenticate', 'POST', d)}
            onDone={() => {
              reauthResolve.current?.resolve();
              reauthResolve.current = null;
              setReauthOpen(false);
            }}
          >
            <PasswordField />
          </Form>
        </Modal>
      )}
      </TooltipProvider>
    </AppContext.Provider>
  );
}
function WorkspaceSidebar({ tab, tx, navContent, outlet, footer }: {
  tab: string;
  tx: (key: string, fallback: string) => string;
  navContent: ReactNode;
  outlet: ReactNode;
  footer: ReactNode;
}) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [motionTab, setMotionTab] = useState<string | null>(null);
  if (motionTab !== null && motionTab !== tab) setMotionTab(null);
  useEffect(() => {
    try {
      setSidebarCollapsed(localStorage.getItem('posmivo:sidebar-collapsed') === '1');
    } catch {}
  }, []);
  const toggleSidebarCollapsed = () => {
    const next = !sidebarCollapsed;
    setMotionTab(tab);
    setSidebarCollapsed(next);
    try { localStorage.setItem('posmivo:sidebar-collapsed', next ? '1' : '0'); } catch {}
  };
  return (
    <aside
      className={`vdSidebar ${sidebarCollapsed ? 'collapsed' : ''}`}
      data-motion={motionTab === tab ? '' : undefined}
      aria-label="Navigasi samping"
    >
      <div className="vdSidebarBrand">
        <div className="vdSidebarLogo">
          <svg className="vdSidebarLockup" role="img" aria-label="Posmivo" width="136" height="32" viewBox="0 0 136 32">
            <svg width="32" height="32" viewBox="0 0 420 420">
              <image href="/images/brand/kafe/logo.svg" width="1910" height="420" />
            </svg>
            <svg x="32" y="1.5" width="104" height="29" viewBox="420 0 1490 420">
              <image href="/images/brand/kafe/logo.svg" width="1910" height="420" />
            </svg>
          </svg>
        </div>
        <button
          type="button"
          className="vdSidebarToggle"
          aria-label={
            sidebarCollapsed
              ? tx('shell.expandSidebar', 'Perluas menu samping')
              : tx('shell.collapseSidebar', 'Ciutkan menu samping')
          }
          aria-controls="main-navigation"
          aria-expanded={!sidebarCollapsed}
          onClick={toggleSidebarCollapsed}
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen size={18} strokeWidth={1.9} aria-hidden="true" />
          ) : (
            <PanelLeftClose size={18} strokeWidth={1.9} aria-hidden="true" />
          )}
        </button>
      </div>
      {!sidebarCollapsed && <div className="vdSidebarOutlet">{outlet}</div>}
      <nav id="main-navigation" aria-label="Menu utama">
        {navContent}
      </nav>
      <div className="vdSidebarFooter">
        {footer}
      </div>
    </aside>
  );
}

function ShiftModalHost({
  request,
  onClose,
}: {
  request: ShiftModalMode | 'auto';
  onClose: () => void;
}) {
  const { can, has, changed } = useApp();
  const canQueryShift = has('shifts') && can('sales.create');
  const { data, error, reload } = useData(canQueryShift ? '/shifts' : '', 15000);
  if (!request || !canQueryShift) return null;
  const { mode: status, activeShift } = shiftStatus(data, error);
  if (status === 'loading' || status === 'error') return (
    <Modal title="Kelola shift kasir" onClose={onClose}>
      <p role="status">{status === 'error' ? 'Status shift tidak tersedia.' : 'Memeriksa shift…'}</p>
      {status === 'error' && <Button onClick={() => void reload()}>Coba lagi</Button>}
    </Modal>
  );
  const mode = request === 'auto' ? status : request;
  return (
    <ShiftActionModal
      mode={mode}
      shift={activeShift}
      onClose={onClose}
      onDone={() => {
        onClose();
        changed(['/shifts', '/dashboard', '/sales']);
      }}
    />
  );
}

export function ShiftHeaderControl({
  placement = 'header',
}: {
  placement?: 'header' | 'dashboard-hero' | 'dashboard-sales' | 'mobile-icon';
}) {
  const { can, has, openShiftModal } = useApp();
  const canManage = has('shifts') && can('sales.create');
  const { data, error, reload } = useData(canManage ? '/shifts' : '', 15000);
  if (!canManage) return null;
  const { mode, activeShift } = shiftStatus(data, error);
  const onAction = () => mode === 'error' ? void reload() : openShiftModal?.('auto');
  if (placement === 'mobile-icon') {
    const label = {
      loading: 'Memeriksa status shift',
      error: 'Status shift tidak tersedia. Coba lagi',
      open: 'Shift belum dibuka, buka shift',
      close: 'Shift aktif, tutup shift',
    }[mode];
    return (
      <MobileTopAppBarAction
        icon={<Power size={18} strokeWidth={2.1} />}
        label={label}
        statusDot={mode === 'close' ? 'online' : mode === 'open' ? 'neutral' : undefined}
        disabled={mode === 'loading'}
        onClick={onAction}
      />
    );
  }
  if (placement !== 'header') {
    const status = {
      loading: 'Memeriksa shift…',
      error: 'Status shift tidak tersedia',
      open: 'Belum ada shift aktif',
      close: 'Shift aktif',
    }[mode];
    return (
      <>
        {(placement === 'dashboard-sales' || mode === 'loading' || mode === 'error') && (
          <span role="status">{status}</span>
        )}
        {mode !== 'loading' && (
          <Button
            size="sm"
            variant={mode === 'close' ? 'danger-solid' : mode === 'open' ? 'primary' : 'secondary'}
            onClick={onAction}
            aria-label={mode === 'error' ? 'Coba lagi periksa status shift' : undefined}
          >
            {mode === 'close' ? 'Tutup shift' : mode === 'open' ? 'Buka shift' : 'Coba lagi'}
          </Button>
        )}
      </>
    );
  }
  return <ShiftStatusPill activeShift={activeShift} loading={mode === 'loading'} failed={mode === 'error'} canManage
    onAction={onAction} />;
}

export function Heading({
  eyebrow,
  description,
  children,
}: {
  eyebrow?: string;
  title?: string;
  description?: string;
  children?: ReactNode;
}) {
  if (!eyebrow && !description && !children) return null;
  return (
    <div
      className={`pageHeading${!eyebrow && !description ? ' actionsOnly' : ''}`}
    >
      {(eyebrow || description) && (
        <div>
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          {description && <p className="muted">{description}</p>}
        </div>
      )}
      {children && <div className="headingActions">{children}</div>}
    </div>
  );
}
function Dashboard() {
  const {
    me,
    can,
    goTo,
    has,
    online,
    offlineQueue,
    connectionOnline,
    openOutletPicker,
    openConnectionInfo,
    openAllMenus,
    notificationsHomeControl,
  } = useApp();
  const periodKey = dashboardPeriodKey(me.user.sub, me.user.outletId);
  const [period, setPeriod] = useState(() =>
    readDashboardPeriod(dashboardPeriodStorage(), periodKey),
  );
  const { days, customRange } = period;
  const updatePeriod = (next: DashboardPeriod) => {
    setPeriod(next);
    saveDashboardPeriod(dashboardPeriodStorage(), periodKey, next);
  };
  const dashboardQuery = customRange
    ? `from=${customRange.from}&to=${customRange.to}`
    : `days=${days}`;
  const { data, error, reload } = useData(
    `/dashboard?${dashboardQuery}`,
    10000,
  );
  const allowed = (permission: string, feature = '') =>
    can(permission) && (!feature || has(feature));
  const currentOutlet =
    me.outlets.find((o: Row) => o.id === me.user.outletId)?.name ??
    me.organization.name;
  const walletQuickItems = [
    ...(
      [
        ['cashier', 'Kasir', 'orders.create', 'catalog'],
        ['orders', 'Pesanan', 'catalog.read', ''],
        ['shifts', 'Shift', 'sales.create', 'shifts'],
      ] as const
    )
      .filter(([, , perm, feat]) => allowed(perm, feat))
      .map(([id, label]) => ({ id, label })),
    ...(allowed('reports.read', 'reports') ? [{ id: 'reports', label: 'Laporan' }] : []),
  ].slice(0, 4);
  // DashboardAnalytics renders Lihat semua separately from these role-filtered shortcuts.
  const quickActionItems = ([
    ['catalog', 'Menu', 'catalog.read', 'catalog'],
    ['inventory', 'Stok', 'inventory.read', 'inventory'],
    ['reports', 'Laporan', 'reports.read', 'reports'],
  ] as const)
    .filter(([, , perm, feat]) => allowed(perm, feat))
    .slice(0, 7)
    .map(([id, label]) => ({ id, label }));
  return (
    <>
      <ErrorLine error={error} />
      {error && (
        <button type="button" onClick={() => void reload()}>
          Coba lagi
        </button>
      )}
      {data ? (
        <>
          <DashboardAnalytics
            trend={data.trend}
            starter={hasBasicSales(me.user.subscription?.package)}
            products={data.topProducts}
            hourly={data.hourly}
            paymentMix={data.paymentMix}
            channels={data.channels}
            reversals={data.reversals}
            openBills={data.openBills}
            days={Number(data.periodDays ?? days)}
            customRange={customRange}
            updatedAt={data.updatedAt}
            timezone={data.timezone}
            outletName={currentOutlet}
            userName={me.user.displayName}
            online={connectionOnline ?? online}
            offlineQueue={offlineQueue.total}
            lowStockCount={Array.isArray(data.lowStock) ? data.lowStock.length : 0}
            walletActions={walletQuickItems}
            quickActions={quickActionItems}
            onNavigateTab={goTo}
            onOpenAllMenus={openAllMenus}
            onOpenOutletPicker={me.outlets.length ? openOutletPicker : undefined}
            onOpenConnectionInfo={openConnectionInfo}
            notificationTrigger={notificationsHomeControl}
            mobileShiftControl={allowed('sales.create', 'shifts') ? <ShiftHeaderControl placement="dashboard-sales" /> : undefined}
            onPeriodChange={(nextDays) => {
              updatePeriod({
                days: [1, 7, 30].includes(nextDays)
                  ? (nextDays as 1 | 7 | 30)
                  : 7,
                customRange: null,
              });
            }}
            onCustomRangeChange={(from, to) =>
              updatePeriod({ days, customRange: { from, to } })
            }
            queue={allowed('catalog.read') && <DashboardQueue key={periodKey} onViewOrders={() => goTo('orders')} />}
            overview={
              me.user.role === 'owner' && me.user.subscription?.package === 'custom' && data.outletSummary && (
                <DashboardOutlets summary={data.outletSummary} context={`${periodKey}:${dashboardQuery}`} />
              )
            }
            operations={<DashboardOperations data={data} can={can} has={has} goTo={goTo} />}
            orders={
              <DashboardActivity
                rows={data.activity}
                onViewOrders={
                  allowed('catalog.read') ? () => goTo('orders') : undefined
                }
                onCreateOrder={
                  allowed('sales.create', 'catalog')
                    ? () => goTo('cashier')
                    : undefined
                }
              />
            }
          />
        </>
      ) : (
        !error && (
          <p className="muted" role="status">
            Memuat ringkasan kedai…
          </p>
        )
      )}
    </>
  );
}

const secondaryPages: FeatureGroup[] = [
  { label: 'Operasional', items: [
    { id: 'dashboard', label: 'Beranda', description: 'Ringkasan penjualan dan operasional' },
    { id: 'cashier', label: 'Kasir', description: 'Buat pesanan dan terima pembayaran' },
    { id: 'orders', label: 'Pesanan', description: 'Tagihan aktif dan riwayat pesanan' },
    { id: 'shifts', label: 'Shift & kas', description: 'Buka, tutup, dan rekap kas shift' },
    { id: 'catalog', label: 'Menu & resep', description: 'Menu, kategori, harga, dan resep' },
    { id: 'inventory', label: 'Persediaan', description: 'Stok bahan, stok masuk, dan opname' },
    { id: 'reports', label: 'Laporan', description: 'Penjualan, laba, dan ekspor laporan' },
    { id: 'manage', label: 'Kelola toko', description: 'Pengaturan, staf, dan langganan' },
  ] },
  { label: 'Outlet & bantuan', items: [
    { id: 'account', label: 'Akun', description: 'Profil dan keluar' },
    { id: 'outlet', label: 'Ganti outlet', description: 'Pilih outlet aktif' },
    { id: 'support', label: 'Bantuan', description: 'Tiket bantuan ke tim Posmivo' },
    { id: 'device', label: 'Data perangkat ini', description: 'Koneksi dan antrean offline' },
  ] },
];

function WorkspaceMenus({ onClose }: { onClose: () => void }) {
  const { me, can, has, goTo, openConnectionInfo, openOutletPicker, openUpgrade, workspacePages = [], dockPages = [] } = useApp();
  const native = useNativeOffline();
  const [locked, setLocked] = useState<FeatureItem | null>(null);
  const groups = secondaryPages.map(({ label, items }) => ({ label, items: items.flatMap((item) => {
    if (dockPages.includes(item.id)) return [];
    if (item.id === 'outlet') return me.outlets.length > 1 && openOutletPicker ? [item] : [];
    if (item.id === 'device' || workspacePages.includes(item.id)) return [item];
    if (item.id === 'inventory' && !(native.ready && !native.online) && me.user.role !== 'waiter' &&
      hasBasicSales(me.user.subscription?.package) && can('inventory.read') && !has('inventory')) {
      return [{ ...item, locked: true }];
    }
    return [];
  }) })).filter(({ items }) => items.length);
  return (
    <>
      <AllFeatures
        groups={groups}
        onOpen={(item) => {
          if (item.locked) {
            setLocked(item);
            return;
          }
          onClose();
          if (item.id === 'device') openConnectionInfo?.();
          else if (item.id === 'outlet') openOutletPicker?.();
          else goTo(item.id);
        }}
      />
      {locked && (
        <UpgradePrompt
          feature={locked}
          isOwner={Boolean(openUpgrade)}
          onClose={() => setLocked(null)}
          onUpgrade={() => { setLocked(null); onClose(); openUpgrade?.(); }}
        />
      )}
    </>
  );
}

function ManageStore() {
  const { goTo, workspacePages = [] } = useApp();
  const items: FeatureItem[] = workspacePages.includes('settings')
    ? managementSections.map(([id, label]) => ({ id: `settings:${id}`, label }))
    : [];
  if (workspacePages.includes('team')) items.push({ id: 'team', label: 'Tim & akses', description: 'Akun staf, peran, dan PIN' });
  if (workspacePages.includes('subscription')) items.push({ id: 'subscription', label: 'Langganan', description: 'Paket, tagihan, dan upgrade Pro' });
  if (workspacePages.includes('audit')) items.push({ id: 'audit', label: 'Jejak aktivitas', description: 'Riwayat perubahan dan void' });
  return <AllFeatures groups={[{ label: 'Administrasi toko', items }]} onOpen={({ id }) => goTo(id)} />;
}
