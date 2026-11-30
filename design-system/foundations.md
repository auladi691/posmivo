# Foundations — Sistem Desain Velodrome HalmitPOS

Fondasi ini mendefinisikan skala visual resmi HalmitPOS. Seluruh nilai executable berada di [apps/web/app/tokens.css](../apps/web/app/tokens.css) dan tidak boleh ditimpa dengan angka arbitrer di halaman.

## 1. Warna & Peran Semantik

Velodrome menggunakan hierarki permukaan netral dengan dua aksen terbatas: **Lime** (positif, progress, CTA sorotan, selalu dengan teks gelap `#111111`) dan **Lavender** (tautan, seri grafik primer, indikator fokus keyboard).

- Nilai lengkap Light dan Dark: [design-tokens.md](design-tokens.md) dan [themes.md](themes.md).
- Semua teks normal wajib memenuhi kontras WCAG 2.2 AA minimal `4.5:1`; teks besar (`>= 18px` bold / `>= 24px`) dan batas komponen interaktif minimal `3:1`.

## 2. Tipografi

- **Keluarga font**: **Geist** (`next/font/google`, `--font-geist`), bobot `300`, `400`, `500`, `600`, `700` (italic `600` khusus baris kedua sapaan hero).
- **Angka keuangan dan tabel**: Wajib `font-variant-numeric: tabular-nums` (`.v8-tabular`) dengan rata kanan pada kolom perbandingan tabel.
- **Skala peran (`tokens.css`)**:

| Peran | Token / Ukuran | Line-height | Tracking | Bobot |
| :--- | :--- | :--- | :--- | :--- |
| Display / Hero | `clamp(2rem, 3.4vw, 2.75rem)` | `1.06` | `-0.035em` | `300` / italic `600` |
| Judul halaman | `clamp(1.375rem, 2vw, 1.75rem)` | `1.22` | `-0.03em` | `500`–`600` |
| Judul seksi | `1.125rem` (`18px`) | `1.32` | `-0.015em` | `600` |
| Judul kartu | `1rem` (`16px`) | `1.35` | `-0.01em` | `600` |
| Angka KPI utama | `clamp(1.875rem, 3vw, 2.5rem)` | `1.1` | `-0.03em` | `500` (`tabular-nums`) |
| Body / Input | `0.9375rem` (`15px`) | `1.55` | `0` | `400` |
| Supporting / Label | `0.875rem` (`14px`) | `1.45` | `0` | `400`–`500` |
| Caption / Metadata | `0.8125rem` (`13px`) | `1.45` | `0` | `400`–`500` |
| Status badge / Header tabel | `0.75rem` (`12px`) | `1.35` | `0` | `500`–`600` |

## 3. Skala Jarak (Basis 4px)

| Token | Nilai | Penggunaan |
| :--- | :--- | :--- |
| `--space-1` | `4px` | Jarak rapat ikon-label atau judul-subjudul |
| `--space-2` | `8px` | Gap antar tombol aksi, chip, dan badge |
| `--space-3` | `12px` | Gap baris daftar, padding input kompak |
| `--space-4` | `16px` | Padding kartu ponsel, gap grid standar |
| `--space-5` | `24px` | Gap antar seksi desktop, padding dialog |
| `--space-6` | `32px` | Margin horizontal halaman lebar |
| `--space-7` | `48px` | Pemisah blok besar |

Padding halaman responsif dikendalikan terpusat melalui `--v8-page-pad-x`, `--v8-page-pad-y`, `--v8-section-gap`, `--v8-card-pad`, dan `--v8-dialog-pad` (Desktop `>= 1200px`, Tablet `768–1199px`, Ponsel `< 768px`).

## 4. Ukuran Kontrol & Target Sentuh

- **Target sentuh minimum**: `--touch-target: 44px` (`44×44px`) untuk seluruh kontrol interaktif.
- **Tinggi kontrol utama**: `--control-height: 44px` (form input dan CTA utama di kasir `44px`–`48px`; tombol kompak desktop `--control-compact-height: 36px` dengan area sentuh minimal `44px` pada layar sentuh).
- **Ikon UI**: `lucide-react`, ukuran standar `18px`–`20px` dengan `strokeWidth` konsisten `1.75`–`2`.
- **Tinggi baris tabel**: `64px` pada desktop (`padding: 10px 14px`, header `40px` berbentuk kapsul lembut).

## 5. Radius, Border, dan Elevasi

| Peran | Token | Nilai | Contoh |
| :--- | :--- | :--- | :--- |
| Kontrol satu baris | `--radius-control` / `--radius-pill` | `999px` | Tombol, search input, filter chip, segmented tab, status badge |
| Thumbnail / well | `--radius-thumb` | `12px`–`14px` | Thumbnail produk, well ikon kecil |
| Input formulir / subpanel | `--radius-md` | `14px`–`16px` | Textarea, field form, subpanel |
| Kartu & tabel | `--radius-card` / `--radius-panel` | `24px` | Kartu KPI, panel halaman, kartu produk, frame tabel |
| Sheet, dialog, sidebar | `--v8-radius-sheet` | `28px` | Bottom sheet, modal dialog, sidebar desktop |

- **Elevasi**:
  - Light: `--shadow-card` lembut tanpa border tebal; overlay memakai `--shadow-float`.
  - Dark: pemisahan permukaan berbasis tingkat luminance + hairline border `var(--color-border-subtle)` + shadow fungsional hanya pada popover, dock, dan modal.
- **Hirarki Z-Index**: `--z-nav: 40`, `--z-toolbar: 45`, `--z-floating: 50`, `--z-popover: 60`, `--z-modal: 80`, `--z-toast: 90`.
