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
import {
  badge,
  BrandLogo,
  Empty,
  Field,
  OutletPicker,
  Switch,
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
          <h1>
            Setiap cangkir.
            <br />
            Setiap catatan.
          </h1>
          <p>
            Dari pesanan pertama hingga hitung kas terakhir. Semua operasional
            kedai, dalam satu tempat.
          </p>
          <footer>COFFEE SHOP OPERATING SYSTEM · 01</footer>
        </section>
        <section className="authForm">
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
function getCubicBezierPath(pts: { x: number; y: number }[]) {
  if (pts.length < 2) return '';
  const first = pts[0];
  if (!first) return '';
  let d = `M ${first.x.toFixed(1)} ${first.y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i === 0 ? 0 : i - 1] ?? first;
    const p1 = pts[i] ?? first;
    const p2 = pts[i + 1] ?? p1;
    const p3 = pts[i + 2] ?? p2;

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

function HourlySalesChart({
  hourlySales = [],
  metric,
  onMetricChange,
  totalRevenue,
  totalOrders,
  prevRevenue,
  prevOrders,
}: {
  hourlySales: Row[];
  metric: 'revenue' | 'orders';
  onMetricChange: (m: 'revenue' | 'orders') => void;
  totalRevenue: number;
  totalOrders: number;
  prevRevenue: number;
  prevOrders: number;
}) {
  const hours = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22];
  const dataMap = new Map<number, Row>();
  for (const item of hourlySales) {
    dataMap.set(Number(item.hour), item);
  }

  const values: number[] = hours.map((h) => {
    const row = dataMap.get(h);
    return row ? Number(metric === 'revenue' ? row.revenue : row.orders) : 0;
  });

  const maxValRaw = Math.max(...values);
  const minThreshold = metric === 'revenue' ? 200_000 : 5;
  const maxVal = Math.max(maxValRaw, minThreshold);

  const padLeft = 60;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 34;
  const plotWidth = 700 - padLeft - padRight;
  const plotHeight = 190 - padTop - padBottom;
  const baseline = padTop + plotHeight;

  const points = hours.map((h, i) => {
    const val = values[i] ?? 0;
    const x = padLeft + (i / (hours.length - 1)) * plotWidth;
    const y = baseline - (val / maxVal) * (plotHeight - 14);
    return { x, y, val, hour: h };
  });

  const firstPt = points[0];
  const lastPt = points[points.length - 1];
  const linePath = getCubicBezierPath(points);
  const areaPath =
    linePath && firstPt && lastPt
      ? `${linePath} L ${lastPt.x.toFixed(1)} ${baseline} L ${firstPt.x.toFixed(1)} ${baseline} Z`
      : '';

  const formatY = (v: number) => {
    if (metric === 'orders') return Math.round(v).toString();
    if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}jt`;
    if (v >= 1_000) return `${Math.round(v / 1_000)}rb`;
    return Math.round(v).toString();
  };

  const prevVal = metric === 'revenue' ? prevRevenue : prevOrders;
  const currVal = metric === 'revenue' ? totalRevenue : totalOrders;
  const growth =
    prevVal > 0 ? (((currVal - prevVal) / prevVal) * 100).toFixed(1) : null;
  const activeHours = values.filter((v) => v > 0).length || 1;

  return (
    <div className="graphCard">
      <div className="graphHeader">
        <div className="dotTitle">
          <span className="blueDot" />
          <h2>Tren Penjualan Per Jam</h2>
        </div>
        <select
          className="graphSelector"
          aria-label="Metrik grafik"
          value={metric}
          onChange={(e) =>
            onMetricChange(e.target.value as 'revenue' | 'orders')
          }
        >
          <option value="revenue">Penerimaan (Rp)</option>
          <option value="orders">Jumlah Pesanan</option>
        </select>
      </div>

      <div className="chartWrapper">
        <svg
          viewBox="0 0 700 190"
          className="salesChartSvg"
          aria-label="Grafik area penjualan per jam"
        >
          <defs>
            <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2D71F8" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#2D71F8" stopOpacity="0.0" />
            </linearGradient>
            <pattern
              id="chartHatch"
              width="8"
              height="8"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="8"
                stroke="#2D71F8"
                strokeWidth="1"
                strokeOpacity="0.08"
              />
            </pattern>
          </defs>

          {/* Grid lines */}
          <line
            x1={padLeft}
            y1={padTop + 14}
            x2={700 - padRight}
            y2={padTop + 14}
            stroke="#E9EAEC"
            strokeDasharray="4 4"
          />
          <text
            x={padLeft - 10}
            y={padTop + 18}
            textAnchor="end"
            fontSize="10"
            fill="#717680"
          >
            {formatY(maxVal)}
          </text>

          <line
            x1={padLeft}
            y1={padTop + 14 + (plotHeight - 14) / 2}
            x2={700 - padRight}
            y2={padTop + 14 + (plotHeight - 14) / 2}
            stroke="#E9EAEC"
            strokeDasharray="4 4"
          />
          <text
            x={padLeft - 10}
            y={padTop + 18 + (plotHeight - 14) / 2}
            textAnchor="end"
            fontSize="10"
            fill="#717680"
          >
            {formatY(maxVal / 2)}
          </text>

          <line
            x1={padLeft}
            y1={baseline}
            x2={700 - padRight}
            y2={baseline}
            stroke="#E9EAEC"
          />
          <text
            x={padLeft - 10}
            y={baseline + 4}
            textAnchor="end"
            fontSize="10"
            fill="#717680"
          >
            0
          </text>

          {/* Area Fills */}
          {areaPath && <path d={areaPath} fill="url(#salesGrad)" />}
          {areaPath && <path d={areaPath} fill="url(#chartHatch)" />}

          {/* Curve Line */}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke="#2D71F8"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Data Points */}
          {points.map((p, i) => {
            if (p.val <= 0) return null;
            return (
              <g key={i}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="4.5"
                  fill="#FFFFFF"
                  stroke="#2D71F8"
                  strokeWidth="2.5"
                />
                <title>{`${String(p.hour).padStart(2, '0')}:00 — ${
                  metric === 'revenue' ? rupiah(p.val) : `${p.val} pesanan`
                }`}</title>
              </g>
            );
          })}

          {/* X Axis Labels */}
          {hours.map((h, i) => {
            if (h % 2 !== 0 && h !== 22) return null;
            const x = padLeft + (i / (hours.length - 1)) * plotWidth;
            return (
              <text
                key={h}
                x={x}
                y={baseline + 18}
                textAnchor="middle"
                fontSize="10"
                fill="#717680"
                fontWeight="500"
              >
                {String(h).padStart(2, '0')}:00
              </text>
            );
          })}
        </svg>
      </div>

      <div className="graphSummary">
        <div className="graphSummaryBox">
          <span>
            {metric === 'revenue' ? 'TOTAL PENERIMAAN' : 'TOTAL PESANAN'}
          </span>
          <strong>
            {metric === 'revenue'
              ? rupiah(totalRevenue)
              : `${totalOrders} pesanan`}
          </strong>
        </div>
        <div className="graphSummaryBox">
          <span>PERTUMBUHAN VS KEMARIN</span>
          <strong>
            {growth !== null
              ? `${Number(growth) >= 0 ? '+' : ''}${growth}%`
              : 'Aktif hari ini'}
          </strong>
        </div>
        <div className="graphSummaryBox">
          <span>
            {metric === 'revenue'
              ? 'RATA-RATA TRANSAKSI (AOV)'
              : 'RATA-RATA / JAM'}
          </span>
          <strong>
            {metric === 'revenue'
              ? rupiah(totalOrders > 0 ? totalRevenue / totalOrders : 0)
              : `${(totalOrders / activeHours).toFixed(1)} pesanan/jam`}
          </strong>
        </div>
      </div>
    </div>
  );
}

function Dashboard() {
  const { data, error, reload } = useData('/dashboard', 10000);
  const { can, goTo, has } = useApp();
  const [showGraph, setShowGraph] = useState(true);
  const [chartMetric, setChartMetric] = useState<'revenue' | 'orders'>(
    'revenue',
  );
  const [refreshing, setRefreshing] = useState(false);

  const allowed = (permission: string, feature = '') =>
    can(permission) && (!feature || has(feature));
  const money = (value: unknown) => Number(value ?? 0);

  const onReloadClick = async () => {
    setRefreshing(true);
    try {
      await reload();
    } finally {
      setRefreshing(false);
    }
  };

  const revenue = money(data?.sales?.revenue);
  const prevRev = money(data?.previousRevenue ?? data?.previous?.revenue);
  const revDiff = revenue - prevRev;
  const revPct = prevRev > 0 ? ((revDiff / prevRev) * 100).toFixed(1) : null;

  const itemCount = Number(data?.sales?.item_count ?? 0);
  const prevItemCount = Number(data?.previous?.item_count ?? 0);
  const itemDiff = itemCount - prevItemCount;
  const itemPct =
    prevItemCount > 0 ? ((itemDiff / prevItemCount) * 100).toFixed(1) : null;

  const ordersCount = Number(data?.sales?.orders ?? 0);
  const prevOrdersCount = Number(data?.previous?.orders ?? 0);
  const guestCount = Number(data?.sales?.guest_count ?? ordersCount);

  const netSales = money(data?.sales?.net_sales);
  const cogs = money(data?.sales?.cost);
  const grossProfit = netSales - cogs;
  const grossMargin =
    netSales > 0 ? ((grossProfit / netSales) * 100).toFixed(1) : '0';

  const aov = ordersCount > 0 ? revenue / ordersCount : 0;

  return (
    <>
      <Heading
        eyebrow="RINGKASAN OPERASIONAL"
        title="Hari ini di kedai."
        description="Pantauan aktual transaksi, tren penjualan, dan kesiapan operasional outlet hari ini."
      />

      <div className="dashboardToolbar">
        <div className="toolbarLeft">
          <div className="toolbarPill">
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            <span>
              {new Intl.DateTimeFormat('id-ID', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
                timeZone: data?.timezone ?? 'Asia/Jakarta',
              }).format(new Date())}
            </span>
          </div>

          <div
            className={`toolbarPill shiftPill ${
              data?.openShifts?.length ? 'active' : 'warn'
            }`}
          >
            <span className="liveDot" />
            <span>
              {data?.openShifts?.length
                ? `${data.openShifts.length} Shift Aktif`
                : 'Shift Belum Dibuka'}
            </span>
          </div>

          <label className="graphToggleWrap">
            <span className="toggleLabel">Tampilkan Grafik</span>
            <Switch
              label="Tampilkan Grafik Penjualan"
              checked={showGraph}
              onChange={setShowGraph}
            />
          </label>
        </div>

        <div className="toolbarRight">
          <button
            type="button"
            className="toolbarButton"
            disabled={refreshing}
            onClick={onReloadClick}
            aria-label="Segarkan data ringkasan"
          >
            <svg
              className={refreshing ? 'spinning' : ''}
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.19" />
            </svg>
            <span>{refreshing ? 'Memuat…' : 'Perbarui'}</span>
          </button>

          {allowed('sales.create', 'catalog') && (
            <button
              type="button"
              className="primary toolbarButton"
              onClick={() => goTo('cashier')}
            >
              <span>Buka Kasir</span>
              <span aria-hidden="true">→</span>
            </button>
          )}
        </div>
      </div>

      <ErrorLine error={error} />

      {data ? (
        <>
          {/* 4 Metric Cards */}
          <div className="metrics dashboardMetrics">
            <div className="metricCard">
              <div className="metricHeader">
                <span className="metricIcon" aria-hidden="true">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="2" y="5" width="20" height="14" rx="2" />
                    <line x1="2" y1="10" x2="22" y2="10" />
                  </svg>
                </span>
                <span className="metricTitle">Total Penerimaan</span>
              </div>
              <div className="metricValueRow">
                <strong className="metricValue">{rupiah(revenue)}</strong>
              </div>
              <div className="metricPills">
                {revPct !== null ? (
                  <>
                    <span
                      className={`metricPill ${
                        Number(revPct) >= 0 ? 'positive' : 'negative'
                      }`}
                    >
                      {Number(revPct) >= 0 ? '↑' : '↓'}{' '}
                      {Math.abs(Number(revPct))}%
                    </span>
                    <span className="metricPill neutral">
                      {revDiff >= 0 ? '+' : '-'}
                      {rupiah(Math.abs(revDiff))}
                    </span>
                  </>
                ) : (
                  <span className="metricPill neutral">
                    Termasuk pajak & servis
                  </span>
                )}
              </div>
            </div>

            <div className="metricCard">
              <div className="metricHeader">
                <span className="metricIcon" aria-hidden="true">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
                    <path d="M3 6h18" />
                    <path d="M16 10a4 4 0 0 1-8 0" />
                  </svg>
                </span>
                <span className="metricTitle">Total Menu Terjual</span>
              </div>
              <div className="metricValueRow">
                <strong className="metricValue">
                  {itemCount} <span className="metricUnit">porsi</span>
                </strong>
              </div>
              <div className="metricPills">
                {itemPct !== null ? (
                  <>
                    <span
                      className={`metricPill ${
                        Number(itemPct) >= 0 ? 'positive' : 'negative'
                      }`}
                    >
                      {Number(itemPct) >= 0 ? '↑' : '↓'}{' '}
                      {Math.abs(Number(itemPct))}%
                    </span>
                    <span className="metricPill neutral">
                      {itemDiff >= 0 ? '+' : ''}
                      {itemDiff} porsi vs kemarin
                    </span>
                  </>
                ) : (
                  <span className="metricPill neutral">
                    Item terjual aktual
                  </span>
                )}
              </div>
            </div>

            <div className="metricCard">
              <div className="metricHeader">
                <span className="metricIcon" aria-hidden="true">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="16" y1="13" x2="8" y2="13" />
                    <line x1="16" y1="17" x2="8" y2="17" />
                  </svg>
                </span>
                <span className="metricTitle">Total Transaksi</span>
              </div>
              <div className="metricValueRow">
                <strong className="metricValue">
                  {ordersCount} <span className="metricUnit">pesanan</span>
                </strong>
              </div>
              <div className="metricPills">
                <span className="metricPill neutral">
                  {guestCount} tamu terlayani
                </span>
                <span className="metricPill neutral">AOV {rupiah(aov)}</span>
              </div>
            </div>

            <div className="metricCard">
              <div className="metricHeader">
                <span className="metricIcon" aria-hidden="true">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
                    <polyline points="16 7 22 7 22 13" />
                  </svg>
                </span>
                <span className="metricTitle">Estimasi Laba Kotor Resep</span>
              </div>
              <div className="metricValueRow">
                <strong className="metricValue">{rupiah(grossProfit)}</strong>
              </div>
              <div className="metricPills">
                <span className="metricPill positive">
                  {grossMargin}% margin
                </span>
                <span className="metricPill neutral">HPP {rupiah(cogs)}</span>
              </div>
            </div>
          </div>

          {/* Middle Row: Graph + Favorite Products */}
          {showGraph && (
            <div className="dashboardMainRow">
              <HourlySalesChart
                hourlySales={data.hourlySales ?? []}
                metric={chartMetric}
                onMetricChange={setChartMetric}
                totalRevenue={revenue}
                totalOrders={ordersCount}
                prevRevenue={prevRev}
                prevOrders={prevOrdersCount}
              />

              <div className="favoriteCard">
                <div className="graphHeader">
                  <div className="dotTitle">
                    <span className="blueDot" />
                    <h2>Menu Terfavorit Hari Ini</h2>
                  </div>
                </div>

                <div className="favoriteCols">
                  <span>Item</span>
                  <span>Menu & Kategori</span>
                  <span>Terjual</span>
                </div>

                {data.favoriteProducts?.length ? (
                  <div className="favoriteList">
                    {data.favoriteProducts.map((prod: Row, idx: number) => (
                      <div className="favoriteItem" key={prod.name ?? idx}>
                        <div className="favoriteThumbWrap">
                          {prod.image_url ? (
                            <img
                              src={prod.image_url}
                              alt={prod.name}
                              className="favoriteThumb"
                            />
                          ) : (
                            <span
                              className="favoriteFallback"
                              aria-hidden="true"
                            >
                              {(prod.name || 'M').charAt(0).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <div className="favoriteDetails">
                          <strong>{prod.name}</strong>
                          <span className="favoriteCategory">
                            {prod.category_name}
                          </span>
                        </div>
                        <div className="favoriteCount">
                          <strong>{prod.count} terjual</strong>
                          <small>{rupiah(prod.total)}</small>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty" style={{ padding: '24px 12px' }}>
                    <p className="muted">
                      Belum ada menu yang terjual hari ini.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Operational Status Row */}
          <div className="dashboardBrief">
            <section>
              <div className="briefHeading">
                <p className="eyebrow">SHIFT & KAS</p>
                <span
                  className={`statusPill ${
                    data.openShifts.length ? 'active' : 'warn'
                  }`}
                >
                  {data.openShifts.length ? '● Aktif' : 'Perlu Dibuka'}
                </span>
              </div>
              <h2>
                {data.openShifts.length
                  ? `${data.openShifts.length} shift sedang terbuka`
                  : 'Belum ada shift terbuka'}
              </h2>
              {data.openShifts.length ? (
                data.openShifts.map((shift: Row) => (
                  <div className="briefRow" key={shift.id}>
                    <div>
                      <span>{shift.display_name}</span>
                      <small
                        className="muted"
                        style={{ display: 'block', fontSize: 11, marginTop: 2 }}
                      >
                        Buka sejak{' '}
                        {new Date(shift.opened_at).toLocaleTimeString('id-ID', {
                          hour: '2-digit',
                          minute: '2-digit',
                          timeZone: data.timezone ?? 'Asia/Jakarta',
                        })}
                      </small>
                    </div>
                    <strong>
                      Kas{' '}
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
                  Buka shift kasir sebelum memproses transaksi dan menerima uang
                  tunai.
                </p>
              )}
              {allowed('sales.create') && (
                <button
                  type="button"
                  className="ghostAction"
                  onClick={() => goTo('shifts')}
                  style={{ marginTop: 12 }}
                >
                  Kelola shift kasir →
                </button>
              )}
            </section>

            <section>
              <div className="briefHeading">
                <p className="eyebrow">KESIAPAN MENU</p>
                <span
                  className={`statusPill ${
                    Number(data.menuReadiness.drafts) === 0 &&
                    Number(data.menuReadiness.active) > 0
                      ? 'active'
                      : Number(data.menuReadiness.drafts) > 0
                        ? 'warn'
                        : 'neutral'
                  }`}
                >
                  {Number(data.menuReadiness.drafts) === 0 &&
                  Number(data.menuReadiness.active) > 0
                    ? '100% Siap'
                    : Number(data.menuReadiness.drafts) > 0
                      ? `${data.menuReadiness.drafts} Draft`
                      : '0 Menu'}
                </span>
              </div>
              <h2>
                {data.menuReadiness.ready} dari {data.menuReadiness.active} menu
                siap dijual
              </h2>
              <div className="menuProgressBar">
                <div
                  className="menuProgressFill"
                  style={{
                    width: `${
                      Number(data.menuReadiness.active) > 0
                        ? Math.round(
                            (Number(data.menuReadiness.ready) /
                              Number(data.menuReadiness.active)) *
                              100,
                          )
                        : 0
                    }%`,
                  }}
                />
              </div>
              {Number(data.menuReadiness.drafts) ? (
                <p className="warningText">
                  {data.menuReadiness.drafts} menu belum memiliki resep aktif
                  dan tidak dapat dipilih kasir.
                </p>
              ) : (
                <p className="muted">
                  Semua menu aktif memiliki resep baku yang valid dan siap
                  dijual.
                </p>
              )}
              {allowed('catalog.manage', 'catalog') && (
                <button
                  type="button"
                  className="ghostAction"
                  onClick={() => goTo('catalog')}
                  style={{ marginTop: 12 }}
                >
                  Periksa menu & resep →
                </button>
              )}
            </section>

            <section className="stockAlert">
              <div className="briefHeading">
                <p className="eyebrow">PERLU PERHATIAN</p>
                <span
                  className={`statusPill ${
                    data.lowStock.length === 0
                      ? 'active'
                      : data.lowStock.some((i: Row) => i.severity === 'empty')
                        ? 'danger'
                        : 'warn'
                  }`}
                >
                  {data.lowStock.length === 0
                    ? 'Aman'
                    : `${data.lowStock.length} Menipis`}
                </span>
              </div>
              <h2>Status Persediaan Bahan</h2>
              {data.lowStock.length ? (
                <div className="alertListScroll">
                  {data.lowStock.map((i: Row) => (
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
                  ))}
                </div>
              ) : (
                <div className="stockSafeBanner">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                  </svg>
                  <span>
                    Seluruh stok bahan baku berada aman di atas batas minimum.
                  </span>
                </div>
              )}
              {allowed('inventory.manage', 'inventory') && (
                <button
                  type="button"
                  className="ghostAction"
                  onClick={() => goTo('inventory')}
                  style={{ marginTop: 12 }}
                >
                  Kelola stok persediaan →
                </button>
              )}
            </section>
          </div>

          {/* Recent Orders Table */}
          <div className="recentOrdersCard">
            <div className="briefHeading" style={{ marginBottom: 16 }}>
              <div>
                <h2>Pesanan Hari Ini</h2>
                <span className="muted" style={{ fontSize: 13 }}>
                  10 transaksi terakhir · Pembaruan otomatis 10 detik
                </span>
              </div>
              {allowed('catalog.read') && (
                <button
                  type="button"
                  className="ghostAction"
                  onClick={() => goTo('orders')}
                >
                  Lihat semua pesanan →
                </button>
              )}
            </div>

            {data.activity?.length ? (
              <Table
                rows={data.activity}
                columns={[
                  {
                    label: 'Nomor',
                    render: (r) => (
                      <a
                        href={`/receipt/${r.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ fontWeight: 600 }}
                      >
                        {r.order_number}
                      </a>
                    ),
                  },
                  {
                    label: 'Waktu',
                    render: (r) =>
                      new Date(r.created_at).toLocaleTimeString('id-ID', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                        timeZone: data.timezone ?? 'Asia/Jakarta',
                      }),
                  },
                  {
                    label: 'Tipe / Meja',
                    render: (r) => (
                      <span>
                        {r.order_type === 'dine_in'
                          ? `Dine In${r.table_number ? ` (Meja ${r.table_number})` : ''}`
                          : 'Takeaway'}
                      </span>
                    ),
                  },
                  {
                    label: 'Metode',
                    render: (r) => (r.method ? badge(r.method) : '-'),
                  },
                  { label: 'Status', render: (r) => badge(r.status) },
                  {
                    label: 'Total',
                    render: (r) => <strong>{rupiah(r.grand_total)}</strong>,
                  },
                ]}
              />
            ) : (
              <div className="dashboardEmpty compact">
                <p>Belum ada transaksi pesanan yang selesai hari ini.</p>
                {allowed('sales.create', 'catalog') && (
                  <button
                    className="primary"
                    onClick={() => goTo('cashier')}
                    style={{ marginTop: 8 }}
                  >
                    Buka kasir
                  </button>
                )}
              </div>
            )}
          </div>

          <p className="footnote">
            Diperbarui {date(data.updatedAt)} · Zona waktu:{' '}
            {data.timezone ?? 'Asia/Jakarta'}
          </p>
        </>
      ) : (
        !error && <p className="loadingState">Memuat ringkasan operasional…</p>
      )}
    </>
  );
}
