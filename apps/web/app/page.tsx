'use client';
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
import {
  api,
  date,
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
import { brandTheme } from './brand-theme';
import { roleLabels } from './ui-copy';
import { cashierDraftKey, readCashierDraft } from './cashier-draft';
import { DashboardAnalytics } from './dashboard-analytics';
import { Notice, useFeedback } from './feedback';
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
const Cashier = dynamic(() => import('./sales').then((mod) => mod.Cashier), {
  loading: PageLoading,
});
const Orders = dynamic(() => import('./sales').then((mod) => mod.Orders), {
  loading: PageLoading,
});
const Shifts = dynamic(() => import('./sales').then((mod) => mod.Shifts), {
  loading: PageLoading,
});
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

function preloadTab(tab: string) {
  if (['cashier', 'orders', 'shifts'].includes(tab)) void import('./sales');
  if (tab === 'catalog') void import('./stock');
  if (tab === 'inventory') void import('./inventory');
  if (['reports', 'team', 'settings', 'audit'].includes(tab))
    void import('./settings');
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
    settings: ['/settings'],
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
        if (generation === dataCacheGeneration) writeCachedData(key, data);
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
  changed: () => void;
  goTo: (tab: string) => void;
  can: (key: string) => boolean;
  has: (key: string) => boolean;
  online: boolean;
  offlineQueue: OfflineQueueSummary;
  refreshOfflineQueue: () => void;
  syncOfflineQueue: () => Promise<void>;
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
      () => readCachedData(cacheKey)?.data ?? null,
    ),
    [error, setError] = useState('');
  const reload = useCallback(async () => {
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
  }, [cacheKey, reload, interval, version]);
  return { data, error, reload };
}
export function ErrorLine({ error }: { error: string }) {
  return error ? <Notice>{error}</Notice> : null;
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
          ? 'Data sudah tersimpan, tetapi tampilan belum diperbarui. Muat ulang tampilan tanpa menyimpan ulang.'
          : (e as Error).message,
      );
    } finally {
      setBusy(false);
      sending.current = false;
    }
  }
  return (
    <form onSubmit={send} aria-busy={busy} noValidate={refreshOnly}>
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
function NavIcon({ name }: { name: NavIconName }) {
  const paths: Record<NavIconName, ReactNode> = {
    dashboard: (
      <path d="M4 13h6V4H4v9Zm0 7h6v-4H4v4Zm10 0h6v-9h-6v9Zm0-16v4h6V4h-6Z" />
    ),
    cashier: <path d="M4 7h16v12H4V7Zm3-3h10v3H7V4Zm1 7h4m3 0h1m-8 4h8" />,
    orders: <path d="M7 3h10l3 3v15H7V3Zm3 8h6m-6 4h6m-6-8h3" />,
    shifts: <path d="M12 4v8l5 3M4 12a8 8 0 1 0 16 0 8 8 0 0 0-16 0Z" />,
    catalog: <path d="M5 5h14v14H5V5Zm4 0v14m6-14v14M5 10h14" />,
    inventory: <path d="M4 8h16v11H4V8Zm3-4h10l2 4H5l2-4Zm2 8h6" />,
    reports: <path d="M5 19V9m5 10V5m5 14v-7m5 7V3" />,
    team: (
      <path d="M16 20v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1m6-9a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm8 2a3 3 0 1 0 0-6m3 13v-1a4 4 0 0 0-3-3.87" />
    ),
    settings: (
      <path d="M12 15.5A3.5 3.5 0 1 0 12 8a3.5 3.5 0 0 0 0 7.5Zm0-13 1.1 2.25 2.5.36.88 2.36-1.8 1.78.42 2.5L12 12.9l-2.1-1.15.42-2.5-1.8-1.78.88-2.36 2.5-.36L12 2.5Z" />
    ),
    audit: <path d="M6 3h12v18H6V3Zm3 5h6m-6 4h6m-6 4h4" />,
  };
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {paths[name]}
    </svg>
  );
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
  let path: ReactNode;
  if (kind === 'order_new')
    path = <path d="M7 3.5h10v17H7v-17Zm3 4h4m-4 4h4m-2 3v4m-2-2h4" />;
  else if (kind === 'order_ready')
    path = <path d="M4 15.5h16M6 15.5a6 6 0 0 1 12 0M12 7V5m-8 14h16" />;
  else if (kind === 'order_served')
    path = (
      <path d="m7.5 12.5 3 3 6-7M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17Z" />
    );
  else if (kind === 'payment_partial')
    path = <path d="M4 7h16v10H4V7Zm8 0v10M7 12h2m6 0h2" />;
  else if (kind === 'payment_paid')
    path = (
      <path d="M3.5 7.5h17v10h-17v-10Zm3 3a2 2 0 0 0 0 4m11-4a2 2 0 0 1 0 4M12 10v5m-1.5-4h2.25a1 1 0 0 1 0 2H11.5a1 1 0 0 0 0 2H14" />
    );
  else if (kind === 'stock_expiry')
    path = (
      <path d="M7 3.5h10M7 20.5h10M8 3.5c0 4 2 5 4 6.5 2-1.5 4-2.5 4-6.5m-8 17c0-4 2-5 4-6.5 2 1.5 4 2.5 4 6.5" />
    );
  else if (kind === 'stock_low')
    path = <path d="M12 3.5 21 20H3L12 3.5Zm0 5v5m0 3.25v.25" />;
  else if (kind === 'print_agent_offline')
    path = (
      <path d="M7 8V4h10v4M6 17H4V9h16v8h-2m-11-4h10v7H7v-7Zm9-2 4 4m0-4-4 4" />
    );
  else if (kind === 'print_failed' || category === 'device')
    path = <path d="M7 8V4h10v4M6 17H4V9h16v8h-2m-11-4h10v7H7v-7Zm10-2h.01" />;
  else if (kind === 'shift.opened')
    path = (
      <path d="M12 4v8l4.5 2.5M4 12a8 8 0 1 0 16 0 8 8 0 0 0-16 0Zm7-2 4 2-4 2v-4Z" />
    );
  else if (kind === 'shift.closed')
    path = <path d="M12 4v8l4.5 2.5M4 12a8 8 0 1 0 16 0 8 8 0 0 0-16 0Z" />;
  else if (kind === 'shift.cash_movement')
    path = <path d="M7 7h10M7 17h10m-7-13L7 7l3 3m4 4 3 3-3 3" />;
  else if (kind === 'sale_reversal')
    path = <path d="M8 7H4v-4m.5 4.5A8 8 0 1 1 4 15m8-7v5l3 2" />;
  else path = <path d="M7 4h10v16H7V4Zm3 4h4m-4 4h4m-4 4h3" />;
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {path}
    </svg>
  );
}

function SoundIcon({ enabled }: { enabled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M5 10v4h3l4 3V7l-4 3H5Z" />
      {enabled ? (
        <path d="M15 9.5a4 4 0 0 1 0 5m2-7a7 7 0 0 1 0 9" />
      ) : (
        <path d="m15 10 5 5m0-5-5 5" />
      )}
    </svg>
  );
}

function DeviceNotificationIcon({ enabled }: { enabled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M8 3.5h8a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Zm2.5 14h3" />
      {enabled ? (
        <path d="M10 10a2 2 0 0 1 4 0v2l1 1.5H9l1-1.5v-2Z" />
      ) : (
        <path d="m9.5 9.5 5 5m0-5-5 5" />
      )}
    </svg>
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
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 9a6 6 0 0 1 12 0v5l2 3H4l2-3V9Zm4 11h4" />
        </svg>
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
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m7 7 10 10M17 7 7 17" />
                </svg>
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
              <Empty title="Belum ada notifikasi" illustration="orders">
                Aktivitas baru akan muncul di sini.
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
    [mobileMenu, setMobileMenu] = useState(false);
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
    setMe(context);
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
    if (online && offlineQueue.pending) void syncOfflineQueue();
  }, [online, offlineQueue.pending, syncOfflineQueue]);
  const signOut = useCallback(async () => {
    if (lockSending.current) return;
    lockSending.current = true;
    setSigningOut(true);
    authGeneration.current++;
    reauthResolve.current?.reject(
      new Error('Anda telah keluar. Masuk kembali untuk melanjutkan.'),
    );
    reauthResolve.current = null;
    setReauthOpen(false);
    setMobileMenu(false);
    try {
      if (me)
        localStorage.removeItem(cashierDraftKey(me.user.sub, me.user.outletId));
    } catch {}
    setMe(null);
    clearDataCache();
    try {
      await api('/auth/logout', 'POST', {});
      setError('');
    } catch {
      setError('Belum dapat keluar. Periksa koneksi, lalu coba lagi.');
    } finally {
      announceAuthChange();
      lockSending.current = false;
      setSigningOut(false);
    }
  }, [me]);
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
        'Pesanan yang belum dikirim akan dihapus. Pembayaran yang belum terkonfirmasi tetap disimpan untuk diperiksa saat akun ini masuk kembali.',
      actionLabel: 'Keluar',
      successMessage: 'Anda telah keluar.',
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
          if (generation === authGeneration.current) setMe(context);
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
        setMe(context);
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
        setMe(context);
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
          setError('Sesi Anda berakhir. Silakan masuk kembali.');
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
      (me?.user.role !== 'waiter' || n[0] === 'cashier' || n[0] === 'orders'),
  );
  const active = accessible.find((n) => n[0] === tab) ?? accessible[0];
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
    if (!me || !preloadPlan) return;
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
  }, [Boolean(me), preloadPlan]);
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
          setMe(context);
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
    changed: () => {
      dataCacheGeneration++;
      pendingRequests.clear();
      lastPersistedAt.clear();
      for (const cached of dataCache.values()) cached.updatedAt = 0;
      try {
        for (let index = sessionStorage.length - 1; index >= 0; index--) {
          const key = sessionStorage.key(index);
          if (key?.startsWith(sessionCachePrefix))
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
  };
  return (
    <AppContext.Provider value={context}>
      <main
        className={`shell ${active?.[0] === 'cashier' ? 'cashierShell' : ''}`}
        style={
          brandTheme(
            me.organization.settings?.accentColor,
          ) as React.CSSProperties
        }
      >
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
            <div className="drawerHeading">
              <div className="wordmark">
                <BrandLogo
                  src={me.organization.settings?.logoUrl}
                  name={me.organization.name}
                  color={me.organization.settings?.accentColor}
                />
                <span>
                  {me.organization.name}
                  <small>Ruang kerja tim</small>
                </span>
              </div>
              <button
                type="button"
                className="iconButton"
                aria-label="Tutup menu"
                onClick={() => setMobileMenu(false)}
              >
                ×
              </button>
            </div>
            <OutletPicker
              outlets={me.outlets}
              value={me.user.outletId}
              onChange={async (outletId) => {
                await api('/auth/switch', 'POST', {
                  outletId,
                });
                await refresh();
                setVersion((v) => v + 1);
              }}
            />
            <nav id="main-navigation" aria-label="Menu utama">
              {accessible.map((n) => (
                <button
                  key={n[0]}
                  className={`navItem ${active?.[0] === n[0] ? 'active' : ''}`}
                  aria-current={active?.[0] === n[0] ? 'page' : undefined}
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
                    setMobileMenu(false);
                  }}
                >
                  <span className="navIcon">
                    <NavIcon name={n[0]} />
                  </span>
                  <span>
                    {me.user.role === 'waiter' && n[0] === 'cashier'
                      ? 'Pesanan baru'
                      : n[1]}
                  </span>
                </button>
              ))}
            </nav>
            <div className="identity">
              <span className="avatar">
                {me.user.displayName.slice(0, 1).toUpperCase()}
              </span>
              <span>
                {me.user.displayName}
                <small>{roleLabels[me.user.role] ?? me.user.role}</small>
              </span>
              <button
                className="logout"
                aria-label="Keluar"
                onClick={requestSignOut}
              >
                ↗
              </button>
            </div>
          </aside>
        </dialog>
        <section className="workspace">
          <header className="topbar">
            <div className="topbarStart">
              <button
                type="button"
                className="navigationToggle"
                aria-label="Buka menu"
                aria-controls="main-navigation"
                aria-expanded={mobileMenu}
                onClick={() => setMobileMenu(true)}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 8h16M4 16h16" />
                </svg>
                <span>Menu</span>
              </button>
              <span className="topbarIdentity">
                <span className="topbarTitle">
                  {me.user.role === 'waiter' && active?.[0] === 'cashier'
                    ? 'Pesanan baru'
                    : active?.[1]}
                </span>
                <small className="topbarOutlet">
                  {me.outlets.find((o: Row) => o.id === me.user.outletId)?.name}
                </small>
              </span>
            </div>
            <div className="topbarMeta">
              {false && <NotificationCenter />}
              <span
                className={`connection ${
                  !online
                    ? 'offline'
                    : offlineQueue.conflict || offlineQueue.failed
                      ? 'attention'
                      : offlineQueue.pending
                        ? 'pending'
                        : ''
                }`}
                role="status"
                aria-label={
                  !online
                    ? 'Tidak terhubung. Pembayaran ditahan.'
                    : offlineQueue.conflict || offlineQueue.failed
                      ? `${offlineQueue.total} pesanan perlu ditinjau sebelum dikirim.`
                      : offlineQueue.pending
                        ? `${offlineQueue.pending} pesanan menunggu sinkronisasi.`
                        : 'Aplikasi terhubung'
                }
                title={
                  !online
                    ? 'Tidak terhubung. Pembayaran ditahan.'
                    : offlineQueue.conflict || offlineQueue.failed
                      ? `${offlineQueue.total} pesanan perlu ditinjau.`
                      : offlineQueue.pending
                        ? `${offlineQueue.pending} pesanan menunggu sinkronisasi.`
                        : 'Aplikasi terhubung'
                }
              >
                <i />
                {!online
                  ? 'Offline'
                  : offlineQueue.conflict || offlineQueue.failed
                    ? 'Perlu tinjau'
                    : offlineQueue.pending
                      ? `${offlineQueue.pending} menunggu`
                      : 'Online'}
              </span>
            </div>
          </header>
          <ErrorLine error={error} />
          <div
            className={`pageContent ${active?.[0] === 'cashier' ? 'cashierContent' : ''}`}
            key={`${active?.[0]}-${me.user.sub}-${me.user.outletId}`}
          >
            {active?.[0] === 'dashboard' ? (
              <Dashboard />
            ) : active?.[0] === 'cashier' ? (
              <Cashier />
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
              <Empty title="Belum ada menu yang dapat diakses">
                Hubungi pemilik kedai untuk memberikan izin.
              </Empty>
            )}
          </div>
        </section>
      </main>
      {reauthOpen && (
        <Modal
          title="Konfirmasi kata sandi"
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
    </AppContext.Provider>
  );
}
export function Heading({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="pageHeading">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="muted">{description}</p>}
      </div>
      {children && <div className="headingActions">{children}</div>}
    </div>
  );
}
function Dashboard() {
  const [days, setDays] = useState(7);
  const [customRange, setCustomRange] = useState<{
    from: string;
    to: string;
  } | null>(null);
  const dashboardQuery = customRange
    ? `from=${customRange.from}&to=${customRange.to}`
    : `days=${days}`;
  const { data, error, reload } = useData(
    `/dashboard?${dashboardQuery}`,
    10000,
  );
  const { can, goTo, has } = useApp();
  const allowed = (permission: string, feature = '') =>
    can(permission) && (!feature || has(feature));
  const money = (value: unknown) => Number(value ?? 0);
  return (
    <>
      {!data && (
        <div className="dashboardHeading">
          <h1>Ringkasan kedai</h1>
        </div>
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
            onPeriodChange={(nextDays) => {
              setCustomRange(null);
              setDays(nextDays);
            }}
            onCustomRangeChange={(from, to) => setCustomRange({ from, to })}
            action={
              allowed('sales.create', 'catalog') ? (
                <button className="primary" onClick={() => goTo('cashier')}>
                  Buka kasir
                </button>
              ) : undefined
            }
            operations={
              <aside
                className="dashboardOperations"
                aria-label="Kondisi kedai saat ini"
              >
                <div className="sectionTitle">
                  <h2>Kondisi kedai</h2>
                  <span className="muted">Saat ini</span>
                </div>
                <section>
                  <h3>
                    {data.openShifts.length
                      ? `${data.openShifts.length} shift aktif`
                      : 'Belum ada shift terbuka'}
                  </h3>
                  {data.openShifts.length ? (
                    data.openShifts.map((shift: Row) => (
                      <div className="briefRow" key={shift.id}>
                        <span>{shift.display_name}</span>
                        <strong>
                          Kas seharusnya{' '}
                          {rupiah(
                            money(shift.opening_cash) +
                              money(shift.cash_sales) +
                              money(shift.cash_movements),
                          )}
                        </strong>
                      </div>
                    ))
                  ) : (
                    <p className="muted">
                      Buka shift sebelum menerima pembayaran di kasir.
                    </p>
                  )}
                  {allowed('sales.create') && (
                    <button onClick={() => goTo('shifts')}>Kelola shift</button>
                  )}
                </section>
                {has('catalog') && (
                  <section>
                    <h3>
                      {data.menuReadiness.ready} dari{' '}
                      {data.menuReadiness.active} menu memiliki resep aktif
                    </h3>
                    {Number(data.menuReadiness.drafts) ? (
                      <p className="warningText">
                        {data.menuReadiness.drafts} menu belum memiliki resep
                        aktif dan tidak tampil di kasir.
                      </p>
                    ) : Number(data.menuReadiness.active) === 0 ? (
                      <p className="muted">
                        Tambahkan menu dan resep sebelum mulai menjual.
                      </p>
                    ) : (
                      <p className="muted">
                        Ketersediaan menu tetap mengikuti stok bahan.
                      </p>
                    )}
                    {allowed('catalog.manage', 'catalog') && (
                      <button onClick={() => goTo('catalog')}>
                        Periksa menu & resep
                      </button>
                    )}
                  </section>
                )}
                {has('inventory') && (
                  <section>
                    <h3>
                      {data.lowStock.length
                        ? `${data.lowStock.length} bahan perlu diperiksa`
                        : 'Stok di atas batas minimum'}
                    </h3>
                    <p className="muted">
                      {data.lowStock.length
                        ? data.lowStock
                            .slice(0, 3)
                            .map((item: Row) => item.name)
                            .join(', ') +
                          (data.lowStock.length > 3
                            ? `, dan ${data.lowStock.length - 3} bahan lainnya.`
                            : '.')
                        : 'Tidak ada bahan yang mencapai batas pemesanan ulang.'}
                    </p>
                    {allowed('inventory.read', 'inventory') && (
                      <button onClick={() => goTo('inventory')}>
                        Lihat persediaan
                      </button>
                    )}
                  </section>
                )}
              </aside>
            }
            orders={
              <section className="dashboardOrders">
                <div className="sectionTitle">
                  <h2>Pesanan terbaru</h2>
                  {allowed('catalog.read') && (
                    <button onClick={() => goTo('orders')}>
                      Lihat pesanan
                    </button>
                  )}
                </div>
                <p className="muted">
                  Aktivitas terbaru outlet, di luar filter periode grafik.
                </p>
                {data.activity.length ? (
                  <Table
                    rows={data.activity}
                    columns={[
                      {
                        label: 'Nomor',
                        render: (r) => (
                          <a href={`/receipt/${r.id}`} target="_blank">
                            {r.order_number}
                          </a>
                        ),
                      },
                      { label: 'Waktu', render: (r) => date(r.created_at) },
                      {
                        label: 'Atas nama',
                        render: (r) => r.customer_name || 'Tanpa nama',
                      },
                      { label: 'Status', render: (r) => badge(r.status) },
                      { label: 'Total', render: (r) => rupiah(r.grand_total) },
                    ]}
                  />
                ) : (
                  <div className="dashboardEmpty">
                    <p>Belum ada pesanan yang tercatat.</p>
                    {allowed('sales.create', 'catalog') && (
                      <button
                        className="primary"
                        onClick={() => goTo('cashier')}
                      >
                        Buka kasir
                      </button>
                    )}
                  </div>
                )}
              </section>
            }
          />
          <p className="footnote">
            Diperbarui {date(data.updatedAt)} · Pembaruan otomatis setiap 10
            detik
          </p>
        </>
      ) : (
        !error && <p role="status">Memuat penjualan dan kondisi kedai…</p>
      )}
    </>
  );
}
