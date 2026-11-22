# design-system/COMPONENT_SYSTEM.md

Aturan ini berlaku untuk komponen web Posmivo saat ini. Gunakan token yang sama saat menambah halaman.

## Spesifikasi visual aktif

- **Tombol**. Radius pill penuh, tinggi interaksi minimal 44 px, jarak label dan ikon 8–10 px. Tombol utama memakai `--primary` dengan label putih. Tombol sekunder memakai permukaan putih atau tint dan garis 1 px `--color-border-button`. Tombol ikon memakai ukuran sentuh yang sama dan nama aksesibel.
- **Border**. Default tombol memakai `--color-border-button` yang mengikuti `--color-border-subtle` (light `#D8DCE8`). Gunakan `--color-border-control` (`#C9D1E0`) untuk batas field dan `--color-border-emphasis` untuk indikator seperti titik PIN atau mode kontras tinggi. Search yang terbuka memakai radius pill. Pertahankan ring fokus, teks label, state disabled, dan tanda error.
- **Panel dan dialog**. Pilih radius panel dari token. Susun CTA berjarak, gunakan label eksplisit, dan biarkan baris aksi membungkus pada lebar sempit. Batasi blur ke permukaan navigasi yang dirancang untuknya.
- **Login**. Foto kopi memenuhi panel kiri dengan `object-fit: cover`. Teks putih satu kalimat ditempatkan di bagian atas foto di atas lapisan gelap. Form tetap di kanan pada layar lebar dan berpindah ke bawah foto kompak pada lebar ≤700 px. Tombol PIN berbentuk lingkaran. Pusatkan logo, judul, nama outlet, dan petunjuk pada mode PIN.
- **Aset**. Gunakan `public/images/illustrations` untuk ilustrasi status dan `navigation-icon.tsx` untuk ikon tujuan. Rendering foto produk Kasir mengikuti pembekuan aset. Fokus, sentuhan, dan reflow mengikuti panduan aksesibilitas.

## Prinsip disetujui

- **shadcn/ui sebagai foundation komponen** (Radix + Tailwind + `cn()`; `components.json` tersedia untuk regenerasi).
- Komponen dibangun di atas lapis semantik token (lihat COLORS.md), bukan nilai langsung.

## Audit status quo (fakta kode saat ini)

### Lapisan yang hidup

| Lapisan | Lokasi | Status |
| --- | --- | --- |
| v8 (in-house) | `components/v8/*` + `lib/v8/*` (theme, i18n id/en, motion, scroll) | Dipakai luas via barrel; jangan dianggap final |
| shadcn/ui | hanya `components/ui/tooltip.tsx` yang masih dipakai | Dipakai `page.tsx` + `v8/providers.tsx` |
| CSS legacy | `styles.css` (12.238 baris), `app-pages.css` (1.613), `app-shell.css` (983), `cashier-pilot.css` (1.132), `mobile-v4.css` (2.274), `v8-components.css` (608), 9 module css | Masih menggaya sebagian besar UI operasional |

### Duplikasi per fungsi

| Fungsi | Implementasi aktif |
| --- | --- |
| Tombol | V8Button/V8IconButton + `.button/.primary` (styles.css) + `.mbsBtn*` (mobile-v4.css) |
| Select | V8Select + SelectControl (app + module css) |
| Overlay | V8BottomSheet/V8Dialog + MobileBottomSheet (mobile-primitives.tsx) + native `<dialog>` |
| Badge/status | StatusBadge/FilterChip (v8) + `.badge` legacy |
| Skeleton | V8Skeleton/V8SkeletonCard + pola shimmer legacy |

### Specificity dan cascade

- `globals.css` mendeklarasikan `@layer theme, base, legacy, components, utilities`; legacy sengaja kalah dari components, utilities menang semuanya.
- `!important` tersebar: `app-pages.css` 45, `cashier-pilot.css` 38, `styles.css` 18, `v8-components.css` 12, `mobile-v4.css` 7, `app-shell.css` 2. Tidak ada id selector di file utama.

### Grafik dependensi (runtime)

- v8 internal: `app-menus` → `navigation`; `card-kpi` → `badge-chip`; `states-feedback` → `button`; sisanya mandiri; semua diekspor barrel `components/v8/index.ts`.
- `lib/v8` dipakai lintas app dan v8: theme (settings/page/layout), i18n, motion (sales, dashboard, overlay/toast/navigation/button), scroll (components.tsx).
- App-level: `lib.ts`, `components.tsx`, `feedback.tsx`, `mobile-primitives.tsx` adalah hub dengan konsumen terbanyak.
- Dependensi paket aktif: tailwindcss 4, shadcn (CSS), radix-ui (tooltip), lucide-react, recharts, motion, cn/clsx/tailwind-merge; `class-variance-authority` tanpa pemakai sejak primitif shadcn lama dihapus.

### Proteksi (jangan dihapus)

Ilustrasi (`ui-illustration.tsx` + `public/images/illustrations/`), foto produk Kasir (`product-image.tsx` + menu-book/products), preset aksen outlet, `offline-uat-server.ts`, seluruh business logic/API/DB/printer/offline.

## Rekomendasi konsolidasi (DRAFT, menunggu persetujuan)

1. Tetapkan inventaris komponen shadcn yang dibutuhkan (button, input, select, dialog/sheet, table, tabs, badge, toast, skeleton, dropdown-menu, popover, dsb) lalu regenerasi via `components.json`.
2. Petakan setiap komponen v8/legacy ke komponen shadcn penggantinya per halaman, mulai dari halaman dengan konsumen terbanyak; tiap langkah diuji per matriks breakpoint.
3. Satu sistem per fungsi: tombol, select, overlay, badge, skeleton; legacy dimatikan bertahap setelah konsumennya nol.
4. Token semantik (Uber Base style) menjadi satu-satunya sumber warna; `!important` dihapus saat konflik layernya beres.
5. Tema: pertahankan mekanisme Light/Dark/System yang sudah ada (lihat THEMES.md) dan mapping-nya ke mirror token shadcn.
6. Setelah konsumen nol: lepas `class-variance-authority` (dan radix-ui bila tooltip ikon diganti), arsipkan CSS legacy.

## Karakter komponen arah lama — Concept C "ink-button system" (21 Nov 2026) — **SUPERSEDED**

> Bagian ini mencatat arah desain 21 November. Gunakan spesifikasi visual aktif di atas untuk pekerjaan berikutnya.

Fakta implementasi 21 Nov (di atas pola berikut, yang kini live):

- **Selected state disatukan**: semua pola segmented/tab/chip/preset (`aria-pressed`, `.selected`) memakai **fill ink solid + teks invers** — dashboard `.segmented`, `.reportPresets`, `.categoryTiles`, `.tabs`, `.statusFilter`, `.settingsNavTabs`, `.orderTypes`, `.discountTypeSelector`, `.percentPresetBtn`, `.splitModeSelector`, `.printerIssueTabs`, `.notificationTabs`, `.receiptPreviewPills`, preset diskon/split/guest/table choice. Tidak ada lagi selected "soft" yang hidup.
- **Hover ink**: `color-mix(--primary 88%, --primary-foreground)` (bukan black-mix) — bekerja di light & dark.
- **Header tabel di-flatten** (`.thPill`, header Menu terlaris): tanpa kapsul ber-border ganda; divider tipis per baris.
- **Shadow dekoratif dihapus**: kartu KPI/tile aktif/hover, `inventorySetup/Selection`, chip kategori kasir — `--shadow-card: none` berlaku nyata.
- **Warna hardcode dibersihkan** lintas `styles.css`/`mobile-v4.css` (daftar di COLORS.md).
- **Topbar minimal**: jaringan/printer = indikator pasif; Notifikasi + Shift = 2 aksi; kontrol tema kontekstual.
- **CTA per kelompok** diaudit live: Ringkasan 2, Kasir checkout 1, Laporan 2, Pesanan/Persediaan/Menu & resep baris ≤2 (sisanya overflow `Lainnya`), Tim 1, Jejak 1. Satu deviasi tercatat: klaster utilitas logo Pengaturan memuat 3 tombol pemilihan bertone samar (tanpa primary) — dicatat sebagai pengecualian fungsional, bukan kelompok CTA promosi.

Judul spesifikasi pemilik: **"Rounded, chunky, segmented, ink-button system"** — konsisten, ala Uber, dibangun untuk kecepatan dan operasi nyata. Implementasi tetap di atas foundation shadcn/ui (prinsip disetujui); karakter dipetakan ke variant:

- **Primary button (ink)**: light = hitam solid + teks putih; dark = putih + teks hitam. Radius membulat, label semibold, icon boleh di kanan (contoh "Bayar sekarang →"), padding horizontal luas. Tanpa orange/gradient/warna dekoratif.
- **Secondary**: surface netral + teks foreground utama + border halus; tidak lebih dominan dari primary ("Tambah ke keranjang +").
- **Ghost/tertiary**: surface + border ("Tagihan aktif").
- **Destructive**: merah terkendali — light: latar merah sangat pucat + teks merah AA; dark: latar merah gelap ("Batalkan").
- **Segmented control**: kapsul horizontal; item aktif fill solid ink (light hitam/teks putih; dark putih/teks hitam); transisi halus.
- **Chips/status**: pill kecil (Aktif/Selesai/Draft/Refund); netral untuk status biasa, semantik bila bermakna; **warna bukan satu-satunya pembeda** — label selalu ada.
- **Input/dropdown**: lebar horizontal, radius rounded, border tipis, placeholder muted, icon search kiri, chevron kanan; **tanpa shadow dekoratif/glass** pada field operasional.
- **Icon buttons**: rounded square; light = abu muda + icon hitam, dark = charcoal + icon putih; icon 24–28px, **bidang sentuh ≥44px**.
- **Tabel transaksi**: padat sederhana (No/Produk/Qty/Subtotal/Status), header abu sangat muda (light) / charcoal lebih terang (dark), divider tipis, tanpa shadow/gradient; tetap mendukung sorting/filtering/pagination untuk data besar.
- **Product card (Kasir)**: foto atas, nama, harga rupiah, tombol tambah rounded-square ink (putih→hitam di dark); proporsi foto konsisten; nama/harga tidak tertimpa; jumlah kolom mengikuti ruang (tablet/desktop lebih banyak kolom, phone ringkas). **Foto produksi tidak diubah** (freeze tetap berlaku).
- **KPI card**: icon kecil + label + angka dominan + indikator tren semantik (contoh: Total Penjualan Rp 4.286.500 +12,6% · Transaksi 127 +8,5% · Pelanggan 96 +5,2%); Tren Penjualan = line chart satu warna (ink) dengan gridline tipis, tooltip/periode/legend tetap didukung.
- **Action hierarchy**: maksimal **1 primary + 2 secondary** terlihat per kelompok; sisanya via overflow.
- **Topbar operasional**: outlet aktif, online/offline, printer, sinkronisasi, shift — sesuai data aktual yang tersedia (konsisten dengan topbar berjalan).

Preview live semua pola di atas: [brand-exploration/konsep-final.html](brand-exploration/konsep-final.html).

## Karakter komponen per kandidat lama (diarsipkan — DRAFT — 20 Nov 2026)

Implementasi tetap di atas foundation shadcn/ui (prinsip disetujui); tiga kandidat berbeda pada karakter visual yang dipetakan ke variant shadcn:

| Dimensi | A · Ledger | B · Craft | C · Volt |
| --- | --- | --- | --- |
| Radius | button 6 / card 8 | pill 999 / card 18 | button 10 / card 20 |
| Elevasi | hairline 1px, tanpa shadow | shadow hangat samar 2 lapis | border chunky + shadow gelap tipis |
| Button utama | bg brand + teks kontras AA | bg terracotta pill + shadow | **ink-button** (bg ink + teks invers) |
| Tabs | underline 2px aksen | segmen pill pada track surface-2 | segmen kotak radius 8, aktif coral |
| Badge | pill tinted (bg 100 + ink 600) | pill tinted lembut | badge bersudut 8px (bukan pill) |
| Divider tabel | solid 1px | **dashed** (gaya garis struk) | solid 1px gelap |
| Densitas | tertinggi (baris 44–48px) | lega (padding +) | menengah, KPI oversized |
| Target sentuh | min 44px semua kandidat | min 44px | min 44px |

Sample yang sudah dirender per kandidat di halaman eksplorasi: kartu katalog produk (kategori, nama, harga, satu aksi tambah 44px, thumbnail placeholder — foto produksi tidak disentuh), kartu KPI dashboard (nilai + delta + sparkline), tabel laporan, form, status, dan mock navigasi tablet/phone.
