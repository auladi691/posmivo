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
import { api, date, Row, rupiah } from './lib';
import { brandTheme } from './brand-theme';
import { DashboardAnalytics } from './dashboard-analytics';
import {
  badge,
  BrandLogo,
  Empty,
  Field,
  OutletPicker,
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
  return error ? (
    <p role="alert" className="error">
      {error}
    </p>
  ) : null;
}
export function Form({
  children,
  submit,
  label = 'Simpan',
  onDone,
}: {
  children: ReactNode;
  submit: (data: Row) => Promise<unknown>;
  label?: string;
  onDone?: () => void | Promise<void>;
}) {
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    setBusy(true);
    setError('');
    try {
      await submit(Object.fromEntries(new FormData(form)));
      await onDone?.();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={send}>
      {children}
      <ErrorLine error={error} />
      <div className="formFooter">
        <button className="primary" disabled={busy}>
          {busy ? 'Menyimpan…' : label}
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
  const [me, setMe] = useState<Row | null>(null),
    [initialized, setInitialized] = useState<boolean | null>(null),
    [brand, setBrand] = useState<{
      name?: string;
      logoUrl?: string;
      accentColor?: string;
    } | null>(null),
    [error, setError] = useState(''),
    [tab, setTab] = useState('dashboard'),
    [version, setVersion] = useState(0),
    [online, setOnline] = useState(true),
    [mobileMenu, setMobileMenu] = useState(false);
  const navigationDialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = navigationDialog.current;
    if (mobileMenu && dialog && !dialog.open) dialog.showModal();
    if (!mobileMenu && dialog?.open) dialog.close();
  }, [mobileMenu, Boolean(me)]);
  const refresh = useCallback(async () => {
    const context = await api('/auth/me');
    dataCache.clear();
    setMe(context);
    if (context.organization) {
      setBrand({
        name: context.organization.name,
        logoUrl: context.organization.settings?.logoUrl,
        accentColor: context.organization.settings?.accentColor,
      });
    }
  }, []);
  useEffect(() => {
    api('/auth/setup')
      .then((s) => {
        setInitialized(s.initialized);
        if (s.organization) setBrand(s.organization);
      })
      .catch((e) => setError(e.message));
    api('/auth/me')
      .then((context) => {
        setMe(context);
        if (context.organization) {
          setBrand({
            name: context.organization.name,
            logoUrl: context.organization.settings?.logoUrl,
            accentColor: context.organization.settings?.accentColor,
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
      api('/auth/me')
        .then((context) => {
          setMe(context);
          if (context.organization) {
            setBrand({
              name: context.organization.name,
              logoUrl: context.organization.settings?.logoUrl,
              accentColor: context.organization.settings?.accentColor,
            });
          }
        })
        .catch((e) => {
          if (e.status === 401) {
            setMe(null);
            setError(
              'Sesi berakhir. Masuk kembali untuk melanjutkan; transaksi tertunda tetap disimpan.',
            );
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
      <main
        className="authShell"
        style={brandTheme(brand?.accentColor) as React.CSSProperties}
      >
        <section className="authStory">
          <div className="wordmark">
            {brand?.name ? (
              <>
                <BrandLogo
                  src={brand.logoUrl}
                  name={brand.name}
                  color={brand.accentColor}
                />
                <span>
                  {brand.name}
                  <small>Ruang kerja kedai</small>
                </span>
              </>
            ) : (
              'K / Kedai'
            )}
          </div>
          <p className="eyebrow">RUANG KERJA KEDAI ANDA</p>
          <div className="authCoffee" aria-hidden="true">
            <svg viewBox="0 0 460 290" fill="none">
              <ellipse
                cx="229"
                cy="246"
                rx="148"
                ry="14"
                fill="currentColor"
                opacity=".06"
              />
              <path
                d="M134 112h178v62c0 46-40 73-89 73s-89-27-89-73v-62Z"
                fill="white"
                stroke="currentColor"
                strokeWidth="3"
              />
              <path
                d="M312 126h17c41 0 41 56 0 56h-18"
                stroke="currentColor"
                strokeWidth="9"
              />
              <ellipse
                cx="223"
                cy="112"
                rx="89"
                ry="25"
                fill="white"
                stroke="currentColor"
                strokeWidth="3"
              />
              <ellipse
                cx="223"
                cy="115"
                rx="76"
                ry="16"
                fill="currentColor"
                opacity=".18"
              />
              <path
                d="M198 115c6-18 34-18 41 0-3 6-12 12-20 14-8-2-17-8-21-14Z"
                fill="white"
              />
              <path
                d="M194 71c-17-20 16-23 4-43 M227 68c-18-23 17-25 6-48 M257 73c-14-17 13-21 8-39"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                opacity=".45"
              />
              <path
                d="M89 219c-22-5-31 17-20 29 15 15 39-3 32-18-3-6-7-9-12-11Z M69 242l26-20"
                stroke="currentColor"
                strokeWidth="2"
                opacity=".55"
              />
              <path
                d="M361 213c-16 4-22 21-11 31 16 11 31-8 24-20-3-5-8-10-13-11Z M351 241l19-22"
                stroke="currentColor"
                strokeWidth="2"
                opacity=".55"
              />
            </svg>
          </div>
          <h1>
            Mulai hari di kedai.
            <br />
            Semua tercatat.
          </h1>
          <p>Pesanan, persediaan, dan laporan dalam satu ruang kerja.</p>
          <footer>Dirancang untuk ritme kerja kedai.</footer>
        </section>
        <section className="authForm">
          <div className="authFormIcon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M4 5h16v14H4z M8 9h8 M8 13h4"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <span className="eyebrow">
            {initialized === false ? 'MULAI DI SINI' : 'SELAMAT DATANG KEMBALI'}
          </span>
          <h2>
            {initialized === false ? 'Siapkan kedai Anda.' : 'Masuk ke kedai.'}
          </h2>
          <p>
            {initialized === false
              ? 'Buat akun pemilik dan outlet pertama.'
              : 'Gunakan akun yang diberikan pemilik kedai.'}
          </p>
          <ErrorLine error={error} />
          {initialized === null ? (
            <p>Menghubungkan ke sistem…</p>
          ) : (
            <Form
              label={initialized ? 'Masuk' : 'Buat kedai'}
              onDone={() => {
                setInitialized(true);
                void refresh();
              }}
              submit={(d) =>
                api(initialized ? '/auth/login' : '/auth/setup', 'POST', d)
              }
            >
              {!initialized && (
                <>
                  <Field label="Nama kedai" name="businessName" />
                  <Field label="Nama outlet" name="outletName" />
                  <Field label="Nama Anda" name="displayName" />
                </>
              )}
              <Field label="Email" name="email" type="email" />
              <Field
                label="Kata sandi (minimal 8 karakter)"
                name="password"
                type="password"
              />
            </Form>
          )}
        </section>
      </main>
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
                  <small>Ruang kerja kedai</small>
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
                <small>{me.user.role}</small>
              </span>
              <button
                className="logout"
                aria-label="Keluar"
                onClick={async () => {
                  try {
                    await api('/auth/logout', 'POST', {});
                    setMobileMenu(false);
                    setMe(null);
                  } catch (e) {
                    setError((e as Error).message);
                  }
                }}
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
                {online ? 'Terhubung' : 'Offline, pembayaran ditahan'}
              </span>
            </div>
          </header>
          <ErrorLine error={error} />
          <div
            className={`pageContent ${active?.[0] === 'cashier' ? 'cashierContent' : ''}`}
            key={`${active?.[0]}-${me.user.outletId}`}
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
  const { data, error } = useData(`/dashboard?days=${days}`, 10000);
  const { can, goTo, has } = useApp();
  const allowed = (permission: string, feature = '') =>
    can(permission) && (!feature || has(feature));
  const money = (value: unknown) => Number(value ?? 0);
  return (
    <>
      <h1 className="srOnly">Ringkasan kedai</h1>
      <ErrorLine error={error} />
      {data ? (
        <>
          <DashboardAnalytics
            trend={data.trend}
            products={data.topProducts}
            days={days}
            onPeriodChange={setDays}
          />
          <div className="dashboardBrief">
            <section>
              <p className="eyebrow">SHIFT & KAS</p>
              <h2>
                {data.openShifts.length
                  ? `${data.openShifts.length} shift sedang terbuka`
                  : 'Belum ada shift terbuka'}
              </h2>
              {data.openShifts.length ? (
                data.openShifts.map((shift: Row) => (
                  <div className="briefRow" key={shift.id}>
                    <span>{shift.display_name}</span>
                    <strong>
                      Kas ekspektasi{' '}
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
            <section>
              <p className="eyebrow">KESIAPAN MENU</p>
              <h2>
                {data.menuReadiness.ready} dari {data.menuReadiness.active} menu
                siap dijual
              </h2>
              {Number(data.menuReadiness.drafts) ? (
                <p className="warningText">
                  {data.menuReadiness.drafts} menu belum memiliki resep aktif
                  dan tidak tampil di kasir.
                </p>
              ) : (
                <p className="muted">
                  Semua menu aktif sudah memiliki resep dan dapat dijual.
                </p>
              )}
              {allowed('catalog.manage', 'catalog') && (
                <button onClick={() => goTo('catalog')}>
                  Periksa menu & resep
                </button>
              )}
            </section>
          </div>
          <div className="dashboardGrid">
            <section>
              <div className="sectionTitle">
                <h2>Pesanan terbaru</h2>
                <span className="muted">Pembaruan 10 detik</span>
              </div>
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
                  <p>Belum ada pesanan hari ini.</p>
                  {allowed('sales.create', 'catalog') && (
                    <button className="primary" onClick={() => goTo('cashier')}>
                      Buka kasir
                    </button>
                  )}
                </div>
              )}
            </section>
            <section className="stockAlert">
              <p className="eyebrow">PERLU PERHATIAN</p>
              <h2>Persediaan menipis</h2>
              {data.lowStock.length ? (
                data.lowStock.map((i: Row) => (
                  <div className="alertItem" key={i.id}>
                    <span>
                      {i.name}
                      <small
                        className={
                          i.severity === 'empty' ? 'stockEmpty' : 'stockLow'
                        }
                      >
                        {i.severity === 'empty' ? 'HABIS' : 'MENIPIS'}
                      </small>
                    </span>
                    <strong>{`${i.balance} ${i.base_unit}`}</strong>
                  </div>
                ))
              ) : (
                <p className="muted">Tidak ada bahan di bawah batas minimum.</p>
              )}
              {data.lowStock.length &&
              allowed('inventory.manage', 'inventory') ? (
                <button onClick={() => goTo('inventory')}>
                  Kelola persediaan
                </button>
              ) : null}
            </section>
          </div>
          <p className="footnote">Diperbarui {date(data.updatedAt)}</p>
        </>
      ) : (
        !error && <p>Memuat ringkasan…</p>
      )}
    </>
  );
}
