# BRAND_GUIDELINES.md — Identitas Brand Posmivo

> **Status: Aktif.** Posmivo adalah nama tampilan aplikasi dan `posmivo` adalah namespace internal. ID Android: `com.posmivo.pos`.

---

## 1. Identitas Inti

- **Nama tampilan dan wordmark**: **Posmivo**
- **Kategori Produk**: Platform Point of Sale (POS) modern untuk operasional kedai, kafe, restoran, dan ritel multi-outlet.
- **Kepribadian Brand**: Ramah di permukaan sambutan (Beranda & ilustrasi), namun **presisi, jernih, dan dapat dipercaya** pada seluruh alur transaksi, laporan, dan inventaris.

---

## 2. Arsitektur Visual: Velodrome

Posmivo memakai **Velodrome** ([DESIGN.md](DESIGN.md)) dalam mode **Terang saja**, termasuk saat OS gelap. Gunakan [token semantik](design-system/design-tokens.md) untuk permukaan, teks, dan aksi primer Blue Ribbon.

[Navigasi](design-system/navigation.md): sidebar kiri mulai `768px`, dock bawah khusus ponsel (`< 768px`).

---

## 3. Logo, Wordmark, App Icon & Splash

- **Logo aktif**: lettering Posmivo dan simbol mesin kasir Blue Ribbon. Gunakan master [logo kafe](design-system/brand-concepts/posmivo-kafe/logo.svg) serta ikon launcher yang disetujui.
- **Splash web dan APK**: kasir melayani pelanggan dalam kafe, terminal disentuh, dan struk keluar. Pilih komposisi sesuai orientasi serta poster saat gerakan dikurangi.
- **Ilustrasi state**: gunakan [panduan produksi dan registri](design-system/PROMPT_ILUSTRASI.md) untuk 16 kondisi operasional.
- **Logo outlet**: gambar di pemilih outlet dan menu Lainnya dibingkai bulat. Logo yang diunggah melalui Pengaturan tetap digunakan melalui `BrandLogo`, dengan inisial sebagai fallback.
- Inventaris file lengkap web & Android: [design-system/ASSETS.md](design-system/ASSETS.md).

---

## 4. Tipografi Brand

- **Public Sans** lokal untuk seluruh teks: sapaan hero (300 + italic 600), angka keuangan (500, `tabular-nums`), label dan navigasi.

---

## 5. Nada Komunikasi & Copywriting

- **Bahasa utama**: Bahasa Indonesia yang natural, hangat, singkat, dan langsung mengarah ke tindakan (juga mendukung English melalui sistem i18n).
- **Beranda & Sapaan**: Ramah dan membantu tanpa padat (contoh: *"Selamat malam, Arsyila — Cila Store siap melayani"*).
- **Aksi & Tombol**: Kata kerja jelas dan ringkas (*Simpan*, *Bayar*, *Tutup shift*, *Cetak struk*, *Ekspor CSV*), hindari kalimat bertele-tele.
- **State Kosong & Error**: Selalu jelaskan kondisi saat ini secara jujur + sediakan langkah pemulihan yang jelas, tanpa klaim atau metrik palsu.
- **Batas penamaan**: gunakan **Posmivo** untuk nama aplikasi dan nama outlet yang sesuai untuk identitas kedai.
- **Panduan lengkap**: [Tone of voice Posmivo](design-system/TONE_OF_VOICE.md), berdasarkan pola UI Gojek dengan bahasa baku-santai.
