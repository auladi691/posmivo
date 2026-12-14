# Sistem Komponen Kanonik — HalmitPOS

Seluruh komponen antarmuka bersama diekspor terpusat dari [apps/web/components/design-system/index.ts](../apps/web/components/design-system/index.ts) (`@/components/design-system`) dan dapat ditinjau secara interaktif pada rute `/dev/design-system`.

## 1. Aturan Konsistensi Global

- Gunakan satu implementasi kanonik untuk fungsi UI yang setara. Jangan membuat tombol, input, kartu, tabel, atau modal versi baru di dalam file halaman.
- Semua komponen interaktif wajib mendukung state: **default, hover, pressed, focus (`:focus-visible`), active, selected, disabled, read-only, loading, error, warning, dan success**.
- Semua komponen wajib mewarisi token dari [apps/web/app/tokens.css](../apps/web/app/tokens.css) sehingga tampil konsisten di mode **Terang**, satu-satunya mode tampilan Posmivo.
- Jika ditemukan inkonsistensi visual pada suatu halaman, perbaiki komponen bersama atau token dasarnya, bukan menambahkan override lokal.

## 2. Katalog Komponen (8 Kategori)

| Kategori | Komponen Ekspor (`@/components/design-system`) | Lokasi Sumber |
| :--- | :--- | :--- |
| **Actions** | `Button`, `IconButton`, `ButtonGroup`, `ActionLink`, `QuantityControl` | `apps/web/components/design-system/button.tsx` |
| **Form Controls** | `FormField`, `TextInput`, `Textarea`, `SearchField`, `NumberInput`, `CurrencyInput`, `PasswordInput`, `PinInput`, `TimeInput`, `FileUpload`, `Checkbox`, `RadioGroup`, `Switch`, `Select`, `MultiSelect`, `DropdownActionMenu` | `apps/web/components/design-system/form-controls.tsx`, `select-dropdown.tsx` |
| **Data Display** | `SurfaceCard`, `KpiSummaryCard`, `DataTable`, `Badge`, `StatusLabel`, `StatusBadge`, `FilterChip`, `StatusIndicator`, `Accordion`, `List`, `ListItem`, `Avatar`, `Divider` | `apps/web/components/design-system/card-kpi.tsx`, `data-table.tsx`, `badge-chip.tsx`, `data-display.tsx` |
| **Navigation** | `LocaleSwitcher`, `FloatingLiquidDock`, `GlassTabletDock`, `GlassPhoneBottomBar`, `GlassContextualToolbar`, `MobileMoreMenuSheet`, `TabletMorePopover`, `SegmentedTabs`, `Breadcrumb`, `Pagination`, `Stepper` | `apps/web/components/design-system/navigation.tsx`, `floating-dock.tsx`, `app-menus.tsx`, `tabs-segmented.tsx`, `navigation-extras.tsx` |
| **Overlays** | `Dialog`, `ConfirmDialog`, `BottomSheet`, `SideSheet`, `Popover`, `Tooltip` (`@/components/ui/tooltip`) | `apps/web/components/design-system/overlay-dialog-sheet.tsx`, `apps/web/components/ui/tooltip.tsx` |
| **Feedback** | `Banner`, `ToastViewport`, `Spinner`, `ProgressBar`, `Skeleton`, `SkeletonCard`, `EmptyState`, `ErrorState`, `SuccessState`, `OfflineBanner` | `apps/web/components/design-system/states-feedback.tsx`, `toast.tsx` |
| **Filter & Search** | `FilterBar`, `CategorySelector`, `SortControl`, `SearchResultsBar` | `apps/web/components/design-system/filter-search.tsx` |
| **Layout** | `Container`, `Grid`, `PageHeader`, `SectionHeader`, `SplitView`, `ActionToolbar` | `apps/web/components/design-system/layout-primitives.tsx` |

### Field formulir

Varian utama adalah **rounded filled input**: latar `--vd-field`, radius `--radius-sm`, tinggi `44px`, tanpa border saat diam, label tetap di atas. Fokus memakai latar `--vd-surface` dan outline `2px` `--ring`. Read-only tidak berisi dan bergaris putus-putus. Disabled memakai `--vd-subtle`. Error memakai border `--color-critical-foreground` serta pesan berikon. Aturan ini berlaku di [form-fields.css](../apps/web/app/form-fields.css), satu sumber untuk `FormField` dan pembungkus lama `.field` (`Field`, `CurrencyField`, `PasswordField` di `apps/web/app/components.tsx`). Jangan menambal gaya field per halaman.

`FormField` menerima satu kontrol langsung, `label`, `hint`, `required`, `optional`, dan pesan `error`, `warning`, atau `success` (urutan prioritas). Bantuan tetap terlihat ketika ada pesan; `aria-describedby` dari pemanggil tetap dipertahankan. Label memakai `htmlFor`, ID kontrol, atau ID otomatis. Tulis pesan yang menjelaskan cara memperbaiki nilai, bukan hanya warna. Validasi browser tampil sebagai pesan inline, bukan gelembung bawaan.

**Penanda wajib/opsional:** field wajib tidak diberi tanda; field opsional diberi `(opsional)` di label (`optional` pada `FormField`, otomatis untuk `Field`/`CurrencyField` dengan `required={false}` kecuali pilihan select). Jangan memakai tanda bintang.

**Error server:** `api()` menyertakan `fieldErrors` (dari `details` zod respons 4xx). `Form` di `page.tsx` meneruskannya lewat `FormErrorsProvider`. Field dengan `name` yang sama menampilkan pesan inline, fokus pindah ke field bermasalah pertama, isian tidak direset, dan pesan hilang saat pengguna mengetik. Ringkasan tetap tampil di atas tombol simpan. Saat menyimpan, tombol menampilkan spinner dan menolak kiriman ganda; fokus kembali ke tombol bila gagal.

`TextInput`, `Textarea`, dan `NativeSelect` meneruskan ref ke elemen HTML. Pakai atribut native seperti `name`, `autoComplete`, `min`, dan `max` sesuai tipe kontrol. `TextInput.leadingAddon` dan `trailingAddon` menempatkan satuan atau aksi di samping input; beri tombol nama aksesibel dan `type="button"`. `NativeSelect` menerima `<option>` dan `<optgroup>` untuk pemilih bawaan perangkat; `Select` tetap tersedia untuk daftar kustom.

`FieldGroup legend="Harga"` mengelompokkan field terkait dalam `fieldset`. Kolom mengikuti lebar kontainer tanpa mengubah urutan fokus. Untuk PIN, berkas, checkbox, dan radio, gunakan kontrol khusus agar interaksi bawaan tetap terjaga. Tes kontrak: `pnpm --filter @pos/web test components/design-system/form-controls.test.tsx`.

## 3. Pola Khusus POS (`apps/web/app/`)

| Pola POS | Modul Sumber | Catatan Kontrak |
| :--- | :--- | :--- |
| Katalog & kartu produk Kasir | `cashier-product-card.module.css`, `product-image.tsx`, `sales.tsx` | Foto produk asli dibekukan. Untuk demo, pilih foto produk berlatar putih bersih. Gradasi pastel hanya di bawah foto, mengikuti jenis menu, dengan nama dan harga gelap. Tombol `+` & seluruh kartu nyaman disentuh (`>= 44px`); tag kategori memakai token `--tag-1..5`. Menu habis abu-abu, tanpa badge Habis atau aksi tambah; status tetap terbaca oleh pembaca layar. |
| Tagihan aktif di Kasir | `open-bills.tsx`, `open-bills.module.css` | Tab tersendiri; setiap tagihan berupa kartu persegi 1:1, bukan baris daftar. |
| Keranjang, tagihan aktif & pembayaran | `open-bills.module.css`, `cashier.css`, `sales.tsx` | Split view `>= 960px`; CTA bayar selalu terlihat; state keranjang terjaga saat rotasi |
| Pemilih rentang tanggal | `date-range-picker.tsx`, `date-range-picker.module.css` | Preset cepat + kalender kustom; dialog/popover memakai token Light |
| Grafik analitik & laporan | `dashboard-area-chart.tsx`, `report-area-chart.tsx`, `dashboard-chart.tsx` | Konsumsi penuh token `--chart-*`, `--vd-track`, `--vd-ink-3`, `--vd-surface` |
| Layar masuk PIN & Email | `pin-login.tsx`, `pin-login.module.css` | `AuthFrame` dengan ilustrasi kasir dan form inline untuk akun, PIN, pendaftaran, serta pemulihan |
| Pratinjau & cetak struk | `receipt/[id]/page.tsx`, `offline/page.tsx` | Permukaan kertas `.receipt` selalu ink-on-white; bar aksi memakai token Light |

## 4. Do & Don't

- **Do**: Gunakan `Button` varian `primary` untuk satu aksi utama per konteks, `secondary` untuk aksi pendamping, `tertiary` untuk penekanan rendah, dan `destructive`/`danger-solid` untuk menghapus atau membatalkan data (`danger-solid` di langkah konfirmasi dialog). Peran lengkap: [DESIGN.md](../DESIGN.md#buttons).
- **Do**: Pasangkan setiap indikator warna status dengan teks atau ikon yang terbaca.
- **Don't**: Jangan membuat elemen `<div onClick>` sebagai tombol; gunakan `<button type="button">` atau `<a href>`.
- **Don't**: Jangan memakai `bg-white`, `text-black`, atau hex literal pada komponen UI baru.
