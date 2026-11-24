# DESIGN.md — Posmivo Design System (Passport × Zenith)

> **Status: Acuan Resmi & Aktif.** Seluruh antarmuka web Posmivo mengikuti sistem desain **Passport (`tiket.design` / TDS)** untuk Foundations, 8 kategori komponen, 12 component states, dan perilaku responsif, **kecuali ikon layanan ekspresif & ilustrasi** yang menggunakan gaya **Zenith**.

---

## 1. Foundations (Passport / TDS)

### Warna & Token
- **Brand & Aksi**:
  - Aksi primer (`--primary` / `TDS_B500`): `#0064D2` — kontras `5.6:1` (WCAG AA) dengan teks putih `#FFFFFF`.
  - Hover/Pressed primer (`--primary-deep` / `TDS_B600`): `#004FA7`.
  - Identitas merek, indikator tab aktif, & focus ring (`--brand-accent` / `TDS_B400`): `#007CFF`.
  - Permukaan tint biru (`--primary-soft` / `TDS_B100`): `#E7F2FF`.
- **Netral & Permukaan (Light Default)**:
  - Kanvas halaman (`--tds-n100`): `#F4F7FE`
  - Permukaan kartu/modal (`--tds-n0`): `#FFFFFF`
  - Field read-only (`--tds-n50`): `#F8F9FD`
  - Teks utama (`--tds-n800`): `#303135`, ikon/sekunder (`--tds-n700`): `#4D4F56`, teks pendukung (`--tds-n600`): `#71747D`, disabled (`--tds-n400`): `#AEB2BE`, border (`--tds-n200`): `#D8DCE8`.
- **Semantik**: Sukses `TDS_G500 (#0BAE54)`, Peringatan `TDS_Y500 (#FAAD14)` / `TDS_O500 (#FF7200)`, Kritis/Bahaya `TDS_R500 (#E52424)`, USP Tosca `TDS_T500 (#10A4AF)`, Aksen Ungu `TDS_P500 (#6B46E3)`.
- **Dark Mode**: Token `[data-theme="dark"]` & `@media (prefers-color-scheme: dark)` sudah selaras dengan skala `TDS_ND0..ND900` (`#0B0C0D` s/d `#F6F6F6`). Pengaturan tema dikunci ke Light (`APPEARANCE_CUSTOMIZATION_ENABLED = false`) hingga diaktifkan kembali.
- Rincian lengkap: [design-system/COLORS.md](design-system/COLORS.md).

### Tipografi
- **Font**: **Plus Jakarta Sans** (display, heading, angka nominal keuangan) & **Inter** (teks operasional, form, tabel). Wajib menggunakan Google Fonts open-source (dilarang memakai aset font proprietary).
- **Skala Responsif**: Mengikuti skala Passport Mobile (`< 840px`: Display `32/38`, H1 `22/28`, H2 `18/24`, H3 `16/22`, Body `14/20`, Small `10/14`) dan Website (`>= 840px`: Display `56/62`, H1 `38/44`, H2 `28/34`, H3 `18/24`, Body `16/22` / `14/20`).
- **Angka Keuangan**: Selalu gunakan `.v8-tabular` (`font-variant-numeric: tabular-nums`).
- Rincian lengkap: [design-system/TYPOGRAPHY.md](design-system/TYPOGRAPHY.md).

### Spacing, Radius, Elevation & Motion
- **Spacing**: Grid `4px` (`--tds-space-0_5` = `2px` hingga `--tds-space-32` = `128px`).
- **Radius Passport**:
  - `4px` (`--tds-radius-xs`): Chip, FilterChip, Label/StatusBadge, tag multi-select.
  - `6px` (`--tds-radius-sm`): Button ukuran `sm`, kontrol kompak.
  - `8px` (`--tds-radius-md`): Button `md`/`lg`, Text/Search/Currency/Select Input, Card standar, Accordion, Banner, Tooltip, Popover.
  - `12px` (`--tds-radius-lg`): Dialog/Modal, Confirm Dialog, kartu analitik.
  - `16px 16px 0 0` (`--tds-radius-xl` top): Bottom Sheet mobile.
  - `20px–24px`: Kartu Beranda mobile bergaya Zenith super-app.
  - `999px` (`--tds-radius-full`): Notification Badge (`18px`), Avatar, Switch, Radio, Icon Button lingkaran.
- **Elevation**: 4 tingkat resmi (`--tds-elevation-00` datar ber-border hingga `--tds-elevation-03` untuk dialog/overlay).
- **Motion**: `checkboxBounce` `100ms`, `press` `120ms`, `popover` `150ms`, `control` `180ms`, `sheetSlide` `200ms`, `stepperFade` `240ms`, `panel`/`sheet` `260ms`. `prefers-reduced-motion` memotong animasi ke `0ms` / statis.
- Rincian lengkap: [design-system/MOTION.md](design-system/MOTION.md).

---

## 2. Katalog Komponen (8 Kategori) & 12 States

Seluruh komponen diekspor dari `apps/web/components/v8/index.ts` (`@/components/v8`) dan ditampilkan secara interaktif di `/dev/design-system`:

1. **Actions**: `V8Button` (`primary`, `secondary`, `tertiary`, `outline`, `destructive`, `danger-solid`, `invert`, `glass-floating`, `link`), `V8IconButton`, `V8ButtonGroup`, `V8Link`, `V8QuantityControl`.
2. **Form & Input**: `V8FormField`, `V8TextInput`, `V8Textarea`, `V8SearchField`, `V8NumberInput`, `V8CurrencyInput`, `V8PasswordInput`, `V8PinInput`, `V8TimeInput`, `V8FileUpload`, `V8RadioGroup`, `V8Checkbox`, `V8Switch`, `V8Select`, `V8MultiSelect`, `V8DropdownActionMenu`.
3. **Navigation**: `SegmentedTabs` (Segmented & Passport Underline `3px B400`), `V8Breadcrumb`, `V8Pagination`, `V8Stepper`, `GlassDesktopSidebar`, `GlassTabletDock`, `GlassPhoneBottomBar`, `MobileMoreMenuSheet`, `TabletMorePopover`.
4. **Data Display**: `SurfaceCard`, `KpiSummaryCard`, `V8DataTable`, `V8Accordion`, `V8List`, `V8ListItem`, `V8Avatar`, `V8Badge`, `V8Label`/`StatusBadge`, `FilterChip`, `V8Divider`, `V8StatusIndicator`.
5. **Overlay**: `V8Dialog`, `V8ConfirmDialog`, `V8BottomSheet`, `V8SideSheet`, `V8Popover`, `Tooltip`.
6. **Feedback**: `V8Banner`, `V8ToastViewport`, `V8Spinner`, `V8ProgressBar`, `V8Skeleton`, `V8SkeletonCard`, `V8EmptyState`, `V8ErrorState`, `V8SuccessState`, `V8OfflineBanner`.
7. **Filter & Search**: `V8FilterBar`, `V8CategorySelector`, `V8SortControl`, `V8SearchResultsBar`.
8. **Layout & Zenith**: `V8Container`, `V8Grid`, `V8PageHeader`, `V8SectionHeader`, `V8SplitView`, `V8ActionToolbar`, `V8StickyBar`, `ZenithServiceIcon` (`MobileServiceIcon`), `StateIllustration`.

**12 Component States Wajib**: `Default`, `Hover`, `Pressed`, `Focus`, `Active`, `Selected`, `Disabled`, `Read Only`, `Loading`, `Error`, `Warning`, `Success`.

Rincian lengkap: [design-system/COMPONENT_SYSTEM.md](design-system/COMPONENT_SYSTEM.md).

---

## 3. Shell Responsif, Navigasi & Zenith Mobile Home

- **Mobile (`< 768px`)**:
  - Bottom navigation **docked** dengan tombol tengah **Kasir** yang terangkat (elevated).
  - Beranda mobile memakai header transparan non-sticky menyatu dengan hero Zenith penuh (`mobile-home-hero.png`, sapaan ramah tanpa avatar berlebih, status outlet aktif).
  - Tidak ada duplikasi menu antara 4 `Akses cepat` (`Kasir`, `Pesanan`, `Shift`, `Ekspor`) dan grid 4×2 (`Menu`, `Stok`, `Laporan`, `Tim`, `Aturan`, `Aktivitas`, `Perangkat`, `Semua`).
  - Ganti outlet ditempatkan rapi di dalam bottom sheet **Semua menu** (dengan ikon layanan Zenith `38×38px`).
- **Tablet (`768px–1199px`)**: Floating bottom dock + `TabletMorePopover`; Kasir split dua panel mulai `960px`.
- **Desktop (`>= 1200px`)**: Sidebar kiri bergrup dengan lebar konsisten dan area kerja utama responsif.
- Rincian lengkap: [design-system/NAVIGATION.md](design-system/NAVIGATION.md).

---

## 4. Batasan Sistem & Proteksi

- Business logic, API, database, pembayaran, keranjang, persediaan, printer thermal, bridge Android, dan perilaku offline tidak diubah oleh pekerjaan visual.
- Foto produk Kasir dan fallback-nya tetap dibekukan sesuai [design-system/ASSETS.md](design-system/ASSETS.md).
- Matriks uji wajib: `320px`, `360/390px`, `768×1024`, `834×1194`, `1024×768`, `1194×834`, `1440×900`, zoom `200%`, fokus keyboard, target sentuh `>= 44px`, safe area, nol overflow horizontal.

---

## 5. Peta Dokumentasi

| Dokumen | Cakupan |
| :--- | :--- |
| [AGENTS.md](AGENTS.md) | Aturan pengerjaan wajib bagi agent & developer |
| [BRAND_GUIDELINES.md](BRAND_GUIDELINES.md) | Identitas brand Posmivo, logo, nada copy, dan aturan Zenith |
| [design-system/COLORS.md](design-system/COLORS.md) | Palet warna Passport TDS, semantik, dan kontras WCAG AA |
| [design-system/TYPOGRAPHY.md](design-system/TYPOGRAPHY.md) | Skala tipografi Mobile/Website Plus Jakarta Sans & Inter |
| [design-system/COMPONENT_SYSTEM.md](design-system/COMPONENT_SYSTEM.md) | Katalog 8 kategori komponen, radius, elevasi, dan 12 states |
| [design-system/NAVIGATION.md](design-system/NAVIGATION.md) | Pola navigasi & layout Mobile, Tablet, dan Desktop |
| [design-system/MOTION.md](design-system/MOTION.md) | Durasi, easing, View Transitions, dan reduced motion |
| [design-system/THEMES.md](design-system/THEMES.md) | Mode terang default dan sinkronisasi dark scale `TDS_ND0..ND900` |
| [design-system/ASSETS.md](design-system/ASSETS.md) | Inventaris logo, ikon Zenith, ilustrasi status, dan aset Android |
| [design-system/ACCESSIBILITY.md](design-system/ACCESSIBILITY.md) | Kontras, keyboard, target sentuh, ARIA, dan matriks uji |
