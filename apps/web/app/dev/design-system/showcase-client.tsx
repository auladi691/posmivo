'use client';

import { StateIllustration, stateArt, type IllustrationState } from '../../ui-illustration';

import { useState } from 'react';
import { posmivoBrand } from '@pos/contracts';
import { rupiah } from '../../lib';
import { DashboardOutlets } from '../../dashboard-outlets';
import {
  ArrowRight,
  Bell,
  Boxes,
  ClipboardList,
  CreditCard,
  Download,
  Home,
  Info,
  LayoutGrid,
  Plus,
  Receipt,
  Settings,
  ShoppingBag,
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
  Accordion,
  ActionToolbar,
  Avatar,
  Badge,
  Banner,
  BottomSheet,
  Breadcrumb,
  Button,
  ButtonGroup,
  CategorySelector,
  Checkbox,
  ConfirmDialog,
  Container,
  CurrencyInput,
  DataTable,
  Dialog,
  Divider,
  DropdownActionMenu,
  EmptyState,
  ErrorState,
  FileUpload,
  FilterBar,
  FormField,
  Grid,
  IconButton,
  StatusLabel,
  ActionLink,
  List,
  ListItem,
  MultiSelect,
  NumberInput,
  OfflineBanner,
  PageHeader,
  Pagination,
  PasswordInput,
  PinInput,
  Popover,
  ProgressBar,
  QuantityControl,
  RadioGroup,
  SearchField,
  SearchResultsBar,
  SectionHeader,
  Select,
  SideSheet,
  SkeletonCard,
  SortControl,
  Spinner,
  SplitView,
  StatusIndicator,
  Stepper,
  SuccessState,
  Switch,
  Textarea,
  TextInput,
  TimeInput,
  MobileServiceIcon,
  type NavItemSpec,
  type TableColumn,
} from '@/components/design-system';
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

const VELODROME_SWATCHES = [
  { token: '--vd-canvas', bg: 'var(--vd-canvas)', fg: 'var(--vd-ink)', label: 'Canvas' },
  { token: '--vd-surface', bg: 'var(--vd-surface)', fg: 'var(--vd-ink)', label: 'Card Surface' },
  { token: '--vd-subtle', bg: 'var(--vd-subtle)', fg: 'var(--vd-ink)', label: 'Subtle / Well' },
  { token: '--vd-track', bg: 'var(--vd-track)', fg: 'var(--vd-ink)', label: 'Border / Track' },
  { token: '--primary', bg: 'var(--primary)', fg: 'var(--primary-foreground)', label: 'Primary Action' },
  { token: '--lime-500', bg: 'var(--lime-500)', fg: 'var(--vd-accent-ink)', label: 'Calypso (sukses)' },
  { token: '--lime-300', bg: 'var(--lime-300)', fg: 'var(--vd-accent-ink)', label: 'Calypso terang' },
  { token: '--violet-500', bg: 'var(--violet-500)', fg: 'var(--vd-ink-inverse)', label: 'Focus & Chart' },
  { token: '--color-success-background', bg: 'var(--color-success-background)', fg: 'var(--color-success-foreground)', label: 'Success Status' },
  { token: '--color-warning-background', bg: 'var(--color-warning-background)', fg: 'var(--color-warning-foreground)', label: 'Warning Status' },
  { token: '--color-critical-background', bg: 'var(--color-critical-background)', fg: 'var(--color-critical-foreground)', label: 'Critical Status' },
  { token: '--color-info-background', bg: 'var(--color-info-background)', fg: 'var(--color-info-foreground)', label: 'Info Status' },
];

const SERVICE_ICON_IDS = [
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
  'support',
  'alert_stock',
  'ok_stock',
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
  const [passwordValue, setPasswordValue] = useState('contoh1234');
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
  const [rowDetail, setRowDetail] = useState<'order' | 'shift' | null>(null);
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

  const columns: TableColumn<DemoProduct>[] = [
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
      summary: true,
      sortValue: (row) => row.price,
      align: 'right',
      tabular: true,
      render: (row) => rupiah(row.price),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <StatusLabel
          tone={row.status === 'active' ? 'success' : row.status === 'low' ? 'warning' : 'critical'}
        >
          {row.status === 'active' ? 'Tersedia' : row.status === 'low' ? 'Menipis' : 'Habis'}
        </StatusLabel>
      ),
    },
  ];

  return (
    <TooltipProvider delayDuration={150}>
      <div className="min-h-dvh bg-[var(--color-background-page)] pb-16 text-[var(--color-text-primary)]">
        <Container className="flex flex-col gap-6 py-6">
          <PageHeader
            title={`${posmivoBrand.name} Design System: Velodrome`}
            subtitle="Foundations, 8 kategori komponen, 12 state, dan perilaku responsif berbasis sistem desain Velodrome."
            breadcrumb={
              <Breadcrumb
                items={[
                  { label: 'Dev', onClick: () => {} },
                  { label: 'Design System', onClick: () => {} },
                  { label: 'Velodrome' },
                ]}
              />
            }
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="primary"
                  size="md"
                  leadingIcon={<Bell className="size-4" />}
                  onClick={() =>
                    feedback.toast
                      ? feedback.toast('Notifikasi menggunakan token elevasi & kontras Velodrome.', {
                          title: 'Notifikasi Velodrome',
                          tone: 'success',
                          action: { label: 'Lihat detail outlet', onClick: () => setDialogOpen(true) },
                        })
                      : feedback.notify(
                          'Notifikasi menggunakan token elevasi & kontras Velodrome.',
                          'success',
                          undefined,
                          { title: 'Notifikasi Velodrome' },
                        )
                  }
                >
                  Uji Toast
                </Button>
              </div>
            }
          />

          {/* Interactive Global State Switcher */}
          <ActionToolbar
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
            title="1. Foundations: Velodrome Tokens"
            subtitle="Palet terang Velodrome: Blue Ribbon, Calypso, Lavender, tipografi Public Sans, radius, dan elevasi."
          >
            <div className="flex flex-col gap-6">
              <div>
                <p className="mb-2 text-xs font-bold uppercase text-[var(--color-text-secondary)]">
                  Semantic Color Tokens (Light)
                </p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
                  {VELODROME_SWATCHES.map((sw) => (
                    <div
                      key={sw.token}
                      className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-background-surface)]"
                    >
                      <div
                        className="flex h-12 items-end justify-between px-3 py-1.5 text-[11px] font-semibold"
                        style={{
                          backgroundColor: sw.bg,
                          color: sw.fg,
                        }}
                      >
                        <span className="truncate">{sw.token}</span>
                      </div>
                      <div className="px-3 py-1.5 text-[11px] font-medium text-[var(--color-text-secondary)]">
                        {sw.label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <Divider />

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <p className="text-xs font-bold uppercase text-[var(--color-text-secondary)]">
                    Typography Scale (Public Sans)
                  </p>
                  <p className="tds-h1">Heading 1: Ringkasan Kedai</p>
                  <p className="tds-h2">Heading 2: Performa Penjualan</p>
                  <p className="tds-h3">Heading 3: Sub Bagian Operasional</p>
                  <p className="tds-body1">Body 1 (16/22): Tombol besar & subheading</p>
                  <p className="tds-body2">Body 2 (14/20): Teks isi utama & input form</p>
                  <p className="tds-body3 text-[var(--color-text-secondary)]">
                    Body 3 (12/16): Label field, helper, dan caption
                  </p>
                  <p className="tds-small text-[var(--color-text-secondary)]">
                    Small (10/14): Badge & label ringkas
                  </p>
                </div>

                <div className="flex flex-col gap-3">
                  <p className="text-xs font-bold uppercase text-[var(--color-text-secondary)]">
                    Radius & Elevation Levels (00–03)
                  </p>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {(
                      [
                        ['Pill', 'tds-elev-00', '999px', 'var(--radius-control)'],
                        ['Input', 'tds-elev-01', '16px', 'var(--radius-md)'],
                        ['Card', 'tds-elev-02', '24px', 'var(--radius-card)'],
                        ['Sheet', 'tds-elev-03', '28px', 'var(--v8-radius-sheet)'],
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
              <Divider />

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="flex flex-col gap-3">
                  <p className="text-xs font-bold uppercase text-[var(--color-text-secondary)]">
                    Spacing Scale (4px Base Rhythm)
                  </p>
                  <div className="flex flex-col gap-2">
                    {(
                      [
                        ['--space-1', '4px', '4px'],
                        ['--space-2', '8px', '8px'],
                        ['--space-3', '12px', '12px'],
                        ['--space-4', '16px', '16px'],
                        ['--space-5', '24px', '24px'],
                        ['--space-6', '32px', '32px'],
                        ['--space-7', '48px', '48px'],
                      ] as const
                    ).map(([tok, val, w]) => (
                      <div key={tok} className="flex items-center gap-3 text-xs">
                        <code className="w-20 shrink-0 text-[var(--color-text-secondary)]">{tok}</code>
                        <span
                          className="h-3 rounded-full bg-[var(--lime-500)]"
                          style={{ width: w }}
                          aria-hidden="true"
                        />
                        <span className="v8-tabular font-medium text-[var(--color-text-primary)]">{val}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  <p className="text-xs font-bold uppercase text-[var(--color-text-secondary)]">
                    Icon Sizes & Stroke Rhythm (Lucide 1.75)
                  </p>
                  <div className="flex flex-wrap items-end gap-4">
                    {([16, 18, 20, 24] as const).map((px) => (
                      <div
                        key={px}
                        className="flex flex-col items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-background-subtle)] px-4 py-3"
                      >
                        <ShoppingBag width={px} height={px} strokeWidth={1.75} aria-hidden="true" />
                        <span className="v8-tabular text-[11px] font-medium text-[var(--color-text-secondary)]">
                          {px}px
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </SurfaceCard>

          {/* 2. Service Icons */}
          <SurfaceCard
            title="POS Service Iconography"
            subtitle="Ikon modul operasional untuk navigasi cepat dan tampilan ringkas ponsel."
          >
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-4">
                {SERVICE_ICON_IDS.map((iconId) => (
                  <div key={iconId} className="flex w-16 flex-col items-center gap-1.5 text-center">
                    <MobileServiceIcon id={iconId} size={48} variant="service" />
                    <span className="text-[11px] font-semibold text-[var(--color-text-secondary)]">
                      {iconId}
                    </span>
                  </div>
                ))}
              </div>
              <Divider label="Pintasan beranda" />
              <div className="flex flex-wrap items-center gap-4">
                {(['cashier', 'orders', 'shifts', 'export_csv'] as const).map((iconId) => (
                  <div key={iconId} className="flex w-16 flex-col items-center gap-1.5 text-center">
                    <MobileServiceIcon id={iconId} size={46} variant="quick" />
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
            title="2A. Actions: Button, Icon Button, Button Group, Link & Quantity Stepper"
            subtitle="Varian resmi Velodrome (Primary, Secondary, Tertiary, Outline, Destructive, Danger Solid, Invert) dengan state aktif."
          >
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="primary" disabled={isDisabled} loading={isLoading} leadingIcon={<Plus className="size-4" />}>
                  Primary
                </Button>
                <Button variant="secondary" disabled={isDisabled} loading={isLoading}>
                  Secondary
                </Button>
                <Button variant="tertiary" disabled={isDisabled}>
                  Tertiary
                </Button>
                <Button variant="secondary" disabled={isDisabled} leadingIcon={<Download className="size-4" />}>
                  Outline
                </Button>
                <Button variant="destructive" disabled={isDisabled} leadingIcon={<Trash2 className="size-4" />}>
                  Danger Soft
                </Button>
                <Button variant="danger-solid" disabled={isDisabled}>
                  Danger Solid
                </Button>
                <span className="rounded-[var(--radius-md)] bg-[image:var(--vd-gradient-violet)] p-1">
                  <Button variant="invert" size="sm" disabled={isDisabled}>
                    Invert
                  </Button>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <IconButton aria-label="Notifikasi" variant="secondary" disabled={isDisabled} loading={isLoading}>
                  <Bell className="size-4" />
                </IconButton>
                <IconButton aria-label="Tambah" variant="primary" shape="circle" disabled={isDisabled}>
                  <Plus className="size-4" />
                </IconButton>
                <ButtonGroup attached ariaLabel="Aksi tampilan">
                  <Button variant="secondary" size="sm" disabled={isDisabled}>
                    Harian
                  </Button>
                  <Button variant="secondary" size="sm" disabled={isDisabled}>
                    Mingguan
                  </Button>
                  <Button variant="secondary" size="sm" disabled={isDisabled}>
                    Bulanan
                  </Button>
                </ButtonGroup>
                <QuantityControl value={qty} onChange={setQty} disabled={isDisabled} />
                <ActionLink
                  href="#actions"
                  disabled={isDisabled}
                  trailingIcon={<ArrowRight className="size-3.5" />}
                >
                  Lihat laporan
                </ActionLink>
              </div>
            </div>
          </SurfaceCard>

          {/* 4. Form & Input */}
          <SurfaceCard
            title="2B. Form & Input: Text, Search, Currency, Number, Password, PIN, Select, Multi-Select, Radio, Checkbox, Switch, Time & Upload"
          >
            <Grid columns={2}>
              <FormField
                label="Nama Outlet"
                required
                error={isError ? 'Nama outlet wajib diisi' : undefined}
                warning={isWarning ? 'Pastikan sesuai nama di struk' : undefined}
                success={isSuccess ? 'Nama outlet tersedia' : undefined}
                hint="Ditampilkan pada struk dan header aplikasi"
              >
                <TextInput
                  value={outletName}
                  onChange={(e) => setOutletName(e.target.value)}
                  disabled={isDisabled}
                  readOnly={isReadOnly}
                  validationState={validationState}
                />
              </FormField>

              <FormField label="Harga Jual (Currency)">
                <CurrencyInput
                  value={priceValue}
                  onValueChange={setPriceValue}
                  disabled={isDisabled}
                  readOnly={isReadOnly}
                  validationState={validationState}
                />
              </FormField>

              <FormField label="Stok Minimum (Number)">
                <NumberInput
                  value={stockNumber}
                  onValueChange={setStockNumber}
                  unit="porsi"
                  disabled={isDisabled}
                  readOnly={isReadOnly}
                  validationState={validationState}
                />
              </FormField>

              <FormField label="Kata Sandi">
                <PasswordInput
                  value={passwordValue}
                  onChange={(e) => setPasswordValue(e.target.value)}
                  disabled={isDisabled}
                  readOnly={isReadOnly}
                  validationState={validationState}
                />
              </FormField>

              <FormField label="Outlet Aktif (Select)">
                <Select
                  value={selectedOutlet}
                  onChange={setSelectedOutlet}
                  searchable
                  disabled={isDisabled}
                  invalid={isError}
                  options={[
                    { value: 'utama', label: 'Cila Store · Pusat', description: 'Shift aktif' },
                    { value: 'barat', label: 'Cila Store · Cabang Barat' },
                    { value: 'selatan', label: 'Cila Store · Cabang Selatan' },
                  ]}
                />
              </FormField>

              <FormField label="Akses Peran (Multi Select)">
                <MultiSelect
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
              </FormField>

              <FormField label="Jam Buka Shift (Time)">
                <TimeInput
                  value={timeValue}
                  onChange={(e) => setTimeValue(e.target.value)}
                  disabled={isDisabled}
                  readOnly={isReadOnly}
                  validationState={validationState}
                />
              </FormField>

              <FormField label="PIN Kasir (4 Digit)">
                <PinInput
                  value={pinValue}
                  onChange={setPinValue}
                  length={4}
                  disabled={isDisabled}
                  invalid={isError}
                />
              </FormField>

              <FormField label="Catatan Pesanan (Textarea)">
                <Textarea
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  disabled={isDisabled}
                  readOnly={isReadOnly}
                  validationState={validationState}
                />
              </FormField>

              <FormField label="Logo Struk (File Upload)">
                <FileUpload
                  fileName={uploadedName}
                  loading={isLoading}
                  disabled={isDisabled}
                  error={isError ? 'Ukuran berkas melebihi 2 MB' : undefined}
                  onSelectFile={(f) => setUploadedName(f.name)}
                  onClear={() => setUploadedName(null)}
                />
              </FormField>
            </Grid>

            <Divider className="my-5" />

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="flex flex-col gap-1">
                <Checkbox
                  checked={includeTax}
                  onChange={setIncludeTax}
                  label="Termasuk pajak PB1 10%"
                  disabled={isDisabled}
                  readOnly={isReadOnly}
                  invalid={isError}
                />
                <Checkbox
                  checked={false}
                  indeterminate={indeterminateCheck}
                  onChange={() => setIndeterminateCheck((p) => !p)}
                  label="Pilih sebagian item (Indeterminate)"
                  disabled={isDisabled}
                  readOnly={isReadOnly}
                />
              </div>
              <RadioGroup
                name="demo-order-type"
                value={radioValue}
                onChange={setRadioValue}
                variant="card"
                disabled={isDisabled}
                invalid={isError}
                options={[
                  { value: 'dine_in', label: 'Makan di tempat', description: 'Pilih nomor meja' },
                  { value: 'take_away', label: 'Take away', description: 'Tanpa meja' },
                ]}
              />
              <Switch
                checked={autoPrint}
                onChange={setAutoPrint}
                label="Cetak struk otomatis"
                description="Langsung cetak setelah pembayaran lunas"
                disabled={isDisabled}
              />
            </div>
          </SurfaceCard>

          {/* 5. Navigation */}
          <SurfaceCard title="2C. Navigation: Tabs, Segmented, Stepper, Pagination, Dropdown & Adaptive Nav">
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
                <DropdownActionMenu
                  label="Menu aksi"
                  items={[
                    { id: 'edit', label: 'Ubah data', icon: <Settings className="size-4" />, onSelect: () => {} },
                    { id: 'delete', label: 'Hapus', icon: <Trash2 className="size-4" />, tone: 'destructive', onSelect: () => {} },
                  ]}
                />
              </div>

              <div className="max-w-full overflow-x-auto pb-1">
                <SegmentedTabs
                  ariaLabel="Tab underline Velodrome"
                  value={tabLine}
                  onChange={setTabLine}
                  variant="underline"
                  options={[
                    { value: 'harian', label: 'Penjualan Harian', badge: 'Baru', badgeTone: 'critical' },
                    { value: 'menu', label: 'Menu Terlaris', badge: 12, badgeTone: 'success' },
                    { value: 'stok', label: 'Pemakaian Bahan' },
                  ]}
                />
              </div>

              <div className="max-w-full overflow-x-auto pb-1">
                <Stepper
                  currentStepIndex={1}
                  steps={[
                    { id: 's1', label: 'Pilih Menu', description: '4 item dipilih' },
                    { id: 's2', label: 'Pembayaran', description: 'Tunai / QRIS' },
                    { id: 's3', label: 'Cetak Struk', description: 'Selesai' },
                  ]}
                />
              </div>

              <Pagination page={page} totalPages={8} onPageChange={setPage} />

              <div className="flex max-w-full flex-col gap-3">
                <div className="max-w-full overflow-x-auto pb-1">
                  <GlassTabletDock
                    items={navItems}
                    activeId={activeNavId}
                    onSelect={setActiveNavId}
                  />
                </div>
                <div className="w-full max-w-sm">
                  <GlassPhoneBottomBar
                    items={navItems.slice(0, 4)}
                    activeId={activeNavId}
                    onSelect={setActiveNavId}
                  />
                </div>
              </div>
            </div>
          </SurfaceCard>

          <section aria-label="Contoh data outlet">
            <DashboardOutlets context="galeri-outlet" summary={{
              outlets: ['Melati', 'Kenanga', 'Mawar', 'Anggrek', 'Flamboyan'].map((name, i) => ({ id: `demo-${i}`, name: `Contoh · ${name}`, revenue: String((i + 1) * 100000), profit: String((i + 1) * 20000) })),
              revenue: 1500000, profit: 300000,
            }} />
          </section>
          {/* 6. Data Display */}
          <SurfaceCard title="2D. Data Display: KPI, Badges, Labels, Status Indicator, Avatar, List, Accordion & Table">
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <Badge count={39} tone="critical" />
                <Badge label="BARU" tone="success" />
                <Badge dot tone="brand" />
                <StatusLabel tone="info">Menunggu</StatusLabel>
                <StatusLabel tone="success" variant="solid">Lunas</StatusLabel>
                <StatusLabel tone="warning">Stok menipis</StatusLabel>
                <StatusLabel tone="critical">Habis</StatusLabel>
                <StatusLabel tone="usp">Promo Member</StatusLabel>
                <StatusIndicator tone="success" pulse label="Shift aktif" />
                <Avatar name="Arsyila" size="md" status="online" />
                <Avatar name="Budi Santoso" size="sm" status="busy" />
              </div>

              <Grid columns={3}>
                <KpiSummaryCard
                  label="Omzet Hari Ini"
                  value="Rp1.840.000"
                  detail="+14% vs kemarin"
                  badgeText="Naik"
                  badgeTone="success"
                  icon={<TrendingUp className="size-4" />}
                />
                <KpiSummaryCard
                  label="Tagihan Lunas"
                  value="48"
                  unit="tagihan"
                  detail="Rata-rata Rp38.333"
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
              </Grid>

              <SplitView
                primary={
                  <List>
                    <ListItem
                      leading={<MobileServiceIcon id="orders" size={38} />}
                      title="Meja 15 · Kopi Susu Gula Aren"
                      subtitle="10 Nov 2026, 15.04 · 3 item"
                      trailing={<strong className="text-sm font-bold v8-tabular">Rp78.000</strong>}
                      showChevron
                      onClick={() => setRowDetail('order')}
                    />
                    <ListItem
                      leading={<MobileServiceIcon id="shifts" size={38} />}
                      title="Rekap Shift Pagi"
                      subtitle="Kasir: Arsyila · Sedang berjalan"
                      trailing={<StatusBadge tone="success">Aktif</StatusBadge>}
                      showChevron
                      onClick={() => setRowDetail('shift')}
                    />
                  </List>
                }
                secondary={
                  <Accordion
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

              <DataTable
                columns={columns}
                rows={DEMO_PRODUCTS}
                rowKey={(row) => row.id}
                regionLabel="Daftar menu contoh"
                mobileLayout="compare"
              />
            </div>
          </SurfaceCard>

          {/* 7. Overlays & Filter/Search */}
          <SurfaceCard title="2E & 2F. Overlays (Dialog, Confirm, Bottom Sheet, Side Sheet, Popover, Tooltip) & Filter/Search">
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="secondary" onClick={() => setDialogOpen(true)}>
                  Buka Dialog
                </Button>
                <Button variant="destructive" onClick={() => setConfirmOpen(true)}>
                  Confirmation Dialog
                </Button>
                <Button variant="secondary" onClick={() => setSheetOpen(true)}>
                  Bottom Sheet
                </Button>
                <Button variant="primary" onClick={() => setSideSheetOpen(true)}>
                  Side Sheet / Drawer
                </Button>
                <Popover
                  trigger={({ toggle, ...aria }) => (
                    <Button variant="secondary" onClick={toggle} {...aria}>
                      Buka Popover
                    </Button>
                  )}
                >
                  <p className="text-sm font-bold">Ringkasan Cepat</p>
                  <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
                    Popover Velodrome menggunakan elevasi mengambang dan radius 22px.
                  </p>
                </Popover>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="tertiary" leadingIcon={<Info className="size-4" />}>
                      Hover Tooltip
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    Tooltip kontras tinggi dengan radius membulat & teks ringkas.
                  </TooltipContent>
                </Tooltip>
              </div>

              <Divider />

              <FilterBar
                searchValue={searchValue}
                onSearchChange={setSearchValue}
                searchPlaceholder="Cari menu, SKU, atau kategori..."
                activeFilterCount={category === 'semua' ? 0 : 1}
                onOpenAdvancedFilters={() => setSheetOpen(true)}
                trailing={
                  <SortControl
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
                  <CategorySelector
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
              <SearchResultsBar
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
          <SurfaceCard title="Ilustrasi status Posmivo">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {(Object.keys(stateArt) as IllustrationState[]).map((state) => (
                <figure key={state} className="flex flex-col items-center text-center">
                  <StateIllustration state={state} compact />
                  <figcaption className="text-xs">{state}</figcaption>
                </figure>
              ))}
            </div>
          </SurfaceCard>

          <SurfaceCard title="2G. Feedback: Banners, Progress, Spinner, Skeleton, Empty, Success, Error & Offline">
            <div className="flex flex-col gap-4">
              {showBanner && (
                <Banner
                  tone="info"
                  title="Sinkronisasi Stok Otomatis Aktif"
                  message="Setiap transaksi lunas langsung memotong resep bahan baku secara real-time."
                  onDismiss={() => setShowBanner(false)}
                />
              )}
              <Banner
                tone="gradient"
                title="Mode Kasir Cepat"
                message="Gunakan tombol Kasir di tengah navigasi bawah untuk transaksi satu ketukan."
              />
              <OfflineBanner pendingCount={3} />

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <ProgressBar value={68} label="Sinkronisasi data menu" showValue />
                <div className="flex items-center gap-3">
                  <Spinner size="md" label="Memuat data" />
                  <span className="text-sm text-[var(--color-text-secondary)]">
                    Memuat transaksi terbaru...
                  </span>
                </div>
              </div>

              <Grid columns={3}>
                <EmptyState
                  title="Belum ada pesanan"
                  description="Pesanan baru dari Kasir akan muncul otomatis di sini."
                />
                <SuccessState
                  title="Pembayaran Berhasil"
                  description="Struk telah dicetak dan stok diperbarui."
                />
                <ErrorState
                  title="Gagal memuat laporan"
                  description="Periksa koneksi internet kamu lalu coba kembali."
                  onRetry={() => {}}
                />
              </Grid>

              <SectionHeader title="Skeleton Loading" />
              <Grid columns={2}>
                <SkeletonCard />
                <SkeletonCard />
              </Grid>
            </div>
          </SurfaceCard>

          <GlassContextualToolbar
            visible={false}
            label="2 dipilih"
            actions={<Button size="sm">Aksi</Button>}
          />
        </Container>

        <Dialog open={rowDetail !== null} onClose={() => setRowDetail(null)}
          title={rowDetail === 'order' ? 'Detail pesanan contoh' : 'Rekap shift contoh'}>
          {rowDetail === 'order' ? <><strong>Meja 15 · Kopi Susu Gula Aren</strong><p>10 Nov 2026, 15.04 · 3 item</p><p>Total: Rp78.000</p></> : <><strong>Rekap shift pagi</strong><p>Kasir: Arsyila</p><StatusBadge tone="success">Aktif</StatusBadge></>}
        </Dialog>
        <Dialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          title="Detail Outlet"
          description="Contoh modal dialog Velodrome dengan radius 28px dan elevasi Velodrome."
          footer={
            <>
              <Button variant="secondary" onClick={() => setDialogOpen(false)}>
                Tutup
              </Button>
              <Button variant="primary" onClick={() => setDialogOpen(false)}>
                Simpan
              </Button>
            </>
          }
        >
          <SearchField value={searchValue} onChange={setSearchValue} />
        </Dialog>

        <ConfirmDialog
          open={confirmOpen}
          onClose={() => setConfirmOpen(false)}
          onConfirm={() => setConfirmOpen(false)}
          tone="destructive"
          title="Hapus menu ini?"
          description="Menu yang dihapus tidak dapat dipulihkan dari daftar kasir aktif."
          confirmLabel="Ya, hapus"
        />

        <BottomSheet
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          title="Filter Lanjutan"
          subtitle="Radius atas 28px dengan grabber bar sesuai spesifikasi Velodrome"
          footer={
            <Button variant="primary" fullWidth onClick={() => setSheetOpen(false)}>
              Terapkan Filter
            </Button>
          }
        >
          <p className="text-sm text-[var(--color-text-secondary)]">
            Geser ke bawah pada header atau tekan Escape untuk menutup panel.
          </p>
        </BottomSheet>

        <SideSheet
          open={sideSheetOpen}
          onClose={() => setSideSheetOpen(false)}
          title="Panel Samping (Adaptif)"
          subtitle="Tampil sebagai Drawer kanan di desktop/tablet, otomatis Bottom Sheet di smartphone."
          footer={
            <Button variant="primary" onClick={() => setSideSheetOpen(false)}>
              Selesai
            </Button>
          }
        >
          <p className="text-sm text-[var(--color-text-secondary)]">
            Cocok untuk panel detail pesanan atau pengeditan cepat tanpa meninggalkan halaman utama.
          </p>
        </SideSheet>
      </div>
    </TooltipProvider>
  );
}
