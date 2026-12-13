'use client';
import { useNativeOffline } from './native-offline';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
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
import type { Dispatch, FormEvent, ReactNode, SetStateAction } from 'react';
import { DashboardOutlets } from './dashboard-outlets';
import { DashboardQueue } from './dashboard-queue';
import { hasBasicSales, posmivoBrand } from '@pos/contracts';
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
import { AllFeatures, FirstLaunch, HomeCoachMarks, StoreProfile, UpgradePrompt, type FeatureGroup, type FeatureItem } from './all-features';
import {
  APPEARANCE_CUSTOMIZATION_ENABLED,
  brandTheme,
  applyBrandTheme,
  resolveShellBrandAccent,
} from './brand-theme';
import { roleLabels } from './ui-copy';
import { cashierDraftKey, readCashierDraft } from './cashier-draft';
import { DashboardAnalytics } from './dashboard-analytics';
import {
  AccountControl,
  ConnectionInfoSheet,
  ConnectionStatus,
  TopbarClock,
} from './workspace-header';
import {
  ShiftActionModal,
  ShiftStatusPill,
  type ShiftModalMode,
} from './shift-control';
import { useOptionalI18n } from '../lib/design-system/i18n';
import {
  FloatingLiquidDock,
  MobileMoreMenuSheet,
  Button,
  FormErrorsProvider,
  useDockScrollState,
  type AppMenuGroup,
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
  Menu,
  PlayCircle,
  Power,
  Printer,
  ReceiptText,
  RotateCcw,
  Store,
  Volume2,
  VolumeX,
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
  BrandLogo,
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

function preloadTab(_tab: string) {
  // All primary operational routes are bundled statically for zero-stall tab switches.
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
  offlineQueue: OfflineQueueSummary;
  refreshOfflineQueue: () => void;
  syncOfflineQueue: () => Promise<void>;
  openNavigation?: () => void;
  navigationExpanded?: boolean;
  shiftControl?: ReactNode;
  openConnectionInfo?: () => void;
  openOutletPicker?: () => void;
  openShiftModal?: (mode: ShiftModalMode | 'auto') => void;
  notificationsControl?: ReactNode;
  notificationsHomeControl?: ReactNode;
  openUpgrade?: () => void;
  signOut?: () => void;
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
  ['settings', 'Pengaturan', '09', 'settings.manage', ''],
  ['audit', 'Jejak aktivitas', '10', 'audit.read', ''],
  ['support', 'Bantuan', '11', '', ''],
  ['features', 'Semua fitur', '12', '', ''],
  ['profile', 'Profil toko', '13', '', ''],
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
  | 'features'
  | 'profile';
const navCompactLabels: Record<NavIconName, string> = {
  dashboard: 'Beranda',
  cashier: 'Kasir',
  orders: 'Pesanan',
  shifts: 'Shift',
  catalog: 'Menu',
  inventory: 'Stok',
  reports: 'Laporan',
  team: 'Tim',
  settings: 'Aturan',
  audit: 'Jejak',
  support: 'Bantuan',
  features: 'Fitur',
  profile: 'Profil',
};
const navGroups: ReadonlyArray<{
  label: string;
  ids: readonly NavIconName[];
}> = [
  { label: 'Utama', ids: ['dashboard', 'cashier', 'orders'] },
  { label: 'Operasional', ids: ['shifts', 'catalog', 'inventory'] },
  { label: 'Laporan & Tim', ids: ['reports', 'team'] },
  { label: 'Sistem', ids: ['settings', 'audit', 'profile', 'support'] },
];
function mobilePrimaryNav(
  items: ReadonlyArray<(typeof nav)[number]>,
  role: string,
) {
  const priority =
    role === 'cashier'
      ? ['cashier', 'orders', 'shifts']
      : role === 'waiter' || role === 'staff'
        ? ['orders', 'cashier']
        : ['dashboard', 'orders', 'cashier', 'shifts'];
  const picked: Array<(typeof nav)[number]> = [];
  for (const id of priority) {
    const match = items.find((item) => item[0] === id);
    if (match) picked.push(match);
  }
  const maxItems = role === 'cashier' || role === 'waiter' || role === 'staff' ? 3 : 4;
  for (const item of items) {
    if (picked.length >= maxItems) break;
    if (item[0] === 'features' || item[0] === 'profile') continue;
    if (!picked.some((existing) => existing[0] === item[0])) picked.push(item);
  }
  return picked.slice(0, maxItems);
}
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
}: {
  variant?: 'default' | 'mobile' | 'home';
} = {}) {
  const { goTo } = useApp();
  const { notify } = useFeedback();
  const { data, error, reload } = useData('/notifications', 30_000);
  const popoverWrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState('all');
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [devicePermission, setDevicePermission] = useState<
    NotificationPermission | 'unsupported'
  >('unsupported');

  const isPhone = useIsPhoneViewport();
  const useMobileSheet = isPhone || variant !== 'default';

  useOverlayBack(open && !useMobileSheet, () => setOpen(false));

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
    if (!open || useMobileSheet) return;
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
  }, [open, useMobileSheet]);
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

  async function markRead(item: Row) {
    if (!item.read_at) await api(`/notifications/${item.id}/read`, 'POST', {});
    if (item.route) goTo(String(item.route));
    setOpen(false);
    await reload();
  }

  return (
    <div className="notificationCenter topbarPopoverWrap" ref={popoverWrapRef}>
      <button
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
        aria-haspopup="dialog"
        aria-expanded={open}
        title="Notifikasi"
        onClick={() => setOpen(true)}
      >
        {variant === 'default' ? (
          <>
            <Bell size={20} strokeWidth={1.75} aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="topbarIconStatusDot" aria-hidden="true" />
            )}
          </>
        ) : (
          <>
            <span className="mtaActionIconWrap">
              <Bell size={18} strokeWidth={2.1} aria-hidden="true" />
            </span>
            {unreadCount > 0 && (
              <span className="mtaBadge is-dot" aria-hidden="true" />
            )}
          </>
        )}
      </button>
      {open &&
        (useMobileSheet ? (
          <MobileBottomSheet
            open={open}
            title="Notifikasi"
            subtitle={
              unreadCount > 0
                ? `${unreadCount} belum dibaca`
                : 'Semua aktivitas terbaru kedai'
            }
            onClose={() => setOpen(false)}
          >
            <section className="notificationPanel isSheet">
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
                      onClick={async () => {
                        await api('/notifications/read-all', 'POST', {});
                        await reload();
                      }}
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
              {error && <Notice>{error}</Notice>}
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
                    <h3>{group.label}</h3>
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
                          <span className="notificationUnreadDot" aria-hidden="true" />
                        )}
                      </button>
                    ))}
                  </section>
                ))}
              </div>
            </section>
          </MobileBottomSheet>
        ) : (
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
                      onClick={async () => {
                        await api('/notifications/read-all', 'POST', {});
                        await reload();
                      }}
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
              {error && <Notice>{error}</Notice>}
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
                    <h3>{group.label}</h3>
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
                          <span className="notificationUnreadDot" aria-hidden="true" />
                        )}
                      </button>
                    ))}
                  </section>
                ))}
              </div>
            </section>
          </div>
        ))}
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
    [mobileMenu, setMobileMenu] = useState(false),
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
  const [reauthOpen, setReauthOpen] = useState(false);
  const reauthResolve = useRef<{
    resolve: () => void;
    reject: (e: Error) => void;
  } | null>(null);
  const lockSending = useRef(false);
  const authGeneration = useRef(0);
  const moreTriggerRef = useRef<HTMLButtonElement>(null);
  const tabHistory = useRef<string[]>([]);
  const currentTab = useRef(tab);
  currentTab.current = tab;
  const navigateTo = useCallback(
    (nextTab: string) => {
      preloadTab(nextTab);
      if (me) warmPageData(nextTab, me);
      if (currentTab.current !== nextTab) {
        tabHistory.current = [...tabHistory.current, currentTab.current].slice(
          -20,
        );
      }
      const applyTab = () => {
        if (typeof document !== 'undefined') {
          document.documentElement.removeAttribute('data-nav-compact');
          document.documentElement.removeAttribute('data-hero-scrolled');
          document.documentElement.removeAttribute('data-page-scrolled');
        }
        if (
          typeof window !== 'undefined' &&
          nextTab !== 'cashier' &&
          currentTab.current !== nextTab
        ) {
          window.scrollTo({ top: 0, behavior: 'auto' });
        }
        currentTab.current = nextTab;
        setTab(nextTab);
        setError('');
      };
      applyTab();
    },
    [me],
  );
  useEffect(() => {
    tabHistory.current = [];
  }, [me?.user.sub, me?.user.outletId]);
  useEffect(() => {
    const back = (event: Event) => {
      const previous = tabHistory.current.pop();
      if (!previous) return;
      event.preventDefault();
      currentTab.current = previous;
      setTab(previous);
      setError('');
    };
    window.addEventListener('posmivo:back', back);
    return () => window.removeEventListener('posmivo:back', back);
  }, []);
  useOverlayBack(!showSidebar && mobileMenu, () => setMobileMenu(false));
  useEffect(() => {
    if (showSidebar) setMobileMenu(false);
  }, [showSidebar]);
  const { compact: dockCompact, expandNow: expandDock } = useDockScrollState(
    mobileMenu,
    tab,
  );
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
    setMobileMenu(false);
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
      setMobileMenu(false);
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
  const accessible = nav.filter(
    (n) =>
      (!n[3] || can(n[3])) &&
      (!n[4] || has(n[4])) &&
      (!hasBasicSales(me?.user.subscription?.package) || me.user.role !== 'waiter' || n[0] !== 'cashier') &&
      (!nativeOffline.ready ||
        nativeOffline.online ||
        ['cashier', 'orders', 'shifts', 'support'].includes(n[0])) &&
      (me?.user.role !== 'waiter' || ['cashier', 'orders', 'support'].includes(n[0])),
  );
  const active = accessible.find((n) => n[0] === tab) ?? accessible[0];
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
      <UpgradePanel />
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
    offlineQueue,
    refreshOfflineQueue,
    syncOfflineQueue,
    openNavigation: showSidebar ? undefined : () => setMobileMenu(true),
    navigationExpanded: isPhoneViewport && mobileMenu,
    openConnectionInfo: () => setConnectionInfoOpen(true),
    openOutletPicker: () => {
      setOutletSwitchError('');
      setOutletPickerOpen(true);
    },
    openShiftModal: (mode: ShiftModalMode | 'auto') => setShiftModalRequest(mode),
    shiftControl: (
      <ShiftHeaderControl
        externalModal={active?.[0] === 'cashier' ? shiftModalRequest : undefined}
        onExternalModalChange={setShiftModalRequest}
      />
    ),
    notificationsControl: <NotificationCenter variant="mobile" />,
    notificationsHomeControl: <NotificationCenter variant="home" />,
    openUpgrade: me.user.role === 'owner' && me.user.subscription?.package === 'free' ? () => setUpgradeOpen(true) : undefined,
    signOut: requestSignOut,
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
      features: 'shell.navFeatures',
      profile: 'shell.navProfile',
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
      features: 'shell.compactFeatures',
      profile: 'shell.compactProfile',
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
  const renderNavButton = (n: (typeof nav)[number], collapsed: boolean) => {
    const fullLabel = navLabelFor(n);
    const isCurrent = active?.[0] === n[0];
    const buttonEl = (
      <button
        key={n[0]}
        type="button"
        data-nav-id={n[0]}
        className={`navItem ${isCurrent ? 'active' : ''}`}
        aria-current={isCurrent ? 'page' : undefined}
        aria-label={collapsed ? fullLabel : undefined}
        onPointerEnter={() => {
          preloadTab(n[0]);
          warmPageData(n[0], me);
        }}
        onPointerDown={() => {
          preloadTab(n[0]);
          warmPageData(n[0], me);
        }}
        onFocus={() => {
          preloadTab(n[0]);
          warmPageData(n[0], me);
        }}
        onClick={() => navigateTo(n[0])}
      >
        <span className="navIcon">
          <NavIcon name={n[0]} />
        </span>
        <span className="vdNavLabel">{fullLabel}</span>
      </button>
    );
    return buttonEl;
  };
  const renderGroupedNav = (collapsed: boolean, tooltip: string | null, setTooltip: Dispatch<SetStateAction<string | null>>) =>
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
              <Tooltip
                key={item[0]}
                open={collapsed && tooltip === item[0]}
                onOpenChange={(open) => {
                  if (collapsed) setTooltip((current) => open ? item[0] : current === item[0] ? null : current);
                }}
              >
                <TooltipTrigger asChild>{renderNavButton(item, collapsed)}</TooltipTrigger>
                {collapsed && (
                  <TooltipContent side="right" sideOffset={10}>
                    {navLabelFor(item)}
                  </TooltipContent>
                )}
              </Tooltip>
            ))}
          </div>
        );
      })
      .filter(Boolean);
  const menuModalGroups = [
    { label: 'Operasional', ids: ['dashboard', 'cashier', 'orders', 'shifts'] },
    { label: 'Kelola & Laporan', ids: ['catalog', 'inventory', 'reports', 'team'] },
    { label: 'Sistem', ids: ['settings', 'audit', 'profile', 'features', 'support'] },
  ];
  const appMenuGroups: AppMenuGroup[] = menuModalGroups
    .map((group) => {
      const items = group.ids
        .map((id) => accessible.find((item) => item[0] === id))
        .filter((item): item is (typeof nav)[number] => Boolean(item))
        .map((n) => {
          const label = navLabelFor(n);
          return {
            id: n[0],
            label,
            compactLabel: compactLabelFor(n[0], navCompactLabels[n[0]] ?? label),
            icon: <NavIcon name={n[0]} />,
            active: active?.[0] === n[0],
            onSelect: () => navigateTo(n[0]),
            onPrefetch: () => {
              preloadTab(n[0]);
              warmPageData(n[0], me);
            },
          };
        });
      return {
        label:
          group.label === 'Kelola & Laporan'
            ? tx('shell.navGroupManageReports', 'Kelola & Laporan')
            : groupLabelFor(group.label),
        items,
      };
    })
    .filter((group) => group.items.length > 0);
  const visibleDockPrimary = mobilePrimaryNav(accessible, me.user.role);
  // On phones, Beranda already provides Lihat semua. Otherwise keep the menu reachable.
  const dashboardInDock = visibleDockPrimary.some(([id]) => id === 'dashboard');
  const mobileMoreActive =
    !!active && !visibleDockPrimary.some((item) => item[0] === active[0]);
  return (
    <AppContext.Provider value={context}>
      <SelfOrderAlert />
      <HomeCoachMarks key={me.user.sub} userId={me.user.sub} role={me.user.role} />
      <TooltipProvider delayDuration={180}>
        <main
        data-home-dock={active?.[0] === 'dashboard' && !showSidebar ? '' : undefined}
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
          <WorkspaceSidebar
            tab={tab}
            expandLabel={tx('shell.expandSidebar', 'Perluas menu samping')}
            collapseLabel={tx('shell.collapseSidebar', 'Ciutkan menu samping')}
            renderNavigation={renderGroupedNav}
            outlet={
              <OutletPicker
                outlets={me.outlets}
                value={me.user.outletId}
                onChange={switchOutlet}
                leading={<Store size={18} strokeWidth={1.9} />}
              />
            }
            account={
              <AccountControl
                name={me.user.displayName}
                role={roleLabels[me.user.role] ?? me.user.role}
                outlet={currentOutletName}
                email={me.user.email}
                phone={me.user.phone}
                avatarUrl={me.user.avatarUrl}
                onSignOut={requestSignOut}
                onProfileSaved={refresh}
              />
            }
          />
        )}
        {isPhoneViewport && (
          <MobileMoreMenuSheet
            open={mobileMenu}
            onClose={() => setMobileMenu(false)}
            groups={appMenuGroups}
            outlets={me.outlets}
            activeOutletId={me.user.outletId}
            activeOutletName={currentOutletName}
            onSwitchOutlet={switchOutlet}
            brandName={posmivoBrand.name}
            brandLogoUrl={me.organization.settings?.logoUrl}
            brandAccent={me.organization.settings?.accentColor}
            orgName={me.organization.name}
            userName={me.user.displayName}
            userRole={roleLabels[me.user.role] ?? me.user.role}
            onSignOut={requestSignOut}
            anchorEl={moreTriggerRef.current}
          />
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
                  {active?.[0] === 'dashboard' ? <TopbarClock plain /> : (<OutletPicker
                    outlets={me.outlets}
                    value={me.user.outletId}
                    onChange={switchOutlet}
                    leading={
                      <BrandLogo
                        src={me.organization.settings?.logoUrl}
                        name={me.organization.name}
                        color={me.organization.settings?.accentColor}
                      />
                    }
                  />)}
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
                  <AccountControl
                    name={me.user.displayName}
                    role={roleLabels[me.user.role] ?? me.user.role}
                    outlet={currentOutletName}
                    email={me.user.email}
                    phone={me.user.phone}
                    avatarUrl={me.user.avatarUrl}
                    onSignOut={requestSignOut}
                    onProfileSaved={refresh}
                  />
                </div>
              </div>
              <div className="topbarStart">
                {isPhoneViewport && (
                  <button
                    type="button"
                    className="navigationToggle"
                    aria-label="Buka menu"
                    aria-controls="drawer-navigation"
                    aria-expanded={mobileMenu}
                    onClick={() => setMobileMenu(true)}
                  >
                    <Menu aria-hidden="true" />
                  </button>
                )}
                <span className="topbarIdentity">
                  <small className="topbarOutlet">
                    {active?.[0] === 'dashboard'
                      ? `${heroGreeting()},`
                      : currentOutletName}
                  </small>
                  <h1 className="topbarTitle">
                    {active?.[0] === 'dashboard'
                      ? me.user.displayName || currentOutletName
                      : active
                        ? navLabelFor(active)
                        : ''}
                  </h1>
                </span>
                {active?.[0] === 'dashboard' && <div id="dashboard-hero-controls" />}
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
                subtitle={active?.[0] === 'dashboard' ? undefined : currentOutletName}
                leading={
                  active?.[0] === 'dashboard' ? (
                    <button
                      type="button"
                      className="mtaOutletPill"
                      onClick={() => {
                        if (me.outlets.length > 1) {
                          setOutletSwitchError('');
                          setOutletPickerOpen(true);
                        } else {
                          setConnectionInfoOpen(true);
                        }
                      }}
                      aria-label={
                        me.outlets.length > 1
                          ? `Outlet aktif: ${currentOutletName}. Ketuk untuk ganti outlet`
                          : `Outlet aktif: ${currentOutletName}`
                      }
                    >
                      <Store size={15} strokeWidth={2.2} aria-hidden="true" />
                      <span>{currentOutletName}</span>
                    </button>
                  ) : undefined
                }
                trailing={
                  <>
                    <NotificationCenter
                      variant={active?.[0] === 'dashboard' ? 'home' : 'mobile'}
                    />
                    {has('shifts') && can('sales.create') ? (
                      <MobileTopAppBarAction
                        icon={<Power size={18} strokeWidth={2.1} aria-hidden="true" />}
                        label="Kelola shift kasir"
                        tone={active?.[0] === 'dashboard' ? 'glass' : 'surface'}
                        onClick={() => setShiftModalRequest('auto')}
                      />
                    ) : (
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
                            ? offlineQueue.total > 0
                              ? `Koneksi online, ${offlineQueue.total} antrean offline`
                              : 'Koneksi dan info perangkat'
                            : 'Sedang offline'
                        }
                        tone={active?.[0] === 'dashboard' ? 'glass' : 'surface'}
                        badgeCount={offlineQueue.total}
                        statusDot={online ? 'online' : 'offline'}
                        onClick={() => setConnectionInfoOpen(true)}
                      />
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
                <Team />
              ) : active?.[0] === 'settings' ? (
                <Settings />
              ) : active?.[0] === 'audit' ? (
                <Audit />
              ) : active?.[0] === 'support' ? (
                <SupportTickets online={supportOnline} outbox={supportOutbox} />
              ) : active?.[0] === 'features' ? (
                <FeaturesPage />
              ) : active?.[0] === 'profile' ? (
                <ProfilePage />
              ) : (
                <Empty title="Belum ada menu yang bisa diakses" illustration="empty-data">
                  Hubungi pemilik kedai untuk mengatur aksesmu.
                </Empty>
              )}
            </div>
          )}
        </section>
        {!showSidebar && (
          <FloatingLiquidDock
            compact={dockCompact}
            onExpand={expandDock}
            items={visibleDockPrimary.map((n) => {
              const isCurrent = active?.[0] === n[0];
              const isCenterCashier = dashboardInDock && n[0] === 'cashier';
              const label = compactLabelFor(
                n[0],
                navCompactLabels[n[0]] ?? n[1],
              );
              return {
                id: n[0],
                label,
                icon: <NavIcon name={n[0]} />,
                active: isCurrent,
                isCenterCta: isCenterCashier,
                onPrefetch: () => {
                  preloadTab(n[0]);
                  warmPageData(n[0], me);
                },
                onSelect: () => {
                  navigateTo(n[0]);
                  setMobileMenu(false);
                },
              };
            })}
            moreAction={dashboardInDock ? undefined : {
              active: mobileMoreActive,
              menuOpen: mobileMenu,
              label: tx('shell.navMore', 'Lainnya'),
              icon: <NavIcon name="more" />,
              triggerRef: moreTriggerRef,
              onToggle: () => setMobileMenu((prev) => !prev),
            }}
          />
        )}
      </main>
      <ConnectionInfoSheet
        open={isPhoneViewport && connectionInfoOpen}
        onClose={() => setConnectionInfoOpen(false)}
        online={online}
        queue={offlineQueue}
      />
      <ShiftModalHost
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
function WorkspaceSidebar({ tab, expandLabel, collapseLabel, renderNavigation, outlet, account }: {
  tab: string;
  expandLabel: string;
  collapseLabel: string;
  renderNavigation: (collapsed: boolean, tooltip: string | null, setTooltip: Dispatch<SetStateAction<string | null>>) => ReactNode;
  outlet: ReactNode;
  account: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [motionTab, setMotionTab] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<string | null>(null);
  if (motionTab !== null && motionTab !== tab) setMotionTab(null);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem('posmivo:sidebar-collapsed') === '1');
    } catch {}
  }, []);

  const toggle = () => {
    const next = !collapsed;
    setTooltip(null);
    setMotionTab(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? null : tab);
    setCollapsed(next);
    try {
      localStorage.setItem('posmivo:sidebar-collapsed', next ? '1' : '0');
    } catch {}
  };

  return (
    <aside
      className={`vdSidebar ${collapsed ? 'collapsed' : ''}`}
      data-motion={motionTab === tab ? '' : undefined}
      aria-label="Navigasi samping"
      onTransitionEnd={(event) => {
        if (event.target === event.currentTarget && event.propertyName === 'clip-path') {
          setMotionTab(null);
        }
      }}
    >
      <div className="vdSidebarBrand">
        <img src="/images/brand/posmivo-symbol.svg?v=kafe1" alt="" width={40} height={40} aria-hidden="true" />
        <strong>{posmivoBrand.name}</strong>
        <button
          type="button"
          className="vdSidebarToggle"
          aria-label={collapsed ? expandLabel : collapseLabel}
          aria-controls="main-navigation"
          aria-expanded={!collapsed}
          onClick={toggle}
        >
          {collapsed ? (
            <PanelLeftOpen size={18} strokeWidth={1.9} aria-hidden="true" />
          ) : (
            <PanelLeftClose size={18} strokeWidth={1.9} aria-hidden="true" />
          )}
        </button>
      </div>
      {!collapsed && <div className="vdSidebarOutlet">{outlet}</div>}
      <nav id="main-navigation" aria-label="Menu utama">
        {renderNavigation(collapsed, tooltip, setTooltip)}
      </nav>
      <div className="vdSidebarFooter">{account}</div>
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
  const { data } = useData(canQueryShift ? '/shifts' : '', 15000);
  if (!request || !has('shifts') || !canQueryShift) return null;
  const activeShift = data?.shifts?.find((s: Row) => !s.closed_at) ?? null;
  const mode: ShiftModalMode =
    request === 'auto' ? (activeShift ? 'close' : 'open') : request;
  if (!mode) return null;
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
  externalModal,
  onExternalModalChange,
}: {
  externalModal?: ShiftModalMode | 'auto';
  onExternalModalChange?: (mode: ShiftModalMode | 'auto') => void;
} = {}) {
  const { can, has, changed } = useApp();
  const canQueryShift = has('shifts') && can('sales.create');
  const { data } = useData(canQueryShift ? '/shifts' : '', 15000);
  const [modal, setModal] = useState<ShiftModalMode>('');
  if (!has('shifts')) return null;
  const activeShift = data?.shifts?.find((s: Row) => !s.closed_at) ?? null;
  const loading = canQueryShift && !data;
  const resolvedExternal: ShiftModalMode =
    externalModal === 'auto'
      ? activeShift
        ? 'close'
        : 'open'
      : externalModal ?? '';
  const activeModal: ShiftModalMode = resolvedExternal || modal;
  const closeModal = () => {
    setModal('');
    onExternalModalChange?.('');
  };

  return (
    <>
      <ShiftStatusPill
        activeShift={activeShift}
        loading={loading}
        canManage={canQueryShift}
        onAction={() => setModal(activeShift ? 'close' : 'open')}
      />
      {activeModal && (
        <ShiftActionModal
          mode={activeModal}
          shift={activeShift}
          onClose={closeModal}
          onDone={() => {
            closeModal();
            changed(['/shifts', '/dashboard', '/sales']);
          }}
        />
      )}
    </>
  );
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
  const isPhoneViewport = useIsPhoneViewport();
  const {
    me,
    can,
    goTo,
    has,
    online,
    offlineQueue,
    openOutletPicker,
    openConnectionInfo,
    openShiftModal,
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
    ['team', 'Tim', 'users.manage', ''],
    ['settings', 'Aturan', 'settings.manage', ''],
    ['audit', 'Aktivitas', 'audit.read', ''],
    ['device', 'Perangkat', '', ''],
    ['profile', 'Profil', '', ''],
    ['support', 'Bantuan', '', ''],
  ] as const)
    .filter(([, , perm, feat]) => (!perm || can(perm)) && (!feat || has(feat)))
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
            online={online}
            offlineQueue={offlineQueue.total}
            multiOutlet={me.outlets.length > 1}
            openShiftsCount={Array.isArray(data.openShifts) ? data.openShifts.length : 0}
            lowStockCount={Array.isArray(data.lowStock) ? data.lowStock.length : 0}
            walletActions={walletQuickItems}
            quickActions={quickActionItems}
            onNavigateTab={goTo}
            onOpenAllMenus={isPhoneViewport ? () => goTo('features') : undefined}
            onOpenOutletPicker={openOutletPicker}
            onOpenConnectionInfo={openConnectionInfo}
            notificationTrigger={notificationsHomeControl}
            onOpenShiftAction={
              has('shifts') && can('sales.create')
                ? () => openShiftModal?.('auto')
                : undefined
            }
            onOpenCashier={
              allowed('orders.create', 'catalog')
                ? () => goTo('cashier')
                : undefined
            }
            onOpenShifts={can('sales.create') ? () => goTo('shifts') : undefined}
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

const featureDescriptions: Record<string, string> = {
  dashboard: 'Ringkasan penjualan dan operasional',
  cashier: 'Buat pesanan dan terima pembayaran',
  orders: 'Tagihan aktif, riwayat, dan pesanan mandiri',
  shifts: 'Buka, tutup, dan rekap kas shift',
  catalog: 'Menu, kategori, harga, dan resep',
  inventory: 'Stok bahan, stok masuk, dan opname',
  reports: 'Penjualan, laba, dan ekspor laporan',
  team: 'Akun staf, peran, dan PIN',
  settings: 'Outlet, pembayaran, printer, dan struk',
  audit: 'Jejak perubahan dan void',
  support: 'Tiket bantuan ke tim Posmivo',
  device: 'Koneksi, antrean offline, dan printer',
  profile: 'Paket langganan dan identitas toko',
};
const featureGroupIds = [
  { label: 'Operasional', ids: ['dashboard', 'cashier', 'orders', 'shifts'] },
  { label: 'Kelola & laporan', ids: ['catalog', 'inventory', 'reports', 'team'] },
  { label: 'Sistem', ids: ['settings', 'audit', 'device', 'profile', 'support'] },
];

/** Daftar fitur sesuai izin peran; fitur yang hanya terkunci paket tetap tampil dengan gembok. */
function useFeatureGroups(): FeatureGroup[] {
  const { me, can, has } = useApp();
  const starter = hasBasicSales(me.user.subscription?.package);
  const waiter = me.user.role === 'waiter';
  return featureGroupIds
    .map((group) => ({
      label: group.label,
      items: group.ids.flatMap((id): FeatureItem[] => {
        const description = featureDescriptions[id] ?? '';
        if (id === 'device') return waiter ? [] : [{ id, label: 'Perangkat', description }];
        const entry = nav.find((n) => n[0] === id);
        if (!entry || (entry[3] && !can(entry[3]))) return [];
        if (waiter && !['cashier', 'orders', 'support', 'profile'].includes(id)) return [];
        if (entry[4] && !has(entry[4])) return starter ? [{ id, label: entry[1], description, locked: true }] : [];
        return [{ id, label: entry[1], description }];
      }),
    }))
    .filter((group) => group.items.length > 0);
}

function FeaturesPage() {
  const { me, goTo, openConnectionInfo, openUpgrade } = useApp();
  const groups = useFeatureGroups();
  const [locked, setLocked] = useState<FeatureItem | null>(null);
  return (
    <>
      <AllFeatures
        groups={groups}
        onOpen={(item) => (item.locked ? setLocked(item) : item.id === 'device' ? openConnectionInfo?.() : goTo(item.id))}
      />
      {locked && (
        <UpgradePrompt
          feature={locked}
          isOwner={me.user.role === 'owner'}
          onClose={() => setLocked(null)}
          onUpgrade={() => { setLocked(null); openUpgrade?.(); }}
        />
      )}
    </>
  );
}

function ProfilePage() {
  const { me, goTo, openConnectionInfo, openUpgrade, signOut } = useApp();
  const groups = useFeatureGroups();
  const allowed = new Set(groups.flatMap((g) => g.items.filter((i) => !i.locked).map((i) => i.id)));
  const link = (id: string, label: string, hint?: string) =>
    allowed.has(id) ? [{ id, label, hint, onSelect: () => (id === 'device' ? openConnectionInfo?.() : goTo(id)) }] : [];
  const outletName = me.outlets.find((o: Row) => o.id === me.user.outletId)?.name ?? me.organization.name;
  return (
    <StoreProfile
      me={me}
      outletName={outletName}
      roleLabel={roleLabels[me.user.role] ?? me.user.role}
      onUpgrade={openUpgrade}
      onSignOut={() => signOut?.()}
      groups={[
        { label: 'Toko', items: [...link('settings', 'Pengaturan outlet', 'Pembayaran, printer, struk'), ...link('team', 'Tim & akses')] },
        { label: 'Perangkat & bantuan', items: [...link('device', 'Perangkat'), ...link('support', 'Bantuan')] },
      ]}
    />
  );
}
