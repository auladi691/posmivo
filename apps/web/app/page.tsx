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
} from './lib';
import { PinLogin } from './pin-login';
import { TabletAccess } from './pin-access';
import { brandTheme } from './brand-theme';
import { roleLabels } from './ui-copy';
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
  () => import('./stock').then((mod) => mod.Inventory),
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
const dataCacheTtl = 30_000;

function preloadTab(tab: string) {
  if (['cashier', 'orders', 'shifts'].includes(tab)) void import('./sales');
  if (['catalog', 'inventory'].includes(tab)) void import('./stock');
  if (['reports', 'team', 'settings', 'audit'].includes(tab))
    void import('./settings');
}

type Context = {
  me: Row;
  refresh: () => Promise<void>;
  version: number;
  changed: () => void;
  goTo: (tab: string) => void;
  can: (key: string) => boolean;
  has: (key: string) => boolean;
};
export const AppContext = createContext<Context>(null!);
export const useApp = () => useContext(AppContext);
export function useData(path: string, interval = 0) {
  const { version, me } = useApp();
  const cacheKey = `${me.user.sub}:${me.user.outletId}:${path}`;
  const [data, setData] = useState<Row | null>(
      () => dataCache.get(cacheKey)?.data ?? null,
    ),
    [error, setError] = useState('');
  const reload = useCallback(async () => {
    let request = pendingRequests.get(cacheKey);
    if (!request) {
      request = api(path);
      pendingRequests.set(cacheKey, request);
    }
    try {
      const next = await request;
      dataCache.set(cacheKey, { data: next, updatedAt: Date.now() });
      setData(next);
      setError('');
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      if (pendingRequests.get(cacheKey) === request)
        pendingRequests.delete(cacheKey);
    }
  }, [cacheKey, path]);
  useEffect(() => {
    const cached = dataCache.get(cacheKey);
    setData(cached?.data ?? null);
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
  ['cashier', 'Kasir', '02', 'sales.create', 'catalog'],
  ['orders', 'Pesanan', '03', 'catalog.read', ''],
  ['shifts', 'Shift & kas', '04', 'sales.create', ''],
  ['catalog', 'Menu & resep', '05', 'catalog.read', 'catalog'],
  ['inventory', 'Persediaan', '06', 'inventory.read', 'inventory'],
  ['reports', 'Laporan', '07', 'reports.read', 'reports'],
  ['team', 'Tim & akses', '08', 'users.manage', ''],
  ['settings', 'Pengaturan', '09', 'settings.manage', ''],
  ['audit', 'Jejak aktivitas', '10', 'audit.read', ''],
] as const;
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
export default function Home() {
  const { notify } = useFeedback();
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
    [mobileMenu, setMobileMenu] = useState(false);
  const [tabletOpen, setTabletOpen] = useState(false);
  const [trustedTablet, setTrustedTablet] = useState(false);
  const [locking, setLocking] = useState(false);
  const [reauthOpen, setReauthOpen] = useState(false);
  const reauthResolve = useRef<{
    resolve: () => void;
    reject: (e: Error) => void;
  } | null>(null);
  const lockSending = useRef(false);
  const authGeneration = useRef(0);
  const navigationDialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = navigationDialog.current;
    if (mobileMenu && dialog && !dialog.open) dialog.showModal();
    if (!mobileMenu && dialog?.open) dialog.close();
  }, [mobileMenu, Boolean(me)]);
  const refresh = useCallback(async () => {
    const generation = authGeneration.current;
    const context = await api('/auth/me');
    if (generation !== authGeneration.current) return;
    dataCache.clear();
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
  const lockScreen = useCallback(async () => {
    if (lockSending.current) return;
    lockSending.current = true;
    setLocking(true);
    authGeneration.current++;
    reauthResolve.current?.reject(
      new Error('Layar dikunci. Masuk kembali untuk melanjutkan.'),
    );
    reauthResolve.current = null;
    setReauthOpen(false);
    setTabletOpen(false);
    setMobileMenu(false);
    setMe(null);
    dataCache.clear();
    pendingRequests.clear();
    try {
      await api('/auth/logout', 'POST', {});
      setError('');
    } catch {
      setError('Layar dikunci. Periksa koneksi sebelum masuk kembali.');
    } finally {
      announceAuthChange();
      lockSending.current = false;
      setLocking(false);
    }
  }, []);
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
    if (!me) return;
    void api('/auth/terminal')
      .then((d) => setTrustedTablet(!!d.terminal))
      .catch(() => setTrustedTablet(false));
  }, [Boolean(me)]);
  useEffect(() => {
    if (!me || !trustedTablet) return;
    let last = Date.now();
    let published = 0;
    const activity = () => {
      last = Date.now();
      if (last - published > 1000) {
        try {
          localStorage.setItem('pos-last-activity', String(last));
        } catch {}
        published = last;
      }
    };
    const check = () => {
      try {
        last = Math.max(
          last,
          Number(localStorage.getItem('pos-last-activity')) || 0,
        );
      } catch {}
      if (Date.now() - last >= 5 * 60_000) void lockScreen();
    };
    window.addEventListener('pointerdown', activity, { passive: true });
    window.addEventListener('keydown', activity);
    document.addEventListener('visibilitychange', check);
    const timer = setInterval(check, 10_000);
    return () => {
      window.removeEventListener('pointerdown', activity);
      window.removeEventListener('keydown', activity);
      document.removeEventListener('visibilitychange', check);
      clearInterval(timer);
    };
  }, [me?.user.sid, trustedTablet, lockScreen]);
  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (e.key !== 'pos-auth-event') return;
      const generation = ++authGeneration.current;
      reauthResolve.current?.reject(
        new Error('Akun pada tablet berubah. Masuk kembali untuk melanjutkan.'),
      );
      reauthResolve.current = null;
      setReauthOpen(false);
      dataCache.clear();
      pendingRequests.clear();
      setMobileMenu(false);
      setTabletOpen(false);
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
    const timer = setInterval(() => {
      const generation = authGeneration.current;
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
        .catch((e) => {
          if (generation !== authGeneration.current) return;
          if (e.status === 401) {
            setMe(null);
            setError('Sesi Anda berakhir. Silakan masuk kembali.');
          }
        });
    }, 15000);
    return () => clearInterval(timer);
  }, [Boolean(me)]);
  const can = (key: string) => !!me?.user.permissions.includes(key),
    has = (key: string) => !!me?.user.features.includes(key);
  const accessible = nav.filter((n) => can(n[3]) && (!n[4] || has(n[4])));
  const active = accessible.find((n) => n[0] === tab) ?? accessible[0];
  if (!me)
    return (
      <PinLogin
        brand={brand}
        initialized={initialized}
        error={error}
        pendingLock={locking}
        onSignedIn={async () => {
          authGeneration.current++;
          setInitialized(true);
          setError('');
          const context = await api('/auth/me');
          dataCache.clear();
          pendingRequests.clear();
          setTab(context.user.role === 'cashier' ? 'cashier' : 'dashboard');
          await refresh();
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
      dataCache.clear();
      setVersion((v) => v + 1);
    },
    goTo: (nextTab: string) => {
      setTab(nextTab);
      setError('');
    },
    can,
    has,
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
              {me.user.role === 'owner' && (
                <button
                  type="button"
                  className="navItem"
                  onClick={() => {
                    setMobileMenu(false);
                    setTabletOpen(true);
                  }}
                >
                  <span className="navIcon">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M6 3h12v18H6V3Zm4 15h4M9 7h6m-6 4h6" />
                    </svg>
                  </span>
                  <span>Akses PIN tablet</span>
                </button>
              )}
              {accessible.map((n) => (
                <button
                  key={n[0]}
                  className={`navItem ${active?.[0] === n[0] ? 'active' : ''}`}
                  aria-current={active?.[0] === n[0] ? 'page' : undefined}
                  onPointerEnter={() => preloadTab(n[0])}
                  onFocus={() => preloadTab(n[0])}
                  onClick={() => {
                    setTab(n[0]);
                    setError('');
                    setMobileMenu(false);
                  }}
                >
                  <span className="navIcon">
                    <NavIcon name={n[0]} />
                  </span>
                  <span>{n[1]}</span>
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
                onClick={() => void lockScreen()}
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
              <span className="topbarTitle">{active?.[1]}</span>
              <span className="topbarOutlet">
                {me.outlets.find((o: Row) => o.id === me.user.outletId)?.name}
              </span>
            </div>
            <div className="topbarMeta">
              <button
                type="button"
                className="screenLock"
                onClick={() => void lockScreen()}
                aria-label="Kunci layar"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M7 10V7a5 5 0 0 1 10 0v3M5 10h14v11H5V10Zm7 4v3" />
                </svg>
                <span>Kunci</span>
              </button>
              <time dateTime={new Date().toISOString()}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 5h14v15H5V5Zm0 5h14M8 3v4m8-4v4M8 14h2m4 0h2" />
                </svg>
                {new Intl.DateTimeFormat('id-ID', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                  timeZone: 'Asia/Jakarta',
                }).format(new Date())}
              </time>
              <span className={`connection ${online ? '' : 'offline'}`}>
                <i />
                {online ? 'Terhubung' : 'Tidak terhubung. Pembayaran ditahan.'}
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
      {tabletOpen && me.user.role === 'owner' && (
        <Modal title="Akses PIN tablet" onClose={() => setTabletOpen(false)}>
          <TabletAccess onActivated={() => setTrustedTablet(true)} />
        </Modal>
      )}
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
      <div className="headingActions">{children}</div>
    </div>
  );
}
function Dashboard() {
  const [days, setDays] = useState(7);
  const { data, error, reload } = useData(`/dashboard?days=${days}`, 10000);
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
            days={days}
            onPeriodChange={setDays}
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
