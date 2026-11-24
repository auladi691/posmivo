# BRAND_GUIDELINES.md — Identitas Brand Posmivo

> **Status: Final & Aktif.** Berlaku untuk seluruh produk Posmivo (Web, Mobile WebView, Android APK `com.posmivo.pos`, dan dokumentasi). Nama lama/legacy tidak lagi digunakan.

---

## 1. Identitas Inti

- **Nama Brand**: **Posmivo** (penulisan wordmark lowercase: **posmivo**)
- **Kepanjangan**: *Modern · Innovative · Versatile · Optimized*
- **Kategori Produk**: Platform Point of Sale (POS) modern untuk operasional kedai, kafe, restoran, dan ritel multi-outlet.
- **Kepribadian Brand**: Ramah di permukaan sambutan (Beranda & ilustrasi), namun **presisi, jernih, dan dapat dipercaya** pada seluruh alur transaksi, laporan, dan inventaris.

---

## 2. Arsitektur Visual: Passport × Zenith

Posmivo memadukan dua kekuatan yang memiliki batas tanggung jawab tegas:

1. **Lapisan Sistem & Operasional — Passport (`tiket.design` / TDS)**:
   - Mengatur seluruh warna, tipografi, spacing, radius (`4/6/8/12/16px`), elevasi (`00–03`), form, tabel, dialog, bottom sheet, banner, toast, dan state interaksi.
   - Warna identitas merek: **Posmivo Blue `#007CFF` (`TDS_B400`)**; warna aksi primer kontras tinggi: **Action Blue `#0064D2` (`TDS_B500`)** dengan hover **`#004FA7` (`TDS_B600`)**.
   - Kanvas lembut `#F4F7FE` (`TDS_N100`) dengan kartu putih bersih `#FFFFFF` (`TDS_N0`) dan teks tajam `#303135` (`TDS_N800`).
2. **Lapisan Ikon Layanan & Ilustrasi — Zenith**:
   - **Ikon layanan ekspresif** (`ZenithServiceIcon` / `MobileServiceIcon`): ikon multi-warna lembut di dalam wadah lembut untuk Akses cepat, grid menu Beranda mobile, dan daftar **Semua menu**.
   - **Ilustrasi operasional & Beranda**: ilustrasi karakter ramah bergaya Zenith (seperti `mobile-home-hero.png` di Beranda mobile dan 16 ilustrasi status di `apps/web/public/images/illustrations/`).

---

## 3. Logo, Wordmark, App Icon & Splash

- **Simbol & Wordmark**: Memakai aset vektor SVG original Posmivo di `apps/web/public/images/brand/` (`posmivo-symbol-color.svg`, `posmivo-wordmark*.svg`, `posmivo-app-icon-*.svg`) serta `apps/web/app/icon.svg`.
- **Splash Screen**: Menampilkan wordmark **posmivo** dengan sapuan garis halus di latar bersih (`splash.tsx`), mendukung `prefers-reduced-motion` (tampil statis tanpa animasi berlebih).
- **Multi-Outlet / Logo Kedai**: Logo masing-masing outlet yang diunggah melalui Pengaturan dapat tampil bersama identitas Posmivo melalui `BrandLogo` dengan fallback inisial bersih.
- Inventaris file lengkap web & Android: [design-system/ASSETS.md](design-system/ASSETS.md).

---

## 4. Tipografi Brand

- **Plus Jakarta Sans** (`600` / `700`): Wordmark pendukung, judul layar, heading kartu, dan angka keuangan (`tabular-nums`).
- **Inter** (`400` / `600` / `700`): Label form, tabel, deskripsi, catatan transaksi, dan navigasi operasional.
- Dilarang mengganti dengan font proprietary atau font dekoratif yang menurunkan keterbacaan angka nominal.

---

## 5. Nada Komunikasi & Copywriting

- **Bahasa utama**: Bahasa Indonesia yang natural, hangat, singkat, dan langsung mengarah ke tindakan (juga mendukung English melalui sistem i18n).
- **Beranda & Sapaan**: Ramah dan membantu tanpa padat (contoh: *"Selamat malam, Arsyila — Cila Store siap melayani"*).
- **Aksi & Tombol**: Kata kerja jelas dan ringkas (*Simpan*, *Bayar*, *Tutup shift*, *Cetak struk*, *Ekspor CSV*), hindari kalimat bertele-tele.
- **State Kosong & Error**: Selalu jelaskan kondisi saat ini secara jujur + sediakan langkah pemulihan yang jelas, tanpa klaim atau metrik palsu.
- **Batas Penamaan**: Seluruh contoh outlet, data uji, dan dokumen wajib menggunakan nama **Posmivo** atau nama outlet aktif (misalnya *Cila Store* / *Posmivo Store*) — **jangan gunakan nama brand lama**.
