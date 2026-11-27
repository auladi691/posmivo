# BRAND_GUIDELINES.md — Identitas Brand Posmivo

> **Status: Final & Aktif.** Berlaku untuk seluruh produk Posmivo (Web, Mobile WebView, Android APK `com.posmivo.pos`, dan dokumentasi). Nama lama/legacy tidak lagi digunakan.

---

## 1. Identitas Inti

- **Nama Brand**: **Posmivo** (penulisan wordmark lowercase: **posmivo**)
- **Kepanjangan**: *Modern · Innovative · Versatile · Optimized*
- **Kategori Produk**: Platform Point of Sale (POS) modern untuk operasional kedai, kafe, restoran, dan ritel multi-outlet.
- **Kepribadian Brand**: Ramah di permukaan sambutan (Beranda & ilustrasi), namun **presisi, jernih, dan dapat dipercaya** pada seluruh alur transaksi, laporan, dan inventaris.

---

## 2. Arsitektur Visual: Velodrome

Seluruh UI Posmivo memakai sistem **Velodrome** ([DESIGN.md](DESIGN.md)) dengan dukungan penuh **Terang (`light`)**, **Gelap (`dark`)**, dan **Sistem (`system`, default)**:
- **Light**: kanvas abu `#ECECEE`, kartu putih `#FFFFFF` radius `24px`, teks `#111111`, aksi primer `#111111` (teks putih).
- **Dark**: kanvas arang netral `#111215`, kartu `#191B20` + hairline `#2D313B`, teks `#F3F4F6`, aksi primer `#F3F4F6` (teks `#111111`).
- Hero foto **fluted glass hijau + objek 3D POS (terminal EDC, struk, kopi)** orisinal (`/images/velodrome/hero-pos.webp`) yang melebur mulus ke kanvas Light maupun Dark.
- Aksen **lime** `#9DBF3A` / `#B2D444` (positif, progress, CTA — teks di atasnya wajib gelap `#111111`) dan **lavender** `#7A5CD6` / `#A78BFA` (link, data sekunder, fokus).
- Navigasi desktop: sidebar mengambang `.vdSidebar`; tablet & phone: dock floating liquid glass.

---

## 3. Logo, Wordmark, App Icon & Splash

- **Logo aktif: Titik Transaksi (Velodrome Precision P).** Monogram P kurva kontinyu terbuka hitam `#111111` (atau putih `#FFFFFF` di latar gelap) dengan titik inti Velodrome Lime (`#9DBF3A` / `#C5D94A`) di pusat lengkungan. Wordmark **posmivo** memakai Geist 600. [Paket aset logo dan app icon](apps/web/public/images/brand/README.md).
- **Splash**: emblem squircle obsidian `#111111` + animasi gambar pita P putih mengelilingi titik inti lime `#C5D94A` + wordmark `posmivo` + bilah sinyal lime adaptif di Mobile (tumpuk vertikal), Tablet, dan Desktop (horizontal). Web menjalankannya sekali per sesi dingin dan garis tipis saat refresh. Android memakai splash native yang serasi saat WebView dimuat. Keduanya patuh `prefers-reduced-motion`.
- **Multi-Outlet / Logo Kedai**: Logo masing-masing outlet yang diunggah melalui Pengaturan dapat tampil bersama identitas Posmivo melalui `BrandLogo` dengan fallback inisial bersih.
- Inventaris file lengkap web & Android: [design-system/ASSETS.md](design-system/ASSETS.md).

---

## 4. Tipografi Brand

- **Geist** (300–700) untuk seluruh teks: sapaan hero (300 + italic 600), angka keuangan (500, `tabular-nums`), label dan navigasi.

---

## 5. Nada Komunikasi & Copywriting

- **Bahasa utama**: Bahasa Indonesia yang natural, hangat, singkat, dan langsung mengarah ke tindakan (juga mendukung English melalui sistem i18n).
- **Beranda & Sapaan**: Ramah dan membantu tanpa padat (contoh: *"Selamat malam, Arsyila — Cila Store siap melayani"*).
- **Aksi & Tombol**: Kata kerja jelas dan ringkas (*Simpan*, *Bayar*, *Tutup shift*, *Cetak struk*, *Ekspor CSV*), hindari kalimat bertele-tele.
- **State Kosong & Error**: Selalu jelaskan kondisi saat ini secara jujur + sediakan langkah pemulihan yang jelas, tanpa klaim atau metrik palsu.
- **Batas Penamaan**: Seluruh contoh outlet, data uji, dan dokumen wajib menggunakan nama **Posmivo** atau nama outlet aktif (misalnya *Cila Store* / *Posmivo Store*) — **jangan gunakan nama brand lama**.
- **Panduan lengkap**: [Tone of voice Posmivo](design-system/TONE_OF_VOICE.md), berdasarkan pola UI Gojek dengan bahasa baku-santai.
