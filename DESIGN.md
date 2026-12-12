---
version: velodrome-2.0
name: Posmivo-Velodrome-design-system
description: Sistem desain operasional Velodrome untuk Posmivo (Web, Mobile WebView, dan APK Android). Mengikuti struktur dan disiplin ruang DESIGN-apple.md dengan warna mode terang saja, tipografi Public Sans, dan aturan bisnis milik Posmivo. Permukaan datar dan tenang membuat angka keuangan, tombol kasir, dan foto produk tampil jernih tanpa dekorasi berlebih.

colors:
  primary: "#1d65f3"
  primary-deep: "#154fc4"
  primary-soft: "#e8f1ff"
  primary-focus: "#1d65f3"
  on-primary: "#ffffff"
  ink: "#112444"
  ink-muted-80: "#445772"
  ink-muted-48: "#526480"
  canvas: "#f3f7fc"
  canvas-surface: "#ffffff"
  canvas-subtle: "#f2f6fc"
  canvas-well: "#edf3fb"
  field: "#e8eff9"
  hairline: "#dfe8f5"
  border-control: "#7989a2"
  surface-black: "#0e0e0e"
  status-success-fg: "#174e68"
  status-success-bg: "#e5f5fa"
  status-warning-fg: "#8a5a00"
  status-warning-bg: "#fbf1d9"
  status-critical-fg: "#a12b25"
  status-critical-bg: "#fce9e7"
  status-critical-action: "#c2362f"
  status-info-fg: "#154fc4"
  status-info-bg: "#e8f1ff"

typography:
  hero-display:
    fontFamily: "Geist, system-ui, -apple-system, sans-serif"
    fontSize: "clamp(2rem, 3.4vw, 2.75rem)"
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: -0.035em
  page-title:
    fontFamily: "Geist, system-ui, -apple-system, sans-serif"
    fontSize: "clamp(1.375rem, 2vw, 1.75rem)"
    fontWeight: 600
    lineHeight: 1.22
    letterSpacing: -0.03em
  metric-amount:
    fontFamily: "Geist, system-ui, -apple-system, sans-serif"
    fontSize: "clamp(1.875rem, 2.6vw, 2.5rem)"
    fontWeight: 500
    lineHeight: 1.0
    letterSpacing: -0.04em
    fontVariantNumeric: tabular-nums
  section-title:
    fontFamily: "Geist, system-ui, -apple-system, sans-serif"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 1.32
    letterSpacing: -0.015em
  card-title:
    fontFamily: "Geist, system-ui, -apple-system, sans-serif"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: -0.01em
  body-strong:
    fontFamily: "Geist, system-ui, -apple-system, sans-serif"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.45
    letterSpacing: -0.01em
  body:
    fontFamily: "Geist, system-ui, -apple-system, sans-serif"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: 0
  supporting:
    fontFamily: "Geist, system-ui, -apple-system, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: 0
  button-primary:
    fontFamily: "Geist, system-ui, -apple-system, sans-serif"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: 0
  caption:
    fontFamily: "Geist, system-ui, -apple-system, sans-serif"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: 0
  nav-link:
    fontFamily: "Geist, system-ui, -apple-system, sans-serif"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: 0
  table-head:
    fontFamily: "Geist, system-ui, -apple-system, sans-serif"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: 0
  badge:
    fontFamily: "Geist, system-ui, -apple-system, sans-serif"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: 0

rounded:
  none: 0px
  xs: 10px
  sm: 12px
  md: 16px
  lg: 18px
  card: 24px
  sheet: 28px
  pill: 999px
  full: 999px

spacing:
  xxs: 4px
  xs: 8px
  sm: 12px
  md: 16px
  lg: 24px
  xl: 32px
  xxl: 48px
  section: 64px

components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button-primary}"
    rounded: "{rounded.pill}"
    minHeight: 44px
    padding: 0 20px
  button-primary-active:
    transform: "scale(0.95)"
  button-primary-focus:
    outline: "2px solid {colors.primary-focus}"
    outlineOffset: 2px
  button-secondary-pill:
    backgroundColor: "{colors.canvas-surface}"
    textColor: "{colors.ink}"
    typography: "{typography.button-primary}"
    rounded: "{rounded.pill}"
    minHeight: 44px
    padding: 0 18px
  button-icon-circular:
    backgroundColor: "{colors.canvas-surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    size: 44px
  utility-card:
    backgroundColor: "{colors.canvas-surface}"
    textColor: "{colors.ink}"
    typography: "{typography.card-title}"
    rounded: "{rounded.card}"
    paddingDesktop: 24px
    paddingPhone: 16px
  cashier-product-card:
    backgroundColor: "{colors.canvas-surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    mediaFit: cover
  search-input:
    backgroundColor: "{colors.canvas-surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.pill}"
    minHeight: 44px
    padding: 0 16px
  sidebar-desktop:
    backgroundColor: "{colors.canvas-surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sheet}"
    collapsedWidth: 80px
  floating-dock:
    backgroundColor: "var(--vd-glass-fill)"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    minTouchTarget: 44px
  modal-sheet:
    backgroundColor: "{colors.canvas-surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sheet}"
    padding: 24px
---

# DESIGN.md: Sistem Desain Velodrome Posmivo

> **Override POS dan admin toko, 11 Des 2026:** mode Terang saja, Public Sans lokal, Blue Ribbon `#1D65F3`, Orange `#F05C06`, Calypso `#287192`, Lavender `#C78BFF`, tombol sekunder dan text field tanpa border saat diam, kartu tanpa bingkai dekoratif, gutter ponsel `12px`, dan splash awal minimal 5 detik hingga animasi selesai. Ketentuan tiga tema, Geist, lime, hero hijau, dan splash singkat di bawah tidak berlaku untuk POS. Status kerja: [checkpoint POS](docs/SESSION_POS_LIGHT_2026-12-11.md).
>
> Status: Acuan visual resmi dan aktif untuk seluruh aplikasi Posmivo (Web, Mobile WebView, dan shell Android). Implementasi token executable ada di [apps/web/app/tokens.css](apps/web/app/tokens.css), kontrak lengkap di [design-system/foundations.md](design-system/foundations.md), [design-system/design-tokens.md](design-system/design-tokens.md), [design-system/layout.md](design-system/layout.md), [design-system/themes.md](design-system/themes.md), [BRAND_GUIDELINES.md](BRAND_GUIDELINES.md), dan [checkpoint Velodrome](docs/references/velodrome/README.md).

## Overview

Antarmuka **Posmivo** (*Smart POS for Every Business*, namespace internal `posmivo`) memadukan **disiplin ruang dan kejelasan utilitas bergaya Apple** dengan **palet, tema, dan ketangguhan operasional Velodrome**. UI chrome mundur ke belakang agar data shift, nominal rupiah, kontrol kasir cepat, dan foto menu tampil langsung terbaca sepanjang jam kerja di ruang terang maupun redup.

Seperti `DESIGN-apple.md`, sistem ini membedakan dua mode permukaan:
- **Permukaan utilitas operasional** (Beranda, Kasir, Pesanan, Shift & kas, Menu, Persediaan, Laporan, Pengaturan): kartu datar tanpa bayangan berat, padding dalam konsisten (`24px` desktop/tablet, `16px` ponsel), hierarki angka presisi, kontrol terkait dalam satu baris bila muat, dan tinggi kartu mengikuti isi tanpa ruang kosong dipaksakan.
- **Permukaan pemasaran & hero** (`apps/marketing/` dan hero Beranda): foto lebar berkarakter dengan ruang lega dan kontras tinggi; pada Beranda, hero fluted-glass hijau menyatu halus ke kanvas halaman.

**Karakteristik utama:**
- Permukaan tenang berbasis warna Posmivo: kanvas `#f3f7fc` + kartu `#ffffff`, hanya mode Terang, tanpa inversi otomatis.
- Satu hierarki aksi yang tegas: aksi primer Blue Ribbon (`#1D65F3` dengan teks putih), aksi pendamping `--primary-soft` dengan label `--primary-deep`, dan focus ring `--ring` (`#1D65F3`).
- Tipografi tunggal **Geist** dengan tracking negatif pada judul/nominal besar dan `tabular-nums` wajib untuk setiap angka uang dan tabel.
- Elevasi minimal: kartu utilitas datar (`box-shadow: none` pada Beranda), `backdrop-filter` hanya untuk dock mengambang dan overlay fungsional.
- Micro-interaction konsisten: `transform: scale(0.95)` saat tekan, durasi singkat `120–260ms`, dan turun ke `0ms` saat `prefers-reduced-motion: reduce`.
- Identitas logo bulat dari folder `logo/`, satu varian untuk tampilan Terang, termasuk saat sidebar diciutkan ([panduan brand](BRAND_GUIDELINES.md)).

## Colors

> **Cakupan:** Posmivo hanya memakai mode **Terang** ([design-system/themes.md](design-system/themes.md)). Satu sumber token: `apps/web/app/tokens.css`, dengan `color-scheme: light` di `:root` dan `<meta name="color-scheme" content="only light">`. Seluruh pasangan teks/latar memenuhi WCAG 2.2 AA (`>= 4.5:1` teks normal, `>= 3:1` teks besar & batas kontrol); `scripts/audit-design-system.mjs` memeriksa 29 pasangan Light.

### Brand & Accent
- **Aksi primer Blue Ribbon** (`--primary` `#1d65f3`, label `--primary-foreground` putih, hover/pressed `--primary-deep` `#154fc4`): tombol utama, pill navigasi aktif, tombol bayar.
- **Fokus** (`--ring` `#1d65f3`): focus ring keyboard (`:focus-visible`) dan tautan.
- **Grafik** (`--chart-1..5`): Blue Ribbon `#1d65f3`, Orange `#f05c06`, Calypso `#287192`, Lavender `#c78bff`, Blue Ribbon deep `#154fc4`.
- **Teks di permukaan berwarna** memakai `--primary-deep`, bukan `--primary` (`#1d65f3` di atas `#e8f1ff` hanya `4.39:1`).

### Surface
| Peran | Token CSS | Nilai | Penggunaan |
| :--- | :--- | :--- | :--- |
| Kanvas halaman | `--vd-canvas` | `#f3f7fc` | Latar dasar seluruh layar |
| Permukaan kartu | `--vd-surface` | `#ffffff` | Kartu KPI, panel, modal, tabel |
| Permukaan terangkat | `--vd-elevated` | `#ffffff` | Popover, dialog, menu aksi |
| Permukaan sekunder | `--vd-subtle` | `#f2f6fc` | Header tabel, track segmen, sub-panel |
| Sumur / well | `--vd-well` | `#edf3fb` | Inset ringkasan di dalam kartu |
| Field input | `--vd-field` | `#e8eff9` | Latar field formulir terisi |
| Hitam pekat chrome | `--vd-black` | `#0e0e0e` | Pill kontras tinggi di atas foto hero |

### Text
| Peran | Token CSS | Nilai | Penggunaan |
| :--- | :--- | :--- | :--- |
| Teks utama | `--vd-ink` | `#112444` | Judul, nominal utama, label aktif |
| Teks sekunder | `--vd-ink-2` | `#445772` | Deskripsi, isi pendukung |
| Teks tersier / metadata | `--vd-ink-3` | `#526480` | Label kecil, waktu, subjudul (lulus WCAG AA >= 4.5:1) |
| Teks inversi | `--vd-ink-inverse` | `#ffffff` | Teks di atas tombol primer dan danger-solid |

### Hairlines, Borders & Status
- **Pemisah & track** (`--vd-track` `#dfe8f5`): pemisah halus, track meteran, latar tombol nonaktif.
- **Batas kontrol** (`--color-border-control` `#7989a2`): batas kontrol dengan kontras non-teks `>= 3:1`.
- **Status semantik** (selalu dipasangkan dengan ikon atau teks, bukan warna saja):
  - **Sukses**: `#174e68` di atas `#e5f5fa` (keluarga Calypso). Palet pemilik tidak punya hijau, jadi sukses selalu dipasangkan ikon centang.
  - **Peringatan**: `#8a5a00` di atas `#fbf1d9`.
  - **Kritis / Error**: `#a12b25` di atas `#fce9e7`; aksi solid `--color-critical-action` `#c2362f`.
  - **Informasi**: `#154fc4` di atas `#e8f1ff`.

### Peran warna tombol
| Peran | Isi | Label | Hover / pressed |
| :--- | :--- | :--- | :--- |
| Primary | `--primary` `#1d65f3` | `--primary-foreground` putih | `--primary-deep` `#154fc4` |
| Secondary | `--primary-soft` `#e8f1ff`, tanpa border | `--primary-deep` | `--tds-b200` `#cee2ff` |
| Tertiary | transparan | `--vd-ink` | `--color-background-hover` |
| Destructive | `--color-critical-background` `#fce9e7`, tanpa border | `--color-critical-foreground` `#a12b25` | `brightness(0.95)` / `0.9` |
| Danger-solid | `--color-critical-action` `#c2362f` | `--vd-ink-inverse` | `brightness(0.95)` / `0.9` |
| Link | tanpa isi | `--primary-deep` | garis bawah |
| Disabled | `--vd-track` | `--vd-ink-3` | tidak berubah |

### Brand Gradient
**Tanpa gradien dekoratif pada permukaan UI.** Kedalaman atmosfer pada hero Beranda berasal dari foto (`/images/velodrome/hero-pos.webp`) yang memudar lembut ke `var(--vd-canvas)`. Gradien hanya dipakai sangat terbatas pada isian bar/meter data dan tidak pernah sebagai latar kartu atau tombol generik.

## Typography

### Font Family
- **Keluarga tunggal**: **Geist** (`next/font/google`, bobot `300`, `400`, `500`, `600`, `700`, termasuk italic `600` untuk sapaan hero). Tidak memakai Inter, Plus Jakarta Sans, atau font campuran lain.
- **OpenType / angka**: Wajib `font-variant-numeric: tabular-nums` (`.v8-tabular`) pada semua nominal rupiah, jumlah item, jam, persentase, dan kolom tabel agar angka rata vertikal saat dipindai.

### Hierarchy

| Token | Ukuran | Bobot | Line Height | Letter Spacing | Penggunaan |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `{typography.hero-display}` | `clamp(2rem, 3.4vw, 2.75rem)` | 600 | 1.08 | `-0.035em` | Sapaan hero Beranda |
| `{typography.metric-amount}` | `clamp(1.875rem, 2.6vw, 2.5rem)` | 500 | 1.00 | `-0.04em` | Nominal penjualan & angka KPI utama (`tabular-nums`) |
| `{typography.page-title}` | `clamp(1.375rem, 2vw, 1.75rem)` | 600 | 1.22 | `-0.03em` | Judul halaman operasional |
| `{typography.section-title}` | `18px` (`1.125rem`) | 600 | 1.32 | `-0.015em` | Judul seksi & grup |
| `{typography.card-title}` | `16px` (`1rem`) | 600 | 1.35 | `-0.01em` | Judul kartu utilitas & dialog |
| `{typography.body-strong}` | `15px` (`0.9375rem`) | 600 | 1.45 | `-0.01em` | Penekanan inline & nama produk |
| `{typography.body}` | `15px` (`0.9375rem`) | 400 | 1.55 | `0` | Paragraf utama, input formulir |
| `{typography.supporting}` | `14px` (`0.875rem`) | 400 | 1.50 | `0` | Deskripsi, kontrol sekunder, teks tombol utilitas |
| `{typography.button-primary}` | `14px` (`0.875rem`) | 600 | 1.25 | `0` | Label tombol primer & CTA |
| `{typography.caption}` | `13px` (`0.8125rem`) | 400 | 1.45 | `0` | Keterangan kartu, label sumbu, subtitle |
| `{typography.nav-link}` | `13px` (`0.8125rem`) | 500 | 1.20 | `0` | Item sidebar & dock navigasi |
| `{typography.table-head}` | `12px` (`0.75rem`) | 600 | 1.35 | `0` | Header kolom tabel |
| `{typography.badge}` | `12px` (`0.75rem`) | 500 | 1.20 | `0` | Pill delta, badge status |

### Principles
- **Tracking negatif di ukuran display & nominal.** Judul besar (`>= 18px`) dan angka KPI memakai letter-spacing negatif (`-0.015em` hingga `-0.04em`) agar rapat dan tegas. Jangan gunakan tracking negatif di ukuran `<= 13px`.
- **Bobot 600 untuk judul, 500 untuk nominal/navigasi, 400 untuk isi.** Hindari bold berlebihan (`700`) di seluruh layar.
- **Skala berbasis `rem` dan `clamp()`.** Wajib mendukung zoom browser `200%` dan penskalaan teks OS tanpa teks terpotong atau bertabrakan.

## Layout

### Spacing System
- **Unit dasar:** `4px` / `8px`. Token resmi: `--space-1` `4px` · `--space-2` `8px` · `--space-3` `12px` · `--space-4` `16px` · `--space-5` `24px` · `--space-6` `32px` · `--space-7` `48px` · `--space-8` `64px`.
- **Padding dalam kartu utilitas:** `--space-5` (`24px`) pada desktop dan tablet, `--space-4` (`16px`) pada ponsel (`< 768px`). Tidak boleh `0px` atau berbeda-beda antar kartu dalam grid yang sama.
- **Jarak bawah header & baris kontrol:** `--space-5` (`24px`) antara baris kontrol Beranda (`.vdHomeControls`) dan grid kartu di bawahnya. Kontrol terkait (pemilih tanggal, CTA **Buka kasir**, filter) sejajar dalam satu baris selama muat dan menjaga jarak konsisten saat terbungkus.
- **Gutter grid kartu:** `16px` pada tablet (`768px–1199px`), `20px` pada desktop (`>= 1200px`), `12px` pada ponsel.

### Grid & Container
- **Desktop (`>= 1200px`):** Sidebar kiri mengambang (`.vdSidebar`, dapat diciutkan menjadi rel ikon `80px`) + area kerja fleksibel; grid Beranda 12 kolom (3 kartu sejajar di baris atas).
- **Tablet (`768px–1199px`):** Grid Beranda 6 kolom (2 kartu sejajar); Kasir memakai split view katalog + keranjang; dock bawah tidak menimpa isi.
- **Ponsel (`< 768px`):** Tumpukan 1 kolom dengan kurasi konten utama dan dock bawah yang terpisah dari area gulir.
- **Kontrak Beranda & ruang dock:** Saat dock bawah aktif (`data-home-dock`), shell menggunakan grid 2 baris (`minmax(0, 1fr) auto`) dengan tinggi `100vh` (ditingkatkan ke `100dvh` via `@supports (height: 100dvh)` agar tetap aman di Android WebView 95). Area gulir berakhir tepat di atas dock sehingga grafik dan kartu terakhir tidak pernah tertimpa bilah navigasi bawah. Tinggi tiap kartu mengikuti isi (`align-self: start; height: auto`). Detail lengkap ada di [design-system/layout.md](design-system/layout.md#kontrak-beranda).

### Whitespace Philosophy
Ruang kosong melayani keterbacaan angka dan kecepatan ketuk kasir. Kartu ringkasan tidak dipaksa setinggi layar; tiap kartu berhenti rapi setelah baris data terakhir dengan padding `24px` (`16px` ponsel) di keempat sisi. Label grafik, badge, dan tooltip tetap di dalam batas kartu dan tidak pernah meluber keluar tepi.

## Elevation & Depth

| Level | Perlakuan | Penggunaan |
| :--- | :--- | :--- |
| Datar (Utilitas) | Tanpa bayangan (`box-shadow: none`), kontras permukaan `#ffffff` di atas `#f3f7fc` | Kartu KPI Beranda, sel data, panel utilitas |
| Ambient halus | `--shadow-card` lembut hanya bila perlu pemisahan kontrol melayang | Kontrol topbar Kasir, kartu mengambang di atas kanvas |
| Backdrop blur | `backdrop-filter: blur(24px) saturate(185%)` pada `--vd-glass-fill` | Dock navigasi bawah liquid glass, popover melayang |

**Filosofi bayangan.** Jangan menumpuk bayangan tebal pada kartu utilitas, tombol, atau teks. Pemisahan utama datang dari kontras warna permukaan (`#f3f7fc` vs `#ffffff`).

## Shapes

### Border Radius Scale

| Token | Nilai | Penggunaan |
| :--- | :--- | :--- |
| `{rounded.none}` | `0px` | Hero full-bleed, pembatas penuh, kertas struk cetak |
| `{rounded.xs}` | `10px` | Chip ikon kecil di header kartu |
| `{rounded.sm}` | `12px` | Thumbnail kecil, item menu dropdown |
| `{rounded.md}` | `14px–16px` | Input formulir multi-kolom, textarea, preset tombol multi-baris |
| `{rounded.lg}` | `18px` | Kartu produk Kasir, inset panel di dalam kartu, mini-card tagihan aktif |
| `{rounded.card}` | `24px` (`--radius-card`) | Kartu konten utama, kartu KPI Beranda, kartu tabel |
| `{rounded.sheet}` | `28px` (`--v8-radius-sheet`) | Bottom sheet, dialog utama, sidebar mengambang |
| `{rounded.pill}` | `999px` (`--radius-pill`) | Tombol aksi satu baris, input pencarian, tab pill, filter chip, badge status |
| `{rounded.full}` | `999px / 50%` | Tombol ikon melingkar (`44 × 44px`), bingkai avatar/logo outlet |

### Photography Geometry
- **Hero Beranda:** Foto fluted-glass full-bleed (`/images/velodrome/hero-pos.webp`) menyatu lembut ke `--vd-canvas`.
- **Foto produk Kasir (Dilindungi):** Aset di `apps/web/public/images/products/` dan `menu-book/` dibekukan. Kartu menu Kasir menampilkan foto penuh (`object-fit: cover`) dengan scrim bawah pada browser modern, dan permukaan solid kontras tinggi di bawah foto pada fallback WebView lama agar nama & harga selalu terbaca. Jangan kembali ke `object-fit: contain`.
- **Aset brand (Dilindungi):** Logo dan ilustrasi di [design-system/ASSETS.md](design-system/ASSETS.md) tidak diganti atau diinversi otomatis.

## Components

Semua kontrol bersama memakai satu sumber kanonik di `apps/web/components/design-system/`. Halaman tidak membuat varian tombol, dialog, atau tabel sendiri.

### Navigation
- **`sidebar-desktop`** — Sidebar kiri mengambang (`>= 1200px`), radius `28px`, menampilkan logo bulat Posmivo dan grup navigasi; dapat diciutkan menjadi rel ikon `80px`.
- **`floating-dock`** — Dock bawah liquid glass (`< 1200px`), target sentuh `>= 44px`, item aktif berlatar primer solid kontras tinggi, menu tambahan via `MobileMoreMenuSheet` / `TabletMorePopover`. Pada Beranda (`data-home-dock`), duduk di baris grid terpisah sehingga tidak menimpa grafik.
- **Topbar operasional** — Topbar polos `.vdTopbar` di luar Beranda; autentikasi memakai `AuthFrame`, ilustrasi kedai, dan identitas Posmivo di panel form.

### Buttons
Sumber: `apps/web/components/design-system/button.tsx`. Varian: `primary`, `secondary`, `tertiary`, `destructive`, `danger-solid`, `invert`, `link`. Semua radius `999px`, `min-height: 44px`, active `transform: scale(0.95)`.
- **Primary**: satu aksi utama per konteks (Simpan, Masuk, Bayar). Isi `--primary`, label putih, hover/pressed `--primary-deep`.
- **Secondary**: aksi pendamping (Batal, Kembali, Coba lagi). Isi `--primary-soft`, tanpa border, label `--primary-deep`, hover/pressed `--tds-b200`. `button`/`.button` lama tanpa gaya ikut peran ini.
- **Tertiary**: penekanan rendah. Transparan, label ink, hover `--color-background-hover`.
- **Destructive**: menghapus, membatalkan, atau menolak data (Hapus, Batalkan, Tolak, Cabut, Tangguhkan). Isi `--color-critical-background`, label `--color-critical-foreground`, tanpa border. `.danger` dan `.qrisDeleteBtn` lama mengikuti peran ini.
- **Danger-solid**: langkah konfirmasi di dialog destruktif. Isi `--color-critical-action`, label `--vd-ink-inverse`.
- **Link**: label `--primary-deep`, garis bawah saat hover.
- **Focus**: `outline: 2px solid var(--ring)` (`#1d65f3`), `outline-offset: 2px`, di semua varian.
- **Disabled**: isi `--vd-track`, label `--vd-ink-3`.
- **Loading**: warna peran tetap, spinner tampil, `aria-busy` dan `aria-disabled`, fokus tetap, klik diabaikan.
- **Selected**: pilihan nilai (SegmentedTabs `segmented`, LocaleSwitcher, jumlah outlet) memakai isi primer dan label putih. Tab tampilan (`outline`/`underline`) memakai chip putih terangkat atau garis bawah primer dengan label ink. Filter (FilterChip) memakai isi `--tds-b100`, border `--tds-b400`, label tebal `--primary-deep`, dan `aria-pressed`.
- **`button-icon-circular`**: `44 × 44px`, radius `999px`, ikon `18px` stroke `1.75`.

### Cards & Containers
- **`utility-card`** — Latar `--vd-surface`, radius `24px`, padding `24px` (desktop/tablet) atau `16px` (ponsel), datar tanpa bayangan pada Beranda, tinggi mengikuti konten (`height: auto`). Semua label grafik, badge delta, dan inset sub-panel tetap berada di dalam padding kartu.
- **`cashier-product-card`** — Radius `18px`, foto penuh `object-fit: cover`, nama produk dan harga rupiah (`tabular-nums`) selalu berkontras tinggi.
- **`modal-sheet`** — Dialog / bottom sheet radius `28px`, padding `24px`, `max-width: calc(100vw - 32px)`, keyboard Escape & focus trap aktif.

### Inputs, Forms & Print
- **`search-input`** — Latar `--vd-surface`, radius `999px`, `min-height: 44px`, padding `0 16px`, focus ring `--ring` pada wrapper (`:focus-within`).
- **Input multi-kolom & textarea** — Radius `14px–16px`, `min-height: 44px`, label jelas di atas field, pesan error menyebut langkah perbaikan konkret ([design-system/TONE_OF_VOICE.md](design-system/TONE_OF_VOICE.md)).
- **Cetak struk (`@media print` & `/receipt/[id]`)** — Wajib tetap tinta gelap di atas kertas putih.

### Tier langganan, Semua fitur, dan popup mobile (11 Des 2026)

- Kartu paket: Pro memakai `--tier-pro-background/foreground/border` (emas), Free memakai `--tier-free-*` (netral). Jangan hardcode warna tier.
- Header Profil toko memakai `--primary`/`--primary-foreground` (inverse). Referensi eksternal berheader biru tidak menimpa palet Velodrome.
- Ikon pintasan mobile memakai ilustrasi objek datar dengan bidang pastel organik dari `mobile-home-icons.tsx` (aset dilindungi).
- Mobile: tanpa modal/sheet/toast baru untuk alur operasional; pengecualian popup upgrade, coach mark, dialog OS. Tablet: dialog tengah. Detail: `docs/ux-flows.md`.

## Do's and Don'ts

### Do
- Gunakan hanya token semantik dari `apps/web/app/tokens.css` (hanya mode Terang).
- Beri padding dalam seragam `24px` (`--space-5`) pada kartu utilitas desktop/tablet dan `16px` (`--space-4`) pada ponsel.
- Jaga tinggi kartu mengikuti isi (`align-self: start; height: auto`) dan pastikan seluruh label grafik berada di dalam kartu.
- Pasang `font-variant-numeric: tabular-nums` pada semua nominal rupiah, jumlah transaksi, dan kolom angka tabel.
- Gunakan `transform: scale(0.95)` untuk umpan balik tekan tombol dan `outline: 2px solid var(--ring)` untuk `:focus-visible`.
- Pastikan setiap target sentuh `>= 44 × 44px` dan ruang dock bawah dipisahkan dari area gulir sehingga tidak menimpa konten.
- Sediakan fallback kompatibel Android WebView 95 untuk fitur CSS modern (`100vh` sebelum `@supports (height: 100dvh)`, hindari `:has()` pada layout inti).

### Don't
- Jangan kembalikan palet biru Passport/TDS (`#007CFF`, `#0064D2`), hijau hutan lama (`#294B38`), atau font Inter/Plus Jakarta Sans.
- Jangan menulis warna hex atau `rgb()` hardcoded pada halaman, dan jangan melanggar kontras WCAG 2.2 AA.
- Jangan menambah token Dark, selector `[data-theme='dark']`/`.dark`, `@media (prefers-color-scheme: dark)`, kelas `dark:`, atau pemilih tema.
- Jangan menaruh teks putih di atas latar Lime (`#9dbf3a` / `#c5d94a`); teks di atas Lime wajib gelap (`#111111`).
- Jangan menambah gradien neon, bayangan kartu tebal, glassmorphism berlapis pada konten data, atau elemen dekoratif yang meluber keluar kartu.
- Jangan memakai `:has()` atau `100dvh` tanpa fallback untuk tata letak penting yang berjalan di APK WebView 95.
- Jangan mengubah tampilan cetak struk menjadi gelap atau mengembalikan foto produk Kasir ke `object-fit: contain`.
- Jangan menambal inkonsistensi di CSS lokal satu halaman jika sumbernya ada di token bersama atau komponen kanonik.

## Responsive Behavior

### Breakpoints

| Nama | Lebar | Perubahan Utama |
| :--- | :--- | :--- |
| Ponsel kecil | `<= 419px` | Tumpukan 1 kolom; padding kartu `16px`; dock bawah terpisah dari area gulir |
| Ponsel | `420–767px` | Tumpukan 1 kolom terkurasi; header ringkas; target sentuh `>= 44px` |
| Tablet portrait | `768–1023px` | Grid 2 kolom (6-col); padding kartu `24px`; dock bawah aktif; label shift tetap terbaca |
| Tablet landscape | `1024–1199px` | Grid 2 kolom; jam topbar tampil; Kasir split view katalog + keranjang; dock bawah aktif |
| Desktop | `1200–1440px` | Sidebar mengambang kiri aktif (dock disembunyikan); grid Beranda 3 kolom (12-col) |
| Desktop lebar | `>= 1441px` | Area konten teratur dengan ritme gutter `20px` dan margin lega |

### Touch Targets & Collapsing Strategy
- **Target sentuh:** Minimal `44 × 44px` untuk semua tombol, tab dock, pemicu dropdown, dan input di seluruh ukuran layar.
- **Navigasi:** Sidebar mengambang (`>= 1200px`, dapat diciutkan ke `80px`) → Dock bawah liquid glass + `TabletMorePopover` / `MobileMoreMenuSheet` (`< 1200px`).
- **Tabel operasional:** Selalu berada di dalam wrapper gulir horizontal/vertikal aman (`min-width: 0; max-width: 100%`) agar tidak pernah memecahkan lebar halaman pada zoom `200%` atau ponsel.

## Iteration Guide

1. Perbaiki satu komponen atau permukaan dalam satu waktu; rujuk token semantik di `apps/web/app/tokens.css` dan komponen kanonik di `apps/web/components/design-system/`.
2. Selalu gunakan token (`var(--vd-*)`, `var(--space-*)`, `var(--radius-*)`), jangan inline hex yang mematahkan tema.
3. Jalankan `node scripts/audit-design-system.mjs`, `typecheck`, `lint`, `test`, dan build lokal setelah setiap perubahan UI.
4. Verifikasi visual nyata di **BrowserOS Neo** (tampilan Terang, termasuk saat OS dalam mode gelap; desktop, tablet, ponsel; portrait dan landscape) dan di **emulator APK** bila menyentuh layar kasir/Beranda.
