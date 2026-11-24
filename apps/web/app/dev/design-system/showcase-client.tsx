'use client';

import { useState } from 'react';
import {
  ArrowRight,
  Bell,
  Boxes,
  ClipboardList,
  CreditCard,
  Download,
  Home,
  LayoutGrid,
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
  GlassPhoneBottomBar,
  GlassTabletDock,
  KpiSummaryCard,
  SegmentedTabs,
  StatusBadge,
  SurfaceCard,
  V8Accordion,
  V8ActionToolbar,
  V8Avatar,
  V8Badge,
  V8Banner,
  V8BottomSheet,
  V8Breadcrumb,
  V8Button,
  V8ButtonGroup,
  V8CategorySelector,
  V8Checkbox,
  V8ConfirmDialog,
  V8Container,
  V8CurrencyInput,
  V8DataTable,
  V8Dialog,
  V8Divider,
  V8DropdownActionMenu,
  V8EmptyState,
  V8ErrorState,
  V8FileUpload,
  V8FilterBar,
  V8FormField,
  V8Grid,
  V8IconButton,
  V8Label,
  V8Link,
  V8List,
  V8ListItem,
  V8MultiSelect,
  V8NumberInput,
  V8OfflineBanner,
  V8PageHeader,
  V8Pagination,
  V8PasswordInput,
  V8PinInput,
  V8Popover,
  V8ProgressBar,
  V8QuantityControl,
  V8RadioGroup,
  V8SearchField,
  V8SearchResultsBar,
  V8SectionHeader,
  V8Select,
  V8SideSheet,
  V8SkeletonCard,
  V8SortControl,
  V8Spinner,
  V8SplitView,
  V8StatusIndicator,
  V8Stepper,
  V8SuccessState,
  V8Switch,
  V8Textarea,
  V8TextInput,
  V8TimeInput,
  ZenithServiceIcon,
  type NavItemSpec,
  type V8TableColumn,
} from '@/components/v8';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useFeedback } from '@/app/feedback';

type PreviewState =
  | 'default'
  | 'disabled'
  | 'readonly'
  | 'loading'
  | 'error'
  | 'warning'
  | 'success';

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

const PASSPORT_SWATCHES = [
  { token: 'N800', hex: '#303135', label: 'Text HE', dark: true },
  { token: 'N700', hex: '#4D4F56', label: 'Icon HE', dark: true },
  { token: 'N600', hex: '#71747D', label: 'Text LE', dark: true },
  { token: 'N400', hex: '#AEB2BE', label: 'Disabled', dark: false },
  { token: 'N200', hex: '#D8DCE8', label: 'Border', dark: false },
  { token: 'N100', hex: '#F4F7FE', label: 'Canvas', dark: false },
  { token: 'N50', hex: '#F8F9FD', label: 'Read-only', dark: false },
  { token: 'N0', hex: '#FFFFFF', label: 'Surface', dark: false },
  { token: 'B500', hex: '#0064D2', label: 'Primary AA', dark: true },
  { token: 'B400', hex: '#007CFF', label: 'Brand Blue', dark: true },
  { token: 'B200', hex: '#A3CFFF', label: 'Blue Tint', dark: false },
  { token: 'B100', hex: '#E7F2FF', label: 'Blue Soft', dark: false },
  { token: 'G500', hex: '#0BAE54', label: 'Positive', dark: true },
  { token: 'G100', hex: '#E2FBED', label: 'Green Soft', dark: false },
  { token: 'Y100', hex: '#FEF8D0', label: 'Warning Bg', dark: false },
  { token: 'O500', hex: '#FF7200', label: 'Analytic', dark: true },
  { token: 'R500', hex: '#E52424', label: 'Alert/Danger', dark: true },
  { token: 'R100', hex: '#FFDFDF', label: 'Red Soft', dark: false },
  { token: 'T500', hex: '#10A4AF', label: 'USP Tosca', dark: true },
  { token: 'P500', hex: '#6B46E3', label: 'Accent Purple', dark: true },
];

const ZENITH_ICON_IDS = [
  'dashboard',
  'cashier',
  'orders',
  'shifts',
  'export_csv',
  'catalog',
  'inventory',
  'reports',
  'team',
  'settings',
  'audit',
  'device',
  'outlet',
  'all_menus',
] as const;

export function ShowcaseClient() {
  const feedback = useFeedback();

  const [previewState, setPreviewState] = useState<PreviewState>('default');
  const [tabSeg, setTabSeg] = useState('ringkasan');
  const [tabLine, setTabLine] = useState('harian');
  const [qty, setQty] = useState(2);
  const [searchValue, setSearchValue] = useState('');
  const [outletName, setOutletName] = useState('Cila Store');
  const [noteText, setNoteText] = useState('Tanpa es tambahan');
  const [priceValue, setPriceValue] = useState(28000);
  const [stockNumber, setStockNumber] = useState<number | ''>(24);
  const [passwordValue, setPasswordValue] = useState('posmivo123');
  const [pinValue, setPinValue] = useState('1234');
  const [timeValue, setTimeValue] = useState('08:30');
  const [uploadedName, setUploadedName] = useState<string | null>('logo-kedai.png');
  const [selectedOutlet, setSelectedOutlet] = useState('utama');
  const [selectedRoles, setSelectedRoles] = useState<string[]>(['kasir', 'manajer']);
  const [radioValue, setRadioValue] = useState('dine_in');
  const [autoPrint, setAutoPrint] = useState(true);
  const [includeTax, setIncludeTax] = useState(true);
  const [indeterminateCheck, setIndeterminateCheck] = useState(true);
  const [category, setCategory] = useState('semua');
  const [sortBy, setSortBy] = useState('terlaris');
  const [page, setPage] = useState(2);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sideSheetOpen, setSideSheetOpen] = useState(false);
  const [showBanner, setShowBanner] = useState(true);
  const [activeNavId, setActiveNavId] = useState('home');

  const isDisabled = previewState === 'disabled';
  const isReadOnly = previewState === 'readonly';
  const isLoading = previewState === 'loading';
  const isError = previewState === 'error';
  const isWarning = previewState === 'warning';
  const isSuccess = previewState === 'success';
  const validationState = isError
    ? 'error'
    : isWarning
      ? 'warning'
      : isSuccess
        ? 'success'
        : 'default';

  const navItems: NavItemSpec[] = [
    { id: 'home', label: 'Beranda', icon: <Home className="size-4" /> },
    { id: 'orders', label: 'Pesanan', icon: <ClipboardList className="size-4" />, badge: 4 },
    { id: 'cashier', label: 'Kasir', icon: <ShoppingBag className="size-4" /> },
    { id: 'shift', label: 'Shift', icon: <Receipt className="size-4" /> },
    { id: 'more', label: 'Lainnya', icon: <LayoutGrid className="size-4" /> },
  ];

  const columns: V8TableColumn<DemoProduct>[] = [
    {
      key: 'name',
      label: 'Menu',
      render: (row) => (
        <div>
          <p className="font-semibold text-[var(--color-text-primary)]">{row.name}</p>
          <p className="text-xs text-[var(--color-text-secondary)]">{row.sku}</p>
        </div>
      ),
    },
    { key: 'category', label: 'Kategori', render: (row) => row.category },
    {
      key: 'price',
      label: 'Harga',
      align: 'right',
      tabular: true,
      render: (row) => `Rp ${row.price.toLocaleString('id-ID')}`,
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <V8Label
          tone={row.status === 'active' ? 'success' : row.status === 'low' ? 'warning' : 'critical'}
        >
          {row.status === 'active' ? 'Tersedia' : row.status === 'low' ? 'Menipis' : 'Habis'}
        </V8Label>
      ),
    },
  ];

  return (
    <TooltipProvider delayDuration={150}>
      <div className="min-h-dvh bg-[var(--color-background-page)] pb-16 text-[var(--color-text-primary)]">
        <V8Container className="flex flex-col gap-6 py-6">
          <V8PageHeader
            title="Posmivo Design System — Passport × Zenith"
            subtitle="Foundations, 8 kategori komponen, 12 state, dan perilaku responsif berbasis tiket.design (Passport TDS) dengan ikon & ilustrasi bergaya Zenith."
            breadcrumb={
              <V8Breadcrumb
                items={[
                  { label: 'Dev', onClick: () => {} },
                  { label: 'Design System', onClick: () => {} },
                  { label: 'Passport × Zenith' },
                ]}
              />
            }
            actions={
              <V8Button
                variant="primary"
                size="md"
                leadingIcon={<Bell className="size-4" />}
                onClick={() =>
                  feedback.toast
                    ? feedback.toast('Notifikasi menggunakan token elevasi & kontras resmi.', {
                        title: 'Passport Toast',
                        tone: 'success',
                      })
                    : feedback.notify(
                        'Notifikasi menggunakan token elevasi & kontras resmi.',
                        'success',
                        undefined,
                        { title: 'Passport Toast' },
                      )
                }
              >
                Uji Toast
              </V8Button>
            }
          />

          {/* Interactive Global State Switcher */}
          <V8ActionToolbar
            leading={
              <>
                <span className="text-xs font-bold text-[var(--color-text-secondary)] uppercase">
                  State Preview:
                </span>
                {(
                  [
                    ['default', 'Default'],
                    ['disabled', 'Disabled'],
                    ['readonly', 'Read Only'],
                    ['loading', 'Loading'],
                    ['error', 'Error'],
                    ['warning', 'Warning'],
                    ['success', 'Success'],
                  ] as const
                ).map(([stateId, lbl]) => (
                  <FilterChip
                    key={stateId}
                    selected={previewState === stateId}
                    onClick={() => setPreviewState(stateId)}
                  >
                    {lbl}
                  </FilterChip>
                ))}
              </>
            }
          />

          {/* 1. Foundations */}
          <SurfaceCard
            title="1. Foundations — Passport (tiket.design / TDS)"
            subtitle="Palet warna N0–N800, Brand Blue B100–B500, Semantic G/Y/O/R/T/P, Tipografi Mobile/Web, Radius & Elevation."
          >
            <div className="flex flex-col gap-6">
              <div>
                <p className="mb-2 text-xs font-bold uppercase text-[var(--color-text-secondary)]">
                  Color Tokens (Light)
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-5">
                  {PASSPORT_SWATCHES.map((sw) => (
                    <div
                      key={sw.token}
                      className="overflow-hidden rounded-[var(--tds-radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-background-surface)]"
                    >
                      <div
                        className="flex h-12 items-end justify-between px-2.5 py-1.5 text-[11px] font-bold"
                        style={{
                          backgroundColor: sw.hex,
                          color: sw.dark ? '#FFFFFF' : '#303135',
                        }}
                      >
                        <span>{sw.token}</span>
                        <span className="opacity-85 v8-tabular">{sw.hex}</span>
                      </div>
                      <div className="px-2.5 py-1.5 text-[11px] font-medium text-[var(--color-text-secondary)]">
                        {sw.label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <V8Divider />

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <p className="text-xs font-bold uppercase text-[var(--color-text-secondary)]">
                    Typography Scale (Plus Jakarta Sans & Inter)
                  </p>
                  <p className="tds-h1">Heading 1 — Ringkasan Kedai</p>
                  <p className="tds-h2">Heading 2 — Performa Penjualan</p>
                  <p className="tds-h3">Heading 3 — Sub Bagian Operasional</p>
                  <p className="tds-body1">Body 1 (16/22) — Tombol besar & subheading</p>
                  <p className="tds-body2">Body 2 (14/20) — Teks isi utama & input form</p>
                  <p className="tds-body3 text-[var(--color-text-secondary)]">
                    Body 3 (12/16) — Label field, helper, dan caption
                  </p>
                  <p className="tds-small text-[var(--color-text-secondary)]">
                    Small (10/14) — Badge & label ringkas
                  </p>
                </div>

                <div className="flex flex-col gap-3">
                  <p className="text-xs font-bold uppercase text-[var(--color-text-secondary)]">
                    Radius & Elevation Levels (00–03)
                  </p>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {(
                      [
                        ['Elev 00', 'tds-elev-00', '4px', 'var(--tds-radius-xs)'],
                        ['Elev 01', 'tds-elev-01', '8px', 'var(--tds-radius-md)'],
                        ['Elev 02', 'tds-elev-02', '12px', 'var(--tds-radius-lg)'],
                        ['Elev 03', 'tds-elev-03', '16px', 'var(--tds-radius-sheet)'],
                      ] as const
                    ).map(([label, elevCls, radLbl, radVal]) => (
                      <div
                        key={label}
                        style={{ borderRadius: radVal }}
                        className={`flex h-20 flex-col items-center justify-center border border-[var(--color-border-subtle)] bg-[var(--color-background-surface)] p-2 text-center ${elevCls}`}
                      >
                        <span className="text-xs font-bold">{label}</span>
                        <span className="text-[11px] text-[var(--color-text-secondary)]">
                          r: {radLbl}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </SurfaceCard>

          {/* 2. Zenith Icons */}
          <SurfaceCard
            title="Zenith Iconography & Service Language"
            subtitle="Ikon ilustrasi flat-3D melingkar ber-halo pastel (Home & Semua Menu) + varian putih ringan untuk Akses Cepat."
          >
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-4">
                {ZENITH_ICON_IDS.map((iconId) => (
                  <div key={iconId} className="flex w-16 flex-col items-center gap-1.5 text-center">
                    <ZenithServiceIcon id={iconId} size={48} variant="service" />
                    <span className="text-[11px] font-semibold text-[var(--color-text-secondary)]">
                      {iconId}
                    </span>
                  </div>
                ))}
              </div>
              <V8Divider label="Quick Access Variant (White Ring)" />
              <div className="flex flex-wrap items-center gap-4">
                {(['cashier', 'orders', 'shifts', 'export_csv'] as const).map((iconId) => (
                  <div key={iconId} className="flex w-16 flex-col items-center gap-1.5 text-center">
                    <ZenithServiceIcon id={iconId} size={46} variant="quick" />
                    <span className="text-[11px] font-semibold text-[var(--color-text-secondary)]">
                      {iconId}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </SurfaceCard>

          {/* 3. Actions */}
          <SurfaceCard
            title="2A. Actions — Button, Icon Button, Button Group, Link & Quantity Stepper"
            subtitle="Varian resmi Passport (Primary, Secondary, Tertiary, Outline, Destructive, Danger Solid, Invert) dengan state aktif."
          >
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <V8Button variant="primary" disabled={isDisabled} loading={isLoading} leadingIcon={<Plus className="size-4" />}>
                  Primary
                </V8Button>
                <V8Button variant="secondary" disabled={isDisabled} loading={isLoading}>
                  Secondary
                </V8Button>
                <V8Button variant="tertiary" disabled={isDisabled}>
                  Tertiary
                </V8Button>
                <V8Button variant="outline" disabled={isDisabled} leadingIcon={<Download className="size-4" />}>
                  Outline
                </V8Button>
                <V8Button variant="destructive" disabled={isDisabled} leadingIcon={<Trash2 className="size-4" />}>
                  Danger Soft
                </V8Button>
                <V8Button variant="danger-solid" disabled={isDisabled}>
                  Danger Solid
                </V8Button>
                <span className="rounded-[var(--tds-radius-md)] bg-[image:var(--tds-gradient-blue)] p-1">
                  <V8Button variant="invert" size="sm" disabled={isDisabled}>
                    Invert
                  </V8Button>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <V8IconButton aria-label="Notifikasi" variant="outline" disabled={isDisabled} loading={isLoading}>
                  <Bell className="size-4" />
                </V8IconButton>
                <V8IconButton aria-label="Tambah" variant="primary" shape="circle" disabled={isDisabled}>
                  <Plus className="size-4" />
                </V8IconButton>
                <V8ButtonGroup attached ariaLabel="Aksi tampilan">
                  <V8Button variant="secondary" size="sm" disabled={isDisabled}>
                    Harian
                  </V8Button>
                  <V8Button variant="outline" size="sm" disabled={isDisabled}>
                    Mingguan
                  </V8Button>
                  <V8Button variant="outline" size="sm" disabled={isDisabled}>
                    Bulanan
                  </V8Button>
                </V8ButtonGroup>
                <V8QuantityControl value={qty} onChange={setQty} disabled={isDisabled} />
                <V8Link
                  href="#actions"
                  disabled={isDisabled}
                  trailingIcon={<ArrowRight className="size-3.5" />}
                >
                  Lihat laporan
                </V8Link>
              </div>
            </div>
          </SurfaceCard>

          {/* 4. Form & Input */}
          <SurfaceCard
            title="2B. Form & Input — Text, Search, Currency, Number, Password, PIN, Select, Multi-Select, Radio, Checkbox, Switch, Time & Upload"
          >
            <V8Grid columns={2}>
              <V8FormField
                label="Nama Outlet"
                required
                error={isError ? 'Nama outlet wajib diisi' : undefined}
                warning={isWarning ? 'Pastikan sesuai nama di struk' : undefined}
                success={isSuccess ? 'Nama outlet tersedia' : undefined}
                hint="Ditampilkan pada struk dan header aplikasi"
              >
                <V8TextInput
                  value={outletName}
                  onChange={(e) => setOutletName(e.target.value)}
                  disabled={isDisabled}
                  readOnly={isReadOnly}
                  validationState={validationState}
                />
              </V8FormField>

              <V8FormField label="Harga Jual (Currency)">
                <V8CurrencyInput
                  value={priceValue}
                  onValueChange={setPriceValue}
                  disabled={isDisabled}
                  readOnly={isReadOnly}
                  validationState={validationState}
                />
              </V8FormField>

              <V8FormField label="Stok Minimum (Number)">
                <V8NumberInput
                  value={stockNumber}
                  onValueChange={setStockNumber}
                  unit="porsi"
                  disabled={isDisabled}
                  readOnly={isReadOnly}
                  validationState={validationState}
                />
              </V8FormField>

              <V8FormField label="Kata Sandi">
                <V8PasswordInput
                  value={passwordValue}
                  onChange={(e) => setPasswordValue(e.target.value)}
                  disabled={isDisabled}
                  readOnly={isReadOnly}
                  validationState={validationState}
                />
              </V8FormField>

              <V8FormField label="Outlet Aktif (Select)">
                <V8Select
                  value={selectedOutlet}
                  onChange={setSelectedOutlet}
                  searchable
                  disabled={isDisabled}
                  invalid={isError}
                  options={[
                    { value: 'utama', label: 'Cila Store — Pusat', description: 'Shift aktif' },
                    { value: 'barat', label: 'Cila Store — Cabang Barat' },
                    { value: 'selatan', label: 'Cila Store — Cabang Selatan' },
                  ]}
                />
              </V8FormField>

              <V8FormField label="Akses Peran (Multi Select)">
                <V8MultiSelect
                  values={selectedRoles}
                  onChange={setSelectedRoles}
                  disabled={isDisabled}
                  invalid={isError}
                  options={[
                    { value: 'pemilik', label: 'Pemilik' },
                    { value: 'manajer', label: 'Manajer' },
                    { value: 'kasir', label: 'Kasir' },
                    { value: 'dapur', label: 'Dapur' },
                  ]}
                />
              </V8FormField>

              <V8FormField label="Jam Buka Shift (Time)">
                <V8TimeInput
                  value={timeValue}
                  onChange={(e) => setTimeValue(e.target.value)}
                  disabled={isDisabled}
                  readOnly={isReadOnly}
                  validationState={validationState}
                />
              </V8FormField>

              <V8FormField label="PIN Kasir (4 Digit)">
                <V8PinInput
                  value={pinValue}
                  onChange={setPinValue}
                  length={4}
                  disabled={isDisabled}
                  invalid={isError}
                />
              </V8FormField>

              <V8FormField label="Catatan Pesanan (Textarea)">
                <V8Textarea
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  disabled={isDisabled}
                  readOnly={isReadOnly}
                  validationState={validationState}
                />
              </V8FormField>

              <V8FormField label="Logo Struk (File Upload)">
                <V8FileUpload
                  fileName={uploadedName}
                  loading={isLoading}
                  disabled={isDisabled}
                  error={isError ? 'Ukuran berkas melebihi 2 MB' : undefined}
                  onSelectFile={(f) => setUploadedName(f.name)}
                  onClear={() => setUploadedName(null)}
                />
              </V8FormField>
            </V8Grid>

            <V8Divider className="my-5" />

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="flex flex-col gap-1">
                <V8Checkbox
                  checked={includeTax}
                  onChange={setIncludeTax}
                  label="Termasuk pajak PB1 10%"
                  disabled={isDisabled}
                  readOnly={isReadOnly}
                  invalid={isError}
                />
                <V8Checkbox
                  checked={false}
                  indeterminate={indeterminateCheck}
                  onChange={() => setIndeterminateCheck((p) => !p)}
                  label="Pilih sebagian item (Indeterminate)"
                  disabled={isDisabled}
                  readOnly={isReadOnly}
                />
              </div>
              <V8RadioGroup
                name="demo-order-type"
                value={radioValue}
                onChange={setRadioValue}
                variant="card"
                disabled={isDisabled}
                invalid={isError}
                options={[
                  { value: 'dine_in', label: 'Makan di tempat', description: 'Pilih nomor meja' },
                  { value: 'take_away', label: 'Bawa pulang', description: 'Tanpa meja' },
                ]}
              />
              <V8Switch
                checked={autoPrint}
                onChange={setAutoPrint}
                label="Cetak struk otomatis"
                description="Langsung cetak setelah pembayaran lunas"
                disabled={isDisabled}
              />
            </div>
          </SurfaceCard>

          {/* 5. Navigation */}
          <SurfaceCard title="2C. Navigation — Tabs, Segmented, Stepper, Pagination, Dropdown & Adaptive Nav">
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center gap-4">
                <SegmentedTabs
                  ariaLabel="Mode ringkasan"
                  value={tabSeg}
                  onChange={setTabSeg}
                  variant="segmented"
                  options={[
                    { value: 'ringkasan', label: 'Ringkasan' },
                    { value: 'pesanan', label: 'Pesanan', badge: 6 },
                    { value: 'shift', label: 'Shift' },
                  ]}
                />
                <V8DropdownActionMenu
                  label="Menu aksi"
                  items={[
                    { id: 'edit', label: 'Ubah data', icon: <Settings className="size-4" />, onSelect: () => {} },
                    { id: 'delete', label: 'Hapus', icon: <Trash2 className="size-4" />, tone: 'destructive', onSelect: () => {} },
                  ]}
                />
              </div>

              <SegmentedTabs
                ariaLabel="Tab underline Passport"
                value={tabLine}
                onChange={setTabLine}
                variant="underline"
                options={[
                  { value: 'harian', label: 'Penjualan Harian', badge: 'Baru', badgeTone: 'critical' },
                  { value: 'menu', label: 'Menu Terlaris', badge: 12, badgeTone: 'success' },
                  { value: 'stok', label: 'Pemakaian Bahan' },
                ]}
              />

              <V8Stepper
                currentStepIndex={1}
                steps={[
                  { id: 's1', label: 'Pilih Menu', description: '4 item dipilih' },
                  { id: 's2', label: 'Pembayaran', description: 'Tunai / QRIS' },
                  { id: 's3', label: 'Cetak Struk', description: 'Selesai' },
                ]}
              />

              <V8Pagination page={page} totalPages={8} onPageChange={setPage} />

              <div className="flex flex-col gap-3">
                <GlassTabletDock
                  items={navItems}
                  activeId={activeNavId}
                  onSelect={setActiveNavId}
                />
                <div className="max-w-sm">
                  <GlassPhoneBottomBar
                    items={navItems.slice(0, 4)}
                    activeId={activeNavId}
                    onSelect={setActiveNavId}
                  />
                </div>
              </div>
            </div>
          </SurfaceCard>

          {/* 6. Data Display */}
          <SurfaceCard title="2D. Data Display — KPI, Badges, Labels, Status Indicator, Avatar, List, Accordion & Table">
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <V8Badge count={39} tone="critical" />
                <V8Badge label="BARU" tone="success" />
                <V8Badge dot tone="brand" />
                <V8Label tone="info">Menunggu</V8Label>
                <V8Label tone="success" variant="solid">Lunas</V8Label>
                <V8Label tone="warning">Stok menipis</V8Label>
                <V8Label tone="critical">Habis</V8Label>
                <V8Label tone="usp">Promo Member</V8Label>
                <V8StatusIndicator tone="success" pulse label="Shift aktif" />
                <V8Avatar name="Arsyila" size="md" status="online" />
                <V8Avatar name="Budi Santoso" size="sm" status="busy" />
              </div>

              <V8Grid columns={3}>
                <KpiSummaryCard
                  label="Omzet Hari Ini"
                  value="Rp 1.840.000"
                  detail="+14% vs kemarin"
                  badgeText="Naik"
                  badgeTone="success"
                  icon={<TrendingUp className="size-4" />}
                />
                <KpiSummaryCard
                  label="Tagihan Lunas"
                  value="48"
                  unit="tagihan"
                  detail="Rata-rata Rp 38.333"
                  icon={<CreditCard className="size-4" />}
                />
                <KpiSummaryCard
                  label="Bahan Menipis"
                  value="39"
                  unit="bahan"
                  detail="Perlu restok segera"
                  badgeText="Pantau"
                  badgeTone="warning"
                  icon={<Boxes className="size-4" />}
                />
              </V8Grid>

              <V8SplitView
                primary={
                  <V8List>
                    <V8ListItem
                      leading={<ZenithServiceIcon id="orders" size={38} />}
                      title="Meja 15 · Kopi Susu Gula Aren"
                      subtitle="10 Nov 2026, 15.04 · 3 item"
                      trailing={<strong className="text-sm font-bold v8-tabular">Rp 78.000</strong>}
                      showChevron
                      onClick={() => {}}
                    />
                    <V8ListItem
                      leading={<ZenithServiceIcon id="shifts" size={38} />}
                      title="Rekap Shift Pagi"
                      subtitle="Kasir: Arsyila · Sedang berjalan"
                      trailing={<StatusBadge tone="success">Aktif</StatusBadge>}
                      showChevron
                      onClick={() => {}}
                    />
                  </V8List>
                }
                secondary={
                  <V8Accordion
                    defaultOpenIds={['a1']}
                    items={[
                      {
                        id: 'a1',
                        title: 'Rincian Pajak & Layanan',
                        subtitle: 'PB1 10% aktif untuk dine-in',
                        content: 'Pajak dihitung otomatis dari subtotal setelah diskon sebelum pembulatan.',
                      },
                      {
                        id: 'a2',
                        title: 'Pengaturan Printer Bluetooth',
                        subtitle: '58mm thermal · Terhubung',
                        content: 'Cetak otomatis aktif setiap kali tagihan berstatus lunas.',
                      },
                    ]}
                  />
                }
              />

              <V8DataTable
                columns={columns}
                rows={DEMO_PRODUCTS}
                rowKey={(row) => row.id}
                regionLabel="Daftar menu contoh"
                responsiveCards
              />
            </div>
          </SurfaceCard>

          {/* 7. Overlays & Filter/Search */}
          <SurfaceCard title="2E & 2F. Overlays (Dialog, Confirm, Bottom Sheet, Side Sheet, Popover, Tooltip) & Filter/Search">
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center gap-2">
                <V8Button variant="outline" onClick={() => setDialogOpen(true)}>
                  Buka Dialog
                </V8Button>
                <V8Button variant="destructive" onClick={() => setConfirmOpen(true)}>
                  Confirmation Dialog
                </V8Button>
                <V8Button variant="secondary" onClick={() => setSheetOpen(true)}>
                  Bottom Sheet
                </V8Button>
                <V8Button variant="primary" onClick={() => setSideSheetOpen(true)}>
                  Side Sheet / Drawer
                </V8Button>
                <V8Popover
                  trigger={({ toggle, ...aria }) => (
                    <V8Button variant="outline" onClick={toggle} {...aria}>
                      Buka Popover
                    </V8Button>
                  )}
                >
                  <p className="text-sm font-bold">Ringkasan Cepat</p>
                  <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
                    Popover Passport menggunakan elevation-02 dan radius 8px.
                  </p>
                </V8Popover>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <V8Button variant="tertiary" leadingIcon={<Sparkles className="size-4" />}>
                      Hover Tooltip
                    </V8Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    Tooltip gelap N800 dengan radius 8px & teks putih Body 3.
                  </TooltipContent>
                </Tooltip>
              </div>

              <V8Divider />

              <V8FilterBar
                searchValue={searchValue}
                onSearchChange={setSearchValue}
                searchPlaceholder="Cari menu, SKU, atau kategori..."
                activeFilterCount={category === 'semua' ? 0 : 1}
                onOpenAdvancedFilters={() => setSheetOpen(true)}
                trailing={
                  <V8SortControl
                    value={sortBy}
                    onChange={setSortBy}
                    options={[
                      { value: 'terlaris', label: 'Paling laris' },
                      { value: 'termurah', label: 'Harga termurah' },
                      { value: 'terbaru', label: 'Terbaru' },
                    ]}
                  />
                }
                chips={
                  <V8CategorySelector
                    value={category}
                    onChange={setCategory}
                    options={[
                      { value: 'semua', label: 'Semua', count: 114 },
                      { value: 'coffee', label: 'Coffee', count: 22 },
                      { value: 'non-coffee', label: 'Non Coffee', count: 15 },
                      { value: 'pastry', label: 'Pastry', count: 12 },
                    ]}
                  />
                }
              />
              <V8SearchResultsBar
                totalCount={DEMO_PRODUCTS.length}
                query={searchValue}
                hasActiveFilters={category !== 'semua'}
                entityLabel="menu"
                onReset={() => {
                  setSearchValue('');
                  setCategory('semua');
                }}
              />
            </div>
          </SurfaceCard>

          {/* 8. Feedback & States */}
          <SurfaceCard title="2G. Feedback — Banners, Progress, Spinner, Skeleton, Empty, Success, Error & Offline">
            <div className="flex flex-col gap-4">
              {showBanner && (
                <V8Banner
                  tone="info"
                  title="Sinkronisasi Stok Otomatis Aktif"
                  message="Setiap transaksi lunas langsung memotong resep bahan baku secara real-time."
                  onDismiss={() => setShowBanner(false)}
                />
              )}
              <V8Banner
                tone="gradient"
                title="Mode Kasir Cepat"
                message="Gunakan tombol Kasir di tengah navigasi bawah untuk transaksi satu ketukan."
              />
              <V8OfflineBanner pendingCount={3} />

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <V8ProgressBar value={68} label="Sinkronisasi data menu" showValue />
                <div className="flex items-center gap-3">
                  <V8Spinner size="md" label="Memuat data" />
                  <span className="text-sm text-[var(--color-text-secondary)]">
                    Memuat transaksi terbaru...
                  </span>
                </div>
              </div>

              <V8Grid columns={3}>
                <V8EmptyState
                  title="Belum ada pesanan"
                  description="Pesanan baru dari Kasir akan muncul otomatis di sini."
                />
                <V8SuccessState
                  title="Pembayaran Berhasil"
                  description="Struk telah dicetak dan stok diperbarui."
                />
                <V8ErrorState
                  title="Gagal memuat laporan"
                  description="Periksa koneksi internet Anda lalu coba kembali."
                  onRetry={() => {}}
                />
              </V8Grid>

              <V8SectionHeader title="Skeleton Loading" />
              <V8Grid columns={2}>
                <V8SkeletonCard />
                <V8SkeletonCard />
              </V8Grid>
            </div>
          </SurfaceCard>

          <GlassContextualToolbar
            visible={false}
            label="2 dipilih"
            actions={<V8Button size="sm">Aksi</V8Button>}
          />
        </V8Container>

        <V8Dialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          title="Detail Outlet"
          description="Contoh modal dialog Passport dengan radius 12px dan elevation-03."
          footer={
            <>
              <V8Button variant="outline" onClick={() => setDialogOpen(false)}>
                Tutup
              </V8Button>
              <V8Button variant="primary" onClick={() => setDialogOpen(false)}>
                Simpan
              </V8Button>
            </>
          }
        >
          <V8SearchField value={searchValue} onChange={setSearchValue} />
        </V8Dialog>

        <V8ConfirmDialog
          open={confirmOpen}
          onClose={() => setConfirmOpen(false)}
          onConfirm={() => setConfirmOpen(false)}
          tone="destructive"
          title="Hapus menu ini?"
          description="Menu yang dihapus tidak dapat dipulihkan dari daftar kasir aktif."
          confirmLabel="Ya, hapus"
        />

        <V8BottomSheet
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          title="Filter Lanjutan"
          subtitle="Radius atas 16px dengan handle bar sesuai spesifikasi Passport"
          footer={
            <V8Button variant="primary" fullWidth onClick={() => setSheetOpen(false)}>
              Terapkan Filter
            </V8Button>
          }
        >
          <p className="text-sm text-[var(--color-text-secondary)]">
            Geser ke bawah pada header atau tekan Escape untuk menutup panel.
          </p>
        </V8BottomSheet>

        <V8SideSheet
          open={sideSheetOpen}
          onClose={() => setSideSheetOpen(false)}
          title="Panel Samping (Adaptif)"
          subtitle="Tampil sebagai Drawer kanan di desktop/tablet, otomatis Bottom Sheet di smartphone."
          footer={
            <V8Button variant="primary" onClick={() => setSideSheetOpen(false)}>
              Selesai
            </V8Button>
          }
        >
          <p className="text-sm text-[var(--color-text-secondary)]">
            Cocok untuk panel detail pesanan atau pengeditan cepat tanpa meninggalkan halaman utama.
          </p>
        </V8SideSheet>
      </div>
    </TooltipProvider>
  );
}
