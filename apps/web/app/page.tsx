'use client';
import { useNativeOffline } from './native-offline';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import type { FormEvent, ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { applyOperationalReset } from './operational-reset';
import {
  api,
  date,
  resolveProductImage,
  Row,
  rupiah,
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
import { PinLogin } from './pin-login';
import { brandTheme, applyBrandTheme } from './brand-theme';
import { roleLabels } from './ui-copy';
import { cashierDraftKey, readCashierDraft } from './cashier-draft';
import { DashboardAnalytics } from './dashboard-analytics';
import { createPortal } from 'react-dom';
import {
  AccountControl,
  ConnectionStatus,
  TopbarClock,
  TopbarDownloadButton,
  downloadCsvFile,
  useTopbarActions,
} from './workspace-header';
import {
  ShiftActionModal,
  ShiftStatusPill,
  type ShiftModalMode,
} from './shift-control';
import { MotionConfig } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Banknote,
  Bell,
  BellOff,
  BellRing,
  BookOpen,
  ChartColumn,
  CheckCircle2,
  Clock,
  FileText,
  History,
  Hourglass,
  LayoutDashboard,
  LogOut,
  Menu,
  MoreHorizontal,
  Package,
  PanelLeftClose,
  PlayCircle,
  Printer,
  ReceiptText,
  RotateCcw,
  Settings as SettingsIcon,
  ShoppingBag,
  Users,
  Volume2,
  VolumeX,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useOverlayBack } from '../lib/overlay-back';
import { DashboardOperations } from './dashboard-operations';
import { DashboardActivity } from './dashboard-activity';
import { Cashier, Orders, Shifts } from './sales';
import {
  dashboardPeriodKey,
  dashboardPeriodStorage,
  readDashboardPeriod,
  saveDashboardPeriod,
  type DashboardPeriod,
} from './dashboard-period';
import { Notice, useFeedback, useOptionalFeedback } from './feedback';
import {
  badge,
  BrandLogo,
  Empty,
  OutletPicker,
  PasswordField,
  Modal,
  Table,
} from './components';

const PageLoading = () => (
  <p className="loadingState" role="status">
    Menyiapkan halaman…
  </p>
);
const Catalog = dynamic(() => import('./stock').then((mod) => mod.Catalog), {
  loading: PageLoading,
});
const Inventory = dynamic(
  () => import('./inventory').then((mod) => mod.Inventory),
  { loading: PageLoading },
);
const Audit = dynamic(() => import('./settings').then((mod) => mod.Audit), {
  loading: PageLoading,
});
const Reports = dynamic(() => import('./settings').then((mod) => mod.Reports), {
  loading: PageLoading,
});
const Settings = dynamic(
  () => import('./settings').then((mod) => mod.Settings),
  { loading: PageLoading },
);
const Team = dynamic(() => import('./settings').then((mod) => mod.Team), {
  loading: PageLoading,
});

const dataCache = new Map<string, { data: Row; updatedAt: number }>();
const pendingRequests = new Map<string, Promise<Row>>();
const lastPersistedAt = new Map<string, number>();
const dataCacheTtl = 60_000;
const sessionCacheMaxAge = 30 * 60_000;
const sessionCachePrefix = 'halmit:data:v1:';
let dataCacheGeneration = 0;

function readCachedData(cacheKey: string) {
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

function writeCachedData(cacheKey: string, data: Row) {
  const cached = { data, updatedAt: Date.now() };
  dataCache.set(cacheKey, cached);
  if (typeof window === 'undefined') return;
  if (cached.updatedAt - (lastPersistedAt.get(cacheKey) ?? 0) < 30_000) return;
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
              .filter((name) => name.startsWith('halmit-images-'))
              .map((name) => caches.delete(name)),
          ),
        )
        .catch(() => {});
  }
  return context;
}

function preloadTab(tab: string) {
  if (tab === 'catalog') void import('./stock');
  if (tab === 'inventory') void import('./inventory');
  if (['reports', 'team', 'settings', 'audit'].includes(tab))
    void import('./settings');
}

const prewarmedCatalogUrls = new Set<string>();

function prewarmProductImages(products: unknown) {
  if (typeof Image === 'undefined' || !Array.isArray(products)) return;
  let warmed = 0;
  for (const product of products) {
    if (warmed >= 24) break;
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
}

function warmPageData(tab: string, me: Row) {
  const paths: Record<string, string[]> = {
    dashboard: ['/dashboard?days=7'],
    cashier: ['/catalog?sellable=true', '/table-orders'],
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
  children,
  submit,
  label = 'Simpan',
  busyLabel = 'Menyimpan…',
  onDone,
  successMessage = 'Perubahan tersimpan.',
}: {
  children: ReactNode;
  submit: (data: Row) => Promise<unknown>;
  label?: string;
  busyLabel?: string;
  onDone?: () => void | Promise<void>;
  successMessage?: string | null;
}) {
  const { notify } = useFeedback();
  const sending = useRef(false);
  const saved = useRef(false);
  const [refreshOnly, setRefreshOnly] = useState(false);
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending.current) return;
    sending.current = true;
    const form = e.currentTarget;
    setBusy(true);
    setError('');
    try {
      if (!saved.current) {
        await submit(Object.fromEntries(new FormData(form)));
        saved.current = true;
      }
      await onDone?.();
      saved.current = false;
      setRefreshOnly(false);
      if (successMessage) notify(successMessage);
    } catch (e) {
      setRefreshOnly(saved.current);
      setError(
        saved.current
          ? 'Data sudah tersimpan. Muat ulang tampilan tanpa menyimpan lagi.'
          : (e as Error).message,
      );
    } finally {
      setBusy(false);
      sending.current = false;
    }
  }
  return (
    <form
      onSubmit={send}
      aria-busy={busy}
      noValidate={refreshOnly}
      onInvalidCapture={(event) => {
        const input = event.target as HTMLInputElement;
        if (input !== event.currentTarget.querySelector(':invalid')) return;
        notify(
          'Lengkapi kolom yang ditandai, ya.',
          'warning',
          undefined,
          {
            title: 'Isian belum lengkap',
            onDismiss: () => {
              const focusTarget =
                input
                  .closest('.field')
                  ?.querySelector<HTMLElement>(
                    '[data-slot="select-trigger"]',
                  ) ?? input;
              focusTarget.focus();
            },
          },
        );
      }}
    >
      {children}
      <ErrorLine error={error} />
      <div className="formFooter">
        <button className="primary" disabled={busy}>
          {busy
            ? refreshOnly
              ? 'Memuat ulang…'
              : busyLabel
            : refreshOnly
              ? 'Muat ulang tampilan'
              : label}
        </button>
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
] as const;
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
  | 'audit';
const navIcons: Record<NavIconName, LucideIcon> = {
  dashboard: LayoutDashboard,
  cashier: ShoppingBag,
  orders: ReceiptText,
  shifts: Clock,
  catalog: BookOpen,
  inventory: Package,
  reports: ChartColumn,
  team: Users,
  settings: SettingsIcon,
  audit: History,
};
const navCompactLabels: Record<NavIconName, string> = {
  dashboard: 'Ringkasan',
  cashier: 'Kasir',
  orders: 'Pesanan',
  shifts: 'Shift',
  catalog: 'Menu',
  inventory: 'Stok',
  reports: 'Laporan',
  team: 'Tim',
  settings: 'Aturan',
  audit: 'Jejak',
};
function mobilePrimaryNav(
  items: ReadonlyArray<(typeof nav)[number]>,
  role: string,
) {
  const priority =
    role === 'cashier'
      ? ['cashier', 'orders', 'shifts', 'dashboard']
      : role === 'waiter' || role === 'staff'
        ? ['orders', 'cashier']
        : ['dashboard', 'cashier', 'orders', 'shifts'];
  const picked: Array<(typeof nav)[number]> = [];
  for (const id of priority) {
    const match = items.find((item) => item[0] === id);
    if (match) picked.push(match);
  }
  for (const item of items) {
    if (picked.length >= 4) break;
    if (!picked.some((existing) => existing[0] === item[0])) picked.push(item);
  }
  return picked.slice(0, 4);
}
function NavIcon({ name }: { name: NavIconName }) {
  const Icon = navIcons[name];
  return <Icon aria-hidden="true" focusable="false" />;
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

function playNotificationTone(kind: 'order' | 'alert' = 'order') {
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

function NotificationCenter() {
  const { goTo } = useApp();
  const { notify } = useFeedback();
  const { data, error, reload } = useData('/notifications', 10_000);
  const dialog = useRef<HTMLDialogElement>(null);
  const knownIds = useRef<Set<string> | null>(null);
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState('all');
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [devicePermission, setDevicePermission] = useState<
    NotificationPermission | 'unsupported'
  >('unsupported');

  useEffect(() => {
    setSoundEnabled(localStorage.getItem('pos-notification-sound') === 'on');
    setDevicePermission(
      typeof Notification === 'undefined'
        ? 'unsupported'
        : Notification.permission,
    );
  }, []);
  useEffect(() => {
    const node = dialog.current;
    if (open && node && !node.open) node.showModal();
    if (!open && node?.open) node.close();
  }, [open]);
  useEffect(() => {
    if (!data?.notifications) return;
    const ids = new Set<string>(
      data.notifications.map((item: Row) => String(item.id)),
    );
    if (knownIds.current) {
      const newItems = data.notifications.filter(
        (item: Row) => !item.read_at && !knownIds.current?.has(String(item.id)),
      );
      const latest = newItems[0];
      const hasNewHighPriority = newItems.some(
        (item: Row) => item.priority === 'high',
      );
      if (soundEnabled && hasNewHighPriority) {
        const highPriorityItem = newItems.find(
          (item: Row) => item.priority === 'high',
        );
        playNotificationTone(
          highPriorityItem?.category === 'orders' ? 'order' : 'alert',
        );
      }
      if (latest) {
        notify(
          String(latest.title),
          latest.kind === 'order_ready'
            ? 'success'
            : latest.priority === 'high' && latest.category !== 'orders'
              ? 'error'
              : 'info',
        );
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
    }
    knownIds.current = ids;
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
    <div className="notificationCenter">
      <button
        type="button"
        className="notificationTrigger"
        aria-label={
          unreadCount ? `Notifikasi, ${unreadCount} belum dibaca` : 'Notifikasi'
        }
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <Bell size={20} strokeWidth={1.75} aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="notificationBadge" aria-hidden="true">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>
      <dialog
        ref={dialog}
        className="notificationDialog"
        aria-labelledby="notification-title"
        onCancel={(event) => {
          event.preventDefault();
          setOpen(false);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) setOpen(false);
        }}
      >
        <section className="notificationPanel">
          <header>
            <h2 id="notification-title">Notifikasi</h2>
            <div className="notificationHeaderActions">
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
              {availableCategories.map((key) => (
                <button
                  type="button"
                  key={key}
                  aria-pressed={category === key}
                  onClick={() => setCategory(key)}
                >
                  {notificationCategoryLabels[key]}
                </button>
              ))}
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
                        {!item.read_at && (
                          <span
                            className="notificationUnreadDot"
                            aria-hidden="true"
                          />
                        )}
                      </span>
                      <small>{item.message}</small>
                      <time dateTime={item.created_at}>
                        {notificationTime(item.created_at)}
                      </time>
                    </span>
                  </button>
                ))}
              </section>
            ))}
          </div>
          {unreadCount > 0 && (
            <footer>
              <button
                type="button"
                onClick={async () => {
                  await api('/notifications/read-all', 'POST', {});
                  await reload();
                }}
              >
                Tandai semua dibaca
              </button>
            </footer>
          )}
        </section>
      </dialog>
    </div>
  );
}
export default function Home() {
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
    [sidebarCollapsed, setSidebarCollapsed] = useState(false),
    [isDesktopWide, setIsDesktopWide] = useState(true),
    [visitedCashier, setVisitedCashier] = useState(false);
  const activeAccent =
    me?.organization?.settings?.accentColor ?? brand?.accentColor;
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
  const navigationDialog = useRef<HTMLDialogElement>(null);
  const tabHistory = useRef<string[]>([]);
  const currentTab = useRef(tab);
  currentTab.current = tab;
  const navigateTo = useCallback(
    (nextTab: string) => {
      preloadTab(nextTab);
      if (me) warmPageData(nextTab, me);
      if (currentTab.current !== nextTab)
        tabHistory.current = [...tabHistory.current, currentTab.current].slice(
          -20,
        );
      currentTab.current = nextTab;
      setTab(nextTab);
      setError('');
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
    window.addEventListener('halmit:back', back);
    return () => window.removeEventListener('halmit:back', back);
  }, []);
  useOverlayBack(mobileMenu, () => setMobileMenu(false));
  useEffect(() => {
    try {
      setSidebarCollapsed(
        localStorage.getItem('halmit:sidebar-collapsed') === '1',
      );
    } catch {}
  }, []);
  const toggleSidebarCollapsed = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('halmit:sidebar-collapsed', next ? '1' : '0');
      } catch {}
      return next;
    });
  }, []);
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const media = window.matchMedia('(min-width: 1200px)');
    const syncDesktop = () => setIsDesktopWide(media.matches);
    syncDesktop();
    media.addEventListener('change', syncDesktop);
    return () => media.removeEventListener('change', syncDesktop);
  }, []);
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
  useEffect(() => {
    const dialog = navigationDialog.current;
    if (mobileMenu && dialog && !dialog.open) dialog.showModal();
    if (!mobileMenu && dialog?.open) dialog.close();
  }, [mobileMenu, Boolean(me)]);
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
    if (!me || !navigator.onLine) return;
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
      await api('/table-orders', 'POST', item.body, item.idempotencyKey);
    });
    setOfflineQueue(result.summary);
    if (result.synced) {
      clearDataCache();
      setVersion((value) => value + 1);
      notify(
        `${result.synced} pesanan yang tersimpan di tablet telah dikirim.`,
      );
    }
  }, [me, notify, refreshOfflineQueue]);
  useEffect(() => {
    refreshOfflineQueue();
  }, [refreshOfflineQueue]);
  useEffect(() => {
    if (online && offlineQueue.pending && !window.__halmitNative?.offline)
      void syncOfflineQueue();
  }, [online, offlineQueue.pending, syncOfflineQueue]);
  const signOut = useCallback(async () => {
    if (lockSending.current) return;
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
      clearDataCache();
      setError('');
      announceAuthChange();
    } catch (cause) {
      notify(
        (cause as Error).message ||
          'Belum dapat keluar. Periksa koneksi, lalu coba lagi.',
        'error',
      );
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
    if (!draft) {
      void signOut();
      return;
    }
    confirm({
      title: 'Keluar dan hapus draft?',
      description:
        'Pesanan yang belum dikirim bakal dihapus, ya. Pembayaran yang belum dikonfirmasi tetap aman tersimpan.',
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
  const can = (key: string) => !!me?.user.permissions.includes(key),
    has = (key: string) => !!me?.user.features.includes(key);
  const accessible = nav.filter(
    (n) =>
      can(n[3]) &&
      (!n[4] || has(n[4])) &&
      (!nativeOffline.ready ||
        nativeOffline.online ||
        ['cashier', 'orders', 'shifts'].includes(n[0])) &&
      (me?.user.role !== 'waiter' || n[0] === 'cashier' || n[0] === 'orders'),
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
  const preloadPlan = accessible
    .map((item) => item[0])
    .filter((item) => item !== active?.[0])
    .filter((item) =>
      [
        'cashier',
        'orders',
        'shifts',
        'catalog',
        'inventory',
        'reports',
        'team',
        'settings',
        'audit',
      ].includes(item),
    )
    .filter(
      (item, index, items) =>
        items.findIndex((candidate) => {
          if (['cashier', 'orders', 'shifts'].includes(item))
            return ['cashier', 'orders', 'shifts'].includes(candidate);
          if (['catalog', 'inventory'].includes(item))
            return ['catalog', 'inventory'].includes(candidate);
          return ['reports', 'team', 'settings', 'audit'].includes(candidate);
        }) === index,
    )
    .slice(0, 3)
    .join('|');
  useEffect(() => {
    if (!me) return;
    if (
      me.user.permissions?.includes('sales.create') &&
      me.user.features?.includes('sales')
    ) {
      warmPageData('cashier', me);
    }
    if (!preloadPlan) return;
    const connection = (
      navigator as Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string };
      }
    ).connection;
    if (connection?.saveData || connection?.effectiveType === 'slow-2g') return;

    const timers = preloadPlan.split('|').map((nextTab, index) =>
      window.setTimeout(
        () => {
          if (document.visibilityState === 'visible') preloadTab(nextTab);
        },
        1800 + index * 2400,
      ),
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [Boolean(me), me?.user.sub, me?.user.outletId, preloadPlan]);
  if (!me)
    return (
      <PinLogin
        brand={brand}
        initialized={initialized}
        error={error}
        signingOut={signingOut}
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
          notify(
            `Masuk sebagai ${context.user.displayName} · ${roleLabels[context.user.role] ?? context.user.role}.`,
          );
        }}
      />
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
    openNavigation: () => setMobileMenu(true),
    navigationExpanded: mobileMenu,
    shiftControl: <ShiftHeaderControl />,
  };
  const currentOutletName =
    me.outlets.find((o: Row) => o.id === me.user.outletId)?.name ??
    me.organization.name;
  const switchOutlet = async (outletId: string) => {
    await api('/auth/switch', 'POST', { outletId });
    await refresh();
    setVersion((v) => v + 1);
  };
  const renderNavItems = (compact: boolean, closeDrawerOnClick = false) =>
    accessible.map((n) => {
      const fullLabel =
        me.user.role === 'waiter' && n[0] === 'cashier' ? 'Pesanan baru' : n[1];
      const shortLabel =
        me.user.role === 'waiter' && n[0] === 'cashier'
          ? 'Pesan'
          : navCompactLabels[n[0]];
      const isCurrent = active?.[0] === n[0];
      return (
        <button
          key={n[0]}
          type="button"
          className={`navItem ${isCurrent ? 'active' : ''}`}
          aria-current={isCurrent ? 'page' : undefined}
          aria-label={compact ? fullLabel : undefined}
          title={compact ? fullLabel : undefined}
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
          onClick={() => {
            navigateTo(n[0]);
            if (closeDrawerOnClick) setMobileMenu(false);
          }}
        >
          <span className="navIcon">
            <NavIcon name={n[0]} />
          </span>
          {compact ? (
            <>
              <span className="navTextFull">{fullLabel}</span>
              <span className="navTextCompact" aria-hidden="true">
                {shortLabel}
              </span>
            </>
          ) : (
            <span>{fullLabel}</span>
          )}
        </button>
      );
    });
  const mobilePrimary = mobilePrimaryNav(accessible, me.user.role);
  const mobileMoreActive =
    !!active && !mobilePrimary.some((item) => item[0] === active[0]);
  return (
    <AppContext.Provider value={context}>
      <MotionConfig reducedMotion="user">
        <main
        className={`shell ${active?.[0] === 'cashier' ? 'cashierShell' : ''} ${sidebarCollapsed ? 'sidebarCollapsed' : ''}`}
        style={
          brandTheme(
            me.organization.settings?.accentColor,
          ) as React.CSSProperties
        }
      >
        <aside
          className={`appSidebar ${sidebarCollapsed ? 'collapsed' : ''}`}
          aria-label="Navigasi samping"
        >
          <div className="sidebarHeader">
            {sidebarCollapsed || !isDesktopWide ? (
              <button
                type="button"
                className="sidebarLogoExpandBtn"
                aria-label={
                  isDesktopWide
                    ? 'Perluas menu samping'
                    : 'Buka menu lengkap dan outlet'
                }
                title={
                  isDesktopWide ? 'Perluas menu samping' : 'Buka menu lengkap'
                }
                aria-controls={!isDesktopWide ? 'drawer-navigation' : undefined}
                aria-expanded={!isDesktopWide ? mobileMenu : undefined}
                onClick={() => {
                  if (isDesktopWide) {
                    toggleSidebarCollapsed();
                  } else {
                    setMobileMenu(true);
                  }
                }}
              >
                <BrandLogo
                  src={me.organization.settings?.logoUrl}
                  name={me.organization.name}
                  color={me.organization.settings?.accentColor}
                />
              </button>
            ) : (
              <>
                <div className="drawerBrandInline">
                  <BrandLogo
                    src={me.organization.settings?.logoUrl}
                    name={me.organization.name}
                    color={me.organization.settings?.accentColor}
                  />
                  <span className="drawerOrgName">{me.organization.name}</span>
                </div>
                <button
                  type="button"
                  className="iconButton sidebarCollapseBtn"
                  aria-label="Ciutkan menu samping"
                  title="Ciutkan menu samping"
                  onClick={toggleSidebarCollapsed}
                >
                  <PanelLeftClose size={18} strokeWidth={1.9} aria-hidden="true" />
                </button>
              </>
            )}
          </div>
          <div className="drawerOutletRow sidebarOutletRow">
            <OutletPicker
              outlets={me.outlets}
              value={me.user.outletId}
              onChange={switchOutlet}
            />
          </div>
          <nav id="main-navigation" aria-label="Menu utama">
            {renderNavItems(true, false)}
          </nav>
          <div className="drawerFooter sidebarFooter">
            <div className="drawerUserBar">
              <div className="drawerAccountSummary">
                <AccountControl
                  name={me.user.displayName}
                  role={roleLabels[me.user.role] ?? me.user.role}
                  outlet={currentOutletName}
                  onSignOut={requestSignOut}
                />
              </div>
              <button
                type="button"
                className="drawerLogoutIconBtn"
                aria-label="Keluar"
                title="Keluar"
                onClick={requestSignOut}
              >
                <LogOut size={16} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          </div>
        </aside>
        <dialog
          className="navDrawer"
          ref={navigationDialog}
          aria-label="Navigasi kedai"
          onCancel={(event) => {
            event.preventDefault();
            setMobileMenu(false);
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) setMobileMenu(false);
          }}
        >
          <aside className="rail">
            <div className="drawerSheetHandle" aria-hidden="true" />
            <div className="drawerHeading">
              <div className="drawerBrandInline">
                <BrandLogo
                  src={me.organization.settings?.logoUrl}
                  name={me.organization.name}
                  color={me.organization.settings?.accentColor}
                />
                <span className="drawerOrgName">{me.organization.name}</span>
              </div>
              <button
                type="button"
                className="iconButton drawerCloseButton"
                aria-label="Tutup menu"
                onClick={() => setMobileMenu(false)}
              >
                <X aria-hidden="true" />
              </button>
            </div>
            <div className="drawerOutletRow">
              <OutletPicker
                outlets={me.outlets}
                value={me.user.outletId}
                onChange={switchOutlet}
              />
            </div>
            <nav id="drawer-navigation" aria-label="Semua menu">
              {renderNavItems(false, true)}
            </nav>
            <div className="drawerFooter">
              <div className="drawerUserBar">
                <div className="drawerAccountSummary">
                  <AccountControl
                    name={me.user.displayName}
                    role={roleLabels[me.user.role] ?? me.user.role}
                    outlet={currentOutletName}
                    onSignOut={requestSignOut}
                  />
                </div>
                <button
                  type="button"
                  className="drawerLogoutIconBtn"
                  aria-label="Keluar"
                  title="Keluar"
                  onClick={requestSignOut}
                >
                  <LogOut size={16} strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
            </div>
          </aside>
        </dialog>
        <section className="workspace">
          {active?.[0] !== 'cashier' && (
            <header className="topbar">
              <div className="topbarStart">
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
                <span className="topbarIdentity">
                  <h1 className="topbarTitle">{active?.[1]}</h1>
                  <small className="topbarOutlet">
                    {
                      me.outlets.find((o: Row) => o.id === me.user.outletId)
                        ?.name
                    }
                  </small>
                </span>
              </div>
              <div className="topbarMeta">
                <div id="topbar-actions" className="topbarActions" />
                <TopbarClock showTime={false} />
                <ConnectionStatus
                  online={online}
                  queue={offlineQueue}
                  hideWhenHealthy
                />
                <ShiftHeaderControl />
              </div>
            </header>
          )}
          <ErrorLine error={error} />
          {keepCashierMounted && (
            <div
              className="pageContent cashierContent"
              hidden={active?.[0] !== 'cashier'}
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
              ) : (
                <Empty title="Belum ada menu yang bisa diakses" illustration="empty-data">
                  Hubungi pemilik kedai untuk mengatur aksesmu.
                </Empty>
              )}
            </div>
          )}
        </section>
        <nav className="mobileBottomNav" aria-label="Navigasi utama">
          {mobilePrimary.map((n) => {
            const isCurrent = active?.[0] === n[0];
            const label =
              me.user.role === 'waiter' && n[0] === 'cashier'
                ? 'Pesan'
                : navCompactLabels[n[0]];
            return (
              <button
                key={n[0]}
                type="button"
                className={`bottomNavItem ${isCurrent ? 'active' : ''}`}
                aria-current={isCurrent ? 'page' : undefined}
                onPointerDown={() => {
                  preloadTab(n[0]);
                  warmPageData(n[0], me);
                }}
                onClick={() => {
                  navigateTo(n[0]);
                  setMobileMenu(false);
                }}
              >
                <span className="bottomNavIcon">
                  <NavIcon name={n[0]} />
                </span>
                <span className="bottomNavLabel">{label}</span>
              </button>
            );
          })}
          <button
            type="button"
            className={`bottomNavItem ${mobileMoreActive || mobileMenu ? 'active' : ''}`}
            aria-label="Lainnya"
            aria-controls="drawer-navigation"
            aria-haspopup="dialog"
            aria-expanded={mobileMenu}
            onClick={() => setMobileMenu(true)}
          >
            <span className="bottomNavIcon">
              <MoreHorizontal size={20} strokeWidth={1.9} aria-hidden="true" />
            </span>
            <span className="bottomNavLabel">Lainnya</span>
          </button>
        </nav>
      </main>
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
      </MotionConfig>
    </AppContext.Provider>
  );
}
export function ShiftHeaderControl() {
  const { can, has, changed } = useApp();
  const canQueryShift = has('shifts') && can('sales.create');
  const { data } = useData(canQueryShift ? '/shifts' : '', 15000);
  const [modal, setModal] = useState<ShiftModalMode>('');
  if (!has('shifts')) return null;
  const activeShift = data?.shifts?.find((s: Row) => !s.closed_at) ?? null;
  const loading = canQueryShift && !data;

  return (
    <>
      <ShiftStatusPill
        activeShift={activeShift}
        loading={loading}
        canManage={canQueryShift}
        onAction={() => setModal(activeShift ? 'close' : 'open')}
      />
      {modal && (
        <ShiftActionModal
          mode={modal}
          shift={activeShift}
          onClose={() => setModal('')}
          onDone={() => {
            setModal('');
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
  const { me, can, goTo, has } = useApp();
  const periodKey = dashboardPeriodKey(me.user.sub, me.user.outletId);
  const [period, setPeriod] = useState(() =>
    readDashboardPeriod(dashboardPeriodStorage(), periodKey),
  );
  const topbarActionsEl = useTopbarActions();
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
  const exportTrend = () => {
    const activeDays = Number(data?.periodDays ?? days);
    const rows: Row[] = (data?.trend ?? []).slice(-activeDays);
    downloadCsvFile(
      `ringkasan-${today()}.csv`,
      ['Tanggal', 'Penjualan lunas', 'Tagihan lunas', 'Laba kotor'],
      rows.map((r) => [
        String(r.day ?? ''),
        Number(r.revenue ?? 0),
        Number(r.orders ?? 0),
        Number(r.profit ?? 0),
      ]),
    );
  };
  return (
    <>
      {topbarActionsEl &&
        data &&
        createPortal(
          <TopbarDownloadButton label="Unduh" onClick={exportTrend} />,
          topbarActionsEl,
        )}
      {!data && (
        <p className="muted" role="status">
          Memuat ringkasan kedai…
        </p>
      )}
      <ErrorLine error={error} />
      {error && <button onClick={() => void reload()}>Coba lagi</button>}
      {data ? (
        <>
          <DashboardAnalytics
            trend={data.trend}
            products={data.topProducts}
            days={Number(data.periodDays ?? days)}
            customRange={customRange}
            updatedAt={data.updatedAt}
            timezone={data.timezone}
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
            operations={
              <DashboardOperations
                data={data}
                can={can}
                has={has}
                goTo={goTo}
              />
            }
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
        !error && <p role="status">Memuat penjualan dan kondisi kedai…</p>
      )}
    </>
  );
}
