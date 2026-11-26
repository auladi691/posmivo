> **Diganti Velodrome (2026-11-26).** Isi di bawah adalah arsip Passport/TDS dan tidak berlaku lagi. Acuan aktif: [../DESIGN.md](../DESIGN.md).

# Katalog Komponen — Passport (`tiket.design` / TDS) × Zenith

> **Status: Acuan Resmi & Aktif.** Seluruh komponen reusable diekspor terpusat dari [components/v8/index.ts](../apps/web/components/v8/index.ts) (`@/components/v8`) dan dapat diuji secara interaktif di `/dev/design-system`.

---

## 1. Radius & Elevation Passport

| Level / Token | Nilai | Komponen yang Menggunakan |
| :--- | :--- | :--- |
| `--tds-radius-xs` | `4px` | `FilterChip`, `V8Label` / `StatusBadge`, tag `V8MultiSelect` |
| `--tds-radius-sm` | `6px` | `V8Button` (`size="sm"`), tombol utilitas kompak |
| `--tds-radius-md` | `8px` | `V8Button` (`md`/`lg`), semua Input/Select/Textarea, `SurfaceCard`, `V8Accordion`, `V8Banner`, `Tooltip`, `V8Popover` |
| `--tds-radius-lg` | `12px` | `V8Dialog`, `V8ConfirmDialog`, `KpiSummaryCard` |
| `--tds-radius-xl` (top) | `16px 16px 0 0` | `V8BottomSheet`, `MobileMoreMenuSheet` |
| Mobile Home Zenith Card | `20px–24px` | Kartu ringkasan & grid layanan Beranda mobile |
| `--tds-radius-full` | `999px` | `V8Badge` (`18px`), `V8Avatar`, `V8Switch`, `V8RadioGroup`, `V8IconButton` (`shape="circle"`) |

| Elevasi | Token / Utilitas | Penggunaan |
| :--- | :--- | :--- |
| **00** | `--tds-elevation-00` / `.tds-elev-00` | Kartu datar dengan border `--tds-n200` |
| **01** | `--tds-elevation-01` / `.tds-elev-01` | Kartu terangkat, toolbar aksi |
| **02** | `--tds-elevation-02` / `.tds-elev-02` | Dropdown menu, popover, floating dock |
| **03** | `--tds-elevation-03` / `.tds-elev-03` | Modal dialog, confirmation dialog, toast viewport |

---

## 2. Inventaris 8 Kategori Komponen

### 2A. Actions ([button.tsx](../apps/web/components/v8/button.tsx))
- `V8Button`: varian `primary` (`#0064D2`), `secondary` (`B100/B500`), `tertiary` (ghost biru), `outline`, `destructive` (soft merah), `danger-solid` (`R500`), `invert`, `glass-floating`, `link`; ukuran `sm`/`md`/`lg`; prop `loading`, `disabled`, `leadingIcon`, `trailingIcon`.
- `V8IconButton`: `shape="rounded" | "circle"`, minimal `44×44px` untuk sentuhan.
- `V8ButtonGroup`: pengelompokan tombol terkait tanpa border ganda.
- `V8Link`: tautan teks dengan warna `--tds-text-link` (`#0064D2`) dan fokus aksesibel.
- `V8QuantityControl`: stepper kuantitas `−` / nilai `tabular-nums` / `+`.

### 2B. Form & Input ([form-controls.tsx](../apps/web/components/v8/form-controls.tsx), [select-dropdown.tsx](../apps/web/components/v8/select-dropdown.tsx))
- `V8FormField`: wrapper berlabel dengan `required`, `hint`, `error`, `warning`, `success`, dan propagasi `aria-invalid` / `aria-describedby`.
- `V8TextInput`, `V8Textarea`, `V8SearchField`, `V8NumberInput`, `V8CurrencyInput`, `V8PasswordInput`, `V8PinInput`, `V8TimeInput`, `V8FileUpload`.
- `V8Checkbox` (mendukung `indeterminate`, `readOnly`, `invalid`, animasi bounce `100ms`), `V8RadioGroup` (keyboard arrow navigation), `V8Switch`.
- `V8Select`, `V8MultiSelect` (chip hapus `4px`, pencarian, adaptif menjadi Bottom Sheet di mobile), `V8DropdownActionMenu`.

### 2C. Navigation ([navigation.tsx](../apps/web/components/v8/navigation.tsx), [navigation-extras.tsx](../apps/web/components/v8/navigation-extras.tsx), [tabs-segmented.tsx](../apps/web/components/v8/tabs-segmented.tsx), [app-menus.tsx](../apps/web/components/v8/app-menus.tsx))
- `SegmentedTabs`: mendukung mode **Segmented** dan **Passport Underline** (`3px B400` + badge `default | critical | success`).
- `V8Breadcrumb`, `V8Pagination`, `V8Stepper`.
- `GlassDesktopSidebar`, `GlassTabletDock`, `GlassPhoneBottomBar`, `GlassContextualToolbar`, `MobileMoreMenuSheet`, `TabletMorePopover`.

### 2D. Data Display ([badge-chip.tsx](../apps/web/components/v8/badge-chip.tsx), [data-display.tsx](../apps/web/components/v8/data-display.tsx), [card-kpi.tsx](../apps/web/components/v8/card-kpi.tsx), [data-table.tsx](../apps/web/components/v8/data-table.tsx))
- `V8Badge` (`18px` tetap, dot/angka, outline `2px`), `V8Label` / `StatusBadge` (`4px`, `tint`/`solid`, tone `neutral | info | success | warning | critical | usp`), `FilterChip`, `V8StatusIndicator`.
- `SurfaceCard`, `KpiSummaryCard`, `V8DataTable` (otomatis kartu di layar sempit), `V8Accordion`, `V8List`, `V8ListItem`, `V8Avatar`, `V8Divider`.

### 2E. Overlay ([overlay-dialog-sheet.tsx](../apps/web/components/v8/overlay-dialog-sheet.tsx), [tooltip.tsx](../apps/web/components/ui/tooltip.tsx))
- `V8Dialog` (native `<dialog>`, radius `12px`, `elevation-03`, focus trap, `Escape` & backdrop dismiss).
- `V8ConfirmDialog` (konfirmasi aman/destruktif dengan state `loading`).
- `V8BottomSheet` (radius atas `16px`, handle tarik, judul menyusut saat digulir).
- `V8SideSheet` (drawer kanan di desktop/tablet, otomatis berubah menjadi `V8BottomSheet` pada `< 768px`).
- `V8Popover` & `Tooltip` (Passport dark `#303135`, teks `#FFFFFF`, maks lebar `280px`).

### 2F. Feedback ([states-feedback.tsx](../apps/web/components/v8/states-feedback.tsx), [toast.tsx](../apps/web/components/v8/toast.tsx))
- `V8Banner` (`info`, `success`, `warning`, `error`, `offline`, `gradient`), `V8ToastViewport` (top-layer popover API + pause on hover/focus).
- `V8Spinner`, `V8ProgressBar`, `V8Skeleton`, `V8SkeletonCard`.
- `V8EmptyState`, `V8ErrorState`, `V8SuccessState`, `V8OfflineBanner` (memakai ilustrasi Zenith `StateIllustration`).

### 2G. Filter & Search ([filter-search.tsx](../apps/web/components/v8/filter-search.tsx))
- `V8FilterBar`, `V8CategorySelector`, `V8SortControl`, `V8SearchResultsBar`.

### 2H. Layout & Zenith ([layout-primitives.tsx](../apps/web/components/v8/layout-primitives.tsx))
- `V8Container`, `V8Grid`, `V8PageHeader`, `V8SectionHeader`, `V8SplitView`, `V8ActionToolbar`, `V8StickyBar`.
- `ZenithServiceIcon` (alias resmi dari `MobileServiceIcon`) untuk ikon layanan/menu ekspresif bergaya Zenith.

---

## 3. Matriks 12 Component States

Setiap komponen interaktif mendukung state berikut secara konsisten melalui token Passport:

| State | Perilaku Visual & Semantik |
| :--- | :--- |
| **Default** | Latar `N0`, border `N200`, teks `N800` (atau `B500` + `N0` untuk aksi primer) |
| **Hover** | Perubahan permukaan halus (`--color-background-hover` / `B600`) |
| **Pressed** | Transisi tekan `120ms`, pendalaman warna tanpa pergeseran layout |
| **Focus** | `outline: 2px solid var(--ring)` (`#007CFF`) dengan `outline-offset: 2px` (`:focus-visible`) |
| **Active** | Indikator `B400` (`3px` underline tab atau tint aktif `B100`) |
| **Selected** | Latar `B100`, border `B400`, teks `B600` (`aria-selected` / `aria-pressed`) |
| **Disabled** | Latar `N100`/`N200`, teks/ikon `N400`, `disabled` / `aria-disabled="true"` |
| **Read Only** | Latar `N50`, teks `N700`, border `N200`, `readOnly` tetap dapat difokuskan & dibaca |
| **Loading** | `V8Spinner` + `aria-busy="true"`, cegah klik ganda |
| **Error** | Border `R400`/`R500`, pesan error `R600`, `aria-invalid="true"` |
| **Warning** | Border `O500`, permukaan `Y100`, ikon peringatan |
| **Success** | Border `G500`, permukaan `G100`, ikon centang |
