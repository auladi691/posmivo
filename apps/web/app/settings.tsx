'use client';
import { SelectControl } from './select-control';
import { useRef, useState } from 'react';
import { api, date, number, Row, rupiah, today } from './lib';
import { badge, BrandLogo, Field, Modal, Switch, Table } from './components';
import { brandTheme } from './brand-theme';
import {
  halmitBrand,
  maxTableCount,
  printerStations,
  printTargetLabels,
  type PrintTarget,
} from '@pos/contracts';
import { permissionLabels, roleLabels } from './ui-copy';
import { ErrorLine, Form, Heading, useApp, useData } from './page';
import { SummaryCard } from './summary-card';
import { useFeedback } from './feedback';
import { PinEditor } from './pin-access';
import { PaymentAccountEditor } from './payment-account-editor';
import { paymentSourceLabel } from './payment-options';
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

const reportDate = (value: string) =>
  !Number.isFinite(Date.parse(value))
    ? 'Pilih tanggal'
    : new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(new Date(`${value}T00:00:00Z`));

export function Reports() {
  const [from, setFrom] = useState(today()),
    [to, setTo] = useState(today()),
    [method, setMethod] = useState(''),
    [view, setView] = useState<
      'summary' | 'products' | 'transactions' | 'inventory'
    >('summary');
  const [applied, setApplied] = useState({
    from: today(),
    to: today(),
    method: '',
  });
  const [filterError, setFilterError] = useState('');
  const chooseRecentDays = (days: number) => {
    const end = new Date(`${today()}T00:00:00Z`);
    const start = new Date(end);
    start.setUTCDate(start.getUTCDate() - days + 1);
    setFrom(start.toISOString().slice(0, 10));
    setTo(end.toISOString().slice(0, 10));
    setApplied({
      from: start.toISOString().slice(0, 10),
      to: end.toISOString().slice(0, 10),
      method,
    });
    setFilterError('');
  };
  const query = `from=${applied.from}&to=${applied.to}${applied.method ? `&method=${applied.method}` : ''}`;
  const { data, error } = useData(`/reports?${query}`);
  return (
    <>
      <Heading
        title="Laporan penjualan"
        description={`${reportDate(applied.from)} sampai ${reportDate(applied.to)} · Berdasarkan tanggal pesanan yang sudah lunas.`}
      >
        <a className="button" href={`/api/reports?${query}&format=csv`}>
          Unduh CSV
        </a>
        <a className="button" href={`/api/reports?${query}&format=xlsx`}>
          Unduh Excel
        </a>
        <button className="primary" onClick={() => window.print()}>
          Cetak / PDF
        </button>
      </Heading>
      <form
        className="reportControlPanel reportFilters"
        onSubmit={(event) => {
          event.preventDefault();
          const days = (Date.parse(to) - Date.parse(from)) / 86_400_000;
          if (!Number.isFinite(days) || days < 0 || days > 366) {
            setFilterError(
              'Pilih tanggal akhir setelah tanggal awal, dengan rentang maksimal 366 hari.',
            );
            return;
          }
          setApplied({ from, to, method });
          setFilterError('');
        }}
      >
        <div className="reportPresets" aria-label="Pilihan periode cepat">
          <button type="button" onClick={() => chooseRecentDays(1)}>
            Hari ini
          </button>
          <button type="button" onClick={() => chooseRecentDays(7)}>
            7 hari
          </button>
          <button type="button" onClick={() => chooseRecentDays(30)}>
            30 hari
          </button>
        </div>
        <div className="reportControlFields">
          <label>
            <span>Dari</span>
            <input
              aria-label="Dari tanggal"
              type="date"
              required
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </label>
          <label>
            <span>Sampai</span>
            <input
              aria-label="Sampai tanggal"
              type="date"
              required
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </label>
          <label>
            <span>Metode pada tagihan</span>
            <SelectControl
              aria-label="Filter metode pembayaran"
              value={method}
              onChange={(e) => setMethod(e.target.value)}
            >
              <option value="">Semua pembayaran</option>
              <option value="cash">Tunai</option>
              <option value="qris_static">QRIS</option>
              <option value="edc">EDC</option>
            </SelectControl>
          </label>
          <button type="submit" className="primary">
            Terapkan
          </button>
        </div>
      </form>
      <ErrorLine error={filterError || error} />
      {applied.method && (
        <p className="footnote">
          Nilai penjualan mencakup seluruh tagihan yang memakai metode ini.
          Sumber dana di bawah hanya menunjukkan porsi metode terpilih.
        </p>
      )}
      {data && (
        <>
          <div className="metrics">
            <SummaryCard
              title="Penjualan lunas"
              icon="revenue"
              value={rupiah(data.totals.revenue)}
              detail={`${data.totals.orders} pesanan · termasuk pajak & layanan`}
            />
            <SummaryCard
              title="Penjualan bersih"
              icon="net"
              value={rupiah(data.totals.net)}
              detail="Sesudah diskon, sebelum pajak & layanan"
            />
            <SummaryCard
              title="Laba kotor penjualan"
              icon="profit"
              value={rupiah(data.totals.grossProfit)}
              detail={`Setelah biaya bahan ${rupiah(data.totals.cogs)}, sebelum biaya operasional`}
            />
          </div>
          <div
            className="tabs reportViewTabs"
            role="tablist"
            aria-label="Bagian laporan"
          >
            {[
              ['summary', 'Ringkasan'],
              ['products', 'Menu terjual'],
              ['inventory', 'Bahan baku'],
              ['transactions', 'Transaksi'],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={view === key}
                className={view === key ? 'selected' : ''}
                onClick={() =>
                  setView(
                    key as
                      'summary' | 'products' | 'transactions' | 'inventory',
                  )
                }
              >
                {label}
              </button>
            ))}
          </div>
          {view === 'summary' && (
            <>
              <section
                className="reportReconciliation"
                aria-label="Rincian nilai"
              >
                <div>
                  <span>Penjualan kotor</span>
                  <strong>{rupiah(data.totals.gross)}</strong>
                </div>
                <div>
                  <span>Diskon</span>
                  <strong>− {rupiah(data.totals.discount)}</strong>
                </div>
                <div>
                  <span>Pajak & layanan</span>
                  <strong>
                    {rupiah(data.totals.tax + data.totals.service)}
                  </strong>
                </div>
                <div>
                  <span>Dibatalkan / refund</span>
                  <strong>{rupiah(data.totals.reversed)}</strong>
                </div>
              </section>
              <div className="reportGrid">
                <section className="reportSection paymentBreakdown">
                  <div className="sectionTitle">
                    <div>
                      <h2>Sumber pembayaran</h2>
                      <p className="muted">
                        Uang yang diterima dari tagihan lunas, dipisahkan
                        menurut tunai, akun QRIS, dan EDC.
                      </p>
                    </div>
                  </div>
                  <Table
                    rows={data.payments}
                    empty="Belum ada pembayaran"
                    columns={[
                      { label: 'Sumber dana', render: paymentSource },
                      { label: 'Pembayaran', render: (r) => r.count },
                      { label: 'Diterima', render: (r) => rupiah(r.total) },
                      {
                        label: 'Refund',
                        render: (r) => rupiah(r.refundedTotal),
                      },
                    ]}
                  />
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
                    Menu dari tagihan lunas. Buka rincian bahan untuk melihat
                    jumlah sesuai resep yang dipakai pesanan.
                  </p>
                </div>
              </div>
              <Table
                rows={data.products}
                empty="Belum ada menu terjual"
                columns={[
                  { label: 'Menu', render: (r) => r.name },
                  { label: 'Jumlah', render: (r) => Number(r.quantity) },
                  {
                    label: 'Penjualan sebelum diskon',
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
          {view === 'inventory' && (
            <div className="reportMaterialSections">
              {data.materialAccess && (
                <section className="reportSection">
                  <h2>Bahan terpakai untuk penjualan</h2>
                  <p className="muted">
                    Jumlah yang benar-benar mengurangi stok untuk tagihan lunas
                    dalam periode ini. Tagihan yang belum lunas belum mengurangi
                    stok.
                  </p>
                  <Table
                    rows={data.usage ?? []}
                    empty="Belum ada pemakaian bahan dari tagihan lunas"
                    columns={[
                      { label: 'Bahan', render: (r) => r.name },
                      {
                        label: 'Jumlah terpakai',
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
                      Bahan yang dicatat rusak, kedaluwarsa, atau terbuang
                      selama periode ini.
                    </p>
                  </div>
                </div>
                <Table
                  rows={data.waste}
                  empty="Tidak ada bahan terbuang yang tercatat pada periode ini"
                  columns={[
                    { label: 'Bahan', render: (r) => r.name },
                    {
                      label: 'Jumlah',
                      render: (r) => `${number(r.quantity)} ${r.base_unit}`,
                    },
                    {
                      label: 'Estimasi biaya saat ini',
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
                    Sumber dana ditampilkan sesuai akun pembayaran yang dipilih.
                  </p>
                </div>
              </div>
              <Table
                rows={data.rows}
                columns={[
                  { label: 'Nomor', render: (r) => r.order_number },
                  { label: 'Waktu', render: (r) => date(r.created_at) },
                  {
                    label: 'Atas nama',
                    render: (r) => r.customer_name || 'Tanpa nama',
                  },
                  { label: 'Kasir', render: (r) => r.display_name },
                  { label: 'Status', render: (r) => badge(r.status) },
                  {
                    label: 'Sumber dana',
                    render: (r) => r.payment_sources || 'Belum tercatat',
                  },
                  { label: 'Total', render: (r) => rupiah(r.grand_total) },
                ]}
              />
            </section>
          )}
          <p className="footnote">
            Biaya bahan memakai biaya satuan saat transaksi dan belum termasuk
            gaji atau biaya operasional lain. Zona waktu: {data.timezone}.
          </p>
        </>
      )}
    </>
  );
}
export function Team() {
  const { confirm } = useFeedback();
  const { data, error } = useData('/team');
  const { me, changed, can } = useApp();
  const [modal, setModal] = useState(''),
    [selected, setSelected] = useState<Row | null>(null);
  const done = () => {
    setModal('');
    setSelected(null);
    changed();
  };
  return (
    <>
      <Heading
        title="Tim & akses"
        description="Kelola akun tim dan tentukan apa yang boleh diakses setiap peran."
      >
        <button className="primary" onClick={() => setModal('create')}>
          Tambah anggota
        </button>
      </Heading>
      <ErrorLine error={error} />
      <Table
        rows={data?.users ?? []}
        loading={!data && !error}
        empty="Belum ada anggota tim yang tercatat"
        columns={[
          {
            label: 'Nama',
            render: (u) => (
              <>
                <strong>{u.display_name}</strong>
                <small className="cellSub">{u.email}</small>
              </>
            ),
          },
          { label: 'Peran', render: (u) => roleLabels[u.role] ?? u.role },
          {
            label: 'PIN',
            render: (u) => (
              <div className="rowActions">
                <span>{u.has_pin ? 'Siap digunakan' : 'Belum diatur'}</span>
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
              </div>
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
            label: 'Tindakan',
            render: (u) =>
              u.user_id !== me.user.sub ? (
                <div className="rowActions">
                  <button
                    onClick={() => {
                      setSelected(u);
                      setModal('edit');
                    }}
                  >
                    Ubah akses
                  </button>
                  {me.user.role === 'owner' && (
                    <button
                      className="danger"
                      onClick={() =>
                        confirm({
                          title: `Hapus akses ${u.display_name}?`,
                          description:
                            'Pengguna ini tidak dapat masuk lagi. Riwayat transaksi tetap disimpan.',
                          actionLabel: 'Hapus akses',
                          successMessage: 'Akses anggota tim dihapus.',
                          action: async () => {
                            await api(`/team/${u.id}`, 'DELETE');
                            changed();
                          },
                        })
                      }
                    >
                      Hapus
                    </button>
                  )}
                </div>
              ) : (
                'Akun Anda'
              ),
          },
        ]}
      />
      <h2 className="spaced">Izin per peran</h2>
      <Table
        rows={data?.roles ?? []}
        loading={!data && !error}
        columns={[
          { label: 'Peran', render: (r) => roleLabels[r.key] ?? r.name },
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
            label: 'Tindakan',
            render: (r) =>
              can('roles.manage') && r.key !== 'owner' ? (
                <button
                  onClick={() => {
                    setSelected(r);
                    setModal('role');
                  }}
                >
                  Atur izin
                </button>
              ) : (
                'Tidak tersedia'
              ),
          },
        ]}
      />
      {(modal === 'create' || modal === 'edit') && (
        <Modal
          title={
            modal === 'create'
              ? 'Anggota baru'
              : `Akses ${selected?.display_name}`
          }
          onClose={() => setModal('')}
        >
          <Form
            onDone={done}
            submit={(d) =>
              modal === 'create'
                ? api('/team', 'POST', { ...d, outletId: d.outletId || null })
                : api(`/team/${selected!.id}`, 'PUT', {
                    role: d.role,
                    active: d.active === 'true',
                  })
            }
          >
            {modal === 'create' && (
              <>
                <Field name="displayName" label="Nama" />
                <Field name="email" label="Email" type="email" />
                <Field
                  name="password"
                  label="Kata sandi awal (minimal 8 karakter)"
                  type="password"
                />
                <Field
                  name="outletId"
                  label="Akses outlet"
                  required={false}
                  options={[
                    { value: '', label: 'Semua outlet' },
                    ...me.outlets.map((o: Row) => ({
                      value: o.id,
                      label: o.name,
                    })),
                  ]}
                />
              </>
            )}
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
  offline_sales: 'Transaksi tanpa internet (belum tersedia)',
};

function PrintSettingsEditor({
  settings,
  categories,
}: {
  settings: Row;
  categories: Row[];
}) {
  const [stations, setStations] = useState(
    settings.productionPrintMode === 'stations',
  );
  const [customerAutoPrint, setCustomerAutoPrint] = useState(
    Boolean(settings.customerAutoPrint),
  );
  const [barAutoPrint, setBarAutoPrint] = useState(
    Boolean(settings.barAutoPrint),
  );
  const [kitchenAutoPrint, setKitchenAutoPrint] = useState(
    Boolean(settings.kitchenAutoPrint),
  );
  const [barCategories, setBarCategories] = useState<string[]>(
    settings.barCategoryIds ?? [],
  );
  const [kitchenCategories, setKitchenCategories] = useState<string[]>(
    settings.kitchenCategoryIds ?? [],
  );
  function assign(categoryId: string, target: string) {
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
    <fieldset className="printSettingsFields">
      <legend>Cetak tiga tujuan</legend>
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
        name="staffTicketTitle"
        value={settings.staffTicketTitle}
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
      <label className="toggleRow">
        <span>
          Pisahkan tiket bar dan dapur
          <small>
            Aktifkan setelah tablet memakai APK dengan tiga profil printer.
            Pengaturan dua printer lama tetap dipakai selama opsi ini nonaktif.
          </small>
        </span>
        <Switch
          label="Pisahkan tiket bar dan dapur"
          checked={stations}
          onChange={setStations}
        />
      </label>
      {(
        [
          [
            'Struk pelanggan',
            'Bluetooth kasir · struk setiap pembayaran, termasuk split bill.',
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
      ).map(([label, detail, checked, change], index) => (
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
      {stations && (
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
                <label className="printerCategoryRow" key={category.id}>
                  <span>{category.name}</span>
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
                      assign(category.id, event.target.value)
                    }
                  >
                    <option value="">Tidak dicetak</option>
                    <option value="bar">Bar</option>
                    <option value="kitchen">Dapur</option>
                  </SelectControl>
                </label>
              ))}
            </div>
          ) : (
            <p role="status">
              Daftar kategori belum tersedia. Muat ulang halaman atau tambahkan
              kategori di Menu & resep.
            </p>
          )}
        </>
      )}
      <p className="footnote">
        Item baru masuk ke antrean bar/dapur sesuai kategori. Printer yang belum
        menerima data dicoba ulang; hasil yang belum pasti perlu diperiksa.
        Tujuan lain tetap diproses.
      </p>
      <PrinterAgentStatus stations={stations} />
    </fieldset>
  );
}

function PrinterAgentStatus({ stations }: { stations: boolean }) {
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
              ? `${agent.device_name} · terakhir aktif ${date(agent.last_seen_at)}`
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
        {(stations ? printerStations : (['customer', 'staff'] as const))
          .map((target) => [target, printTargetLabels[target]] as const)
          .map(([target, label]) => {
            const printer = (summary[target] ?? {}) as Row;
            return (
              <article key={target} className="printerDestination">
                <span>
                  <strong>{label}</strong>
                  <small>
                    {printer.configured
                      ? `${printer.name} · ${String(printer.connection).toUpperCase()} · ${printer.paperWidth ?? '-'} mm`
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
                  <label>
                    <span>Berlaku mulai (opsional)</span>
                    <input
                      type="date"
                      value={preset.startDate ?? ''}
                      onChange={(event) =>
                        update(preset.id, {
                          startDate: event.target.value || undefined,
                        })
                      }
                    />
                  </label>
                  <label>
                    <span>Berlaku sampai (opsional)</span>
                    <input
                      type="date"
                      value={preset.endDate ?? ''}
                      onChange={(event) =>
                        update(preset.id, {
                          endDate: event.target.value || undefined,
                        })
                      }
                    />
                  </label>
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

export function Settings() {
  const { confirm, notify } = useFeedback();
  const { data, error, reload } = useData('/settings');
  const devices = useData('/devices');
  const { me, refresh, can } = useApp();
  const catalog = useData(can('catalog.read') ? '/catalog' : '');
  const [message, setMessage] = useState(''),
    [settingsTab, setSettingsTab] = useState<
      'all' | 'identity' | 'printer' | 'payments' | 'tables' | 'features'
    >('all'),
    [outletModal, setOutletModal] = useState(false),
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
    notify('Pengaturan tersimpan.');
  }
  return (
    <>
      <Heading
        title="Pengaturan kedai"
        description="Atur identitas kedai, pembayaran, dan fitur yang digunakan tim."
      />
      <ErrorLine error={error || message} />
      {data && (
        <div className="tabs settingsTabs">
          {[
            ['all', 'Semua'],
            ['identity', 'Identitas kedai'],
            ['printer', 'Struk & Printer'],
            ['payments', 'Pembayaran & Pajak'],
            ['tables', 'Meja & Diskon'],
            ['features', 'Fitur operasional'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={settingsTab === key ? 'selected' : ''}
              onClick={() => setSettingsTab(key as any)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {!data && !error && <p role="status">Memuat pengaturan kedai…</p>}
      {error && (
        <button onClick={() => void reload()}>Muat ulang pengaturan</button>
      )}
      {data && (
        <>
          <div className="settingsGrid">
            <section
              style={{
                display: settingsTab === 'features' ? 'none' : undefined,
              }}
            >
              <div
                style={{
                  display:
                    settingsTab === 'all' || settingsTab === 'identity'
                      ? undefined
                      : 'none',
                }}
              >
                <h2>Identitas & struk</h2>
                <p className="muted">
                  Nama, logo, dan warna tampil di login, menu samping, dan struk
                  transaksi baru. Struk lama tidak berubah.
                </p>
                <div
                  className="brandPreview"
                  style={
                    brandTheme(
                      colorDraft ?? data.settings.accentColor,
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
                      Pratinjau. Simpan pengaturan untuk menerapkan perubahan.
                    </small>
                  </span>
                  <span className="brandActionPreview">Warna tombol</span>
                </div>
              </div>
              <Form
                successMessage={null}
                label="Simpan pengaturan kedai"
                submit={async (d) => {
                  setMessage('');
                  const qrisImageUrl = String(d.qrisImageUrl ?? '').trim();
                  if (
                    qrisImageUrl &&
                    !qrisImageUrl.startsWith('data:image/') &&
                    loadedQrisUrl !== qrisImageUrl
                  )
                    throw new Error(
                      failedQrisUrl === qrisImageUrl
                        ? 'Gambar QRIS tidak dapat dimuat. Periksa berkas sebelum menyimpan.'
                        : 'Tunggu sampai pratinjau gambar QRIS selesai dimuat.',
                    );
                  await api('/settings', 'PUT', {
                    ...d,
                    qrisImageUrl,
                    paymentAccounts: JSON.parse(
                      String(d.paymentAccounts || '[]'),
                    ),
                    taxPercent: Number(d.taxPercent),
                    servicePercent: Number(d.servicePercent),
                    customerAutoPrint: d.customerAutoPrint === 'true',
                    staffAutoPrint: d.staffAutoPrint === 'true',
                    productionPrintMode: d.productionPrintMode,
                    barAutoPrint: d.barAutoPrint === 'true',
                    kitchenAutoPrint: d.kitchenAutoPrint === 'true',
                    barCategoryIds: JSON.parse(
                      String(d.barCategoryIds || '[]'),
                    ),
                    kitchenCategoryIds: JSON.parse(
                      String(d.kitchenCategoryIds || '[]'),
                    ),
                    allowNegativeStock: d.allowNegativeStock === 'true',
                    tableCount: Number(d.tableCount),
                    discountPresets: JSON.parse(
                      String(d.discountPresets || '[]'),
                    ),
                  });
                }}
                onDone={done}
              >
                <div
                  className="settingsGroupCard"
                  style={{
                    display:
                      ['all', 'identity'].includes(settingsTab)
                        ? undefined
                        : 'none',
                  }}
                >
                  <div className="settingsGroupHeader">
                    <h3>Identitas Kedai & Tampilan</h3>
                    <p>Nama, alamat, logo, dan warna identitas kedai Anda.</p>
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
                <div className="field">
                  <span>Logo kedai</span>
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
                  <div className="qrisUploadContainer">
                    {(() => {
                      const currentLogo =
                        logoDraft !== null ? logoDraft : data.settings.logoUrl;
                      return (
                        <div className="qrisSettingsPreview" aria-live="polite">
                          <BrandLogo
                            src={currentLogo}
                            name={nameDraft ?? data.settings.name}
                            color={colorDraft ?? data.settings.accentColor}
                          />
                          <div className="qrisPreviewContent">
                            <strong>
                              {currentLogo === halmitBrand.logoUrl
                                ? 'Logo bawaan Halmit'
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
                              {currentLogo !== halmitBrand.logoUrl && (
                                <button
                                  type="button"
                                  className="button"
                                  disabled={logoUploading}
                                  onClick={() => {
                                    setLogoDraft(halmitBrand.logoUrl);
                                    setLogoStatusNote(
                                      'Logo bawaan Halmit dipilih.',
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
                                  className="button qrisDeleteBtn"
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
                <Field
                  label="Tautan lokasi (Google Maps, opsional)"
                  name="mapsUrl"
                  type="url"
                  value={data.settings.mapsUrl}
                  required={false}
                  pattern="https://.*"
                />
                <Field
                  label="Warna identitas"
                  name="accentColor"
                  type="color"
                  value={data.settings.accentColor}
                  onChange={setColorDraft}
                />
                <p className="footnote">
                  Diterapkan pada tombol utama, pilihan aktif, sakelar, dan
                  bingkai logo. Warna yang terlalu terang disesuaikan pada
                  kontrol agar teks tetap terbaca.
                </p>
              </div>

              <div
                className="settingsGroupCard"
                style={{
                  display:
                    ['all', 'printer'].includes(settingsTab)
                      ? undefined
                      : 'none',
                }}
              >
                <div className="settingsGroupHeader">
                  <h3>Struk & Pengaturan Printer</h3>
                  <p>Format pesan penutup dan konfigurasi rute printer kasir serta dapur.</p>
                </div>
                <Field
                  label="Pesan akhir struk"
                  name="receiptFooter"
                  value={data.settings.receiptFooter}
                  required={false}
                  maxLength={300}
                />
                <PrintSettingsEditor
                  key={JSON.stringify([
                    data.settings.customerAutoPrint,
                    data.settings.staffAutoPrint,
                    data.settings.productionPrintMode,
                    data.settings.barAutoPrint,
                    data.settings.kitchenAutoPrint,
                    data.settings.barCategoryIds,
                    data.settings.kitchenCategoryIds,
                  ])}
                  settings={data.settings}
                  categories={catalog.data?.categories ?? []}
                />
              </div>

              <div
                className="settingsGroupCard"
                style={{
                  display:
                    ['all', 'payments'].includes(settingsTab)
                      ? undefined
                      : 'none',
                }}
              >
                <div className="settingsGroupHeader">
                  <h3>Pembayaran, Pajak & Rekening</h3>
                  <p>Persentase pajak, biaya layanan, dan rekening penerimaan pembayaran.</p>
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
                <p className="footnote">
                  Nama ini tampil saat kasir memilih tujuan QRIS dan tersimpan
                  pada riwayat pembayaran.
                </p>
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
                              onClick={() => qrisFileInputRef.current?.click()}
                            >
                              <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                width="18"
                                height="18"
                                aria-hidden="true"
                              >
                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                <polyline points="17 8 12 3 7 8" />
                                <line x1="12" y1="3" x2="12" y2="15" />
                              </svg>
                              {qrisUploading
                                ? 'Memproses QRIS…'
                                : 'Unggah berkas QRIS'}
                            </button>
                            <p className="footnote">
                              Pilih berkas gambar QRIS merchant resmi (PNG, JPG,
                              atau WebP). Otomatis diringankan tanpa pecah.
                            </p>
                          </div>
                        );
                      }
                      if (failedQrisUrl === url) {
                        return (
                          <div className="qrisSettingsPreview" role="alert">
                            <div className="qrisPreviewContent">
                              <strong>Gambar QRIS tidak dapat dimuat</strong>
                              <p>
                                Berkas gambar mungkin rusak atau tidak didukung.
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
                        <div className="qrisSettingsPreview" aria-live="polite">
                          <img
                            src={url}
                            alt="Pratinjau QRIS merchant"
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
                                {qrisUploading ? 'Memproses…' : 'Ganti gambar'}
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

              <div
                className="settingsGroupCard"
                style={{
                  display:
                    ['all', 'tables'].includes(settingsTab)
                      ? undefined
                      : 'none',
                }}
              >
                <div className="settingsGroupHeader">
                  <h3>Operasional Meja, Stok & Diskon</h3>
                  <p>Jumlah meja makan di sini, batas saldo stok, dan diskon potongan harga.</p>
                </div>
                <Field
                  label="Jumlah meja"
                  name="tableCount"
                  type="number"
                  min={1}
                  max={maxTableCount}
                  step="1"
                  value={data.settings.tableCount}
                />
                <p className="footnote">
                  Kasir menampilkan pilihan Meja 1 sampai jumlah ini di semua
                  outlet. Tagihan meja yang sudah aktif tetap bisa
                  dilanjutkan.
                </p>
                <Field
                  label="Kebijakan stok saat penjualan"
                  name="allowNegativeStock"
                  value={String(data.settings.allowNegativeStock)}
                  options={[
                    { value: 'false', label: 'Tolak jika stok tidak cukup' },
                    { value: 'true', label: 'Izinkan saldo stok negatif' },
                  ]}
                />
                <DiscountPresetEditor
                  key={`discount-presets-${JSON.stringify(data.settings.discountPresets)}`}
                  value={data.settings.discountPresets}
                  categories={catalog.data?.categories ?? []}
                />
              </div>
              </Form>
              <p className="footnote">
                Pajak dan layanan masing-masing 0 sampai 30%. Logo dan gambar
                QRIS diunggah langsung dari perangkat serta diringankan otomatis
                tanpa pecah. Perubahan tidak mengubah struk transaksi lama.
              </p>
            </section>
            <section
              className="settingsFeaturesSection"
              style={{
                display:
                  ['all', 'features'].includes(settingsTab)
                    ? undefined
                    : 'none',
              }}
            >
              <div className="settingsGroupHeader">
                <h2>Fitur operasional</h2>
                <p className="muted">
                  Perubahan sakelar langsung tersimpan otomatis per outlet atau global.
                </p>
              </div>
              <label className="field">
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
              {(() => {
                const renderFeatureRow = (key: string) => {
                  if (key === 'offline_sales') {
                    return (
                      <div className="toggleRow staticFeatureRow" key={key}>
                        <span>
                          Pencatatan pesanan & antrean offline
                          <small>
                            Otomatis aktif. Pesanan meja, antrean dapur, dan transaksi kasir tetap berjalan saat koneksi terputus dan otomatis tersinkronkan saat terhubung kembali.
                          </small>
                        </span>
                        <span className="toggleState">
                          <span className="badge paid">Selalu Aktif</span>
                        </span>
                      </div>
                    );
                  }
                  const global = data.flags.find(
                    (f: Row) => f.key === key && !f.outlet_id,
                  );
                  const flag =
                    data.flags.find(
                      (f: Row) => f.key === key && f.outlet_id === scope,
                    ) ?? global;
                  const unavailable = ['payments.qris_dynamic'].includes(key);
                  const recipeBlocked =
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
                  const qrisImageUnavailable =
                    key === 'payments.qris_static' &&
                    (!data.settings.qrisImageUrl ||
                      failedQrisUrl === data.settings.qrisImageUrl) &&
                    !(data.settings.paymentAccounts ?? []).some(
                      (a: Row) => a.method === 'qris_static' && a.imageUrl,
                    );
                  const qrisConfigurationBlocked =
                    qrisImageUnavailable && !flag?.enabled;
                  const enabled =
                    !!flag?.enabled && !recipeBlocked && !unavailable;
                  return (
                    <label className="toggleRow" key={key}>
                      <span>
                        {featureLabels[key]}
                        <small>
                          {unavailable
                            ? key === 'offline_sales'
                              ? 'Pencatatan pesanan offline otomatis aktif. Pelunasan pembayaran kasir tanpa server dikunci demi keamanan kas & mencegah struk duplikat.'
                              : 'Belum tersedia'
                            : qrisImageUnavailable && flag?.enabled
                              ? 'Gambar QRIS tidak dapat dimuat; nonaktifkan fitur atau unggah ulang berkasnya'
                              : qrisConfigurationBlocked
                                ? 'Simpan gambar QRIS resmi untuk mengaktifkan fitur ini'
                                : recipeBlocked
                                  ? 'Aktifkan katalog dan persediaan untuk memakai resep'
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
                  <>
                    <div className="featureGroupBlock">
                      <div className="featureSectionTitle">Penjualan & Kasir</div>
                      {[
                        'sales',
                        'table_orders',
                        'payments.cash',
                        'payments.qris_static',
                        'payments.qris_dynamic',
                        'offline_sales',
                      ].map(renderFeatureRow)}
                    </div>
                    <div className="featureGroupBlock">
                      <div className="featureSectionTitle">Katalog Menu & Persediaan</div>
                      {['catalog', 'inventory', 'recipes'].map(renderFeatureRow)}
                    </div>
                    <div className="featureGroupBlock">
                      <div className="featureSectionTitle">Operasional Kedai & Laporan</div>
                      {['shifts', 'receipts', 'reports'].map(renderFeatureRow)}
                    </div>
                  </>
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
          </div>
        </>
      )}
      <div className="sectionTitle spaced">
        <h2>Outlet</h2>
        {can('organization.manage') && (
          <button onClick={() => setOutletModal(true)}>Tambah outlet</button>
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
                    <button onClick={() => setEditingOutlet(o)}>
                      Ubah nama
                    </button>
                  ),
                },
              ]
            : []),
        ]}
      />
      <h2 className="spaced">Perangkat kasir</h2>
      <ErrorLine error={devices.error} />
      <Table
        rows={devices.data?.devices ?? []}
        empty="Perangkat akan terdaftar saat transaksi pertama"
        columns={[
          { label: 'Nama', render: (d) => d.name },
          { label: 'Platform', render: (d) => d.platform },
          { label: 'Terakhir aktif', render: (d) => date(d.last_seen_at) },
          {
            label: 'Status',
            render: (d) => (d.revoked_at ? 'Dinonaktifkan' : 'Aktif'),
          },
          {
            label: 'Tindakan',
            render: (d) =>
              !d.revoked_at ? (
                <button
                  onClick={() =>
                    confirm({
                      title: 'Nonaktifkan perangkat?',
                      description:
                        'Transaksi berikutnya dari perangkat ini akan ditolak.',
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
            <Field label="Nama outlet" name="name" />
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
  const { data, error } = useData('/audit', 15000);
  return (
    <>
      <Heading
        title="Jejak aktivitas"
        description="Telusuri tindakan tim, waktu kejadian, dan data yang berubah. Catatan ini tidak dapat diedit."
      />
      <ErrorLine error={error} />
      <Table
        rows={data?.events ?? []}
        loading={!data && !error}
        empty="Belum ada aktivitas tim yang tercatat"
        columns={[
          { label: 'Waktu', render: (e) => date(e.created_at) },
          { label: 'Petugas', render: (e) => e.display_name ?? 'Sistem' },
          {
            label: 'Tindakan',
            render: (e) => auditLabels[e.action] ?? e.action,
          },
          {
            label: 'Objek',
            render: (e) => (
              <>
                <span>{entityLabels[e.entity_type] ?? e.entity_type}</span>
                <small className="cellSub monospace">{e.entity_id}</small>
              </>
            ),
          },
          {
            label: 'Detail',
            render: (e) => (
              <details>
                <summary>Lihat catatan</summary>
                <pre>{JSON.stringify(e.metadata, null, 2)}</pre>
              </details>
            ),
          },
        ]}
      />
    </>
  );
}
