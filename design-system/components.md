# Sistem Komponen Kanonik — HalmitPOS

Seluruh komponen antarmuka bersama diekspor terpusat dari [apps/web/components/design-system/index.ts](../apps/web/components/design-system/index.ts) (`@/components/design-system`) dan dapat ditinjau secara interaktif pada rute `/dev/design-system`.

## 1. Aturan Konsistensi Global

- Gunakan satu implementasi kanonik untuk fungsi UI yang setara. Jangan membuat tombol, input, kartu, tabel, atau modal versi baru di dalam file halaman.
- Semua komponen interaktif wajib mendukung state: **default, hover, pressed, focus (`:focus-visible`), active, selected, disabled, read-only, loading, error, warning, dan success**.
- Semua komponen wajib mewarisi token dari [apps/web/app/tokens.css](../apps/web/app/tokens.css) sehingga berfungsi otomatis di mode **Terang**, **Gelap**, dan **Sistem**.
- Jika ditemukan inkonsistensi visual pada suatu halaman, perbaiki komponen bersama atau token dasarnya, bukan menambahkan override lokal.

## 2. Katalog Komponen (8 Kategori)

| Kategori | Komponen Ekspor (`@/components/design-system`) | Lokasi Sumber |
| :--- | :--- | :--- |
| **Actions** | `Button`, `IconButton`, `ButtonGroup`, `ActionLink`, `QuantityControl` | `apps/web/components/design-system/button.tsx` |
| **Form Controls** | `FormField`, `TextInput`, `Textarea`, `SearchField`, `NumberInput`, `CurrencyInput`, `PasswordInput`, `PinInput`, `TimeInput`, `FileUpload`, `Checkbox`, `RadioGroup`, `Switch`, `Select`, `MultiSelect`, `DropdownActionMenu` | `apps/web/components/design-system/form-controls.tsx`, `select-dropdown.tsx` |
| **Data Display** | `SurfaceCard`, `KpiSummaryCard`, `DataTable`, `Badge`, `StatusLabel`, `StatusBadge`, `FilterChip`, `StatusIndicator`, `Accordion`, `List`, `ListItem`, `Avatar`, `Divider` | `apps/web/components/design-system/card-kpi.tsx`, `data-table.tsx`, `badge-chip.tsx`, `data-display.tsx` |
| **Navigation** | `ThemeSwitcher`, `LocaleSwitcher`, `FloatingLiquidDock`, `GlassTabletDock`, `GlassPhoneBottomBar`, `GlassContextualToolbar`, `MobileMoreMenuSheet`, `TabletMorePopover`, `SegmentedTabs`, `Breadcrumb`, `Pagination`, `Stepper` | `apps/web/components/design-system/navigation.tsx`, `floating-dock.tsx`, `app-menus.tsx`, `tabs-segmented.tsx`, `navigation-extras.tsx` |
| **Overlays** | `Dialog`, `ConfirmDialog`, `BottomSheet`, `SideSheet`, `Popover`, `Tooltip` (`@/components/ui/tooltip`) | `apps/web/components/design-system/overlay-dialog-sheet.tsx`, `apps/web/components/ui/tooltip.tsx` |
| **Feedback** | `Banner`, `ToastViewport`, `Spinner`, `ProgressBar`, `Skeleton`, `SkeletonCard`, `EmptyState`, `ErrorState`, `SuccessState`, `OfflineBanner` | `apps/web/components/design-system/states-feedback.tsx`, `toast.tsx` |
| **Filter & Search** | `FilterBar`, `CategorySelector`, `SortControl`, `SearchResultsBar` | `apps/web/components/design-system/filter-search.tsx` |
| **Layout** | `Container`, `Grid`, `PageHeader`, `SectionHeader`, `SplitView`, `ActionToolbar` | `apps/web/components/design-system/layout-primitives.tsx` |

## 3. Pola Khusus POS (`apps/web/app/`)

| Pola POS | Modul Sumber | Catatan Kontrak |
| :--- | :--- | :--- |
| Katalog & kartu produk Kasir | `cashier-product-card.module.css`, `product-image.tsx`, `sales.tsx` | Foto produk dibekukan; tombol `+` & seluruh kartu nyaman disentuh (`>= 44px`); tag kategori memakai token `--tag-1..5` |
| Keranjang, tagihan aktif & pembayaran | `open-bills.module.css`, `cashier.css`, `sales.tsx` | Split view `>= 960px`; CTA bayar selalu terlihat; state keranjang terjaga saat rotasi atau ganti tema |
| Pemilih rentang tanggal | `date-range-picker.tsx`, `date-range-picker.module.css` | Preset cepat + kalender kustom; dialog/popover mengikuti tema aktif |
| Grafik analitik & laporan | `dashboard-area-chart.tsx`, `report-area-chart.tsx`, `dashboard-chart.tsx` | Konsumsi penuh token `--chart-*`, `--vd-track`, `--vd-ink-3`, `--vd-surface` di Light dan Dark |
| Layar masuk PIN & Email | `pin-login.tsx`, `pin-login.module.css` | Latar foto fluted-glass hijau + kartu akses adaptif Light & Dark |
| Pratinjau & cetak struk | `receipt/[id]/page.tsx`, `offline/page.tsx` | Permukaan kertas `.receipt` selalu ink-on-white; bar aksi mengikuti tema aplikasi |

## 4. Do & Don't

- **Do**: Gunakan `Button` varian `primary` untuk satu aksi utama per konteks, `secondary`/`outline` untuk aksi pendukung, dan `danger-solid`/`destructive` hanya pada aksi destruktif yang didampingi dialog konfirmasi.
- **Do**: Pasangkan setiap indikator warna status dengan teks atau ikon yang terbaca di kedua tema.
- **Don't**: Jangan membuat elemen `<div onClick>` sebagai tombol; gunakan `<button type="button">` atau `<a href>`.
- **Don't**: Jangan memakai `bg-white`, `text-black`, atau hex literal pada komponen UI baru.
