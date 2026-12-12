# BRAND_GUIDELINES.md — Identitas Brand Posmivo

> **Status: Aktif.** Posmivo adalah nama tampilan aplikasi dan `posmivo` adalah namespace internal. ID Android: `com.posmivo.pos`.

---

## 1. Identitas Inti

- **Nama tampilan dan wordmark**: **Posmivo**
- **Kategori Produk**: Platform Point of Sale (POS) modern untuk operasional kedai, kafe, restoran, dan ritel multi-outlet.
- **Kepribadian Brand**: Ramah di permukaan sambutan (Beranda & ilustrasi), namun **presisi, jernih, dan dapat dipercaya** pada seluruh alur transaksi, laporan, dan inventaris.

---

## 2. Arsitektur Visual: Velodrome

Seluruh UI Posmivo memakai sistem **Velodrome** ([DESIGN.md](DESIGN.md)) dengan dukungan penuh **Terang (`light`, default)**, **Gelap (`dark`)**, dan **Sistem (`system`)**:
- **Light**: kanvas abu `#ECECEE`, kartu putih `#FFFFFF` radius `24px`, teks `#111111`, aksi primer `#111111` (teks putih).
- **Dark**: kanvas arang netral `#111215`, kartu `#191B20` + hairline `#2D313B`, teks `#F3F4F6`, aksi primer `#F3F4F6` (teks `#111111`).
- Hero foto **fluted glass hijau + objek 3D POS (terminal EDC, struk, kopi)** orisinal (`/images/velodrome/hero-pos.webp`) yang melebur mulus ke kanvas Light maupun Dark.
- Aksen **lime** `#9DBF3A` / `#B2D444` (positif, progress, CTA — teks di atasnya wajib gelap `#111111`) dan **lavender** `#7A5CD6` / `#A78BFA` (link, data sekunder, fokus).
- Navigasi desktop: sidebar mengambang `.vdSidebar`; tablet & phone: dock floating liquid glass.

---

## 3. Logo, Wordmark, App Icon & Splash

- **Logo aktif**: lettering Posmivo dan simbol mesin kasir Blue Ribbon. Gunakan master [logo kafe](design-system/brand-concepts/posmivo-kafe/logo.svg) serta ikon launcher yang disetujui.
- **Splash web dan APK**: kasir melayani pelanggan dalam kafe, terminal disentuh, dan struk keluar. Pilih komposisi sesuai orientasi serta poster saat gerakan dikurangi.
- **Ilustrasi state**: gunakan [panduan produksi dan registri](design-system/PROMPT_ILUSTRASI.md) untuk 16 kondisi operasional.
- **Logo outlet**: gambar di pemilih outlet dan menu Lainnya dibingkai bulat. Logo yang diunggah melalui Pengaturan tetap digunakan melalui `BrandLogo`, dengan inisial sebagai fallback.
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
- **Batas penamaan**: gunakan **Posmivo** untuk nama aplikasi dan nama outlet yang sesuai untuk identitas kedai.
- **Panduan lengkap**: [Tone of voice Posmivo](design-system/TONE_OF_VOICE.md), berdasarkan pola UI Gojek dengan bahasa baku-santai.
