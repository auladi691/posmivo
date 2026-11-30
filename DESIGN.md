# DESIGN.md: Sistem Desain Velodrome HalmitPOS

> Status: Acuan visual resmi dan aktif untuk seluruh aplikasi HalmitPOS (Web, Mobile WebView, dan shell Android). Lihat detail implementasi di [design-system/foundations.md](design-system/foundations.md), [design-system/design-tokens.md](design-system/design-tokens.md), [design-system/themes.md](design-system/themes.md), [BRAND_GUIDELINES.md](BRAND_GUIDELINES.md), dan [checkpoint Velodrome](docs/references/velodrome/README.md).

## 1. Identitas & Filosofi Desain

- **Produk**: **HalmitPOS** (*Smart POS for Every Business*), dengan namespace internal `posmivo`.
- **Karakter**: Soft-minimal operasional. Permukaan tenang dengan hierarki yang jelas, angka keuangan presisi, kontrol cepat untuk meja kasir, dan ramah pada penggunaan berjam-jam baik di ruang terang maupun redup.
- **Identitas logo**: logo bulat Halmit dari folder `logo/`. Gunakan varian berpelat hitam pada tema Terang dan berpelat putih pada tema Gelap, termasuk saat sidebar diciutkan. Gunakan bingkai bulat untuk gambar outlet pada navigasi ([panduan brand](BRAND_GUIDELINES.md)).
- **Aturan ruang & fokus**: Satu aksi primer yang jelas per konteks layar. Hindari dekorasi yang menyaingi data transaksi atau kontrol kasir.

## 2. Arah Warna (Light, Dark, dan System)

Velodrome mendukung tiga mode tampilan: **Terang** (default), **Gelap**, dan **Sistem**. Palet Gelap dirancang khusus menggunakan permukaan abu arang netral bertingkat, bukan inversi otomatis dan bukan hitam pekat murni pada seluruh permukaan.

| Peran | Light (`data-theme="light"`) | Dark (`data-theme="dark"`) | Aturan Penggunaan |
| :--- | :--- | :--- | :--- |
| Kanvas halaman | `#ECECEE` (`--vd-canvas`) | `#111215` (`--vd-canvas`) | Latar dasar aplikasi |
| Permukaan kartu | `#FFFFFF` (`--vd-surface`) | `#191B20` (`--vd-surface`) | Kartu data, panel, modal, tabel |
| Permukaan sekunder / well | `#F5F5F7` (`--vd-subtle`) | `#22252C` (`--vd-subtle`) | Header tabel, track segmen, input isi, sub-panel |
| Border / pemisah | `#E6E7EA` (`--vd-track`) | `#2D313B` (`--vd-track`) | Pemisah halus dan batas kontrol (kontras non-teks >= 3:1 untuk border input) |
| Teks utama | `#111111` (`--vd-ink`) | `#F3F4F6` (`--vd-ink`) | Judul, angka utama, label aktif |
| Teks sekunder | `#55585F` (`--vd-ink-2`) | `#B8BCC6` (`--vd-ink-2`) | Deskripsi, isi pendukung |
| Teks tersier / metadata | `#60636A` (`--vd-ink-3`) | `#989DA9` (`--vd-ink-3`) | Label kecil, waktu, subtitle (lulus WCAG AA >= 4.5:1 di atas kanvas & permukaan) |
| Aksi primer | `#111111` + teks `#FFFFFF` | `#F3F4F6` + teks `#111111` | Tombol utama, pill navigasi aktif, tombol bayar (inversi monokrom disengaja agar kontras tinggi tanpa silau; lime dicadangkan untuk sorotan positif) |
| Aksen brand positif (Lime) | `#9DBF3A` / `#C5D94A` + teks `#111111` | `#B2D444` / `#C5D94A` + teks `#111111` | Progress, indikator aktif, CTA sorotan positif. Teks di atas lime wajib gelap (`#111111`), jangan putih. |
| Aksen sekunder & fokus (Lavender) | `#7A5CD6` (`--violet-500`) | `#A78BFA` (`--violet-500`) | Tautan, garis grafik utama, focus ring keyboard (`:focus-visible`) |
| Status Sukses / Peringatan / Kritis | Hijau lime tua `#3F5216` / Amber `#8A5A00` / Merah `#A12B25` | Lime terang `#C9E66B` / Amber `#FCD34D` / Merah `#FCA5A5` | Selalu dipasangkan dengan ikon atau teks status, bukan warna saja |

Nilai token terverifikasi lengkap ada di [apps/web/app/tokens.css](apps/web/app/tokens.css) dan [design-system/design-tokens.md](design-system/design-tokens.md).

## 3. Tipografi

- **Keluarga font tunggal**: **Geist** (`next/font/google`, bobot `300`, `400`, `500`, `600`, `700`, termasuk italic `600` untuk sapaan hero).
- **Angka keuangan dan tabel**: Wajib memakai `font-variant-numeric: tabular-nums` (`.v8-tabular`) dengan bobot `500` atau `600` agar kolom nominal rata dan mudah dipindai.
- **Skala responsif**: Berbasis `rem` dan `clamp()` sehingga mendukung zoom browser `200%` dan skalabilitas teks OS (`meta name="text-scale"`).

## 4. Bentuk, Elevasi, dan Tata Letak

- **Radius terkendali**:
  - Kontrol satu baris (tombol, input pencarian, tab pill, filter chip, badge status): `999px` (pill).
  - Input formulir multi-kolom dan textarea: `14px` sampai `16px`.
  - Thumbnail dan well kecil: `12px` sampai `16px`.
  - Kartu konten dan tabel: `24px` (`--radius-card`).
  - Bottom sheet, dialog utama, sidebar mengambang: `28px` (`--v8-radius-sheet`).
- **Elevasi fungsional**: Kartu di Light mode dipisahkan oleh kontras permukaan + bayangan ambien lembut (`--shadow-card`); di Dark mode dipisahkan oleh tingkat terang permukaan (`#111215` -> `#191B20` -> `#22252C`) + hairline border tipis (`1px solid var(--color-border-subtle)`) tanpa efek glow.
- **Navigasi & Shell**:
  - **Desktop (`>= 1200px`)**: Sidebar mengambang di kiri (`.vdSidebar`, dapat diciutkan menjadi rel ikon `80px`).
  - **Tablet (`768px–1199px`) & Ponsel (`< 768px`)**: Dock mengambang liquid glass di bawah dengan target sentuh >= `44px`, tombol aktif kontras tinggi (solid primer), serta menu lengkap (`MobileMoreMenuSheet` / `TabletMorePopover`) tanpa duplikasi kontrol.
  - **Hero Beranda**: Foto fluted-glass hijau full-bleed (`/images/velodrome/hero-pos.webp`) menyatu lembut ke kanvas (`var(--vd-canvas)` baik di Light maupun Dark). Halaman operasional lain menggunakan topbar polos `.vdTopbar`.

## 5. Prinsip Komponen & Gerak

- **Satu sumber komponen**: Semua kontrol bersama memakai modul di `apps/web/components/design-system/`. Halaman tidak membuat variasi tombol, dialog, atau tabel sendiri.
- **Gerak fungsional**: Durasi singkat (`120ms`–`260ms`), compositor-only (`transform`, `opacity`), tidak menghalangi ketukan cepat kasir, dan turun ke `0ms` ketika `prefers-reduced-motion: reduce` aktif.
- **Copywriting**: Ikuti [design-system/TONE_OF_VOICE.md](design-system/TONE_OF_VOICE.md) (sapaan "kamu", sentence case, judul tanpa titik, error memberi langkah pemulihan konkret, konfirmasi destruktif menyebut akibatnya).

## 6. Anti-Pattern Visual (Dilarang)

- Mengembalikan warna biru Passport/TDS (`#007CFF`, `#0064D2`), hijau hutan lama (`#294B38`), atau font Plus Jakarta Sans/Inter.
- Menggunakan warna hex atau `rgb()` hardcoded pada halaman yang merusak Dark mode atau melanggar kontras WCAG AA.
- Dashboard bergaya generik AI: gradien neon, shadow tebal di semua kartu, glassmorphism berlapis pada konten data, titik dekoratif tanpa arti di depan judul, atau KPI/badge yang memaksa kepadatan palsu.
- Membuat kontras teks rendah (abu terlalu pudar di atas putih atau abu gelap di atas arang gelap) tanpa pemeriksaan rasio kontras nyata.
- Mengubah tampilan cetak struk mengikuti Dark mode, atau memotong/memodifikasi foto produk milik kedai.
