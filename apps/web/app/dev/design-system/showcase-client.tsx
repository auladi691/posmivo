'use client';

import { useState } from 'react';
import {
  Bell,
  Boxes,
  ClipboardList,
  CreditCard,
  Home,
  LayoutGrid,
  MoreHorizontal,
  Plus,
  Receipt,
  Settings,
  ShoppingBag,
  Sparkles,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  FilterChip,
  GlassContextualToolbar,
  GlassDesktopSidebar,
  GlassPhoneBottomBar,
  GlassTabletDock,
  KpiSummaryCard,
  LocaleSwitcher,
  SegmentedTabs,
  StatusBadge,
  SurfaceCard,
  ThemeSwitcher,
  V8BottomSheet,
  V8Button,
  V8Checkbox,
  V8DataTable,
  V8Dialog,
  V8DropdownActionMenu,
  V8EmptyState,
  V8ErrorState,
  V8FormField,
  V8IconButton,
  V8OfflineBanner,
  V8QuantityControl,
  V8SearchField,
  V8Select,
  V8SkeletonCard,
  V8Switch,
  V8Textarea,
  V8TextInput,
  type NavItemSpec,
  type V8TableColumn,
} from '@/components/v8';
import { useFeedback } from '@/app/feedback';
import { useI18n } from '@/lib/v8/i18n';
import { useTheme } from '@/lib/v8/theme';

type PreviewState = 'default' | 'disabled' | 'loading' | 'error';

interface DemoProduct {
  id: string;
  name: string;
  sku: string;
  category: string;
  price: number;
  stock: number;
  status: 'active' | 'low' | 'inactive';
}

const DEMO_PRODUCTS: DemoProduct[] = [
  {
    id: 'p1',
    name: 'Kopi Susu Gula Aren',
    sku: 'MNM-001',
    category: 'Minuman',
    price: 24000,
    stock: 42,
    status: 'active',
  },
  {
    id: 'p2',
    name: 'Matcha Oat Latte',
    sku: 'MNM-014',
    category: 'Minuman',
    price: 32000,
    stock: 6,
    status: 'low',
  },
  {
    id: 'p3',
    name: 'Croissant Mentega',
    sku: 'MKN-003',
    category: 'Pastry',
    price: 26000,
    stock: 0,
    status: 'inactive',
  },
];

export function ShowcaseClient() {
  const { locale, t, formatCurrency, formatDate } = useI18n();
  const { mode, resolvedTheme } = useTheme();
  const feedback = useFeedback();

  const [previewState, setPreviewState] = useState<PreviewState>('default');
  const [sectionFilter, setSectionFilter] = useState<string>('all');
  const [tabSeg, setTabSeg] = useState('ringkasan');
  const [tabLine, setTabLine] = useState('harian');
  const [qty, setQty] = useState(2);
  const [searchValue, setSearchValue] = useState('');
  const [outletName, setOutletName] = useState('Posmivo Flagship');
  const [noteText, setNoteText] = useState('Tanpa es tambahan');
  const [selectedOutlet, setSelectedOutlet] = useState('utama');
  const [autoPrint, setAutoPrint] = useState(true);
  const [includeTax, setIncludeTax] = useState(false);
  const [chips, setChips] = useState<string[]>(['minuman']);
  const [showContextToolbar, setShowContextToolbar] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [tableNarrowPreview, setTableNarrowPreview] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeNav, setActiveNav] = useState('kasir');

  const isDisabled = previewState === 'disabled';
  const isLoading = previewState === 'loading';
  const isError = previewState === 'error';

  const navItems: NavItemSpec[] = [
    {
      id: 'beranda',
      label: t('nav.dashboard'),
      icon: <Home className="size-4" aria-hidden="true" />,
    },
    {
      id: 'kasir',
      label: t('nav.cashier'),
      icon: <ShoppingBag className="size-4" aria-hidden="true" />,
      badge: 3,
    },
    {
      id: 'pesanan',
      label: t('nav.orders'),
      icon: <ClipboardList className="size-4" aria-hidden="true" />,
    },
    {
      id: 'lainnya',
      label: t('nav.more'),
      icon: <MoreHorizontal className="size-4" aria-hidden="true" />,
    },
    {
      id: 'persediaan',
      label: t('nav.inventory'),
      icon: <Boxes className="size-4" aria-hidden="true" />,
    },
    {
      id: 'pengaturan',
      label: t('nav.settings'),
      icon: <Settings className="size-4" aria-hidden="true" />,
    },
  ];

  const columns: V8TableColumn<DemoProduct>[] = [
    {
      key: 'name',
      label: locale === 'en' ? 'Product' : 'Produk',
      render: (row) => (
        <div>
          <span className="font-semibold text-[var(--color-text-primary)]">
            {row.name}
          </span>
          <span className="block text-xs text-[var(--color-text-secondary)]">
            {row.sku}
          </span>
        </div>
      ),
    },
    {
      key: 'category',
      label: locale === 'en' ? 'Category' : 'Kategori',
      render: (row) => row.category,
    },
    {
      key: 'price',
      label: locale === 'en' ? 'Price' : 'Harga',
      align: 'right',
      tabular: true,
      render: (row) => formatCurrency(row.price),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) =>
        row.status === 'active' ? (
          <StatusBadge tone="success">{t('status.active')}</StatusBadge>
        ) : row.status === 'low' ? (
          <StatusBadge tone="warning">{t('status.lowStock')}</StatusBadge>
        ) : (
          <StatusBadge tone="critical">{t('status.inactive')}</StatusBadge>
        ),
    },
    {
      key: 'actions',
      label: t('common.actions'),
      align: 'right',
      isActions: true,
      render: (row) => (
        <V8DropdownActionMenu
          label={`${t('common.actions')} ${row.name}`}
          items={[
            {
              id: 'edit',
              label: locale === 'en' ? 'Edit item' : 'Ubah item',
              onSelect: () =>
                feedback.toast?.(`${row.name} dipilih`, { tone: 'info' }),
            },
            {
              id: 'delete',
              label: t('common.delete'),
              tone: 'destructive',
              icon: <Trash2 className="size-4" aria-hidden="true" />,
              onSelect: () =>
                feedback.toast?.(`${row.name} dihapus (simulasi)`, {
                  tone: 'warning',
                }),
            },
          ]}
        />
      ),
    },
  ];

  const showSection = (id: string) =>
    sectionFilter === 'all' || sectionFilter === id;

  return (
    <div className="min-h-dvh bg-[var(--color-background-page)] text-[var(--color-text-primary)]">
      {/* Liquid Glass Showcase Header (sticky on tablet/desktop to preserve phone reading space) */}
      <header className="v8-glass-toolbar z-[var(--z-toolbar)] border-b border-[var(--color-border-subtle)] px-[var(--v8-page-pad-x)] py-3 md:sticky md:top-0">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <StatusBadge tone="brand">DEV SHOWCASE</StatusBadge>
              <span className="text-xs font-medium text-[var(--color-text-secondary)]">
                Mode: {mode} ({resolvedTheme}) | {formatDate(new Date('2026-11-18T10:30:00Z'))}
              </span>
            </div>
            <h1 className="v8-type-page-title mt-1 text-[var(--color-text-primary)]">
              posmivo V8 · Biru
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <ThemeSwitcher />
            <LocaleSwitcher />
          </div>
        </div>

        <div className="mx-auto mt-3 flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <SegmentedTabs
            ariaLabel="Filter seksi showcase"
            value={sectionFilter}
            onChange={setSectionFilter}
            options={[
              { value: 'all', label: t('common.all') },
              { value: 'materials', label: 'Materials & Type' },
              { value: 'controls', label: 'Actions & Chips' },
              { value: 'forms', label: 'Forms & Select' },
              { value: 'data', label: 'KPI & Table' },
              { value: 'overlays', label: 'Overlays & Toast' },
              { value: 'navigation', label: 'Adaptive Nav' },
            ]}
          />

          <SegmentedTabs
            ariaLabel="Simulasi status komponen"
            variant="underline"
            value={previewState}
            onChange={(val) => setPreviewState(val as PreviewState)}
            options={[
              { value: 'default', label: 'Normal' },
              { value: 'loading', label: 'Loading' },
              { value: 'disabled', label: 'Disabled' },
              { value: 'error', label: 'Error' },
            ]}
          />
        </div>
      </header>

      <main className="mx-auto flex max-w-7xl flex-col gap-[var(--v8-section-gap)] px-[var(--v8-page-pad-x)] py-[var(--v8-page-pad-y)] pb-20">
        {showSection('materials') && (
          <section aria-labelledby="sec-materials" className="flex flex-col gap-4">
            <h2 id="sec-materials" className="v8-type-section-title">
              1. Material Hierarchy & Typography
            </h2>

            {/* Textured ambient stage verifies real Liquid Glass separation vs Solid Operational content */}
            <div className="v8-glass-stage relative overflow-hidden rounded-[var(--radius-panel)] border border-[var(--color-border-subtle)] p-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                <div className="v8-glass-nav rounded-[var(--radius-card)] p-4">
                  <StatusBadge tone="brand">Glass Navigation</StatusBadge>
                  <p className="mt-2 text-sm font-semibold">
                    .v8-glass-nav
                  </p>
                  <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
                    Hanya untuk shell navigasi aktif per viewport.
                  </p>
                </div>

                <div className="v8-glass-floating rounded-[var(--radius-card)] p-4">
                  <StatusBadge tone="info">Glass Floating</StatusBadge>
                  <p className="mt-2 text-sm font-semibold">
                    .v8-glass-floating
                  </p>
                  <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
                    Kontrol mengambang ringan di atas kanvas gulir.
                  </p>
                </div>

                <div className="v8-surface-solid p-4">
                  <StatusBadge tone="success">Solid Operational</StatusBadge>
                  <p className="mt-2 text-sm font-semibold">
                    .v8-surface-solid
                  </p>
                  <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
                    Opaque penuh untuk kartu produk, formulir, dan kasir.
                  </p>
                </div>

                <div className="v8-surface-modal p-4">
                  <StatusBadge tone="neutral">Solid Modal</StatusBadge>
                  <p className="mt-2 text-sm font-semibold">
                    .v8-surface-modal
                  </p>
                  <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
                    Kontras tinggi tanpa blur untuk dialog dan sheet.
                  </p>
                </div>
              </div>
            </div>

            <SurfaceCard
              title="Aksen Gradient & Radius Dua Tingkat"
              subtitle="Gradient hanya untuk surface aksen (hero, insight, banner). Kontrol = pill penuh, container = radius dokumen."
            >
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
                <div
                  className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-4"
                  style={{ background: 'var(--gradient-hero)' }}
                >
                  <StatusBadge tone="neutral">hero</StatusBadge>
                  <p className="mt-2 text-xs text-[var(--color-text-secondary)]">
                    Panel sambutan dashboard.
                  </p>
                </div>
                <div
                  className="rounded-[var(--radius-card)] border p-4"
                  style={{
                    background: 'var(--gradient-insight)',
                    color: 'var(--gradient-insight-foreground)',
                  }}
                >
                  <p className="text-xs font-semibold" style={{ color: 'var(--gradient-insight-muted)' }}>
                    insight
                  </p>
                  <p className="mt-1 text-sm font-semibold">Contoh kartu wawasan</p>
                  <p className="mt-1 text-xs" style={{ color: 'var(--gradient-insight-muted)' }}>
                    Teks ilustrasi untuk pengujian kontras di kedua tema.
                  </p>
                </div>
                <div
                  className="rounded-[var(--radius-card)] border border-[var(--color-success-border)]/55 p-4"
                  style={{ background: 'var(--gradient-success)' }}
                >
                  <StatusBadge tone="success">success</StatusBadge>
                  <p className="mt-2 text-xs text-[var(--color-text-secondary)]">
                    Banner skor/capaian positif.
                  </p>
                </div>
                <div
                  className="rounded-[var(--radius-card)] border border-[var(--color-info-border)]/55 p-4"
                  style={{ background: 'var(--gradient-info)' }}
                >
                  <StatusBadge tone="info">info</StatusBadge>
                  <p className="mt-2 text-xs text-[var(--color-text-secondary)]">
                    Banner informasi yang tenang.
                  </p>
                </div>
              </div>
            </SurfaceCard>

            <SurfaceCard
              title="Semantic Type Scale"
              subtitle="Plus Jakarta Sans untuk judul dan angka keuangan, Inter untuk teks operasional."
            >
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <p className="v8-type-display">Display Heading</p>
                  <p className="v8-type-page-title">Page Title - Ringkasan Harian</p>
                  <p className="v8-type-section-title">Section Title - Performa Outlet</p>
                  <p className="v8-type-card-title">Card Title - Metode Pembayaran</p>
                </div>
                <div className="flex flex-col gap-2">
                  <p className="v8-type-amount">{formatCurrency(14850000)}</p>
                  <p className="text-[var(--v8-type-body-size)]">
                    Body operational text (15px) - siap dibaca cepat di layar kasir.
                  </p>
                  <p className="text-[var(--v8-type-supporting-size)] text-[var(--color-text-secondary)]">
                    Supporting text (14px) - keterangan ringkas dan metadata pesanan.
                  </p>
                  <p className="text-[var(--v8-type-caption-size)] text-[var(--color-text-tertiary)]">
                    Caption text (13px) - catatan waktu dan indeks baris.
                  </p>
                </div>
              </div>
            </SurfaceCard>
          </section>
        )}

        {showSection('controls') && (
          <section aria-labelledby="sec-controls" className="flex flex-col gap-4">
            <h2 id="sec-controls" className="v8-type-section-title">
              2. Action Controls, Badges & Segmented Tabs
            </h2>

            <SurfaceCard
              title="Buttons, Icon Buttons & Touch Steppers (min 44x44px)"
              footer={
                <span className="text-xs text-[var(--color-text-secondary)]">
                  Semua tombol dan stepper memakai area sentuh minimal 44x44px.
                </span>
              }
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <V8Button
                  variant="primary"
                  loading={isLoading}
                  disabled={isDisabled}
                  leadingIcon={<Plus className="size-4" aria-hidden="true" />}
                  onClick={() =>
                    feedback.toast?.('Transaksi baru dibuat', {
                      tone: 'success',
                      title: 'Siap diproses',
                    })
                  }
                >
                  {t('common.save')}
                </V8Button>
                <V8Button
                  variant="secondary"
                  loading={isLoading}
                  disabled={isDisabled}
                >
                  Sekunder
                </V8Button>
                <V8Button
                  variant="outline"
                  loading={isLoading}
                  disabled={isDisabled}
                >
                  Outline
                </V8Button>
                <V8Button
                  variant="tertiary"
                  loading={isLoading}
                  disabled={isDisabled}
                >
                  Tersier
                </V8Button>
                <V8Button
                  variant="destructive"
                  loading={isLoading}
                  disabled={isDisabled}
                  leadingIcon={<Trash2 className="size-4" aria-hidden="true" />}
                >
                  {t('common.delete')}
                </V8Button>
                <V8Button
                  variant="glass-floating"
                  loading={isLoading}
                  disabled={isDisabled}
                  leadingIcon={<Sparkles className="size-4" aria-hidden="true" />}
                >
                  Glass Floating
                </V8Button>
                <V8Button variant="link" disabled={isDisabled}>
                  Lihat detail
                </V8Button>
                <V8IconButton
                  aria-label="Notifikasi"
                  variant="outline"
                  disabled={isDisabled}
                  loading={isLoading}
                  onClick={() =>
                    feedback.toast?.('Tidak ada pemberitahuan baru.', {
                      tone: 'info',
                    })
                  }
                >
                  <Bell className="size-4" aria-hidden="true" />
                </V8IconButton>
                <V8QuantityControl
                  value={qty}
                  disabled={isDisabled}
                  onChange={setQty}
                />
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2">
                <StatusBadge tone="success">{t('status.paid')}</StatusBadge>
                <StatusBadge tone="info">{t('status.pending')}</StatusBadge>
                <StatusBadge tone="warning">{t('status.lowStock')}</StatusBadge>
                <StatusBadge tone="critical">{t('status.failed')}</StatusBadge>
                <StatusBadge tone="brand">Posmivo Pro</StatusBadge>
                <StatusBadge tone="neutral" showDefaultIcon={false}>
                  Draft
                </StatusBadge>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2">
                {[
                  { id: 'semua', label: t('common.all'), count: 24 },
                  { id: 'minuman', label: 'Minuman', count: 14 },
                  { id: 'pastry', label: 'Pastry', count: 10 },
                ].map((chip) => {
                  const active = chips.includes(chip.id);
                  return (
                    <FilterChip
                      key={chip.id}
                      selected={active}
                      count={chip.count}
                      disabled={isDisabled}
                      onClick={() =>
                        setChips((prev) =>
                          prev.includes(chip.id)
                            ? prev.filter((item) => item !== chip.id)
                            : [...prev, chip.id],
                        )
                      }
                    >
                      {chip.label}
                    </FilterChip>
                  );
                })}
              </div>

              <div className="mt-5 flex flex-col gap-3">
                <SegmentedTabs
                  ariaLabel="Tab segmen utama"
                  value={tabSeg}
                  onChange={setTabSeg}
                  options={[
                    { value: 'ringkasan', label: t('nav.dashboard') },
                    { value: 'penjualan', label: 'Penjualan', badge: 12 },
                    { value: 'pembayaran', label: 'Pembayaran' },
                  ]}
                />
                <SegmentedTabs
                  ariaLabel="Periode laporan"
                  variant="underline"
                  value={tabLine}
                  onChange={setTabLine}
                  options={[
                    { value: 'harian', label: 'Harian' },
                    { value: 'mingguan', label: 'Mingguan' },
                    { value: 'bulanan', label: 'Bulanan' },
                  ]}
                />
              </div>
            </SurfaceCard>
          </section>
        )}

        {showSection('forms') && (
          <section aria-labelledby="sec-forms" className="flex flex-col gap-4">
            <h2 id="sec-forms" className="v8-type-section-title">
              3. Form Controls, Search & Selection
            </h2>

            <SurfaceCard material="form" title="Formulir Produk & Preferensi Outlet">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <V8FormField
                  label="Pencarian cepat"
                  hint="Tekan Escape untuk mengosongkan input."
                >
                  <V8SearchField
                    value={searchValue}
                    onChange={setSearchValue}
                    disabled={isDisabled}
                    placeholder={t('common.searchPlaceholder')}
                    clearLabel={t('common.clearSearch')}
                  />
                </V8FormField>

                <V8FormField
                  label="Pilih cabang aktif"
                  hint="Menampilkan popover solid di desktop dan bottom sheet di ponsel."
                >
                  <V8Select
                    searchable
                    disabled={isDisabled}
                    invalid={isError}
                    value={selectedOutlet}
                    onChange={setSelectedOutlet}
                    ariaLabel="Pilih cabang aktif"
                    options={[
                      {
                        value: 'utama',
                        label: 'Posmivo Pusat - Sudirman',
                        description: 'Shift pagi aktif',
                      },
                      {
                        value: 'kemang',
                        label: 'Cabang Kemang Raya',
                        description: '2 kasir terhubung',
                      },
                      {
                        value: 'bandung',
                        label: 'Cabang Dago Bandung',
                        description: 'Tutup sementara',
                        disabled: true,
                      },
                    ]}
                  />
                </V8FormField>

                <V8FormField
                  label="Nama tampilan struk"
                  required
                  error={
                    isError ? 'Nama outlet minimal terdiri dari 3 karakter.' : undefined
                  }
                  hint={!isError ? 'Muncul pada bagian atas struk pelanggan.' : undefined}
                >
                  <V8TextInput
                    value={outletName}
                    onChange={(e) => setOutletName(e.target.value)}
                    disabled={isDisabled}
                    invalid={isError}
                  />
                </V8FormField>

                <V8FormField label="Catatan dapur default">
                  <V8Textarea
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    disabled={isDisabled}
                    invalid={isError}
                  />
                </V8FormField>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                <V8Switch
                  checked={autoPrint}
                  onChange={setAutoPrint}
                  disabled={isDisabled}
                  label="Cetak struk otomatis"
                  description="Langsung mengirim perintah cetak setelah pembayaran lunas."
                />
                <div className="flex items-center rounded-[var(--radius-control)] border border-[var(--color-border-subtle)] px-3.5">
                  <V8Checkbox
                    checked={includeTax}
                    onChange={setIncludeTax}
                    disabled={isDisabled}
                    label="Harga sudah termasuk pajak restoran 10%"
                  />
                </div>
              </div>
            </SurfaceCard>
          </section>
        )}

        {showSection('data') && (
          <section aria-labelledby="sec-data" className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="sec-data" className="v8-type-section-title">
                4. KPI Summary Cards & Responsive Data Table
              </h2>
              <V8Button
                variant="outline"
                size="sm"
                onClick={() => setTableNarrowPreview((v) => !v)}
              >
                {tableNarrowPreview
                  ? 'Tampilkan Mode Tabel Lebar'
                  : 'Simulasi Kartu Tabel Sempit (360px)'}
              </V8Button>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <KpiSummaryCard
                highlight
                label={locale === 'en' ? 'Gross Revenue' : 'Penjualan Kotor'}
                value={formatCurrency(18450000)}
                badgeText="+14,2%"
                badgeTone="success"
                icon={<TrendingUp className="size-4" />}
                detail="Seluruh angka menggunakan tabular numerals agar sejajar saat dibandingkan."
              />
              <KpiSummaryCard
                label={locale === 'en' ? 'Transactions' : 'Jumlah Transaksi'}
                value="148"
                unit={locale === 'en' ? 'orders' : 'pesanan'}
                icon={<Receipt className="size-4" />}
                detail="Rata-rata nilai keranjang Rp124.662."
              />
              <KpiSummaryCard
                label={locale === 'en' ? 'Digital Payments' : 'Pembayaran Non-Tunai'}
                value={formatCurrency(11230000)}
                badgeText="60,8%"
                badgeTone="info"
                icon={<CreditCard className="size-4" />}
                detail="QRIS dan transfer bank terverifikasi otomatis."
              />
            </div>

            {isLoading ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <V8SkeletonCard />
                <V8SkeletonCard />
                <V8SkeletonCard />
              </div>
            ) : isError ? (
              <V8ErrorState
                title={t('feedback.errorTitle')}
                description={t('feedback.errorDescription')}
                retryLabel={t('common.retry')}
                onRetry={() => setPreviewState('default')}
              />
            ) : (
              <div
                className={
                  tableNarrowPreview
                    ? 'mx-auto w-full max-w-[360px]'
                    : 'w-full'
                }
              >
                <V8DataTable
                  columns={columns}
                  rows={DEMO_PRODUCTS}
                  rowKey={(row) => row.id}
                  regionLabel={t('table.scrollRegionLabel')}
                />
              </div>
            )}
          </section>
        )}

        {showSection('overlays') && (
          <section aria-labelledby="sec-overlays" className="flex flex-col gap-4">
            <h2 id="sec-overlays" className="v8-type-section-title">
              5. Overlays, Sticky Toolbars, Toasts & State Templates
            </h2>

            <GlassContextualToolbar
              visible={showContextToolbar}
              label="2 item dipilih untuk penyesuaian stok"
              actions={
                <>
                  <V8Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      feedback.toast?.('Penyesuaian stok diterapkan.', {
                        tone: 'success',
                      })
                    }
                  >
                    Terapkan massal
                  </V8Button>
                  <V8Button
                    variant="tertiary"
                    size="sm"
                    onClick={() => setShowContextToolbar(false)}
                  >
                    {t('common.cancel')}
                  </V8Button>
                </>
              }
            />

            <SurfaceCard
              title="Pemicu Dialog, Bottom Sheet & Top-Layer Toast"
              subtitle="Semua dialog memakai <dialog>.showModal() dan overscroll-behavior: contain tanpa mengunci scroll body secara kasar."
            >
              <div className="flex flex-wrap gap-2.5">
                <V8Button variant="primary" onClick={() => setDialogOpen(true)}>
                  Buka V8 Dialog
                </V8Button>
                <V8Button variant="outline" onClick={() => setSheetOpen(true)}>
                  Buka Bottom Sheet (Draggable)
                </V8Button>
                <V8Button
                  variant="secondary"
                  onClick={() =>
                    feedback.toast?.('Sinkronisasi katalog selesai.', {
                      title: 'Berhasil',
                      tone: 'success',
                      action: { label: 'Lihat', onClick: () => {} },
                    })
                  }
                >
                  Tampilkan Toast Sukses
                </V8Button>
                <V8Button
                  variant="destructive"
                  onClick={() =>
                    feedback.toast?.(
                      'Printer Bluetooth belum merespons. Periksa daya perangkat.',
                      {
                        title: 'Kendala Printer',
                        tone: 'error',
                      },
                    )
                  }
                >
                  Tampilkan Toast Error
                </V8Button>
                {!showContextToolbar && (
                  <V8Button
                    variant="tertiary"
                    onClick={() => setShowContextToolbar(true)}
                  >
                    Tampilkan Contextual Toolbar
                  </V8Button>
                )}
              </div>
            </SurfaceCard>

            <V8OfflineBanner
              title={t('status.offline')}
              message={t('status.offlineHint')}
              pendingCount={3}
            />

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <V8EmptyState
                title={t('feedback.emptyTitle')}
                description={t('feedback.emptyDescription')}
                action={
                  <V8Button size="sm" variant="primary">
                    Tambah item pertama
                  </V8Button>
                }
              />
              <V8ErrorState
                title={t('feedback.errorTitle')}
                description={t('feedback.errorDescription')}
                retryLabel={t('common.retry')}
                onRetry={() =>
                  feedback.toast?.('Menyambungkan ulang ke server...', {
                    tone: 'info',
                  })
                }
              />
            </div>
          </section>
        )}

        {showSection('navigation') && (
          <section aria-labelledby="sec-nav" className="flex flex-col gap-4">
            <h2 id="sec-nav" className="v8-type-section-title">
              6. Device-Adaptive Liquid Glass Navigation Frames
            </h2>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[auto_1fr]">
              <div className="v8-glass-stage overflow-hidden rounded-[var(--radius-panel)] border border-[var(--color-border-subtle)] p-4">
                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
                  Desktop Sidebar Shell
                </p>
                <GlassDesktopSidebar
                  items={navItems}
                  activeId={activeNav}
                  onSelect={setActiveNav}
                  collapsed={sidebarCollapsed}
                  onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
                  header={
                    <div className="flex items-center gap-2">
                      <LayoutGrid
                        className="size-4 text-[var(--primary-deep)]"
                        aria-hidden="true"
                      />
                      <span className="truncate text-sm font-bold">
                        posmivo
                      </span>
                    </div>
                  }
                />
              </div>

              <div className="flex flex-col justify-between gap-4">
                <div className="v8-glass-stage flex flex-col items-center justify-center rounded-[var(--radius-panel)] border border-[var(--color-border-subtle)] p-6">
                  <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
                    Tablet Centered Dock (768px - 1199px)
                  </p>
                  <GlassTabletDock
                    items={navItems.slice(0, 5)}
                    activeId={activeNav}
                    onSelect={setActiveNav}
                  />
                </div>

                <div className="v8-glass-stage flex flex-col items-center justify-center rounded-[var(--radius-panel)] border border-[var(--color-border-subtle)] p-6">
                  <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
                    Phone Floating Navigation (&lt; 768px)
                  </p>
                  <div className="w-full max-w-[390px]">
                    <GlassPhoneBottomBar
                      items={navItems.slice(0, 4)}
                      activeId={activeNav}
                      onSelect={setActiveNav}
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      <V8Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Konfirmasi Pengaturan Outlet"
        description="Contoh dialog V8 dengan scroll containment dan sticky footer clearance."
        footer={
          <>
            <V8Button variant="outline" onClick={() => setDialogOpen(false)}>
              {t('common.cancel')}
            </V8Button>
            <V8Button
              variant="primary"
              onClick={() => {
                setDialogOpen(false);
                feedback.toast?.('Pengaturan dialog disimpan.', {
                  tone: 'success',
                });
              }}
            >
              {t('common.save')}
            </V8Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <V8FormField label="Nama kasir jaga">
            <V8TextInput defaultValue="Rama Pratama" />
          </V8FormField>
          <V8FormField label="Catatan shift">
            <V8Textarea defaultValue="Laci kas awal Rp500.000 sesuai serah terima." />
          </V8FormField>
          <V8FormField label="Verifikasi akhir">
            <V8TextInput placeholder="Ketik catatan tambahan untuk uji scroll..." />
          </V8FormField>
        </div>
      </V8Dialog>

      <V8BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Detail Filter Transaksi"
        subtitle="Seret handle ke bawah atau tekan Escape untuk menutup."
        footer={
          <>
            <V8Button variant="outline" onClick={() => setSheetOpen(false)}>
              {t('common.close')}
            </V8Button>
            <V8Button
              variant="primary"
              onClick={() => {
                setSheetOpen(false);
                feedback.toast?.('Filter bottom sheet diterapkan.', {
                  tone: 'info',
                });
              }}
            >
              Terapkan Filter
            </V8Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <V8Switch
            checked={autoPrint}
            onChange={setAutoPrint}
            label="Hanya tampilkan transaksi lunas"
          />
          <V8FormField label="Kata kunci filter">
            <V8TextInput placeholder="Contoh: QRIS atau Meja 04" />
          </V8FormField>
        </div>
      </V8BottomSheet>
    </div>
  );
}
