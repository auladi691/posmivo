'use client';
import { UpgradePanel } from './upgrade-panel';
import {
  Download,
  FileText,
  Plus,
  Printer,
  ReceiptText,
  Search,
  SlidersHorizontal,
  TrendingUp,
  Upload,
  Wallet,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  buildDateRangePresets,
  MobileActiveFilterStrip,
  MobileBottomSheet,
  MobileDateFilterGroup,
  MobileRadioFilterGroup,
  MobileSearchSheet,
  MobileTopAppBar,
  MobileTopAppBarAction,
  MobileTopAppBarPill,
  MobileTopBarPortal,
  useIsPhoneViewport,
} from './mobile-primitives';
import { ActionMenu } from './action-menu';
import { DatePickerField, DateRangePicker } from './date-range-picker';
import { SelectControl } from './select-control';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { api, date, number, Row, rupiah, today } from './lib';
import { ReportTrendSection } from './report-trend-chart';
import {
  badge,
  BrandLogo,
  ExpandableSearch,
  Field,
  Modal,
  Switch,
} from './components';
import { DataTable as Table } from '../components/design-system/data-table';
import {
  APPEARANCE_CUSTOMIZATION_ENABLED,
  THEME_MODE_ENABLED,
  brandTheme,
  accentPresets,
  applyBrandTheme,
  resolveShellBrandAccent,
} from './brand-theme';
import { useOptionalTheme } from '../lib/design-system/theme';
import { useOptionalI18n } from '../lib/design-system/i18n';
import {
  applyPwaUpdate,
  checkForPwaUpdate,
  triggerPwaInstall,
  usePwaState,
  usePwaUpdateDeferReason,
} from './pwa-lifecycle';
import {
  initialServerSnapshot,
  serverSnapshot,
  subscribeServer,
} from './server-connection';
import {
  KpiSummaryCard,
  LocaleSwitcher,
  SegmentedTabs,
  ThemeSwitcher,
  Button,
} from '../components/design-system';

const accentSwatches = accentPresets;
import {
  posmivoBrand,
  hasBasicSales,
  maxTableCount,
  printerStations,
  printTargetLabels,
  orderTypeLabel,
  type PrintTarget,
} from '@pos/contracts';
import { permissionLabels, roleLabels } from './ui-copy';
import { ErrorLine, Form, useApp, useData } from './page';
import { useFeedback } from './feedback';
import { PinEditor } from './pin-access';
import { PaymentAccountEditor } from './payment-account-editor';
import { paymentSourceLabel } from './payment-options';
import { ReportPrint } from './report-print';
import { compressImageFile, formatFileSize } from './image-upload';
import {
  PrinterIssueSummary,
  PrinterIssueDialog,
  type IssueScope,
} from './printer-issues';

const auditLabels: Record<string, string> = {
  'settings.updated': 'Pengaturan kedai diubah',
  'printer.reviewed': 'Catatan cetak diperiksa',
  'feature.updated': 'Fitur diubah',
  'member.created': 'Anggota tim ditambahkan',
  'member.updated': 'Akses tim diubah',
  'member.deleted': 'Akses tim dihapus',
  'member.password_reset': 'Kata sandi diubah',
  'member.pin_updated': 'PIN anggota diatur',
  'member.pin_removed': 'PIN anggota dihapus',
  'terminal.activated': 'Tablet PIN diaktifkan',
  'terminal.revoked': 'Akses tablet PIN dicabut',
  'role.permissions_updated': 'Izin peran diubah',
  'outlet.created': 'Outlet ditambahkan',
  'outlet.updated': 'Nama outlet diubah',
  'device.revoked': 'Perangkat dinonaktifkan',
  'device.deleted': 'Perangkat dihapus dari daftar',
  'device.restored': 'Pendaftaran perangkat diaktifkan kembali',
  'offline.released_by_owner': 'Offline dilepas oleh Owner',
  'offline.released': 'Offline perangkat dilepas',
  'offline.duplicate_cash_returned': 'Pemilik mengonfirmasi uang kedua dikembalikan',
  'category.created': 'Kategori ditambahkan',
  'category.updated': 'Kategori diubah',
  'category.deleted': 'Kategori dihapus',
  'product.created': 'Menu ditambahkan',
  'product.updated': 'Menu diubah',
  'product.deleted': 'Menu dihapus',
  'recipe.version_created': 'Resep baru disimpan',
  'modifier.created': 'Pilihan menu ditambahkan',
  'modifier.archived': 'Pilihan menu diarsipkan',
  'ingredient.created': 'Bahan ditambahkan',
  'ingredient.updated': 'Bahan diubah',
  'inventory.areas_updated': 'Area bahan diperbarui',
  'inventory.areas_reviewed': 'Pengelompokan bahan diperiksa',
  'inventory.receiving': 'Penerimaan bahan dicatat',
  'inventory.waste': 'Bahan terbuang dicatat',
  'inventory.adjustment': 'Stok dikoreksi',
  'inventory.count': 'Stok fisik dicatat',
  'inventory.transfer': 'Stok dipindahkan',
  'table_order.items_added': 'Pesanan meja ditambahkan',
  'table_order.opened': 'Tagihan meja dibuka',
  'table_order.paid': 'Tagihan meja dibayar',
  'table_order.cancelled': 'Tagihan meja dibatalkan',
  'table_order.discount_updated': 'Diskon tagihan diubah',
  'shift.opened': 'Shift dibuka',
  'shift.closed': 'Shift ditutup',
  'shift.cash_movement': 'Kas masuk atau keluar dicatat',
  'sale.paid': 'Pembayaran dicatat',
  'sale.void': 'Transaksi dibatalkan',
  'sale.refund': 'Pengembalian uang dicatat',
  'order.fulfillment': 'Status pesanan diubah',
  'auth.self_registered': 'Pendaftaran pemilik usaha',
  'self_order.confirmed': 'Pesanan mandiri dikonfirmasi',
  'setup.progress': 'Persiapan outlet disimpan',
};
const entityLabels: Record<string, string> = {
  organization: 'Kedai',
  feature: 'Fitur',
  membership: 'Anggota tim',
  role: 'Peran',
  outlet: 'Outlet',
  device: 'Perangkat',
  category: 'Kategori',
  product: 'Menu',
  modifier: 'Pilihan tambahan',
  ingredient: 'Bahan',
  movement: 'Perubahan stok',
  shift: 'Shift',
  order: 'Pesanan',
};

const paymentSource = (row: Row) =>
  paymentSourceLabel(row.method, row.providerName || row.provider_name || '');

export function Reports() {
  const { me } = useApp();
  const starter = hasBasicSales(me.user.subscription?.package);
  const i18n = useOptionalI18n();
  const tx = (key: string, fallback: string) => (i18n ? i18n.t(key) : fallback);
  const isPhone = useIsPhoneViewport();
  const [applied, setApplied] = useState({
    from: today(),
    to: today(),
    method: '',
  });
  const [view, setView] = useState<
    'summary' | 'products' | 'unsold' | 'transactions' | 'inventory'
  >('summary');
  const reportTabOptions: { value: typeof view; label: string }[] = [
    { value: 'summary', label: 'Ringkasan' },
    { value: 'products', label: 'Menu terjual' },
    { value: 'unsold', label: 'Tidak terjual' },
    ...(!starter ? [{ value: 'inventory' as const, label: 'Bahan baku' }] : []),
    { value: 'transactions', label: 'Transaksi' },
  ];
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [draftRange, setDraftRange] = useState({
    from: today(),
    to: today(),
  });
  const [draftMethod, setDraftMethod] = useState('');
  const reportMethodLabels: Record<string, string> = {
    '': 'Semua pembayaran',
    cash: 'Tunai',
    qris_static: 'QRIS',
    edc: 'EDC',
    gofood: 'GoFood',
    grabfood: 'GrabFood',
  };
  const formatPeriodLabel = () => {
    const t = today();
    if (applied.from === t && applied.to === t) return 'Hari ini';
    if (applied.from === applied.to) return applied.from;
    return `${applied.from} s.d. ${applied.to}`;
  };

  const recentRangeForDays = (days: number) => {
    const end = new Date(`${today()}T00:00:00Z`);
    const start = new Date(end);
    start.setUTCDate(start.getUTCDate() - days + 1);
    return {
      from: start.toISOString().slice(0, 10),
      to: end.toISOString().slice(0, 10),
    };
  };
  const chooseRecentDays = (days: number) => {
    const range = recentRangeForDays(days);
    setApplied((prev) => ({
      ...prev,
      from: range.from,
      to: range.to,
    }));
  };

  const query = `from=${applied.from}&to=${applied.to}${applied.method ? `&method=${applied.method}` : ''}`;
  const { data, error } = useData(`/reports?${query}`);
  const outletName =
    me.outlets?.find((o: Row) => o.id === me.user.outletId)?.name ?? '';
  return (
    <>
      {isPhone ? (
        <MobileTopBarPortal active>
          <MobileTopAppBar
            variant="main"
            title={tx('shell.navReports', 'Laporan')}
            trailing={
              <>
                <MobileTopAppBarAction
                  icon={
                    <SlidersHorizontal
                      size={18}
                      strokeWidth={2.1}
                      aria-hidden="true"
                    />
                  }
                  label="Filter periode & metode pembayaran"
                  badgeCount={applied.method ? 1 : 0}
                  active={Boolean(applied.method)}
                  onClick={() => {
                    setDraftRange({ from: applied.from, to: applied.to });
                    setDraftMethod(applied.method);
                    setFilterSheetOpen(true);
                  }}
                />
                <ActionMenu
                  label="Ekspor & cetak"
                  iconOnly
                  icon={
                    <Download
                      size={18}
                      strokeWidth={2.1}
                      aria-hidden="true"
                    />
                  }
                  triggerClassName="mtaActionBtn"
                >
                  <a role="menuitem" href={`/api/reports?${query}&format=csv`}>
                    Unduh CSV
                  </a>
                  <a role="menuitem" href={`/api/reports?${query}&format=xlsx`}>
                    Unduh Excel
                  </a>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => window.print()}
                  >
                    Cetak / Simpan PDF
                  </button>
                </ActionMenu>
              </>
            }
            secondaryContent={
              data ? (
                <div className="mtaSecondaryStack">
                  <div className="mtaReportPeriodRow">
                    <span className="mtaPeriodPill">
                      {applied.method
                        ? `${formatPeriodLabel()} · ${reportMethodLabels[applied.method] ?? applied.method}`
                        : formatPeriodLabel()}
                    </span>
                  </div>
                  <SegmentedTabs
                    variant="outline"
                    ariaLabel="Bagian laporan"
                    value={view}
                    onChange={setView}
                    options={reportTabOptions}
                  />
                </div>
              ) : undefined
            }
          />
        </MobileTopBarPortal>
      ) : (
        <section
          className="reportControlPanel reportSlimBar"
          aria-label="Filter laporan"
        >
          <div className="reportSlimLeft">
            <div
              className="statusFilter ordersStatusFilter"
              role="group"
              aria-label="Periode cepat laporan"
            >
              {[
                { days: 1, label: 'Hari ini' },
                { days: 7, label: '7 hari' },
                { days: 30, label: '30 hari' },
              ].map((preset) => {
                const range = recentRangeForDays(preset.days);
                const selected =
                  applied.from === range.from && applied.to === range.to;
                return (
                  <button
                    key={preset.days}
                    type="button"
                    className={selected ? 'selected' : ''}
                    aria-pressed={selected}
                    onClick={() => chooseRecentDays(preset.days)}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
            <DateRangePicker
              singleTrigger
              presets={[
                { days: 1, label: 'Hari ini' },
                { days: 7, label: '7 hari' },
                { days: 30, label: '30 hari' },
              ].map((preset) => {
                const range = recentRangeForDays(preset.days);
                return {
                  label: preset.label,
                  selected:
                    applied.from === range.from && applied.to === range.to,
                  onSelect: () => chooseRecentDays(preset.days),
                };
              })}
              from={applied.from}
              to={applied.to}
              maxDate={today()}
              maxSpanDays={366}
              label="Pilih tanggal laporan"
              onApply={({ from, to }) =>
                setApplied((prev) => ({ ...prev, from, to }))
              }
            />
            <label className="reportMethodField">
              <span className="srOnly">Metode pembayaran</span>
              <SelectControl
                aria-label="Filter metode pembayaran"
                value={applied.method}
                onChange={(e) =>
                  setApplied((prev) => ({ ...prev, method: e.target.value }))
                }
              >
                <option value="">Semua pembayaran</option>
                <option value="cash">Tunai</option>
                <option value="qris_static">QRIS</option>
                <option value="edc">EDC</option>
                {!starter && <><option value="gofood">GoFood</option><option value="grabfood">GrabFood</option></>}
              </SelectControl>
            </label>
          </div>
          <div className="reportActions headingActions">
            <ActionMenu label="Unduh">
              <a role="menuitem" href={`/api/reports?${query}&format=csv`}>
                Unduh CSV
              </a>
              <a role="menuitem" href={`/api/reports?${query}&format=xlsx`}>
                Unduh Excel
              </a>
            </ActionMenu>
            <button
              className="ordersNewBtn"
              type="button"
              onClick={() => window.print()}
            >
              <Printer size={15} strokeWidth={2} aria-hidden="true" />
              <span>Cetak / PDF</span>
            </button>
          </div>
        </section>
      )}
      <ErrorLine error={error} />
      {!data && !error && (
        <p className="muted" role="status">
          Memuat laporan…
        </p>
      )}
      {applied.method && (
        <p className="footnote">
          Nilai penjualan mencakup seluruh tagihan yang memakai metode ini.
          Sumber dana di bawah hanya menunjukkan porsi metode terpilih.
        </p>
      )}
      {data &&
        Number(data.totals?.orders ?? 0) === 0 &&
        applied.from === today() &&
        applied.to === today() && (
          <div className="reportEmptyDayBanner" role="status">
            <span>
              Belum ada penjualan lunas hari ini. Kamu bisa cek tren 7 hari
              terakhir untuk melihat perbandingan performa.
            </span>
            <button
              type="button"
              className="reportEmptyDayBtn"
              onClick={() => chooseRecentDays(7)}
            >
              Lihat 7 hari terakhir
            </button>
          </div>
        )}
      {data && (
        <>
          <div className="metrics reportKpiGrid reportKpiGrid4">
            <KpiSummaryCard
              label="Penjualan lunas"
              icon={<TrendingUp size={18} strokeWidth={1.75} />}
              value={rupiah(data.totals.revenue)}
              detail={`${number(data.totals.orders)} tagihan lunas, sudah termasuk pajak dan layanan`}
            />
            <KpiSummaryCard
              label="Menu terjual"
              icon={<ReceiptText size={18} strokeWidth={1.75} />}
              value={`${number(
                (data.products ?? []).reduce(
                  (sumQty: number, item: Row) =>
                    sumQty + Number(item.quantity ?? 0),
                  0,
                ),
              )} porsi`}
              detail={`${number((data.products ?? []).length)} menu terjual · ${number((data.unsold ?? []).length)} menu belum terjual`}
            />
            <KpiSummaryCard
              label="Penjualan bersih"
              icon={<FileText size={18} strokeWidth={1.75} />}
              value={rupiah(data.totals.net)}
              detail="Harga menu dikurangi diskon, belum termasuk pajak dan layanan"
            />
            {!starter && <KpiSummaryCard
              label="Laba kotor"
              icon={<Wallet size={18} strokeWidth={1.75} />}
              value={rupiah(data.totals.grossProfit)}
              detail={`Penjualan bersih dikurangi biaya bahan ${rupiah(data.totals.cogs)}`}
            />}
          </div>
          <SegmentedTabs
            variant="outline"
            ariaLabel="Bagian laporan"
            className="desktopTabletReportTabs"
            value={view}
            onChange={setView}
            options={reportTabOptions}
          />
          {view === 'summary' && (
            <>
              <section
                className="reportReconciliation"
                aria-label="Alur hitungan penjualan"
              >
                <div>
                  <span>Penjualan kotor</span>
                  <strong>{rupiah(data.totals.gross)}</strong>
                  <small>Total harga menu sebelum diskon</small>
                </div>
                <div>
                  <span>Dikurangi diskon</span>
                  <strong>− {rupiah(data.totals.discount)}</strong>
                  <small>Potongan harga tagihan</small>
                </div>
                <div>
                  <span>Layanan</span>
                  <strong>+ {rupiah(data.totals.service)}</strong>
                  <small>Biaya layanan pada tagihan</small>
                </div>
                <div>
                  <span>Pajak</span>
                  <strong>+ {rupiah(data.totals.tax)}</strong>
                  <small>Pajak pada tagihan</small>
                </div>
                <div>
                  <span>Total tagihan lunas</span>
                  <strong>{rupiah(data.totals.revenue)}</strong>
                  <small>Uang yang diterima dari {number(data.totals.orders)} tagihan</small>
                </div>
                <div>
                  <span>Batal / refund</span>
                  <strong>{rupiah(data.totals.reversed)}</strong>
                  <small>Tidak dihitung ke penjualan lunas</small>
                </div>
              </section>
              <div className="reportSplitGrid">
                <ReportTrendSection
                  rows={data.rows ?? []}
                  from={applied.from}
                  to={applied.to}
                  timezone={data.timezone || 'Asia/Jakarta'}
                />
                <section className="reportSection reportTopProductsCard">
                  <div className="sectionTitle">
                    <div>
                      <h2>Menu terlaris</h2>
                      <p className="muted">Menu paling banyak terjual di periode ini.</p>
                    </div>
                  </div>
                  {(data.products ?? []).length > 0 ? (
                    <>
                      <div className="reportFavHeader" aria-hidden="true">
                        <span className="thPill">#</span>
                        <span className="thPill">Nama menu</span>
                        <span className="thPill">Terjual</span>
                      </div>
                      <ol className="reportFavList">
                        {(data.products ?? []).slice(0, 5).map((item: Row, idx: number) => (
                          <li key={`${item.name}-${idx}`} className="reportFavRow">
                            <span className="reportFavRank">{idx + 1}</span>
                            <div className="reportFavName">
                              <strong>{item.name}</strong>
                              <small>{rupiah(item.total)}</small>
                            </div>
                            <span className="reportFavQty">
                              <strong>{number(Number(item.quantity))}</strong>
                              <small> porsi</small>
                            </span>
                          </li>
                        ))}
                      </ol>
                    </>
                  ) : (
                    <div className="shiftCompactEmpty">
                      <strong>Belum ada menu terjual</strong>
                      <p>Daftar menu terlaris muncul setelah ada transaksi di periode ini.</p>
                    </div>
                  )}
                </section>
              </div>
              <div className="reportGrid">
                <section className="reportSection paymentBreakdown">
                  <div className="sectionTitle">
                    <div>
                      <h2>Sumber pembayaran</h2>
                      <p className="muted">
                        Dari tagihan lunas per tunai, QRIS, EDC, dan mitra
                        (nilai pesanan, belum dipotong komisi).
                      </p>
                    </div>
                  </div>
                  {(data.payments ?? []).length === 0 ? (
                    <div className="shiftCompactEmpty">
                      <strong>Belum ada pembayaran pada periode ini</strong>
                      <p>Rincian tunai, QRIS, EDC, dan mitra akan tampil otomatis di sini.</p>
                    </div>
                  ) : (
                    <Table
                      rows={data.payments}
                      empty="Belum ada pembayaran"
                      columns={[
                        {
                          label: 'Sumber dana',
                          render: paymentSource,
                        },
                        {
                          label: 'Pembayaran',
                          align: 'right',
                          tabular: true,
                          render: (r) => r.count,
                        },
                        {
                          label: 'Diterima',
                          align: 'right',
                          tabular: true,
                          render: (r) => <strong>{rupiah(r.total)}</strong>,
                        },
                        {
                          label: 'Refund',
                          align: 'right',
                          tabular: true,
                          render: (r) => rupiah(r.refundedTotal),
                        },
                      ]}
                    />
                  )}
                </section>
              </div>
            </>
          )}
          {view === 'products' && (
            <section className="reportSection reportProducts">
              <div className="sectionTitle">
                <div>
                  <h2>Menu terjual</h2>
                  <p className="muted">
                    Menu dari tagihan lunas beserta resep yang terpakai.
                  </p>
                </div>
              </div>
              <Table
                rows={data.products}
                pageSize={25}
                empty="Belum ada menu terjual"
                columns={[
                  {
                    label: 'Menu',
                    render: (r) => r.name,
                  },
                  {
                    label: 'Jumlah',
                    align: 'right',
                    render: (r) => Number(r.quantity),
                  },
                  {
                    label: 'Penjualan sebelum diskon',
                    align: 'right',
                    render: (r) => rupiah(r.total),
                  },
                  ...(data.materialAccess
                    ? [
                        {
                          label: 'Bahan sesuai resep',
                          render: (r: Row) => {
                            const materials = (
                              data.productMaterials ?? []
                            ).filter((m: Row) => m.menu === r.name);
                            return materials.length ? (
                              <details className="reportMaterialDetails">
                                <summary>
                                  Lihat {materials.length} bahan
                                </summary>
                                <ul>
                                  {materials.map((m: Row) => (
                                    <li key={m.ingredient_id}>
                                      <span>{m.name}</span>
                                      <strong>
                                        {number(m.quantity)} {m.base_unit}
                                      </strong>
                                    </li>
                                  ))}
                                </ul>
                                {materials.some((m: Row) => m.estimated) && (
                                  <p className="footnote">
                                    Tambahan menu pada transaksi lama memakai
                                    perkiraan dari pengaturan saat ini.
                                    Pengurangan stok yang tercatat ada di Bahan
                                    baku.
                                  </p>
                                )}
                              </details>
                            ) : (
                              'Resep tidak tercatat'
                            );
                          },
                        },
                      ]
                    : []),
                ]}
              />
            </section>
          )}
          {view === 'unsold' && (
            <section className="reportSection spaced">
              <div className="sectionTitle">
                <div>
                  <h2>Menu tidak terjual</h2>
                  <p className="muted">
                    Menu aktif yang tidak ada di tagihan lunas selama periode ini.
                    Cek apakah perlu promo, diganti, atau diarsipkan.
                  </p>
                </div>
              </div>
              <Table
                rows={data.unsold ?? []}
                pageSize={25}
                empty="Semua menu aktif terjual di periode ini"
                columns={[
                  { label: 'Menu', render: (r) => r.name },
                  { label: 'Kategori', render: (r) => r.category || 'Tanpa kategori' },
                  { label: 'Harga', align: 'right', tabular: true, render: (r) => rupiah(r.price) },
                ]}
              />
            </section>
          )}
          {view === 'inventory' && (
            <div className="reportMaterialSections">
              {data.materialAccess && (
                <section className="reportSection">
                  <h2>Bahan terpakai untuk penjualan</h2>
                  <p className="muted">
                    Pemakaian stok dari tagihan lunas. Tagihan aktif belum mengurangi stok.
                  </p>
                  <Table
                    rows={data.usage ?? []}
                    empty="Belum ada pemakaian bahan dari tagihan lunas"
                    columns={[
                      {
                        label: 'Bahan',
                        render: (r) => r.name,
                      },
                      {
                        label: 'Jumlah terpakai',
                        align: 'right',
                        render: (r) => `${number(r.quantity)} ${r.base_unit}`,
                      },
                    ]}
                  />
                </section>
              )}
              <section className="reportSection spaced">
                <div className="sectionTitle">
                  <div>
                    <h2>Bahan terbuang</h2>
                    <p className="muted">
                      Bahan rusak, kedaluwarsa, atau terbuang di periode ini.
                    </p>
                  </div>
                </div>
                <Table
                  rows={data.waste}
                  empty="Tidak ada bahan terbuang yang tercatat pada periode ini"
                  columns={[
                    {
                      label: 'Bahan',
                      render: (r) => r.name,
                    },
                    {
                      label: 'Jumlah',
                      align: 'right',
                      render: (r) => `${number(r.quantity)} ${r.base_unit}`,
                    },
                    {
                      label: 'Estimasi biaya saat ini',
                      align: 'right',
                      render: (r) => rupiah(r.estimated_cost),
                    },
                  ]}
                />
              </section>
            </div>
          )}
          {view === 'transactions' && (
            <section className="reportSection spaced">
              <div className="sectionTitle">
                <div>
                  <h2>Detail transaksi</h2>
                  <p className="muted">
                    Menampilkan akun pembayaran tiap transaksi.
                  </p>
                </div>
              </div>
              <Table
                rows={data.rows}
                pageSize={25}
                columns={[
                  {
                    label: 'Nomor',
                    render: (r) => r.order_number,
                  },
                  {
                    label: 'Waktu',
                    render: (r) => date(r.created_at),
                  },
                  {
                    label: 'Jenis pesanan',
                    render: (r) => orderTypeLabel(r.order_type),
                  },
                  {
                    label: 'Atas nama',
                    render: (r) => r.customer_name || 'Pelanggan walk-in',
                  },
                  {
                    label: 'Kasir',
                    render: (r) => r.display_name,
                  },
                  {
                    label: 'Status',
                    render: (r) => badge(r.status),
                  },
                  {
                    label: 'Sumber dana',
                    render: (r) => r.payment_sources || 'Belum tercatat',
                  },
                  {
                    label: 'Total',
                    align: 'right',
                    render: (r) => rupiah(r.grand_total),
                  },
                ]}
              />
            </section>
          )}
          <p className="footnote">
            {!starter && 'Biaya bahan memakai biaya satuan saat transaksi dan belum termasuk gaji atau biaya operasional lain. '}
            Zona waktu: {data.timezone}.
          </p>
          <ReportPrint
            data={data}
            outlet={outletName}
            period={formatPeriodLabel()}
            method={applied.method ? reportMethodLabels[applied.method] ?? applied.method : ''}
            paymentLabel={paymentSource}
          />
        </>
      )}
      {isPhone && (
        <MobileBottomSheet
          open={filterSheetOpen}
          onClose={() => setFilterSheetOpen(false)}
          title="Filter laporan"
          subtitle="Pilih rentang tanggal dan metode pembayaran"
          footer={
            <>
              <button
                type="button"
                className="mbsBtnSecondary"
                disabled={
                  draftRange.from === today() &&
                  draftRange.to === today() &&
                  !draftMethod
                }
                onClick={() => {
                  const t = today();
                  setDraftRange({ from: t, to: t });
                  setDraftMethod('');
                }}
              >
                Reset
              </button>
              <button
                type="button"
                className="mbsBtnPrimary"
                onClick={() => {
                  const t = today();
                  setApplied({
                    from: draftRange.from || t,
                    to: draftRange.to || draftRange.from || t,
                    method: draftMethod,
                  });
                  setFilterSheetOpen(false);
                }}
              >
                Terapkan
              </button>
            </>
          }
        >
          <MobileDateFilterGroup
            title="Periode laporan"
            from={draftRange.from}
            to={draftRange.to}
            maxDate={today()}
            presets={buildDateRangePresets(today(), { includeToday: true })}
            onChange={setDraftRange}
          />
          <MobileRadioFilterGroup
            title="Metode pembayaran"
            name="report-method"
            value={draftMethod}
            onChange={setDraftMethod}
            options={[
              { value: '', label: 'Semua pembayaran' },
              { value: 'cash', label: 'Tunai' },
              { value: 'qris_static', label: 'QRIS' },
              { value: 'edc', label: 'EDC' },
              ...(!starter ? [{ value: 'gofood', label: 'GoFood' }, { value: 'grabfood', label: 'GrabFood' }] : []),
            ]}
          />
        </MobileBottomSheet>
      )}
    </>
  );
}
export function Team() {
  const { confirm, notify } = useFeedback();
  const { data, error, reload } = useData('/team');
  const { me, refresh, changed, can } = useApp();
  const i18n = useOptionalI18n();
  const tx = (key: string, fallback: string) => (i18n ? i18n.t(key) : fallback);
  const isPhone = useIsPhoneViewport();
  const [modal, setModal] = useState(''),
    [teamTab, setTeamTab] = useState<'members' | 'roles'>('members'),
    [selected, setSelected] = useState<Row | null>(null),
    [search, setSearch] = useState(''),
    [roleFilter, setRoleFilter] = useState('all'),
    [sortBy, setSortBy] = useState<'default' | 'name_asc' | 'role'>('default'),
    [searchSheetOpen, setSearchSheetOpen] = useState(false),
    [filterSheetOpen, setFilterSheetOpen] = useState(false),
    [draftRole, setDraftRole] = useState('all'),
    [draftSortBy, setDraftSortBy] = useState<'default' | 'name_asc' | 'role'>(
      'default',
    );
  const done = async (options?: { silent?: boolean }) => {
    setModal('');
    setSelected(null);
    await refresh();
    await reload();
    changed();
    if (!options?.silent) notify('Perubahan anggota tim tersimpan.');
  };
  const q = search.trim().toLowerCase();
  const users: Row[] = data?.users ?? [];
  const filteredUsers = users.filter((u) => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    if (!q) return true;
    const text = [
      u.display_name,
      u.phone,
      u.email,
      u.role,
      roleLabels[u.role] ?? u.role,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return text.includes(q);
  });
  const visibleUsers =
    sortBy === 'default'
      ? filteredUsers
      : [...filteredUsers].sort((a, b) => {
          if (sortBy === 'name_asc') {
            return String(a.display_name ?? '').localeCompare(
              String(b.display_name ?? ''),
              'id',
            );
          }
          return String(roleLabels[a.role] ?? a.role).localeCompare(
            String(roleLabels[b.role] ?? b.role),
            'id',
          );
        });
  const isFiltered =
    roleFilter !== 'all' || Boolean(q) || sortBy !== 'default';
  const createButton = (
    <button
      type="button"
      className="ordersNewBtn"
      onClick={() => setModal('create')}
    >
      <Plus size={15} strokeWidth={2.2} aria-hidden="true" />
      <span>Tambah anggota</span>
    </button>
  );
  const activeMembersCount = users.filter((u) => u.active).length;
  const readyPinsCount = users.filter((u) => u.has_pin).length;
  const missingPinsCount = users.filter((u) => u.active && !u.has_pin).length;
  const teamSortLabels: Record<string, string> = {
    default: 'Urutan bawaan',
    name_asc: 'Nama A–Z',
    role: 'Peran',
  };
  const userInitials = (name: string) =>
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('') || 'U';
  return (
    <>
      <ErrorLine error={error} />
      {isPhone ? (
        <>
          <MobileTopBarPortal active>
            <MobileTopAppBar
              variant="main"
              title={tx('shell.navTeam', 'Tim & akses')}
              trailing={
                <>
                  <MobileTopAppBarAction
                    icon={
                      <SlidersHorizontal
                        size={18}
                        strokeWidth={2.1}
                        aria-hidden="true"
                      />
                    }
                    label="Filter peran & urutan tim"
                    badgeCount={
                      (roleFilter !== 'all' ? 1 : 0) +
                      (sortBy !== 'default' ? 1 : 0)
                    }
                    active={roleFilter !== 'all' || sortBy !== 'default'}
                    onClick={() => {
                      setDraftRole(roleFilter);
                      setDraftSortBy(sortBy);
                      setFilterSheetOpen(true);
                    }}
                  />
                  {can('users.manage') && (
                    <MobileTopAppBarPill
                      icon={
                        <Plus size={15} strokeWidth={2.3} aria-hidden="true" />
                      }
                      label="Anggota"
                      onClick={() => setModal('create')}
                    />
                  )}
                </>
              }
              secondaryContent={
                <div className="mtaSecondaryToolRow">
                  <button
                    type="button"
                    className={`mtaSecondarySearchBtn ${search.trim() ? 'isActive' : ''}`}
                    onClick={() => setSearchSheetOpen(true)}
                  >
                    <Search size={16} strokeWidth={2.1} aria-hidden="true" />
                    <span>
                      {search.trim()
                        ? `Cari: ${search.trim()}`
                        : 'Cari nama atau email tim…'}
                    </span>
                  </button>
                </div>
              }
            />
          </MobileTopBarPortal>
          <div className="mobileCompactStrip" role="group" aria-label="Ringkasan anggota tim">
            <div className="mobileStatChip isActive">
              <span>Total</span>
              <strong>{number(users.length)}</strong>
            </div>
            <div className="mobileStatChip isOk">
              <span>Aktif</span>
              <strong>{number(activeMembersCount)}</strong>
            </div>
            <div className="mobileStatChip">
              <span>PIN siap / atur</span>
              <strong>
                {number(readyPinsCount)} / {number(missingPinsCount)}
              </strong>
            </div>
          </div>
          <MobileActiveFilterStrip
            searchValue={search}
            onClearSearch={() => setSearch('')}
            summaries={[
              ...(roleFilter !== 'all'
                ? [
                    {
                      id: 'role',
                      label: roleLabels[roleFilter] ?? roleFilter,
                      onRemove: () => setRoleFilter('all'),
                    },
                  ]
                : []),
              ...(sortBy !== 'default'
                ? [
                    {
                      id: 'sort',
                      label: teamSortLabels[sortBy] ?? sortBy,
                      onRemove: () => setSortBy('default'),
                    },
                  ]
                : []),
            ]}
            onResetAll={() => {
              setRoleFilter('all');
              setSortBy('default');
              setSearch('');
            }}
          />
        </>
      ) : (
        <div className="catalogRevampLayout">
          <div className="pageToolbarRow catalogToolbarRow">
            <SegmentedTabs
              variant="outline"
              ariaLabel="Bagian tim dan akses"
              value={teamTab}
              onChange={(next) => setTeamTab(next as 'members' | 'roles')}
              options={[
                {
                  value: 'members',
                  label: 'Anggota tim',
                  badge: users.length > 0 ? users.length : undefined,
                },
                {
                  value: 'roles',
                  label: 'Izin per peran',
                  badge:
                    (data?.roles?.length ?? 0) > 0
                      ? data?.roles?.length
                      : undefined,
                },
              ]}
            />
            {teamTab === 'members' && can('users.manage') && (
              <div className="headingActions">{createButton}</div>
            )}
          </div>
          {teamTab === 'members' && (
            <div className="catalogControlBar catalogSlimBar">
              <div className="catalogLeftControls">
                <label className="catalogStatusFilter">
                  <span className="srOnly">Filter peran anggota</span>
                  <SelectControl
                    aria-label="Filter peran anggota"
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                  >
                    <option value="all">Semua peran</option>
                    {Object.entries(roleLabels).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </SelectControl>
                </label>
                <span className="catalogCountPill" aria-live="polite">
                  {number(activeMembersCount)} aktif · {number(readyPinsCount)}{' '}
                  PIN siap
                </span>
                {missingPinsCount > 0 && (
                  <span className="catalogRecipeWarn">
                    {number(missingPinsCount)} PIN belum diatur
                  </span>
                )}
              </div>
              <div className="catalogToolbarActions">
                <ExpandableSearch
                  value={search}
                  onChange={setSearch}
                  label="Cari anggota tim"
                  placeholder="Cari nama atau email…"
                />
                {isFiltered && (
                  <button
                    type="button"
                    className="toolbarResetBtn"
                    onClick={() => {
                      setRoleFilter('all');
                      setSortBy('default');
                      setSearch('');
                    }}
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
      {isPhone && data && visibleUsers.length > 0 ? (
        <div className="mobileConsumerCards" role="region" aria-label="Daftar anggota tim">
          {visibleUsers.map((u) => {
            const outletText = u.outlet_id
              ? (me.outlets.find((o: Row) => o.id === u.outlet_id)?.name ??
                'Outlet terpilih')
              : 'Semua outlet';
            return (
              <article className="mobileConsumerCard" key={u.id}>
                <div className="mobileCardTopRow">
                  <div className="mobileCardMediaRow">
                    <span className="mobileCardAvatar" aria-hidden="true">
                      {userInitials(String(u.display_name ?? ''))}
                    </span>
                    <div className="mobileCardMain">
                      <strong className="mobileCardTitle">{u.display_name}</strong>
                      <span className="mobileCardSub">
                        {[u.phone || u.email, outletText].filter(Boolean).join(' · ')}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="mobileCardFooterRow">
                  <div className="mobileCardBadges">
                    <span className="badge neutral">
                      {roleLabels[u.role] ?? u.role}
                    </span>
                    <span className={`badge ${u.active ? 'paid' : 'voided'}`}>
                      {u.active ? 'Aktif' : 'Nonaktif'}
                    </span>
                    <span className="badge">
                      PIN: {u.has_pin ? 'Siap' : 'Belum diatur'}
                    </span>
                  </div>
                  <div className="mobileCardActionRow">
                    <button
                      type="button"
                      className="actionBtn"
                      onClick={() => {
                        setSelected(u);
                        setModal('edit');
                      }}
                    >
                      {u.user_id === me.user.sub ? 'Ubah profil' : 'Ubah akses'}
                    </button>
                    {me.user.role === 'owner' &&
                      (u.active || u.user_id !== me.user.sub) && (
                        <ActionMenu label="Lainnya" context={u.display_name}>
                          {u.active && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelected(u);
                                setModal('pin');
                              }}
                            >
                              {u.has_pin ? 'Ubah PIN' : 'Atur PIN'}
                            </button>
                          )}
                          {u.user_id !== me.user.sub && (
                            <Button
                              variant="destructive"
                              type="button"
                              onClick={() =>
                                confirm({
                                  title: `Hapus akses ${u.display_name}?`,
                                  description:
                                    'Akun ini tidak dapat masuk lagi ke sistem, sedangkan riwayat transaksinya tetap tersimpan.',
                                  actionLabel: 'Hapus akses',
                                  successMessage:
                                    'Akses anggota tim berhasil dihapus.',
                                  action: async () => {
                                    await api(`/team/${u.id}`, 'DELETE');
                                    changed();
                                  },
                                })
                              }
                            >
                              Hapus akses
                            </Button>
                          )}
                        </ActionMenu>
                      )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : teamTab === 'members' ? (
        <Table
          rows={visibleUsers}
        loading={!data && !error}
        illustration={isFiltered ? 'search' : 'welcome'}
        empty={
          isFiltered
            ? 'Anggota tim belum ditemukan'
            : 'Belum ada anggota tim yang tercatat'
        }
        emptyDescription={
          isFiltered ? 'Coba kata kunci atau pilih filter peran lain.' : undefined
        }
        columns={[
          {
            label: 'Nama',
            render: (u) => (
              <div className="vdMemberCell">
                <span className="vdMemberAvatar" aria-hidden="true">
                  {userInitials(String(u.display_name ?? ''))}
                </span>
                <span className="vdMemberCopy">
                  <strong>{u.display_name}</strong>
                  {(u.phone || u.email) && <small className="cellSub">{u.phone || u.email}</small>}
                </span>
              </div>
            ),
          },
          {
            label: 'Peran',
            render: (u) => roleLabels[u.role] ?? u.role,
          },
          {
            label: 'PIN',
            render: (u) => (
                <span className={`badge ${u.has_pin ? 'paid' : 'preparing'}`}>
                  {u.has_pin ? 'Siap digunakan' : 'Belum diatur'}
                </span>
            ),
          },
          {
            label: 'Outlet',
            render: (u) =>
              u.outlet_id
                ? (me.outlets.find((o: Row) => o.id === u.outlet_id)?.name ??
                  'Outlet terpilih')
                : 'Semua outlet',
          },
          {
            label: 'Status',
            render: (u) => (
              <span className={`badge ${u.active ? 'paid' : 'voided'}`}>
                {u.active ? 'Aktif' : 'Nonaktif'}
              </span>
            ),
          },
          {
            label: 'Aksi',
            isActions: true,
            render: (u) => (
              <div className="rowActions">
                <button
                  onClick={() => {
                    setSelected(u);
                    setModal('edit');
                  }}
                >
                  {u.user_id === me.user.sub ? 'Ubah profil' : 'Ubah akses'}
                </button>
                  {me.user.role === 'owner' && u.active && (
                    <button
                      onClick={() => {
                        setSelected(u);
                        setModal('pin');
                      }}
                    >
                      {u.has_pin ? 'Ubah PIN' : 'Atur PIN'}
                    </button>
                  )}
                {u.user_id !== me.user.sub && me.user.role === 'owner' && (
                  <Button
                    variant="destructive"
                    type="submit"
                    onClick={() =>
                      confirm({
                        title: `Hapus akses ${u.display_name}?`,
                        description:
                          'Akun ini tidak dapat masuk lagi ke sistem, sedangkan riwayat transaksinya tetap tersimpan.',
                        actionLabel: 'Ya, hapus akses',
                        successMessage: 'Akses anggota tim berhasil dihapus.',
                        action: async () => {
                          await api(`/team/${u.id}`, 'DELETE');
                          changed();
                        },
                      })
                    }
                  >
                    Hapus
                  </Button>
                )}
              </div>
            ),
          },
        ]}
      />
      ) : null}
      {(isPhone || teamTab === 'roles') && (
        <>
          {isPhone && <h2 className="spaced teamSectionHeading">Izin per peran</h2>}
          <Table
            rows={data?.roles ?? []}
            loading={!data && !error}
            columns={[
              { label: 'Peran', render: (r) => <strong>{roleLabels[r.key] ?? r.name}</strong> },
              {
                label: 'Izin',
                render: (r) => (
                  <div className="permissionList">
                    {r.permissions.map((p: string) => (
                      <span className="badge" key={p}>
                        {permissionLabels[p] ?? p}
                      </span>
                    ))}
                  </div>
                ),
              },
              {
                label: 'Aksi',
                isActions: true,
                render: (r) =>
                  can('roles.manage') && r.key !== 'owner' ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(r);
                        setModal('role');
                      }}
                    >
                      Atur izin
                    </button>
                  ) : (
                    <span className="muted">Bawaan</span>
                  ),
              },
            ]}
          />
        </>
      )}
      {(modal === 'create' || modal === 'edit') && (
        <Modal
          mobileMode="fullscreen"
          headerVariant="focused"
          subtitle="Atur profil, peran akses, outlet penugasan, dan keamanan akun"
          dismissibleByBackdrop={false}
          title={
            modal === 'create'
              ? 'Anggota baru'
              : selected?.user_id === me.user.sub
                ? 'Ubah profilmu'
                : `Ubah ${selected?.display_name}`
          }
          onClose={() => setModal('')}
        >
          <Form
            onDone={done}
            submit={(d) =>
              modal === 'create'
                ? api('/team', 'POST', { ...d, outletId: d.outletId || null })
                : api(`/team/${selected!.id}`, 'PUT', {
                    displayName: d.displayName,
                    ...(selected!.user_id !== me.user.sub
                      ? {
                          role: d.role,
                          active: d.active === 'true',
                          outletId: d.outletId || null,
                        }
                      : {}),
                  })
            }
          >
            <Field
              name="displayName"
              label="Nama"
              value={selected?.display_name ?? ''}
              required
            />
            {modal === 'create' && (
              <>
                <Field name="email" label="Email" type="email" />
                <Field
                  name="password"
                  label="Kata sandi awal (minimal 8 karakter)"
                  type="password"
                />
              </>
            )}
            {selected?.user_id !== me.user.sub && (
              <>
                <Field
                  name="outletId"
                  label="Akses outlet"
                  required={false}
                  value={selected?.outlet_id ?? ''}
                  options={[
                    { value: '', label: 'Semua outlet' },
                    ...me.outlets.map((o: Row) => ({
                      value: o.id,
                      label: o.name,
                    })),
                  ]}
                />
                <Field
                  name="role"
                  label="Peran"
                  value={selected?.role ?? 'cashier'}
                  options={['owner', 'manager', 'cashier', 'staff', 'waiter'].map(
                    (r) => ({
                      value: r,
                      label: roleLabels[r] ?? r,
                    }),
                  )}
                />
                {modal === 'edit' && (
                  <Field
                    name="active"
                    label="Status akses"
                    value={String(selected?.active)}
                    options={[
                      { value: 'true', label: 'Aktif' },
                      { value: 'false', label: 'Nonaktif' },
                    ]}
                  />
                )}
              </>
            )}
            {modal === 'edit' && selected?.user_id === me.user.sub && (
              <p className="footnote">
                Nama ini akan tampil di kasir, catatan transaksi, dan menu navigasi.
              </p>
            )}
          </Form>
        </Modal>
      )}
      {modal === 'pin' && selected && (
        <PinEditor
          member={selected}
          onDone={done}
          onClose={() => setModal('')}
        />
      )}
      {modal === 'role' && selected && (
        <Modal
          title={`Izin ${roleLabels[selected.key] ?? selected.name}`}
          mobileMode="sheet"
          dismissibleByBackdrop={false}
          onClose={() => setModal('')}
        >
          <Form
            submit={(d) =>
              api(`/roles/${selected.id}`, 'PUT', {
                permissions: Object.keys(d).filter((k) => d[k] === 'on'),
              })
            }
            onDone={done}
          >
            {data?.permissions.map((p: string) => (
              <label className="checkRow" key={p}>
                <input
                  type="checkbox"
                  name={p}
                  defaultChecked={selected.permissions.includes(p)}
                />
                <span>{permissionLabels[p] ?? p}</span>
              </label>
            ))}
          </Form>
        </Modal>
      )}
      {isPhone && (
        <>
          <MobileSearchSheet
            open={searchSheetOpen}
            onClose={() => setSearchSheetOpen(false)}
            value={search}
            onChange={setSearch}
            storageKey="team"
            label="Cari anggota tim"
            placeholder="Ketik nama, peran, atau email…"
            suggestions={['Owner', 'Manajer', 'Kasir', 'Staf dapur', 'Pelayan']}
            loading={!data && !error}
            error={error}
            emptyText={
              search.trim() && visibleUsers.length === 0
                ? 'Anggota tim tidak ditemukan.'
                : undefined
            }
            resultSummary={
              search.trim()
                ? `${visibleUsers.length} anggota cocok dengan "${search.trim()}"`
                : undefined
            }
          >
            <div className="mobileSearchResultList">
              {visibleUsers.slice(0, 8).map((u) => (
                <button
                  key={u.id}
                  type="button"
                  className="mobileSearchResultItem"
                  onClick={() => {
                    setSearchSheetOpen(false);
                    if (can('users.manage') || u.user_id === me.user.sub) {
                      setSelected(u);
                      setModal('edit');
                    }
                  }}
                >
                  <div>
                    <strong>{u.display_name}</strong>
                    <small>
                      {[roleLabels[u.role] ?? u.role, u.phone || u.email].filter(Boolean).join(' · ')}
                    </small>
                  </div>
                  <span className="mobileSearchResultAmount">
                    {u.active ? 'Aktif' : 'Nonaktif'}
                  </span>
                </button>
              ))}
            </div>
          </MobileSearchSheet>
          <MobileBottomSheet
            open={filterSheetOpen}
            onClose={() => setFilterSheetOpen(false)}
            title="Filter & urutkan tim"
            subtitle="Pilih peran anggota dan urutan tampil"
            footer={
            <>
              <button
                type="button"
                className="mbsBtnSecondary"
                disabled={draftRole === 'all' && draftSortBy === 'default'}
                onClick={() => {
                  setDraftRole('all');
                  setDraftSortBy('default');
                }}
              >
                Reset
              </button>
              <button
                type="button"
                className="mbsBtnPrimary"
                onClick={() => {
                  setRoleFilter(draftRole);
                  setSortBy(draftSortBy);
                  setFilterSheetOpen(false);
                }}
              >
                Terapkan
              </button>
            </>
          }
        >
          <MobileRadioFilterGroup
            title="Peran anggota"
            name="team-role"
            value={draftRole}
            onChange={setDraftRole}
            options={[
              { value: 'all', label: `Semua peran (${users.length})` },
              ...Object.entries(roleLabels).map(([value, label]) => ({
                value,
                label,
              })),
            ]}
          />
          <MobileRadioFilterGroup
            title="Urutkan anggota"
            name="team-sort"
            value={draftSortBy}
            onChange={(next) =>
              setDraftSortBy(next as 'default' | 'name_asc' | 'role')
            }
            options={[
              { value: 'default', label: 'Urutan bawaan' },
              { value: 'name_asc', label: 'Nama (A–Z)' },
              { value: 'role', label: 'Berdasarkan peran' },
            ]}
          />
        </MobileBottomSheet>
        </>
      )}
    </>
  );
}
const featureLabels: Row = {
  catalog: 'Katalog menu',
  recipes: 'Resep & pemakaian bahan',
  inventory: 'Persediaan',
  'payments.cash': 'Pembayaran tunai',
  'payments.qris_static': 'QRIS statis (manual)',
  'payments.qris_dynamic': 'QRIS dinamis (belum terhubung)',
  receipts: 'Cetak struk',
  shifts: 'Pengelolaan shift',
  reports: 'Laporan',
  offline_sales: 'Pembayaran tanpa internet',
};

function PrintSettingsEditor({
  settings,
  starter,
  categories,
  stations,
  onStationsChange,
  barCategories,
  kitchenCategories,
  onAssignCategory,
}: {
  settings: Row;
  starter: boolean;
  categories: Row[];
  stations: boolean;
  onStationsChange: (next: boolean) => void;
  barCategories: string[];
  kitchenCategories: string[];
  onAssignCategory: (categoryId: string, target: string) => void;
}) {
  const [customerAutoPrint, setCustomerAutoPrint] = useState(
    Boolean(settings.customerAutoPrint),
  );
  const [barAutoPrint, setBarAutoPrint] = useState(
    Boolean(settings.barAutoPrint),
  );
  const [kitchenAutoPrint, setKitchenAutoPrint] = useState(
    Boolean(settings.kitchenAutoPrint),
  );
  return (
    <fieldset className="printSettingsFields">
      <legend>{starter ? 'Cetak struk pelanggan' : 'Cetak tiga tujuan'}</legend>
      <input
        type="hidden"
        name="productionPrintMode"
        value={stations ? 'stations' : 'combined'}
      />
      <input
        type="hidden"
        name="staffAutoPrint"
        value={String(Boolean(settings.staffAutoPrint))}
      />
      <input
        type="hidden"
        name="customerAutoPrint"
        value={String(customerAutoPrint)}
      />
      <input type="hidden" name="barAutoPrint" value={String(barAutoPrint)} />
      <input
        type="hidden"
        name="kitchenAutoPrint"
        value={String(kitchenAutoPrint)}
      />
      <input
        type="hidden"
        name="barCategoryIds"
        value={JSON.stringify(barCategories)}
      />
      <input
        type="hidden"
        name="kitchenCategoryIds"
        value={JSON.stringify(kitchenCategories)}
      />
      {!starter && <label className="toggleRow">
        <span>
          Pisahkan tiket bar dan dapur
          <small>
            Aktifkan setelah tablet memakai APK dengan tiga profil printer.
            Selama nonaktif, seluruh item produksi dicetak dalam satu tiket
            gabungan.
          </small>
        </span>
        <Switch
          label="Pisahkan tiket bar dan dapur"
          checked={stations}
          onChange={onStationsChange}
        />
      </label>}
      {(
        [
          [
            'Struk pelanggan',
            starter ? 'Bluetooth kasir · struk setiap pembayaran.' : 'Bluetooth kasir · struk setiap pembayaran, termasuk split bill.',
            customerAutoPrint,
            setCustomerAutoPrint,
          ],
          [
            'Tiket bar',
            'Bluetooth bar · kategori minuman saat pesanan tersimpan.',
            barAutoPrint,
            setBarAutoPrint,
          ],
          [
            'Tiket dapur',
            'LAN / Wi-Fi dapur · kategori makanan dan snack saat pesanan tersimpan.',
            kitchenAutoPrint,
            setKitchenAutoPrint,
          ],
        ] as const
      ).slice(0, starter ? 1 : 3).map(([label, detail, checked, change], index) => (
        <label className="toggleRow" key={label}>
          <span>
            {label}
            <small>{detail}</small>
          </span>
          <Switch
            label={`Cetak otomatis ${label.toLowerCase()}`}
            checked={checked}
            disabled={index > 0 && !stations}
            onChange={change}
          />
        </label>
      ))}
      {!starter && stations && (
        <>
          <h3>Kategori untuk tiket produksi</h3>
          <p className="footnote">
            Satu kategori hanya dikirim ke satu area. Kategori yang tidak
            dipilih tidak dicetak pada tiket produksi. Struk pelanggan tetap
            memuat seluruh menu.
          </p>
          {categories.length ? (
            <div className="printerCategoryRouting">
              {categories.map((category) => (
                <div className="printerCategoryRow" key={category.id}>
                  <span className="printerCategoryName">{category.name}</span>
                  <div className="printerCategorySelect">
                    <SelectControl
                      aria-label={`Printer kategori ${category.name}`}
                      value={
                        barCategories.includes(category.id)
                          ? 'bar'
                          : kitchenCategories.includes(category.id)
                            ? 'kitchen'
                            : ''
                      }
                      onChange={(event) =>
                        onAssignCategory(category.id, event.target.value)
                      }
                    >
                      <option value="">Tidak dicetak</option>
                      <option value="bar">Bar</option>
                      <option value="kitchen">Dapur</option>
                    </SelectControl>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p role="status">
              Daftar kategori belum tersedia. Muat ulang halaman atau tambahkan
              kategori di Menu &amp; resep.
            </p>
          )}
        </>
      )}
      {!starter && <p className="footnote">
        Item baru masuk ke antrean bar/dapur sesuai kategori. Printer yang belum
        menerima data dicoba ulang; hasil yang belum pasti perlu diperiksa.
        Tujuan lain tetap diproses.
      </p>}
      <PrinterAgentStatus stations={stations} starter={starter} />
    </fieldset>
  );
}

function PrinterAgentStatus({ stations, starter }: { stations: boolean; starter: boolean }) {
  const { data, error, reload } = useData('/print-agent/status', 5000);
  const { notify } = useFeedback();
  const [busy, setBusy] = useState('');
  const [issueScope, setIssueScope] = useState<IssueScope | null>(null);
  const [actionError, setActionError] = useState('');
  const agent = data?.agents?.[0] as Row | undefined;
  const summary = (agent?.printer_summary ?? {}) as Row;
  async function queueTest(target: PrintTarget) {
    if (busy) return;
    setBusy(target);
    setActionError('');
    try {
      await api('/print-jobs/test', 'POST', { target });
      notify(`Tes ${printTargetLabels[target].toLowerCase()} masuk antrean.`);
      await reload();
    } catch (cause) {
      setActionError((cause as Error).message);
    } finally {
      setBusy('');
    }
  }
  return (
    <div className="printerBridge">
      <div className="printerBridgeHeading">
        <span>
          <strong>Penghubung printer Android</strong>
          <small>
            {agent
              ? `${agent.device_name} · ${agent.last_seen_at ? `terakhir aktif ${date(agent.last_seen_at)}` : 'Belum terhubung ke instalasi ini'}`
              : 'Belum ada tablet Android yang terhubung.'}
          </small>
        </span>
        <span
          className={`badge ${
            agent?.live_status === 'ready'
              ? 'paid'
              : agent?.live_status === 'degraded'
                ? 'preparing'
                : 'voided'
          }`}
        >
          {agent?.live_status === 'ready'
            ? 'Tablet aktif'
            : agent?.live_status === 'degraded'
              ? 'Profil belum lengkap'
              : 'Offline'}
        </span>
      </div>
      <ErrorLine error={actionError || error} />
      <div className="printerDestinationGrid">
        {(starter ? (['customer'] as const) : stations ? printerStations : (['customer', 'staff'] as const))
          .map((target) => [target, printTargetLabels[target]] as const)
          .map(([target, label]) => {
            const printer = (summary[target] ?? {}) as Row;
            return (
              <article key={target} className="printerDestination">
                <span>
                  <strong>{label}</strong>
                  <small>
                    {printer.configured
                      ? `${printer.name} · ${String(printer.connection).toUpperCase()} · ${printer.paperWidth === 'custom' ? 'kertas kustom' : `${printer.paperWidth ?? '-'} mm`}`
                      : 'Belum dikonfigurasi pada tablet'}
                  </small>
                </span>
                <button
                  type="button"
                  disabled={!agent || !printer.configured || !!busy}
                  onClick={() => void queueTest(target)}
                >
                  {busy === target ? 'Mengirim…' : 'Tes cetak'}
                </button>
              </article>
            );
          })}
      </div>
      {data?.queue && (
        <PrinterIssueSummary queue={data.queue} onOpen={setIssueScope} />
      )}
      {issueScope && (
        <PrinterIssueDialog
          scope={issueScope}
          queue={data?.queue ?? {}}
          stations={stations}
          onScopeChange={setIssueScope}
          onChanged={reload}
          onClose={() => setIssueScope(null)}
        />
      )}
    </div>
  );
}

type DiscountPreset = {
  id: string;
  label: string;
  type: 'fixed' | 'percent';
  value: number;
  categoryIds?: string[];
  autoApply?: boolean;
  active?: boolean;
  maxDiscount?: number;
  startDate?: string;
  endDate?: string;
};

function DiscountPresetEditor({
  value,
  categories = [],
}: {
  value: DiscountPreset[];
  categories?: Row[];
}) {
  const [presets, setPresets] = useState<DiscountPreset[]>(value);
  const update = (id: string, next: Partial<DiscountPreset>) =>
    setPresets((current) =>
      current.map((preset) =>
        preset.id === id ? { ...preset, ...next } : preset,
      ),
    );
  const toggleCategory = (preset: DiscountPreset, categoryId: string) => {
    const currentIds = preset.categoryIds ?? [];
    const nextIds = currentIds.includes(categoryId)
      ? currentIds.filter((item) => item !== categoryId)
      : [...currentIds, categoryId];
    update(preset.id, {
      categoryIds: nextIds.length > 0 ? nextIds : undefined,
    });
  };
  return (
    <fieldset className="discountPresetSettings">
      <legend>Preset & diskon otomatis per kategori</legend>
      <p className="footnote">
        Atur diskon manual maupun diskon otomatis untuk seluruh menu atau
        kategori tertentu. Perubahan aturan tidak mengubah transaksi lama.
      </p>
      <input
        type="hidden"
        name="discountPresets"
        value={JSON.stringify(presets)}
      />
      {presets.length === 0 ? (
        <p className="muted">Belum ada preset diskon.</p>
      ) : (
        <div className="discountPresetRows">
          {presets.map((preset, index) => {
            const selectedCategories = preset.categoryIds ?? [];
            return (
              <div className="discountPresetCard" key={preset.id}>
                <div className="discountPresetCardHeader">
                  <div className="discountPresetCardTitle">
                    <strong>Preset diskon {index + 1}</strong>
                    <span
                      className={`badge ${
                        preset.active === false
                          ? 'voided'
                          : preset.autoApply
                            ? 'ready'
                            : 'paid'
                      }`}
                    >
                      {preset.active === false
                        ? 'Nonaktif'
                        : preset.autoApply
                          ? 'Otomatis'
                          : 'Manual'}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="discountPresetDeleteBtn"
                    aria-label={`Hapus preset ${preset.label || index + 1}`}
                    onClick={() =>
                      setPresets((current) =>
                        current.filter((item) => item.id !== preset.id),
                      )
                    }
                  >
                    Hapus
                  </button>
                </div>

                <div className="discountPresetRow">
                  <label>
                    <span>Nama preset {index + 1}</span>
                    <input
                      value={preset.label}
                      placeholder="Contoh: Promo kopi pagi"
                      required
                      maxLength={80}
                      onChange={(event) =>
                        update(preset.id, { label: event.target.value })
                      }
                    />
                  </label>
                  <label>
                    <span>Tipe potongan</span>
                    <SelectControl
                      value={preset.type}
                      onChange={(event) =>
                        update(preset.id, {
                          type: event.target.value as DiscountPreset['type'],
                        })
                      }
                    >
                      <option value="percent">Persen (%)</option>
                      <option value="fixed">Nominal (Rp)</option>
                    </SelectControl>
                  </label>
                  <label>
                    <span>
                      {preset.type === 'percent'
                        ? 'Persen (%)'
                        : 'Nominal (Rp)'}
                    </span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={preset.type === 'percent' ? 100 : 100_000_000}
                      step="1"
                      required
                      value={preset.value}
                      onChange={(event) =>
                        update(preset.id, { value: Number(event.target.value) })
                      }
                    />
                  </label>
                </div>

                <div className="discountPresetOptionsGrid">
                  <label>
                    <span>Cara penerapan</span>
                    <SelectControl
                      value={preset.autoApply ? 'auto' : 'manual'}
                      onChange={(event) =>
                        update(preset.id, {
                          autoApply:
                            event.target.value === 'auto' ? true : undefined,
                        })
                      }
                    >
                      <option value="manual">Manual (dipilih kasir)</option>
                      <option value="auto">Otomatis diterapkan</option>
                    </SelectControl>
                  </label>
                  <label>
                    <span>Status</span>
                    <SelectControl
                      value={preset.active === false ? 'inactive' : 'active'}
                      onChange={(event) =>
                        update(preset.id, {
                          active:
                            event.target.value === 'inactive'
                              ? false
                              : undefined,
                        })
                      }
                    >
                      <option value="active">Aktif</option>
                      <option value="inactive">Nonaktif</option>
                    </SelectControl>
                  </label>
                  <label>
                    <span>Maks. potongan (Rp)</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={100_000_000}
                      step="1"
                      placeholder="Tanpa batas"
                      value={preset.maxDiscount ?? ''}
                      onChange={(event) => {
                        const raw = event.target.value.trim();
                        update(preset.id, {
                          maxDiscount:
                            raw && Number(raw) > 0 ? Number(raw) : undefined,
                        });
                      }}
                    />
                  </label>
                </div>

                <div className="discountPresetDatesGrid">
                  <div className="discountPresetDateField">
                    <label
                      id={`preset-start-label-${preset.id}`}
                      htmlFor={`preset-start-${preset.id}`}
                    >
                      Berlaku mulai (opsional)
                    </label>
                    <DatePickerField
                      id={`preset-start-${preset.id}`}
                      aria-labelledby={`preset-start-label-${preset.id}`}
                      value={preset.startDate ?? ''}
                      max={preset.endDate}
                      allowClear
                      placeholder="Opsional"
                      label="Berlaku mulai"
                      fullWidth
                      onChange={(iso) =>
                        update(preset.id, {
                          startDate: iso || undefined,
                        })
                      }
                    />
                  </div>
                  <div className="discountPresetDateField">
                    <label
                      id={`preset-end-label-${preset.id}`}
                      htmlFor={`preset-end-${preset.id}`}
                    >
                      Berlaku sampai (opsional)
                    </label>
                    <DatePickerField
                      id={`preset-end-${preset.id}`}
                      aria-labelledby={`preset-end-label-${preset.id}`}
                      value={preset.endDate ?? ''}
                      min={preset.startDate}
                      allowClear
                      placeholder="Opsional"
                      label="Berlaku sampai"
                      fullWidth
                      onChange={(iso) =>
                        update(preset.id, {
                          endDate: iso || undefined,
                        })
                      }
                    />
                  </div>
                </div>

                {categories.length > 0 && (
                  <div className="discountPresetCategories">
                    <span>Cakupan kategori menu</span>
                    <div
                      className="discountCategoryPills"
                      role="group"
                      aria-label={`Kategori untuk ${preset.label || `preset ${index + 1}`}`}
                    >
                      <button
                        type="button"
                        aria-pressed={selectedCategories.length === 0}
                        className={
                          selectedCategories.length === 0 ? 'selected' : ''
                        }
                        onClick={() =>
                          update(preset.id, { categoryIds: undefined })
                        }
                      >
                        Semua kategori
                      </button>
                      {categories.map((cat) => {
                        const checked = selectedCategories.includes(cat.id);
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            aria-pressed={checked}
                            className={checked ? 'selected' : ''}
                            onClick={() => toggleCategory(preset, cat.id)}
                          >
                            {cat.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      <button
        type="button"
        disabled={presets.length >= 20}
        onClick={() =>
          setPresets((current) => [
            ...current,
            {
              id: crypto.randomUUID(),
              label: '',
              type: 'percent',
              value: 10,
            },
          ])
        }
      >
        Tambah preset diskon
      </button>
    </fieldset>
  );
}

function ReceiptTemplateEditor({
  settings,
  starter,
  storeName,
  logoUrl,
  stations,
  onStationsChange,
}: {
  settings: Row;
  starter: boolean;
  storeName: string;
  logoUrl: string;
  stations: boolean;
  onStationsChange: (next: boolean) => void;
}) {
  const [templateTab, setTemplateTab] = useState<
    'customer' | 'production' | 'split'
  >('customer');
  const [previewKind, setPreviewKind] = useState<
    'paid' | 'unpaid' | 'staff' | 'kitchen' | 'bar' | 'split'
  >('paid');

  const [receiptPaidTitle, setReceiptPaidTitle] = useState(
    String(settings.receiptPaidTitle || 'STRUK PEMBAYARAN'),
  );
  const [receiptBillTitle, setReceiptBillTitle] = useState(
    String(settings.receiptBillTitle || 'TAGIHAN SEMENTARA'),
  );
  const [splitReceiptTitle, setSplitReceiptTitle] = useState(
    String(settings.splitReceiptTitle || 'BUKTI PEMBAYARAN'),
  );
  const [receiptHeader, setReceiptHeader] = useState(
    String(settings.receiptHeader || ''),
  );
  const [receiptPhone, setReceiptPhone] = useState(
    String(settings.receiptPhone || ''),
  );
  const [receiptFooter, setReceiptFooter] = useState(
    String(settings.receiptFooter || 'Terima kasih. Sampai jumpa kembali.'),
  );
  const [receiptUnpaidFooter, setReceiptUnpaidFooter] = useState(
    String(settings.receiptUnpaidFooter || 'Tagihan ini belum dibayar.'),
  );

  const [receiptShowLogo, setReceiptShowLogo] = useState(
    settings.receiptShowLogo !== false,
  );
  const [receiptShowAddress, setReceiptShowAddress] = useState(
    settings.receiptShowAddress !== false,
  );
  const [receiptShowCashier, setReceiptShowCashier] = useState(
    settings.receiptShowCashier !== false,
  );
  const [receiptShowCustomer, setReceiptShowCustomer] = useState(
    settings.receiptShowCustomer !== false,
  );
  const [receiptShowOrderType, setReceiptShowOrderType] = useState(
    settings.receiptShowOrderType !== false,
  );
  const [receiptShowItemNotes, setReceiptShowItemNotes] = useState(
    settings.receiptShowItemNotes !== false,
  );
  const [receiptShowPaymentBreakdown, setReceiptShowPaymentBreakdown] =
    useState(settings.receiptShowPaymentBreakdown !== false);
  const [splitShowRemaining, setSplitShowRemaining] = useState(
    settings.splitShowRemaining !== false,
  );

  const [staffTicketTitle, setStaffTicketTitle] = useState(
    String(settings.staffTicketTitle || 'TIKET DAPUR / BARISTA'),
  );
  const [kitchenTicketTitle, setKitchenTicketTitle] = useState(
    String(settings.kitchenTicketTitle || 'TIKET DAPUR'),
  );
  const [barTicketTitle, setBarTicketTitle] = useState(
    String(settings.barTicketTitle || 'TIKET BAR'),
  );
  const [ticketFooter, setTicketFooter] = useState(
    String(settings.ticketFooter || ''),
  );
  const [ticketShowCashier, setTicketShowCashier] = useState(
    settings.ticketShowCashier !== false,
  );
  const [ticketShowCustomer, setTicketShowCustomer] = useState(
    settings.ticketShowCustomer !== false,
  );
  const [ticketShowTableGuests, setTicketShowTableGuests] = useState(
    settings.ticketShowTableGuests !== false,
  );
  const [ticketShowOrderNote, setTicketShowOrderNote] = useState(
    settings.ticketShowOrderNote !== false,
  );

  const isProductionPreview =
    previewKind === 'staff' ||
    previewKind === 'kitchen' ||
    previewKind === 'bar';

  useEffect(() => {
    setPreviewKind((current) => {
      if (!stations && (current === 'kitchen' || current === 'bar')) {
        return 'staff';
      }
      if (stations && current === 'staff') {
        return 'kitchen';
      }
      return current;
    });
  }, [stations]);

  function selectPreview(
    kind: 'paid' | 'unpaid' | 'staff' | 'kitchen' | 'bar' | 'split',
  ) {
    setPreviewKind(kind);
    if (kind === 'paid' || kind === 'unpaid') setTemplateTab('customer');
    else if (kind === 'split') setTemplateTab('split');
    else setTemplateTab('production');
  }

  const previewPills = stations
    ? ([
        ['paid', 'Struk Lunas'],
        ['unpaid', 'Tagihan'],
        ['kitchen', 'Tiket Dapur'],
        ['bar', 'Tiket Bar'],
        ['split', 'Pisah tagihan'],
      ] as const)
    : ([
        ['paid', 'Struk Lunas'],
        ['unpaid', 'Tagihan'],
        ['staff', 'Tiket Gabungan'],
        ['split', 'Pisah tagihan'],
      ] as const);

  return (
    <div className="receiptTemplateWorkspace">
      {/* Hidden inputs to ensure all template fields submit with Form */}
      <input type="hidden" name="receiptPaidTitle" value={receiptPaidTitle} />
      <input type="hidden" name="receiptBillTitle" value={receiptBillTitle} />
      <input type="hidden" name="splitReceiptTitle" value={splitReceiptTitle} />
      <input type="hidden" name="receiptHeader" value={receiptHeader} />
      <input type="hidden" name="receiptPhone" value={receiptPhone} />
      <input type="hidden" name="receiptFooter" value={receiptFooter} />
      <input
        type="hidden"
        name="receiptUnpaidFooter"
        value={receiptUnpaidFooter}
      />
      <input
        type="hidden"
        name="receiptShowLogo"
        value={String(receiptShowLogo)}
      />
      <input
        type="hidden"
        name="receiptShowAddress"
        value={String(receiptShowAddress)}
      />
      <input
        type="hidden"
        name="receiptShowCashier"
        value={String(receiptShowCashier)}
      />
      <input
        type="hidden"
        name="receiptShowCustomer"
        value={String(receiptShowCustomer)}
      />
      <input
        type="hidden"
        name="receiptShowOrderType"
        value={String(receiptShowOrderType)}
      />
      <input
        type="hidden"
        name="receiptShowItemNotes"
        value={String(receiptShowItemNotes)}
      />
      <input
        type="hidden"
        name="receiptShowPaymentBreakdown"
        value={String(receiptShowPaymentBreakdown)}
      />
      <input
        type="hidden"
        name="splitShowRemaining"
        value={String(splitShowRemaining)}
      />
      <input type="hidden" name="staffTicketTitle" value={staffTicketTitle} />
      <input
        type="hidden"
        name="kitchenTicketTitle"
        value={kitchenTicketTitle}
      />
      <input type="hidden" name="barTicketTitle" value={barTicketTitle} />
      <input type="hidden" name="ticketFooter" value={ticketFooter} />
      <input
        type="hidden"
        name="ticketShowCashier"
        value={String(ticketShowCashier)}
      />
      <input
        type="hidden"
        name="ticketShowCustomer"
        value={String(ticketShowCustomer)}
      />
      <input
        type="hidden"
        name="ticketShowTableGuests"
        value={String(ticketShowTableGuests)}
      />
      <input
        type="hidden"
        name="ticketShowOrderNote"
        value={String(ticketShowOrderNote)}
      />

      <div
        className="receiptTemplateControls"
        onInvalidCapture={(event) => {
          const target = event.target as HTMLElement | null;
          const pane = target?.closest<HTMLElement>('[data-template-tab]');
          const nextTab = pane?.dataset.templateTab as
            | 'customer'
            | 'production'
            | 'split'
            | undefined;
          if (nextTab && nextTab !== templateTab) {
            setTemplateTab(nextTab);
          }
        }}
      >
        <div className="settingsGroupHeader">
          <h3>{starter ? 'Template struk pelanggan' : 'Template semua struk'}</h3>
          <p>
            {starter ? 'Sesuaikan judul, informasi, dan catatan kaki struk pelanggan.' : `Sesuaikan judul, informasi yang ditampilkan, dan catatan kaki untuk
            struk pelanggan, tagihan sementara, tiket dapur/bar, serta bukti
            pisah tagihan.`}
          </p>
        </div>

        {!starter && <SegmentedTabs
          variant="outline"
          ariaLabel="Jenis template struk"
          className="mb-4"
          value={templateTab}
          onChange={(next) => {
            setTemplateTab(next);
            if (next === 'customer') {
              if (previewKind !== 'paid' && previewKind !== 'unpaid')
                setPreviewKind('paid');
            } else if (next === 'production') {
              setPreviewKind((current) => {
                if (!stations) return 'staff';
                return current === 'bar' ? 'bar' : 'kitchen';
              });
            } else setPreviewKind('split');
          }}
          options={[
            { value: 'customer', label: 'Struk pelanggan & tagihan' },
            { value: 'production', label: 'Tiket Dapur & Bar' },
            { value: 'split', label: 'Bukti split / cicilan' },
          ]}
        />}

        <div
          className="receiptTemplatePanel"
          data-template-tab="customer"
          hidden={templateTab !== 'customer'}
        >
          <div className="formGrid">
            <label className="field">
              <span>Judul struk lunas</span>
              <input
                value={receiptPaidTitle}
                minLength={2}
                maxLength={60}
                required
                onChange={(e) => setReceiptPaidTitle(e.target.value)}
              />
            </label>
            {!starter && <label className="field">
              <span>Judul tagihan sementara</span>
              <input
                value={receiptBillTitle}
                minLength={2}
                maxLength={60}
                required
                onChange={(e) => setReceiptBillTitle(e.target.value)}
              />
            </label>}
          </div>
          <div className="formGrid">
            <label className="field">
              <span>Sub-judul / slogan header struk (opsional)</span>
              <input
                value={receiptHeader}
                maxLength={160}
                placeholder="Contoh: Kopi & Kudapan Hangat Setiap Hari"
                onChange={(e) => setReceiptHeader(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Kontak / telepon / media sosial di struk (opsional)</span>
              <input
                value={receiptPhone}
                maxLength={80}
                placeholder="Contoh: WA 0812-3456-7890 · @kedaikopi"
                onChange={(e) => setReceiptPhone(e.target.value)}
              />
            </label>
          </div>
          <div className="formGrid">
            <label className="field">
              <span>Pesan akhir struk lunas</span>
              <input
                value={receiptFooter}
                maxLength={300}
                placeholder="Terima kasih. Sampai jumpa kembali."
                onChange={(e) => setReceiptFooter(e.target.value)}
              />
            </label>
            {!starter && <label className="field">
              <span>Pesan akhir tagihan sementara (belum bayar)</span>
              <input
                value={receiptUnpaidFooter}
                maxLength={200}
                placeholder="Tagihan ini belum dibayar."
                onChange={(e) => setReceiptUnpaidFooter(e.target.value)}
              />
            </label>}
          </div>
          <div className="receiptToggleGrid">
            {(
              [
                [
                  'Logo kedai di kepala struk',
                  receiptShowLogo,
                  setReceiptShowLogo,
                ],
                [
                  'Alamat outlet & kontak kedai',
                  receiptShowAddress,
                  setReceiptShowAddress,
                ],
                [
                  'Nama petugas / kasir',
                  receiptShowCashier,
                  setReceiptShowCashier,
                ],
                [
                  'Nama pelanggan',
                  receiptShowCustomer,
                  setReceiptShowCustomer,
                ],
                [
                  'Jenis pesanan & nomor meja',
                  receiptShowOrderType,
                  setReceiptShowOrderType,
                ],
                [
                  'Varian tambahan & catatan menu',
                  receiptShowItemNotes,
                  setReceiptShowItemNotes,
                ],
                [
                  'Rincian pembayaran & kembalian',
                  receiptShowPaymentBreakdown,
                  setReceiptShowPaymentBreakdown,
                ],
              ] as const
            ).map(([label, checked, setter]) => (
              <label className="receiptCheckItem" key={label}>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => setter(e.target.checked)}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>

        <div
          className="receiptTemplatePanel"
          data-template-tab="production"
          hidden={templateTab !== 'production'}
        >
          <div className="receiptModeSyncBanner">
            <div>
              <strong>Mode pengelompokan tiket</strong>
              <p>
                {stations
                  ? 'Mode Pisah: minuman dan makanan dicetak pada tiket masing-masing.'
                  : 'Mode Gabungan: semua menu dalam pesanan dicetak pada satu tiket.'}
              </p>
            </div>
            <div
              className="segmented receiptModeSwitch"
              role="group"
              aria-label="Mode pengelompokan tiket"
            >
              <button
                type="button"
                className={!stations ? 'selected' : ''}
                aria-pressed={!stations}
                onClick={() => onStationsChange(false)}
              >
                Gabungan
              </button>
              <button
                type="button"
                className={stations ? 'selected' : ''}
                aria-pressed={stations}
                onClick={() => onStationsChange(true)}
              >
                Pisah Bar &amp; Dapur
              </button>
            </div>
          </div>
          {!stations ? (
            <div className="formGrid">
              <label className="field">
                <span>Judul tiket gabungan (Dapur / Barista)</span>
                <input
                  value={staffTicketTitle}
                  minLength={2}
                  maxLength={60}
                  required
                  onChange={(e) => setStaffTicketTitle(e.target.value)}
                />
              </label>
              <label className="field">
                <span>Catatan kaki tiket produksi (opsional)</span>
                <input
                  value={ticketFooter}
                  maxLength={160}
                  placeholder="Contoh: Periksa kembali pesanan sebelum disajikan"
                  onChange={(e) => setTicketFooter(e.target.value)}
                />
              </label>
            </div>
          ) : (
            <>
              <div className="formGrid">
                <label className="field">
                  <span>Judul tiket khusus dapur</span>
                  <input
                    value={kitchenTicketTitle}
                    minLength={2}
                    maxLength={60}
                    required
                    onChange={(e) => setKitchenTicketTitle(e.target.value)}
                  />
                </label>
                <label className="field">
                  <span>Judul tiket khusus bar</span>
                  <input
                    value={barTicketTitle}
                    minLength={2}
                    maxLength={60}
                    required
                    onChange={(e) => setBarTicketTitle(e.target.value)}
                  />
                </label>
              </div>
              <label className="field">
                <span>Catatan kaki tiket produksi (opsional)</span>
                <input
                  value={ticketFooter}
                  maxLength={160}
                  placeholder="Contoh: Periksa kembali pesanan sebelum disajikan"
                  onChange={(e) => setTicketFooter(e.target.value)}
                />
              </label>
            </>
          )}
          <div className="receiptToggleGrid">
            {(
              [
                [
                  'Tampilkan nama petugas pembuat pesanan',
                  ticketShowCashier,
                  setTicketShowCashier,
                ],
                [
                  'Tampilkan nama pelanggan',
                  ticketShowCustomer,
                  setTicketShowCustomer,
                ],
                [
                  'Tampilkan nomor meja & jumlah tamu',
                  ticketShowTableGuests,
                  setTicketShowTableGuests,
                ],
                [
                  'Tampilkan catatan pesanan utama',
                  ticketShowOrderNote,
                  setTicketShowOrderNote,
                ],
              ] as const
            ).map(([label, checked, setter]) => (
              <label className="receiptCheckItem" key={label}>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => setter(e.target.checked)}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>

        <div
          className="receiptTemplatePanel"
          data-template-tab="split"
          hidden={templateTab !== 'split'}
        >
          <label className="field">
            <span>Judul struk pembayaran sebagian / pisah tagihan</span>
            <input
              value={splitReceiptTitle}
              minLength={2}
              maxLength={60}
              required
              onChange={(e) => setSplitReceiptTitle(e.target.value)}
            />
          </label>
          <div className="receiptToggleGrid">
            <label className="receiptCheckItem">
              <input
                type="checkbox"
                checked={splitShowRemaining}
                onChange={(e) => setSplitShowRemaining(e.target.checked)}
              />
              <span>
                Tampilkan baris sisa tagihan setelah pembayaran ini
              </span>
            </label>
          </div>
        </div>
      </div>

      <aside className="receiptLivePreviewPane" aria-label="Pratinjau struk">
        <div className="receiptPreviewHeader">
          <div className="receiptPreviewTitleRow">
            <strong>Pratinjau cetakan</strong>
            {!starter && <span className="receiptPreviewModeBadge">
              {stations ? 'Pisah Bar & Dapur' : 'Tiket Gabungan'}
            </span>}
          </div>
          <div className="receiptPreviewPills">
            {previewPills.filter(([kind]) => !starter || kind === 'paid').map(([kind, label]) => (
              <button
                key={kind}
                type="button"
                className={previewKind === kind ? 'active' : ''}
                aria-pressed={previewKind === kind}
                onClick={() => selectPreview(kind)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="receiptPaperMock">
          {!isProductionPreview && receiptShowLogo && logoUrl && (
            <img
              src={logoUrl}
              alt="Logo pratinjau"
              width={52}
              height={52}
              className="receiptMockLogo"
            />
          )}
          <h4>{storeName || 'NAMA KEDAI'}</h4>
          {!isProductionPreview && receiptHeader && (
            <p className="receiptMockSub">{receiptHeader}</p>
          )}
          {!isProductionPreview &&
            receiptShowAddress &&
            (settings.address || receiptPhone) && (
              <p className="receiptMockSub">
                {settings.address}
                {settings.address && receiptPhone && <br />}
                {receiptPhone}
              </p>
            )}
          <hr />
          <h5>
            {previewKind === 'staff'
              ? staffTicketTitle || 'TIKET DAPUR / BARISTA'
              : previewKind === 'kitchen'
                ? kitchenTicketTitle || 'TIKET DAPUR'
                : previewKind === 'bar'
                  ? barTicketTitle || 'TIKET BAR'
                  : previewKind === 'unpaid'
                    ? receiptBillTitle || 'TAGIHAN SEMENTARA'
                    : receiptPaidTitle || 'STRUK PEMBAYARAN'}
          </h5>
          <p className="receiptMockMeta">
            ORD-2026-0142 · 14:30 WIB
            {(isProductionPreview ? ticketShowCashier : receiptShowCashier) && (
              <>
                <br />
                Petugas: Kasir Utama
              </>
            )}
            {(isProductionPreview
              ? ticketShowCustomer
              : receiptShowCustomer) && (
              <>
                <br />
                Pelanggan: Budi Santoso
              </>
            )}
            {(isProductionPreview
              ? ticketShowTableGuests
              : receiptShowOrderType) && (
              <>
                <br />
                Makan di sini · Meja 4{isProductionPreview ? ' (2 Tamu)' : ''}
              </>
            )}
          </p>
          <hr />
          <div className="receiptMockItems">
            {previewKind !== 'kitchen' && (
              <div className="receiptMockItem">
                <div>
                  <strong>2 × Kopi Susu Gula Aren</strong>
                  {(isProductionPreview || receiptShowItemNotes) && (
                    <small>Less Ice · Catatan: Gula pisah</small>
                  )}
                </div>
                {!isProductionPreview && <span>Rp 44.000</span>}
              </div>
            )}
            {previewKind !== 'bar' && (
              <div className="receiptMockItem">
                <div>
                  <strong>1 × Nasi Goreng Spesial</strong>
                  {(isProductionPreview || receiptShowItemNotes) && (
                    <small>Pedas Sedang</small>
                  )}
                </div>
                {!isProductionPreview && <span>Rp 35.000</span>}
              </div>
            )}
          </div>
          {(isProductionPreview
            ? ticketShowOrderNote
            : receiptShowItemNotes) && (
            <p className="receiptMockNote">
              <strong>Catatan:</strong> Sajikan bersamaan
            </p>
          )}
          {isProductionPreview ? (
            ticketFooter ? (
              <>
                <hr />
                <p className="receiptMockFooter">{ticketFooter}</p>
              </>
            ) : null
          ) : (
            <>
              <hr />
              {previewKind === 'split' ? (
                <div className="receiptMockTotals">
                  <p className="receiptMockSplitLabel">
                    <strong>{splitReceiptTitle || 'BUKTI PEMBAYARAN'}</strong>
                  </p>
                  <div>
                    <span>Total tagihan saat bayar</span>
                    <strong>Rp 86.900</strong>
                  </div>
                  <div className="receiptMockBold">
                    <span>PEMBAYARAN INI</span>
                    <strong>Rp 44.000</strong>
                  </div>
                  {splitShowRemaining && (
                    <div>
                      <span>Sisa saat pembayaran</span>
                      <strong>Rp 42.900</strong>
                    </div>
                  )}
                </div>
              ) : (
                <div className="receiptMockTotals">
                  <div>
                    <span>Subtotal</span>
                    <strong>Rp 79.000</strong>
                  </div>
                  <div>
                    <span>Pajak & layanan</span>
                    <strong>Rp 7.900</strong>
                  </div>
                  <div className="receiptMockBold">
                    <span>TOTAL</span>
                    <strong>Rp 86.900</strong>
                  </div>
                  {previewKind === 'paid' && receiptShowPaymentBreakdown && (
                    <>
                      <div>
                        <span>Tunai diterima</span>
                        <span>Rp 100.000</span>
                      </div>
                      <div>
                        <span>Kembalian</span>
                        <span>Rp 13.100</span>
                      </div>
                    </>
                  )}
                </div>
              )}
              <hr />
              <p className="receiptMockFooter">
                {previewKind === 'unpaid'
                  ? receiptUnpaidFooter || 'Tagihan ini belum dibayar.'
                  : receiptFooter || 'Terima kasih. Sampai jumpa kembali.'}
              </p>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}

/** Tautan QR pesanan mandiri. Pro: satu tautan per meja (`?meja=N`) agar nomor meja otomatis. */
function SelfOrderLinks({ outletId, tableCount }: { outletId: string; tableCount: number }) {
  const base = `${typeof window === 'undefined' ? '' : window.location.origin}/pesan/${outletId}`;
  return (
    <div className="grid gap-2 text-sm">
      <p className="muted">
        {tableCount ? 'QR umum (bawa pulang): ' : 'Tautan QR outlet: '}
        <a href={base} target="_blank" rel="noreferrer">{base}</a>
      </p>
      {tableCount > 0 && (
        <details>
          <summary className="min-h-11 cursor-pointer content-center font-semibold">Tautan QR per meja ({tableCount} meja)</summary>
          <p className="muted">Buat QR dari tiap tautan lalu tempel di meja yang sesuai. Nomor meja terisi otomatis saat pelanggan scan.</p>
          <ol className="mt-2 grid gap-1">
            {Array.from({ length: tableCount }, (_, index) => (
              <li key={index}>
                Meja {index + 1}:{' '}
                <a href={`${base}?meja=${index + 1}`} target="_blank" rel="noreferrer">{`${base}?meja=${index + 1}`}</a>
              </li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}

function ReceiptAndPrintSettingsTab({
  settings,
  starter,
  storeName,
  logoUrl,
  categories,
}: {
  settings: Row;
  starter: boolean;
  storeName: string;
  logoUrl: string;
  categories: Row[];
}) {
  const [stations, setStations] = useState(
    settings.productionPrintMode === 'stations',
  );
  const [barCategories, setBarCategories] = useState<string[]>(
    settings.barCategoryIds ?? [],
  );
  const [kitchenCategories, setKitchenCategories] = useState<string[]>(
    settings.kitchenCategoryIds ?? [],
  );
  function assignCategory(categoryId: string, target: string) {
    setBarCategories((ids) => [
      ...ids.filter((id) => id !== categoryId),
      ...(target === 'bar' ? [categoryId] : []),
    ]);
    setKitchenCategories((ids) => [
      ...ids.filter((id) => id !== categoryId),
      ...(target === 'kitchen' ? [categoryId] : []),
    ]);
  }
  return (
    <>
      <div className="settingsGroupCard">
        <ReceiptTemplateEditor
          settings={settings}
          starter={starter}
          storeName={storeName}
          logoUrl={logoUrl}
          stations={stations}
          onStationsChange={setStations}
        />
      </div>
      <div className="settingsGroupCard">
        {!starter && <div className="settingsGroupHeader">
          <h3>Printer &amp; distribusi tiket produksi</h3>
          <p>
            Atur cetak otomatis dan pembagian kategori menu ke printer bar atau
            dapur.
          </p>
        </div>}
        <PrintSettingsEditor
          settings={settings}
          starter={starter}
          categories={categories}
          stations={stations}
          onStationsChange={setStations}
          barCategories={barCategories}
          kitchenCategories={kitchenCategories}
          onAssignCategory={assignCategory}
        />
      </div>
    </>
  );
}

export function Settings() {
  const { confirm, notify } = useFeedback();
  const { data, error, reload } = useData('/settings');
  const devices = useData('/devices');
  const {
    me,
    refresh,
    changed,
    can,
    online = true,
    offlineQueue = { pending: 0, failed: 0, conflict: 0, total: 0 },
    syncOfflineQueue = async () => {},
  } = useApp();
  const pwaState = usePwaState();
  const updateDeferReason = usePwaUpdateDeferReason();
  const serverConnection = useSyncExternalStore(
    subscribeServer,
    serverSnapshot,
    initialServerSnapshot,
  );
  const [pwaActionStatus, setPwaActionStatus] = useState('');
  const theme = useOptionalTheme();
  const i18n = useOptionalI18n();
  const tx = (key: string, fallback: string) => (i18n ? i18n.t(key) : fallback);
  const resolvedTheme = theme?.resolvedTheme ?? 'light';
  const isPhone = useIsPhoneViewport();
  const catalog = useData(
    can('catalog.read') ? '/catalog?categoriesOnly=true' : '',
  );
  const [settingsTab, setSettingsTab] = useState<
    'identitas' | 'struk' | 'pembayaran' | 'pesanan' | 'fitur' | 'outlet'
  >('identitas');
  const cashReviews = useData(settingsTab === 'outlet' && me.user.role === 'owner' ? '/offline/cash-reviews' : '', 30_000);
  const [message, setMessage] = useState(''),
    [outletModal, setOutletModal] = useState(false),
    [terminalModal, setTerminalModal] = useState(false),
    [editingOutlet, setEditingOutlet] = useState<Row | null>(null),
    [scope, setScope] = useState(''),
    [savingFeature, setSavingFeature] = useState(''),
    [nameDraft, setNameDraft] = useState<string | null>(null),
    [logoDraft, setLogoDraft] = useState<string | null>(null),
    [logoUploadError, setLogoUploadError] = useState(''),
    [logoUploading, setLogoUploading] = useState(false),
    [logoStatusNote, setLogoStatusNote] = useState(''),
    [colorDraft, setColorDraft] = useState<string | null>(null),
    [qrisDraft, setQrisDraft] = useState<string | null>(null),
    [qrisUploadError, setQrisUploadError] = useState(''),
    [qrisUploading, setQrisUploading] = useState(false),
    [qrisStatusNote, setQrisStatusNote] = useState(''),
    [failedQrisUrl, setFailedQrisUrl] = useState(''),
    [loadedQrisUrl, setLoadedQrisUrl] = useState('');
  const logoFileInputRef = useRef<HTMLInputElement>(null);
  const qrisFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      applyBrandTheme(
        resolveShellBrandAccent(data?.settings?.accentColor),
        resolvedTheme,
      );
    };
  }, [data?.settings?.accentColor, resolvedTheme]);

  async function handleLogoFileChange(file: File) {
    setLogoUploadError('');
    setLogoUploading(true);
    try {
      const result = await compressImageFile(file, 'logo');
      setLogoDraft(result.dataUrl);
      setLogoStatusNote(
        `Logo baru siap disimpan (${formatFileSize(result.compressedBytes)} · ${result.width}×${result.height} px).`,
      );
    } catch (err) {
      setLogoUploadError(
        err instanceof Error ? err.message : 'Gagal memproses berkas logo.',
      );
    } finally {
      setLogoUploading(false);
    }
  }

  async function handleQrisFileChange(file: File) {
    setQrisUploadError('');
    setQrisUploading(true);
    try {
      const result = await compressImageFile(file, 'qris');
      setQrisDraft(result.dataUrl);
      setFailedQrisUrl('');
      setLoadedQrisUrl(result.dataUrl);
      setQrisStatusNote(
        `Gambar baru siap disimpan (${formatFileSize(result.compressedBytes)} · ${result.width}×${result.height} px). Klik "Simpan pengaturan kedai" untuk menerapkan.`,
      );
    } catch (err) {
      setQrisUploadError(
        err instanceof Error ? err.message : 'Gagal memproses gambar.',
      );
    } finally {
      setQrisUploading(false);
    }
  }
  async function done() {
    await refresh();
    if (!(await reload())) {
      throw new Error(
        'Perubahan disimpan, tetapi data terbaru belum dapat dimuat. Muat ulang pengaturan.',
      );
    }
    setNameDraft(null);
    setLogoDraft(null);
    setLogoStatusNote('');
    setColorDraft(null);
    setQrisDraft(null);
    setQrisStatusNote('');
    changed();
    notify('Pengaturan kedaimu berhasil disimpan.');
  }
  const settingsTabItems: readonly [
    'identitas' | 'struk' | 'pembayaran' | 'pesanan' | 'fitur' | 'outlet',
    string,
  ][] = [
    ['identitas', 'Profil & identitas'],
    ['struk', 'Template struk & printer'],
    ['pembayaran', 'Pembayaran, pajak & diskon'],
    ['pesanan', 'Pesanan, meja & stok'],
    ['fitur', 'Fitur operasional'],
    ['outlet', 'Outlet & perangkat'],
  ];
  return (
    <>
      {isPhone && (
        <MobileTopBarPortal active>
          <MobileTopAppBar
            variant="main"
            title={tx('shell.navSettings', 'Pengaturan')}
            trailing={
              data && settingsTab !== 'fitur' && settingsTab !== 'outlet' ? (
                <MobileTopAppBarPill
                  label="Simpan"
                  type="submit"
                  form="settings-main-form"
                />
              ) : null
            }
            secondaryContent={
              data ? (
                <SegmentedTabs
                  variant="outline"
                  ariaLabel="Kategori pengaturan kedai"
                  value={settingsTab}
                  onChange={setSettingsTab}
                  options={settingsTabItems.map(([value, label]) => ({ value, label }))}
                />
              ) : undefined
            }
          />
        </MobileTopBarPortal>
      )}
      <ErrorLine error={error || message} />
      {!data && !error && <p role="status">Memuat pengaturan kedai…</p>}
      {error && (
        <button onClick={() => void reload()}>Muat ulang pengaturan</button>
      )}
      {data && (
        <>
          <SegmentedTabs
            variant="outline"
            ariaLabel="Kategori pengaturan kedai"
            className="desktopTabletSettingsTabs"
            value={settingsTab}
            onChange={setSettingsTab}
            options={settingsTabItems.map(([value, label]) => ({ value, label }))}
          />

          {(me.outlets?.length ?? 0) > 1 && settingsTab !== 'fitur' && settingsTab !== 'outlet' && (
            <p className="muted settingsOutletScope" role="note">
              Pengaturan ini hanya berlaku untuk outlet{' '}
              <strong>
                {me.outlets.find((o: Row) => o.id === me.user.outletId)?.name ?? 'aktif'}
              </strong>
              . Pindah outlet untuk mengatur printer, struk, pajak, dan meja outlet lain.
            </p>
          )}
          <div
            className="settingsFormContainer"
            hidden={settingsTab === 'fitur' || settingsTab === 'outlet'}
            onInvalidCapture={(event) => {
              const target = event.target as HTMLElement | null;
              const pane = target?.closest<HTMLElement>('[data-settings-tab]');
              const nextTab = pane?.dataset.settingsTab as
                | 'identitas'
                | 'struk'
                | 'pembayaran'
                | 'pesanan'
                | undefined;
              if (nextTab && nextTab !== settingsTab) {
                setSettingsTab(nextTab);
              }
            }}
          >
            <Form
              id="settings-main-form"
              successMessage={null}
              label="Simpan pengaturan kedai"
              submit={async (d) => {
                setMessage('');
                if (logoUploading || qrisUploading) {
                  throw new Error(
                    'Gambar masih diproses. Tunggu hingga selesai sebelum menyimpan.',
                  );
                }
                const qrisImageUrl = String(d.qrisImageUrl ?? '').trim();
                if (
                  qrisImageUrl &&
                  !qrisImageUrl.startsWith('data:image/') &&
                  loadedQrisUrl !== qrisImageUrl
                )
                  throw new Error(
                    failedQrisUrl === qrisImageUrl
                      ? 'Gambar QRIS belum dapat dimuat. Periksa berkas sebelum menyimpan.'
                      : 'Tunggu hingga pratinjau gambar QRIS selesai dimuat.',
                  );
                await api('/settings', 'PUT', {
                  ...d,
                  accentColor: APPEARANCE_CUSTOMIZATION_ENABLED
                    ? d.accentColor
                    : data.settings.accentColor,
                  qrisImageUrl,
                  paymentAccounts: JSON.parse(
                    String(d.paymentAccounts || '[]'),
                  ),
                  taxPercent: Number(d.taxPercent),
                  servicePercent: Number(d.servicePercent),
                  receiptShowLogo: d.receiptShowLogo !== 'false',
                  receiptShowAddress: d.receiptShowAddress !== 'false',
                  receiptShowCashier: d.receiptShowCashier !== 'false',
                  receiptShowCustomer: d.receiptShowCustomer !== 'false',
                  receiptShowOrderType: d.receiptShowOrderType !== 'false',
                  receiptShowItemNotes: d.receiptShowItemNotes !== 'false',
                  receiptShowPaymentBreakdown:
                    d.receiptShowPaymentBreakdown !== 'false',
                  splitShowRemaining: d.splitShowRemaining !== 'false',
                  ticketShowCashier: d.ticketShowCashier !== 'false',
                  ticketShowCustomer: d.ticketShowCustomer !== 'false',
                  ticketShowTableGuests: d.ticketShowTableGuests !== 'false',
                  ticketShowOrderNote: d.ticketShowOrderNote !== 'false',
                  customerAutoPrint: d.customerAutoPrint === 'true',
                  staffAutoPrint: d.staffAutoPrint === 'true',
                  productionPrintMode: d.productionPrintMode,
                  barAutoPrint: d.barAutoPrint === 'true',
                  kitchenAutoPrint: d.kitchenAutoPrint === 'true',
                  barCategoryIds: JSON.parse(String(d.barCategoryIds || '[]')),
                  kitchenCategoryIds: JSON.parse(
                    String(d.kitchenCategoryIds || '[]'),
                  ),
                  allowNegativeStock: d.allowNegativeStock === 'true',
                  selfOrderEnabled: d.selfOrderEnabled !== 'false',
                  tableCount: Number(d.tableCount),
                  discountPresets: JSON.parse(
                    String(d.discountPresets || '[]'),
                  ),
                });
              }}
              onDone={done}
            >
              {/* TAB 1: PROFIL & IDENTITAS */}
              <div
                className="settingsTabPane settingsTwoColGrid"
                data-settings-tab="identitas"
                hidden={settingsTab !== 'identitas'}
              >
                <div className="settingsGroupCard">
                  <div className="settingsGroupHeader">
                    <h3>Profil kedai</h3>
                    <p>
                      Nama, alamat, dan tautan lokasi yang tampil di aplikasi
                      serta cetakan struk baru.
                    </p>
                  </div>
                  <Field
                    label="Nama kedai"
                    name="name"
                    value={data.settings.name}
                    onChange={setNameDraft}
                  />
                  <Field
                    label="Alamat"
                    name="address"
                    type="textarea"
                    value={data.settings.address}
                    required={false}
                    maxLength={500}
                  />
                  <Field
                    label="Tautan lokasi (Google Maps, opsional)"
                    name="mapsUrl"
                    type="url"
                    value={data.settings.mapsUrl}
                    required={false}
                    pattern="https://.*"
                  />
                  <div className="mt-4 flex flex-col gap-3 border-t border-[var(--color-border-subtle)] pt-4">
                    {THEME_MODE_ENABLED && (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <strong className="block text-sm font-semibold text-[var(--color-text-primary)]">
                            {tx('theme.label', 'Tampilan')}
                          </strong>
                          <small className="text-xs text-[var(--color-text-secondary)]">
                            {tx(
                              'shell.settingsThemeHint',
                              'Ikuti perangkat atau pilih terang/gelap. Langsung diterapkan.',
                            )}
                          </small>
                        </div>
                        <ThemeSwitcher />
                      </div>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <strong className="block text-sm font-semibold text-[var(--color-text-primary)]">
                          {tx('shell.settingsLocaleTitle', 'Bahasa antarmuka')}
                        </strong>
                        <small className="text-xs text-[var(--color-text-secondary)]">
                          {tx('shell.settingsLocaleHint', 'Disimpan di perangkat tanpa memengaruhi data transaksi.')}
                        </small>
                      </div>
                      <LocaleSwitcher />
                    </div>
                  </div>
                </div>
                {me.user.role === 'owner' && me.user.subscription?.package !== 'lifetime' && <UpgradePanel />}

                <div className="settingsGroupCard">
                  <div className="settingsGroupHeader">
                    <h3>{APPEARANCE_CUSTOMIZATION_ENABLED ? 'Logo & warna identitas' : 'Logo kedai'}</h3>
                    <p>
                      Tampil di halaman masuk, navigasi samping, dan kepala
                      struk.
                    </p>
                  </div>
                  <div
                    className="brandPreview"
                    style={
                      brandTheme(
                        resolveShellBrandAccent(
                          colorDraft ?? data.settings.accentColor,
                        ),
                        resolvedTheme,
                      ) as React.CSSProperties
                    }
                  >
                    <BrandLogo
                      src={logoDraft ?? data.settings.logoUrl}
                      name={nameDraft ?? data.settings.name}
                      color={colorDraft ?? data.settings.accentColor}
                    />
                    <span>
                      {nameDraft ?? data.settings.name}
                      <small>
                        Pratinjau identitas. Simpan untuk menerapkan.
                      </small>
                    </span>
                  </div>
                  <div className="field">
                    <span className="srOnly">Logo kedai</span>
                    <input
                      type="hidden"
                      name="logoUrl"
                      value={
                        logoDraft !== null
                          ? logoDraft
                          : data.settings.logoUrl || ''
                      }
                    />
                    <input
                      ref={logoFileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleLogoFileChange(file);
                        e.target.value = '';
                      }}
                    />
                    <div className="logoControlBox">
                      {(() => {
                        const currentLogo =
                          logoDraft !== null
                            ? logoDraft
                            : data.settings.logoUrl;
                        return (
                          <div className="logoControlInner" aria-live="polite">
                            <div className="qrisPreviewContent">
                              <strong>
                                {currentLogo === posmivoBrand.logoUrl
                                  ? 'Logo bawaan kedai'
                                  : currentLogo
                                    ? 'Logo kustom kedai'
                                    : 'Inisial nama kedai'}
                              </strong>
                              <p>
                                {logoStatusNote ||
                                  (logoDraft !== null
                                    ? 'Perubahan logo siap disimpan. Klik "Simpan pengaturan kedai" untuk menerapkan.'
                                    : 'Pilih berkas gambar PNG, JPG, atau WebP. Otomatis diringankan tanpa pecah.')}
                              </p>
                              <div className="qrisActionButtons">
                                <button
                                  type="button"
                                  className="button"
                                  disabled={logoUploading}
                                  onClick={() =>
                                    logoFileInputRef.current?.click()
                                  }
                                >
                                  {logoUploading
                                    ? 'Memproses…'
                                    : currentLogo
                                      ? 'Unggah logo baru'
                                      : 'Unggah berkas logo'}
                                </button>
                                {currentLogo !== posmivoBrand.logoUrl && (
                                  <button
                                    type="button"
                                    className="button"
                                    disabled={logoUploading}
                                    onClick={() => {
                                      setLogoDraft(posmivoBrand.logoUrl);
                                      setLogoStatusNote(
                                        'Logo bawaan dipilih.',
                                      );
                                      setLogoUploadError('');
                                    }}
                                  >
                                    Pakai logo bawaan
                                  </button>
                                )}
                                {Boolean(currentLogo) && (
                                  <button
                                    type="button"
                                    className="button"
                                    disabled={logoUploading}
                                    onClick={() => {
                                      setLogoDraft('');
                                      setLogoStatusNote(
                                        'Inisial nama kedai dipilih.',
                                      );
                                      setLogoUploadError('');
                                    }}
                                  >
                                    Pakai inisial
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                    {logoUploadError && (
                      <small className="fieldError" role="alert">
                        {logoUploadError}
                      </small>
                    )}
                  </div>
                  {APPEARANCE_CUSTOMIZATION_ENABLED && (
                    <>
                      <div className="field">
                        <span>Warna identitas cepat</span>
                        <div
                          className="accentSwatches"
                          role="group"
                          aria-label="Warna identitas cepat"
                        >
                          {accentSwatches.map(({ hex, name }) => {
                            const active =
                              (colorDraft ?? data.settings.accentColor ?? '')
                                .toLowerCase() === hex;
                            return (
                              <button
                                key={hex}
                                type="button"
                                className={`accentSwatch${active ? ' selected' : ''}`}
                                style={{ background: hex }}
                                aria-label={name}
                                aria-pressed={active}
                                onClick={() => {
                                  setColorDraft(hex);
                                  applyBrandTheme(hex);
                                  const input =
                                    document.querySelector<HTMLInputElement>(
                                      'input[name="accentColor"]',
                                    );
                                  if (input) {
                                    const setter = Object.getOwnPropertyDescriptor(
                                      window.HTMLInputElement.prototype,
                                      'value',
                                    )?.set;
                                    setter?.call(input, hex);
                                    input.dispatchEvent(
                                      new Event('input', { bubbles: true }),
                                    );
                                  }
                                }}
                              />
                            );
                          })}
                        </div>
                      </div>
                      <Field
                        label="Warna identitas"
                        name="accentColor"
                        type="color"
                        value={colorDraft ?? data.settings.accentColor}
                        onChange={(val) => {
                          setColorDraft(val);
                          applyBrandTheme(val);
                        }}
                      />
                      <p className="footnote">
                        Diterapkan pada tombol utama, pilihan aktif, sakelar, dan
                        bingkai logo. Warna yang terlalu terang disesuaikan pada
                        kontrol agar teks tetap terbaca.
                      </p>
                    </>
                  )}
                </div>
              </div>

              {/* TAB 2: TEMPLATE STRUK & PRINTER */}
              <div
                className="settingsTabPane settingsStackPane"
                data-settings-tab="struk"
                hidden={settingsTab !== 'struk'}
              >
                <p className="muted">
                  Simpan untuk memakai template pada transaksi baru. Logo mendukung
                  cetak sistem; cetak langsung Bluetooth/LAN Android memakai format teks.
                </p>
                <ReceiptAndPrintSettingsTab
                  key={JSON.stringify([
                    me.user.subscription?.package,
                    data.settings.receiptPaidTitle,
                    data.settings.receiptBillTitle,
                    data.settings.splitReceiptTitle,
                    data.settings.receiptHeader,
                    data.settings.receiptPhone,
                    data.settings.receiptFooter,
                    data.settings.receiptUnpaidFooter,
                    data.settings.receiptShowLogo,
                    data.settings.receiptShowAddress,
                    data.settings.receiptShowCashier,
                    data.settings.receiptShowCustomer,
                    data.settings.receiptShowOrderType,
                    data.settings.receiptShowItemNotes,
                    data.settings.receiptShowPaymentBreakdown,
                    data.settings.splitShowRemaining,
                    data.settings.staffTicketTitle,
                    data.settings.kitchenTicketTitle,
                    data.settings.barTicketTitle,
                    data.settings.ticketFooter,
                    data.settings.ticketShowCashier,
                    data.settings.ticketShowCustomer,
                    data.settings.ticketShowTableGuests,
                    data.settings.ticketShowOrderNote,
                    data.settings.customerAutoPrint,
                    data.settings.staffAutoPrint,
                    data.settings.productionPrintMode,
                    data.settings.barAutoPrint,
                    data.settings.kitchenAutoPrint,
                    data.settings.barCategoryIds,
                    data.settings.kitchenCategoryIds,
                  ])}
                  settings={data.settings}
                  starter={hasBasicSales(me.user.subscription?.package)}
                  storeName={nameDraft ?? data.settings.name}
                  logoUrl={logoDraft ?? data.settings.logoUrl}
                  categories={catalog.data?.categories ?? []}
                />
              </div>

              {/* TAB 3: PEMBAYARAN, PAJAK & DISKON */}
              <div
                className="settingsTabPane settingsTwoColGrid"
                data-settings-tab="pembayaran"
                hidden={settingsTab !== 'pembayaran'}
              >
                <div className="settingsGroupCard">
                  <div className="settingsGroupHeader">
                    <h3>Pajak, layanan & metode pembayaran</h3>
                    <p>
                      Persentase pajak, biaya layanan, QRIS utama, dan rekening
                      tambahan.
                    </p>
                  </div>
                  <div className="formGrid">
                    <Field
                      label="Pajak (%)"
                      name="taxPercent"
                      type="number"
                      min={0}
                      max={30}
                      value={data.settings.taxPercent}
                    />
                    <Field
                      label="Biaya layanan (%)"
                      name="servicePercent"
                      type="number"
                      min={0}
                      max={30}
                      value={data.settings.servicePercent}
                    />
                  </div>
                  <Field
                    label="Nama QRIS utama"
                    name="qrisLabel"
                    value={data.settings.qrisLabel}
                    minLength={2}
                    maxLength={60}
                  />
                  <div className="field">
                    <span>Gambar QRIS resmi</span>
                    <input
                      type="hidden"
                      name="qrisImageUrl"
                      value={
                        qrisDraft !== null
                          ? qrisDraft
                          : data.settings.qrisImageUrl || ''
                      }
                    />
                    <input
                      ref={qrisFileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleQrisFileChange(file);
                        e.target.value = '';
                      }}
                    />
                    <div className="qrisUploadContainer">
                      {(() => {
                        const url = qrisDraft ?? data.settings.qrisImageUrl;
                        if (!url) {
                          return (
                            <div className="qrisUploadEmpty">
                              <button
                                type="button"
                                className="button"
                                disabled={qrisUploading}
                                onClick={() =>
                                  qrisFileInputRef.current?.click()
                                }
                              >
                                <Upload
                                  size={18}
                                  strokeWidth={1.75}
                                  aria-hidden="true"
                                />
                                {qrisUploading
                                  ? 'Memproses QRIS…'
                                  : 'Unggah berkas QRIS'}
                              </button>
                              <p className="footnote">
                                Pilih berkas gambar QRIS merchant resmi (PNG,
                                JPG, atau WebP). Otomatis diringankan tanpa
                                pecah.
                              </p>
                            </div>
                          );
                        }
                        if (failedQrisUrl === url) {
                          return (
                            <div className="qrisSettingsPreview" role="alert">
                              <div className="qrisPreviewContent">
                                <strong>Gambar QRIS belum bisa dimuat</strong>
                                <p>
                                  Berkas gambar mungkin rusak atau belum
                                  didukung nih. Coba unggah lagi ya.
                                </p>
                                <div className="qrisActionButtons">
                                  <button
                                    type="button"
                                    className="button"
                                    onClick={() =>
                                      qrisFileInputRef.current?.click()
                                    }
                                  >
                                    Pilih berkas lain
                                  </button>
                                  <button
                                    type="button"
                                    className="button qrisDeleteBtn"
                                    onClick={() => {
                                      setQrisDraft('');
                                      setLoadedQrisUrl('');
                                      setFailedQrisUrl('');
                                    }}
                                  >
                                    Hapus
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        }
                        return (
                          <div
                            className="qrisSettingsPreview"
                            aria-live="polite"
                          >
                            <img
                              src={url}
                              alt="Pratinjau QRIS merchant"
                              width={96}
                              height={96}
                              referrerPolicy="no-referrer"
                              onError={() => setFailedQrisUrl(url)}
                              onLoad={() => setLoadedQrisUrl(url)}
                            />
                            <div className="qrisPreviewContent">
                              <strong>Pratinjau QRIS merchant</strong>
                              <p>
                                {qrisStatusNote ||
                                  (qrisDraft !== null
                                    ? 'Gambar baru siap disimpan. Klik "Simpan pengaturan kedai" untuk menerapkan.'
                                    : 'Gambar QRIS aktif tersimpan untuk transaksi kasir.')}
                              </p>
                              <div className="qrisActionButtons">
                                <button
                                  type="button"
                                  className="button"
                                  disabled={qrisUploading}
                                  onClick={() =>
                                    qrisFileInputRef.current?.click()
                                  }
                                >
                                  {qrisUploading
                                    ? 'Memproses…'
                                    : 'Ganti gambar'}
                                </button>
                                <button
                                  type="button"
                                  className="button qrisDeleteBtn"
                                  disabled={qrisUploading}
                                  onClick={() => {
                                    setQrisDraft('');
                                    setQrisStatusNote('');
                                    setLoadedQrisUrl('');
                                    setFailedQrisUrl('');
                                  }}
                                >
                                  Hapus QRIS
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                    {qrisUploadError && (
                      <small className="fieldError" role="alert">
                        {qrisUploadError}
                      </small>
                    )}
                  </div>
                  <PaymentAccountEditor
                    key={`payment-accounts-${JSON.stringify(data.settings.paymentAccounts ?? [])}`}
                    initial={data.settings.paymentAccounts ?? []}
                    primaryLabel={data.settings.qrisLabel}
                  />
                </div>

                <div className="settingsGroupCard">
                  <div className="settingsGroupHeader">
                    <h3>Preset diskon</h3>
                    <p>Diskon siap pakai yang bisa dipilih kasir.</p>
                  </div>
                  <DiscountPresetEditor
                    key={`discount-presets-${JSON.stringify(data.settings.discountPresets)}`}
                    value={data.settings.discountPresets}
                    categories={catalog.data?.categories ?? []}
                  />
                </div>
              </div>

              {/* TAB: PESANAN, MEJA & STOK */}
              <div
                className="settingsTabPane settingsTwoColGrid"
                data-settings-tab="pesanan"
                hidden={settingsTab !== 'pesanan'}
              >
                <div className="settingsGroupCard">
                  <div className="settingsGroupHeader">
                    <h3>Pesanan mandiri (QR)</h3>
                    <p>
                      Pelanggan scan QR, memilih menu, lalu kasir mendatangi
                      pelanggan untuk konfirmasi sebelum pesanan diproses.
                    </p>
                  </div>
                  <div className="formGrid">
                    <Field
                      label="Terima pesanan mandiri"
                      name="selfOrderEnabled"
                      value={String(data.settings.selfOrderEnabled ?? true)}
                      options={[
                        { value: 'true', label: 'Aktif' },
                        { value: 'false', label: 'Nonaktif' },
                      ]}
                    />
                  </div>
                  <SelfOrderLinks
                    outletId={me.user.outletId}
                    tableCount={hasBasicSales(me.user.subscription?.package) ? 0 : Number(data.settings.tableCount ?? 0)}
                  />
                </div>

                <div className="settingsGroupCard">
                  <div className="settingsGroupHeader">
                    <h3>Meja & stok</h3>
                    <p>Kapasitas meja makan di sini dan batas saldo stok.</p>
                  </div>
                  <div className="formGrid">
                    <Field
                      label="Jumlah meja"
                      name="tableCount"
                      type="number"
                      min={1}
                      max={maxTableCount}
                      step="1"
                      value={data.settings.tableCount}
                    />
                    <Field
                      label="Kebijakan stok saat penjualan"
                      name="allowNegativeStock"
                      value={String(data.settings.allowNegativeStock)}
                      options={[
                        {
                          value: 'false',
                          label: 'Tolak jika stok tidak cukup',
                        },
                        { value: 'true', label: 'Izinkan saldo stok negatif' },
                      ]}
                    />
                  </div>
                </div>
              </div>
            </Form>
          </div>

          {/* TAB 4: FITUR OPERASIONAL */}
          {settingsTab === 'fitur' && (
            <section className="settingsFeaturesSection settingsFullCard">
              <div className="settingsFeaturesTopBar">
                <div className="settingsGroupHeader">
                  <h2>Fitur operasional</h2>
                  <p className="muted">
                    Perubahan sakelar langsung tersimpan otomatis.
                  </p>
                </div>
                <label className="field settingsScopeSelect">
                  <span>Cakupan pengaturan</span>
                  <SelectControl
                    value={scope}
                    disabled={!!savingFeature}
                    onChange={(e) => setScope(e.target.value)}
                  >
                    <option value="">Pengaturan dasar semua outlet</option>
                    {me.outlets.map((o: Row) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                  </SelectControl>
                </label>
              </div>
              {(() => {
                const renderFeatureRow = (key: string) => {
                  const global = data.flags.find(
                    (f: Row) => f.key === key && !f.outlet_id,
                  );
                  const flag =
                    data.flags.find(
                      (f: Row) => f.key === key && f.outlet_id === scope,
                    ) ?? global;
                  const starterPlan = hasBasicSales(me.user.subscription?.package);
                  const planGated =
                    starterPlan && (key === 'inventory' || key === 'recipes');
                  const unavailable =
                    planGated ||
                    key === 'payments.qris_dynamic' ||
                    (key === 'offline_sales' &&
                      !data.capabilities?.offlineOperations);
                  const recipeBlocked =
                    !planGated &&
                    key === 'recipes' &&
                    ['catalog', 'inventory'].some((dependency) => {
                      const dependencyFlag =
                        data.flags.find(
                          (f: Row) =>
                            f.key === dependency && f.outlet_id === scope,
                        ) ??
                        data.flags.find(
                          (f: Row) => f.key === dependency && !f.outlet_id,
                        );
                      return !dependencyFlag?.enabled;
                    });
                  const qrisMissingImage =
                    key === 'payments.qris_static' &&
                    !data.settings.qrisImageUrl &&
                    !(data.settings.paymentAccounts ?? []).some(
                      (a: Row) => a.method === 'qris_static' && a.imageUrl,
                    );
                  const qrisLoadFailed =
                    key === 'payments.qris_static' &&
                    Boolean(data.settings.qrisImageUrl) &&
                    failedQrisUrl === data.settings.qrisImageUrl;
                  const qrisImageUnavailable = qrisMissingImage || qrisLoadFailed;
                  const qrisConfigurationBlocked =
                    qrisImageUnavailable && !flag?.enabled;
                  const enabled =
                    !!flag?.enabled && !recipeBlocked && !unavailable;
                  return (
                    <label className="toggleRow" key={key}>
                      <span>
                        {featureLabels[key]}
                        <small>
                          {planGated
                            ? 'Tersedia mulai dari Paket Pro.'
                            : unavailable
                              ? key === 'offline_sales'
                                ? 'Pembayaran offline belum diaktifkan di server.'
                                : 'Belum tersedia'
                              : qrisLoadFailed && flag?.enabled
                                ? 'Gambar QRIS belum dapat dimuat. Nonaktifkan fitur atau unggah ulang berkas.'
                                : qrisMissingImage && flag?.enabled
                                  ? 'Unggah gambar QRIS outlet di Pembayaran, pajak & diskon agar metode QRIS tampil di Kasir.'
                                  : qrisConfigurationBlocked
                                    ? 'Simpan gambar QRIS resmi untuk mengaktifkan fitur ini'
                                    : recipeBlocked
                                      ? 'Aktifkan katalog dan persediaan untuk memakai resep'
                                      : key === 'offline_sales'
                                        ? 'Tunai, QRIS statis, dan EDC dapat dicatat offline. Siapkan data tablet saat terhubung; di web, offline tersedia untuk pembayaran penuh pesanan bawa pulang baru.'
                                        : scope && flag === global
                                          ? 'Mengikuti pengaturan dasar kedai'
                                          : scope
                                            ? 'Pengaturan khusus outlet'
                                            : 'Pengaturan dasar semua outlet'}
                        </small>
                      </span>
                      <span className="toggleState">
                        <span aria-hidden="true">
                          {savingFeature === key
                            ? 'Menyimpan…'
                            : enabled
                              ? 'Aktif'
                              : 'Nonaktif'}
                        </span>
                        <Switch
                          label={featureLabels[key]}
                          disabled={
                            unavailable ||
                            recipeBlocked ||
                            qrisConfigurationBlocked ||
                            !!savingFeature
                          }
                          checked={enabled}
                          onChange={async (checked) => {
                            if (savingFeature) return;
                            setSavingFeature(key);
                            try {
                              setMessage('');
                              await api('/features', 'PUT', {
                                key,
                                enabled: checked,
                                outletId: scope || null,
                              });
                              await done();
                            } catch (e) {
                              setMessage((e as Error).message);
                            } finally {
                              setSavingFeature('');
                            }
                          }}
                        />
                      </span>
                    </label>
                  );
                };

                return (
                  <div className="featureGroupsGrid">
                    <div className="featureGroupBlock">
                      <div className="featureSectionTitle">
                        Penjualan &amp; kasir
                      </div>
                      {[
                        'payments.cash',
                        'payments.qris_static',
                        'payments.qris_dynamic',
                        'offline_sales',
                      ].map(renderFeatureRow)}
                    </div>
                    <div className="featureGroupBlock">
                      <div className="featureSectionTitle">
                        Katalog menu &amp; persediaan
                      </div>
                      {['catalog', 'inventory', 'recipes'].map(
                        renderFeatureRow,
                      )}
                    </div>
                    <div className="featureGroupBlock">
                      <div className="featureSectionTitle">
                        Operasional kedai &amp; laporan
                      </div>
                      {['shifts', 'receipts', 'reports'].map(renderFeatureRow)}
                    </div>
                  </div>
                );
              })()}
              {savingFeature && <p role="status">Menyimpan fitur…</p>}
              <div className="note">
                Pada QRIS statis, pelanggan memasukkan nominal sesuai total
                tagihan. Kasir perlu memeriksa dana masuk di aplikasi merchant
                sebelum mencatat pembayaran. QRIS dinamis dan transaksi tanpa
                internet belum tersedia.
              </div>
            </section>
          )}
        </>
      )}

      {/* TAB 5: OUTLET & PERANGKAT */}
      {settingsTab === 'outlet' && (
        <div className="settingsTwoColGrid">
          {me.user.role === 'owner' && <ErrorLine error={cashReviews.error} />}
          {me.user.role === 'owner' && Boolean(cashReviews.data?.reviews?.length) && (
            <section className="settingsGroupCard">
              <h2>Penerimaan tunai ganda</h2>
              <p>Cocokkan tagihan dan jumlah dengan kasir. Konfirmasi hanya setelah uang kedua dikembalikan kepada pelanggan.</p>
              {cashReviews.data!.reviews.map((r: Row) => (
                <div key={r.id} className="grid gap-2">
                  <strong>{r.orderNumber} · {rupiah(r.amount)}</strong>
                  <span>{r.cashier} · {date(r.createdAt)}</span>
                  <Button variant="secondary" disabled={!online} onClick={() => confirm({
                    title: `Uang ${rupiah(r.amount)} sudah dikembalikan?`,
                    description: `Konfirmasi ini dicatat atas nama kamu untuk tagihan ${r.orderNumber}. Pembayaran pertama tetap tercatat.`,
                    actionLabel: 'Ya, uang kedua sudah dikembalikan',
                    successMessage: 'Pengembalian tercatat. Kasir dapat mencoba sinkronisasi lagi.',
                    action: async () => {
                      await api(`/offline/cash-reviews/${r.id}/return`, 'POST', { returned: true, amount: r.amount });
                      await cashReviews.reload();
                    },
                  })}>Periksa pengembalian</Button>
                </div>
              ))}
            </section>
          )}
          <section className="settingsGroupCard">
            <div className="sectionTitle">
              <div>
                <h2>Daftar outlet</h2>
                <p className="muted">
                  Cabang kedai dan zona waktu operasional.
                </p>
              </div>
              {can('organization.manage') && !(me.outlets.length >= (me.user.subscription?.outletLimit ?? Infinity)) && (
                <Button
                  type="submit"
                  onClick={() => setOutletModal(true)}
                >
                  Tambah outlet
                </Button>
              )}
            </div>
            <Table
              rows={me.outlets}
              columns={[
                { label: 'Nama', render: (o) => o.name },
                { label: 'Kode', render: (o) => o.code },
                { label: 'Zona waktu', render: (o) => o.timezone },
                ...(can('organization.manage')
                  ? [
                      {
                        label: 'Tindakan',
                        render: (o: Row) => (
                          <button
                            type="button"
                            className="tableActionLink"
                            onClick={() => setEditingOutlet(o)}
                          >
                            Ubah nama
                          </button>
                        ),
                      },
                    ]
                  : []),
              ]}
            />
          </section>

          <section className="settingsGroupCard">
            <div className="sectionTitle">
              <div>
                <h2>Perangkat kasir</h2>
                <p className="muted">
                  Satu perangkat, satu ID. Tablet Android terdaftar otomatis. Browser baru dihubungkan sekali dari Kasir, lalu memakai ID yang sama.
                </p>
              </div>
              {me.user.role === 'owner' && online && me.outlets.length > 0 && (
                <Button type="button" onClick={() => setTerminalModal(true)}>
                  Aktifkan login PIN
                </Button>
              )}
            </div>
            <ErrorLine error={devices.error} />
            <Table
              rows={devices.data?.devices ?? []}
              empty="Belum ada perangkat aktif"
              columns={[
                { label: 'Nama', render: (d) => d.name },
                { label: 'Platform', render: (d) => d.platform },
                { label: 'Offline', render: (d) => d.offline_workspaces > 0 ? 'Terhubung' : 'Tidak terhubung' },
                { label: 'Terakhir aktif', render: (d) => date(d.last_seen_at) },
                {
                  label: 'Status',
                  render: (d) => (d.revoked_at ? 'Dinonaktifkan' : 'Aktif'),
                },
                {
                  label: 'Tindakan',
                  render: (d) =>
                    me.user.role === 'owner' ? (
                      <div className="rowActions">
                        {d.offline_workspaces > 0 && <button type="button" className="tableActionLink" onClick={() => confirm({
                          title: `Lepaskan offline ${d.name}?`,
                          description: 'Pastikan perangkat lama sudah berhenti dipakai dan semua transaksi sudah disinkronkan. Server tidak bisa memeriksa antrean lokal perangkat lain. Transaksi yang belum terkirim akan tertahan jika offline dilepas. Perangkat tidak dihapus. Jangan gunakan perangkat lama kembali sebelum memeriksa status Data perangkat.',
                          actionLabel: 'Sudah sinkron, lepaskan offline',
                          successMessage: 'Offline sudah dilepas. Hubungkan perangkat baru melalui Data perangkat.',
                          action: async () => {try {
                            if (window.__posmivoNative?.offline && window.__posmivoOfflineStatus?.ready) {
                              const current = await api('/devices','POST',{});
                              if (current.id === d.id) {
                                const status = await api('/offline/status');
                                if (!status.offlineDeviceControls) throw new Error('Perbarui ke APK 0.3.6 untuk melepas offline pada perangkat ini.');
                                await api('/offline/disconnect','POST',{});
                                return;
                              }
                            }
                            await api(`/devices/${d.id}/offline/release`,'POST',{confirmedSynced:true,offlineRevision:d.offline_revision});
                          } finally {await devices.reload();}},
                        })}>Lepaskan offline</button>}
                        <button type="button" className="tableActionLink danger" disabled={d.offline_workspaces > 0} title={d.offline_workspaces > 0 ? 'Lepaskan offline terlebih dahulu' : undefined} onClick={() => confirm({
                          title: `Hapus perangkat ${d.name}?`,
                          description: 'Pastikan semua transaksi perangkat ini sudah disinkronkan dan perangkat tidak dipakai lagi. Perangkat akan hilang dari daftar dan pendaftarannya dinonaktifkan. Riwayat transaksi tetap disimpan.',
                          actionLabel: 'Sudah sinkron, hapus perangkat', successMessage: 'Perangkat dihapus dari daftar.',
                          action: async () => {await api(`/devices/${d.id}/delete`,'POST',{confirmedSynced:true});await devices.reload();},
                        })}>Hapus perangkat</button>
                      </div>
                    ) :
                    !d.revoked_at ? (
                      <button
                        type="button"
                        className="tableActionLink danger"
                        onClick={() =>
                          confirm({
                            title: 'Nonaktifkan perangkat?',
                            description:
                              'Tablet ini tidak bisa lagi dipakai untuk mencatat transaksi ya.',
                            actionLabel: 'Nonaktifkan perangkat',
                            successMessage: 'Perangkat dinonaktifkan.',
                            action: async () => {
                              setMessage('');
                              await api(`/devices/${d.id}/revoke`, 'POST', {});
                              await devices.reload();
                            },
                          })
                        }
                      >
                        Nonaktifkan
                      </button>
                    ) : (
                      'Tidak tersedia'
                    ),
                },
              ]}
            />
          </section>
          {me.user.role === 'owner' && Boolean(devices.data?.removedDevices?.length) && (
            <section className="settingsGroupCard">
              <div className="sectionTitle">
                <div><h2>Perangkat yang dihapus</h2><p className="muted">Aktifkan kembali perangkat yang akan dipakai. Riwayat transaksi tetap tersimpan.</p></div>
              </div>
              <Table rows={devices.data?.removedDevices ?? []} columns={[
                { label: 'Nama', render: d => d.name },
                { label: 'Platform', render: d => d.platform },
                { label: 'Dihapus', render: d => date(d.revoked_at) },
                { label: 'Tindakan', render: d => <button type="button" className="tableActionLink" onClick={() => confirm({
                  title: `Aktifkan kembali ${d.name}?`,
                  description: 'Pendaftaran perangkat ini akan diaktifkan kembali. Ikatan offline lama tidak diaktifkan otomatis. Setelah membuka APK, periksa Data perangkat untuk menghubungkan offline.',
                  actionLabel: 'Aktifkan kembali',
                  successMessage: 'Perangkat aktif kembali. Buka ulang APK dan periksa Data perangkat untuk mode offline.',
                  action: async () => {await api(`/devices/${d.id}/restore`, 'POST', {confirmed:true});await devices.reload();},
                })}>Aktifkan kembali</button> },
              ]}/>
            </section>
          )}
          <section className="settingsGroupCard">
            <div className="sectionTitle">
              <div>
                <h2>Aplikasi &amp; mode offline</h2>
                <p className="muted">
                  Status pemasangan aplikasi, cadangan halaman offline, pembaruan, dan sinkronisasi perangkat ini.
                </p>
              </div>
            </div>
            <dl className="accountDetails">
              <div>
                <dt>Mode tampilan</dt>
                <dd>
                  {pwaState.capabilities.isNativeAndroidOffline
                    ? 'Aplikasi Android Posmivo'
                    : pwaState.capabilities.isStandalone
                      ? 'Terpasang sebagai aplikasi (Standalone)'
                      : 'Browser web'}
                </dd>
              </div>
              <div>
                <dt>Service Worker</dt>
                <dd>
                  {pwaState.capabilities.isNativeAndroidOffline
                    ? 'Dikelola mode offline APK'
                    : pwaState.swStatus === 'update-ready'
                      ? 'Pembaruan siap dipasang'
                      : pwaState.swStatus === 'updating'
                        ? 'Sedang memperbarui…'
                        : pwaState.swStatus === 'registered'
                          ? 'Aktif (halaman cadangan /offline siap)'
                          : pwaState.swStatus === 'disabled-dev'
                            ? 'Nonaktif di mode pengembangan'
                            : pwaState.swStatus === 'unsupported'
                              ? 'Tidak didukung di browser ini'
                              : pwaState.swStatus === 'error'
                                ? `Gagal aktif: ${pwaState.lastError || 'periksa dukungan browser'}`
                                : 'Menunggu pendaftaran'}
                </dd>
              </div>
              <div>
                <dt>Koneksi server</dt>
                <dd>
                  {!online
                    ? 'Perangkat offline'
                    : serverConnection.state === 'unavailable'
                      ? 'Server belum menjawab'
                      : serverConnection.state === 'checking'
                        ? 'Memeriksa…'
                        : 'Terhubung'}
                </dd>
              </div>
              <div>
                <dt>Antrean perangkat</dt>
                <dd>
                  {offlineQueue.total === 0
                    ? 'Semua tersinkronkan'
                    : `${offlineQueue.pending} menunggu · ${offlineQueue.conflict + offlineQueue.failed} perlu tinjauan`}
                </dd>
              </div>
            </dl>
            {pwaState.capabilities.isAppleMobileInstallEligible && (
              <p className="mt-3 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                Untuk memasang di iPhone/iPad: buka menu Bagikan Safari, lalu pilih Tambah ke Layar Utama.
              </p>
            )}
            {pwaActionStatus && (
              <p
                role="status"
                aria-live="polite"
                className="mt-2 text-xs text-[var(--color-text-secondary)]"
              >
                {pwaActionStatus}
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              {pwaState.canPromptInstall && (
                <Button
                  type="button"
                  onClick={async () => {
                    const outcome = await triggerPwaInstall();
                    setPwaActionStatus(
                      outcome === 'accepted'
                        ? 'Posmivo sedang dipasang ke perangkat.'
                        : outcome === 'dismissed'
                          ? 'Pemasangan dibatalkan. Kamu bisa memasangnya kapan saja di sini.'
                          : 'Dialog pemasangan tidak tersedia di browser ini.',
                    );
                  }}
                >
                  Pasang Posmivo
                </Button>
              )}
              {!pwaState.capabilities.isNativeAndroidOffline &&
                pwaState.capabilities.serviceWorkerSupported && (
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={pwaState.checkingUpdate}
                    onClick={async () => {
                      const found = await checkForPwaUpdate();
                      setPwaActionStatus(
                        found
                          ? 'Versi terbaru sudah diunduh dan siap dipasang.'
                          : 'Aplikasi sudah memakai versi terbaru yang tersedia.',
                      );
                    }}
                  >
                    {pwaState.checkingUpdate
                      ? 'Memeriksa pembaruan…'
                      : 'Periksa pembaruan'}
                  </Button>
                )}
              {pwaState.updateAvailable && (
                <Button
                  type="button"
                  disabled={Boolean(updateDeferReason)}
                  onClick={() => {
                    if (!applyPwaUpdate(updateDeferReason)) {
                      setPwaActionStatus(
                        updateDeferReason ||
                          'Selesaikan transaksi aktif terlebih dahulu.',
                      );
                    }
                  }}
                >
                  {updateDeferReason
                    ? 'Menunggu transaksi selesai'
                    : 'Muat ulang ke versi terbaru'}
                </Button>
              )}
              {offlineQueue.pending > 0 &&
                online &&
                serverConnection.state !== 'unavailable' && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => void syncOfflineQueue()}
                  >
                    Kirim antrean sekarang
                  </Button>
                )}
            </div>
          </section>
        </div>
      )}
      {terminalModal && (
        <Modal title="Aktifkan login PIN" onClose={() => setTerminalModal(false)}>
          <p className="muted">
            Buka pengaturan ini di tablet yang akan dipakai kasir. Pilih outlet
            untuk tablet ini, lalu keluar untuk masuk dengan PIN yang sudah diatur.
          </p>
          <Form
            label="Aktifkan tablet"
            successMessage="Login PIN aktif untuk tablet ini."
            submit={(d) => api('/auth/terminal', 'POST', d)}
            onDone={() => setTerminalModal(false)}
          >
            <Field label="Nama tablet" name="name" maxLength={160} />
            <Field
              label="Outlet"
              name="outletId"
              value={me.user.outletId}
              options={me.outlets.map((outlet: Row) => ({
                value: outlet.id,
                label: outlet.code ? `${outlet.name} (${outlet.code})` : outlet.name,
              }))}
            />
          </Form>
        </Modal>
      )}
      {editingOutlet && (
        <Modal title="Ubah nama outlet" onClose={() => setEditingOutlet(null)}>
          <Form
            label="Simpan nama outlet"
            submit={(d) => api(`/outlets/${editingOutlet.id}`, 'PUT', d)}
            onDone={async () => {
              await refresh();
              setEditingOutlet(null);
            }}
          >
            <Field
              label="Nama outlet"
              name="name"
              value={editingOutlet.name}
              maxLength={160}
            />
            <p className="footnote">
              Kode outlet dan riwayat transaksi tetap sama.
            </p>
          </Form>
        </Modal>
      )}
      {outletModal && (
        <Modal title="Outlet baru" onClose={() => setOutletModal(false)}>
          <Form
            successMessage={null}
            submit={(d) => api('/outlets', 'POST', d)}
            onDone={async () => {
              await done();
              setOutletModal(false);
            }}
          >
            <Field label="Nama outlet" name="name" maxLength={160} />
            <Field
              label="Kode outlet (huruf kapital atau angka, 2 sampai 20 karakter)"
              name="code"
              pattern="[A-Z0-9_\-]{2,20}"
              maxLength={20}
            />
            <Field
              label="Zona waktu"
              name="timezone"
              options={['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura'].map(
                (v) => ({ value: v, label: v }),
              )}
            />
          </Form>
        </Modal>
      )}
    </>
  );
}
export function Audit() {
  const { data, error } = useData('/audit', 30_000);
  const i18n = useOptionalI18n();
  const tx = (key: string, fallback: string) => (i18n ? i18n.t(key) : fallback);
  const isPhone = useIsPhoneViewport();
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [visibleCount, setVisibleCount] = useState(30);
  const [searchSheetOpen, setSearchSheetOpen] = useState(false);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [draftAction, setDraftAction] = useState('all');
  const [draftSortOrder, setDraftSortOrder] = useState<'newest' | 'oldest'>(
    'newest',
  );
  useEffect(() => {
    setVisibleCount(30);
  }, [search, actionFilter, sortOrder]);
  const events: Row[] = data?.events ?? [];
  const availableActions = Array.from(
    new Set(events.map((e) => String(e.action ?? '')).filter(Boolean)),
  ).sort((a, b) =>
    (auditLabels[a] ?? a).localeCompare(auditLabels[b] ?? b, 'id-ID'),
  );
  const q = search.trim().toLowerCase();
  const filteredEvents = events.filter((e) => {
    if (actionFilter !== 'all' && e.action !== actionFilter) return false;
    if (!q) return true;
    const text = [
      e.display_name ?? 'Sistem',
      e.action,
      auditLabels[e.action] ?? e.action,
      e.entity_type,
      entityLabels[e.entity_type] ?? e.entity_type,
      e.entity_id,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return text.includes(q);
  });
  const visibleEvents =
    sortOrder === 'newest' ? filteredEvents : [...filteredEvents].reverse();
  const paginatedEvents = visibleEvents.slice(0, visibleCount);
  const hasMoreEvents = visibleEvents.length > visibleCount;
  const isFiltered =
    actionFilter !== 'all' || Boolean(q) || sortOrder !== 'newest';
  const uniqueActorsCount = new Set(
    events.map((e) => String(e.display_name ?? 'Sistem')).filter(Boolean),
  ).size;
  return (
    <>
      <ErrorLine error={error} />
      {isPhone ? (
        <>
          <MobileTopBarPortal active>
            <MobileTopAppBar
              variant="main"
              title={tx('shell.navAudit', 'Jejak aktivitas')}
              trailing={
                <>
                  <MobileTopAppBarAction
                    icon={<Search size={18} strokeWidth={2.1} aria-hidden="true" />}
                    label="Cari jejak aktivitas"
                    active={Boolean(search.trim())}
                    onClick={() => setSearchSheetOpen(true)}
                  />
                  <MobileTopAppBarAction
                    icon={
                      <SlidersHorizontal
                        size={18}
                        strokeWidth={2.1}
                        aria-hidden="true"
                      />
                    }
                    label="Filter jenis & urutan aktivitas"
                    badgeCount={
                      (actionFilter !== 'all' ? 1 : 0) +
                      (sortOrder !== 'newest' ? 1 : 0)
                    }
                    active={actionFilter !== 'all' || sortOrder !== 'newest'}
                    onClick={() => {
                      setDraftAction(actionFilter);
                      setDraftSortOrder(sortOrder);
                      setFilterSheetOpen(true);
                    }}
                  />
                </>
              }
            />
          </MobileTopBarPortal>
          <div className="mobileCompactStrip" role="group" aria-label="Ringkasan jejak aktivitas">
            <div className="mobileStatChip isActive">
              <span>Total</span>
              <strong>{number(events.length)}</strong>
            </div>
            <div className="mobileStatChip">
              <span>Jenis</span>
              <strong>{number(availableActions.length)}</strong>
            </div>
            <div className="mobileStatChip isOk">
              <span>Petugas</span>
              <strong>{number(uniqueActorsCount)}</strong>
            </div>
          </div>
          <MobileActiveFilterStrip
            searchValue={search}
            onClearSearch={() => setSearch('')}
            summaries={[
              ...(actionFilter !== 'all'
                ? [
                    {
                      id: 'action',
                      label: auditLabels[actionFilter] ?? actionFilter,
                      onRemove: () => setActionFilter('all'),
                    },
                  ]
                : []),
              ...(sortOrder !== 'newest'
                ? [
                    {
                      id: 'sort',
                      label: 'Terlama lebih dulu',
                      onRemove: () => setSortOrder('newest'),
                    },
                  ]
                : []),
            ]}
            onResetAll={() => {
              setActionFilter('all');
              setSortOrder('newest');
              setSearch('');
            }}
          />
        </>
      ) : (
        <div className="catalogControlBar catalogSlimBar auditSlimBar">
          <div className="catalogLeftControls">
            <label className="catalogStatusFilter">
              <span className="srOnly">Filter jenis tindakan</span>
              <SelectControl
                aria-label="Filter jenis tindakan"
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
              >
                <option value="all">Semua tindakan</option>
                {availableActions.map((action) => (
                  <option key={action} value={action}>
                    {auditLabels[action] ?? action}
                  </option>
                ))}
              </SelectControl>
            </label>
            <span className="catalogCountPill" aria-live="polite">
              {number(visibleEvents.length)} aktivitas ·{' '}
              {number(uniqueActorsCount)} petugas
            </span>
          </div>
          <div className="catalogToolbarActions">
            <ExpandableSearch
              value={search}
              onChange={setSearch}
              label="Cari jejak aktivitas"
              placeholder="Cari petugas atau objek…"
            />
            {isFiltered && (
              <button
                type="button"
                className="toolbarResetBtn"
                onClick={() => {
                  setActionFilter('all');
                  setSortOrder('newest');
                  setSearch('');
                }}
              >
                Reset
              </button>
            )}
          </div>
        </div>
      )}
      {isPhone && data && visibleEvents.length > 0 ? (
        <div className="mobileConsumerCards" role="region" aria-label="Daftar jejak aktivitas">
          {paginatedEvents.map((e, idx) => (
            <article
              className="mobileConsumerCard"
              key={e.id || `${e.created_at}-${idx}`}
            >
              <div className="mobileCardTopRow">
                <div className="mobileCardMain">
                  <strong className="mobileCardTitle">
                    {auditLabels[e.action] ?? e.action}
                  </strong>
                  <span className="mobileCardSub">
                    {e.display_name ?? 'Sistem'} · {date(e.created_at)}
                  </span>
                </div>
              </div>
              <div className="mobileCardFooterRow">
                <div className="mobileCardBadges">
                  <span className="badge neutral">
                    {entityLabels[e.entity_type] ?? e.entity_type}
                  </span>
                  {e.entity_id && (
                    <span className="badge monospace">
                      #{String(e.entity_id).slice(0, 8)}
                    </span>
                  )}
                </div>
                <div className="mobileCardActionRow">
                  <details className="auditDetails">
                    <summary>Lihat catatan</summary>
                    <pre>
                      {JSON.stringify(
                        { id_objek: e.entity_id, ...(e.metadata ?? {}) },
                        null,
                        2,
                      )}
                    </pre>
                  </details>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <Table
          rows={paginatedEvents}
        loading={!data && !error}
        illustration={isFiltered ? 'search' : 'no-activity'}
        empty={
          isFiltered
            ? 'Aktivitas tidak ditemukan'
            : 'Belum ada aktivitas tim yang tercatat'
        }
        emptyDescription={
          isFiltered
            ? 'Coba kata kunci lain atau pilih filter Semua tindakan.'
            : undefined
        }
        columns={[
          {
            label: 'Waktu',
            render: (e) => date(e.created_at),
          },
          {
            label: 'Petugas',
            render: (e) => e.display_name ?? 'Sistem',
          },
          {
            label: 'Tindakan',
            render: (e) => auditLabels[e.action] ?? e.action,
          },
          {
            label: 'Objek',
            render: (e) => (
              <>
                <span>{entityLabels[e.entity_type] ?? e.entity_type}</span>
                {e.entity_id && (
                  <small
                    className="cellSub monospace"
                    title={String(e.entity_id)}
                  >
                    #{String(e.entity_id).slice(0, 8)}
                  </small>
                )}
              </>
            ),
          },
          {
            label: 'Detail',
            render: (e) => (
              <details className="auditDetails">
                <summary>Lihat catatan</summary>
                <pre>
                  {JSON.stringify(
                    { id_objek: e.entity_id, ...(e.metadata ?? {}) },
                    null,
                    2,
                  )}
                </pre>
              </details>
            ),
          },
        ]}
      />
      )}
      {hasMoreEvents && (
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            className="button max-w-full whitespace-normal text-center"
            onClick={() => setVisibleCount((count) => count + 30)}
          >
            Tampilkan 30 aktivitas lagi ({visibleEvents.length - visibleCount}{' '}
            tersisa)
          </button>
        </div>
      )}
      {isPhone && (
        <>
          <MobileSearchSheet
            open={searchSheetOpen}
            onClose={() => setSearchSheetOpen(false)}
            value={search}
            onChange={setSearch}
            storageKey="audit"
            label="Cari jejak aktivitas"
            placeholder="Ketik nama petugas, tindakan, atau detail…"
            suggestions={availableActions
              .slice(0, 6)
              .map((a) => auditLabels[a] ?? a)}
            loading={!data && !error}
            error={error}
            emptyText={
              search.trim() && visibleEvents.length === 0
                ? 'Aktivitas tidak ditemukan.'
                : undefined
            }
            resultSummary={
              search.trim()
                ? `${visibleEvents.length} aktivitas cocok dengan "${search.trim()}"`
                : undefined
            }
          >
            <div className="mobileSearchResultList">
              {visibleEvents.slice(0, 8).map((e, idx) => (
                <div key={e.id ?? idx} className="mobileSearchResultItem isStatic">
                  <div>
                    <strong>{auditLabels[e.action] ?? e.action}</strong>
                    <small>
                      {e.display_name || 'Sistem'} · {date(e.created_at)}
                    </small>
                  </div>
                </div>
              ))}
            </div>
          </MobileSearchSheet>
          <MobileBottomSheet
            open={filterSheetOpen}
            onClose={() => setFilterSheetOpen(false)}
            title="Filter & urutkan aktivitas"
            subtitle="Pilih jenis tindakan dan urutan kronologi"
            footer={
            <>
              <button
                type="button"
                className="mbsBtnSecondary"
                disabled={draftAction === 'all' && draftSortOrder === 'newest'}
                onClick={() => {
                  setDraftAction('all');
                  setDraftSortOrder('newest');
                }}
              >
                Reset
              </button>
              <button
                type="button"
                className="mbsBtnPrimary"
                onClick={() => {
                  setActionFilter(draftAction);
                  setSortOrder(draftSortOrder);
                  setFilterSheetOpen(false);
                }}
              >
                Terapkan
              </button>
            </>
          }
        >
          <MobileRadioFilterGroup
            title="Jenis tindakan"
            name="audit-action"
            value={draftAction}
            onChange={setDraftAction}
            options={[
              { value: 'all', label: `Semua tindakan (${events.length})` },
              ...availableActions.map((action) => ({
                value: action,
                label: auditLabels[action] ?? action,
              })),
            ]}
          />
          <MobileRadioFilterGroup
            title="Urutkan waktu"
            name="audit-sort"
            value={draftSortOrder}
            onChange={(next) =>
              setDraftSortOrder(next as 'newest' | 'oldest')
            }
            options={[
              { value: 'newest', label: 'Terbaru lebih dulu' },
              { value: 'oldest', label: 'Terlama lebih dulu' },
            ]}
          />
        </MobileBottomSheet>
        </>
      )}
    </>
  );
}
