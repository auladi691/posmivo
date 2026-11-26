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

Sejak 2026-11-26 seluruh UI memakai sistem **Velodrome** ([DESIGN.md](DESIGN.md)):
- Kanvas abu `#ECECEE`, kartu putih radius 24px tanpa border, teks `#111111`.
- Hero foto **fluted glass hijau + objek 3D POS (terminal EDC, struk, kopi)** orisinal (`/images/velodrome/hero-pos.webp`).
- Aksen **lime** `#9DBF3A` (positif, progress, CTA — teks di atasnya hitam) dan **lavender** `#7A5CD6` (link, data sekunder, fokus).
- Aksi primer **hitam** pill. Navigasi tablet/phone: pill floating liquid glass.

---

## 3. Logo, Wordmark, App Icon & Splash

- **Logo aktif: Titik Transaksi (opsi 1).** Siluet P dengan potongan diagonal, hitam `#111111` sebagai versi utama. Wordmark **posmivo** memakai Geist 600. [Paket aset logo dan app icon](apps/web/public/images/brand/README.md).
- **Splash**: wordmark pada kanvas abu, dengan indikator lime. Web menampilkan sapuan logo sekali per sesi dan garis tipis saat refresh. Android menampilkan splash native ketika WebView dimuat. Keduanya mengikuti preferensi pengurangan gerak.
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
