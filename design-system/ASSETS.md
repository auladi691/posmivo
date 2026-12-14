# Inventaris Aset — Posmivo (Velodrome)

Dokumen ini mencatat seluruh aset brand, hero, ikon, ilustrasi, dan aset produk yang dilindungi pada Posmivo. Semua berkas di `apps/web/public/` disajikan dari root URL.

## 1. Identitas Brand & Logo Posmivo

Paket ekspor lengkap terdokumentasi di [apps/web/public/images/brand/README.md](../apps/web/public/images/brand/README.md).

| Aset | Path | Penggunaan |
| :--- | :--- | :--- |
| Simbol tema Terang | `apps/web/public/images/brand/posmivo-symbol.svg` & `apps/web/public/images/posmivo-symbol-ink.svg` | Mesin kasir putih pada pelat Blue Ribbon |
| Simbol inverse (arsip, tidak aktif) | `apps/web/public/images/brand/posmivo-symbol-inverse.svg` | Mesin kasir putih pada pelat Blue Ribbon |
| Logo lengkap Beranda ponsel | `apps/web/public/images/brand/kafe/logo.svg` | Simbol dan lettering Posmivo dalam satu SVG; jangan ketik ulang lettering |
| Wordmark lama | `apps/web/public/images/brand/posmivo-wordmark*.svg` | Arsip aset; jangan digunakan sebagai wordmark Posmivo |
| Favicon & app icons | `apps/web/app/icon.svg`, `apps/web/public/images/brand/posmivo-apple-touch-180.png`, `posmivo-pwa-192.png`, `posmivo-pwa-512.png` | Browser tab, iOS home screen, PWA |
| Logo outlet bawaan | `apps/web/public/images/posmivo-logo.png` | Logo bawaan untuk `BrandLogo`; tidak dipakai sebagai foto produk |
| Aset Android launcher & splash | `apps/pos/android/app/src/main/res/` | Launcher icon & splash native Android APK |

## 2. Hero & Latar Velodrome

- **Ilustrasi autentikasi**: gunakan `apps/web/public/images/brand/kafe/ilustrasi-tablet.webp` dan varian `ilustrasi-ponsel.webp` untuk panel tinggi. Keduanya merupakan master gouache yang dirujuk [prompt ilustrasi](PROMPT_ILUSTRASI.md); judul dan deskripsi tetap HTML.
- **Hero Beranda**: `apps/web/public/images/brand/kafe/hero-serah-pesanan.webp` menampilkan ilustrasi serah terima pesanan di kafe. Token `--vd-hero-image` memakai aset ini pada ponsel dan desktop, dengan lapisan gradasi agar teks tetap terbaca.
- **Splash Web**: `apps/web/app/splash.tsx` dan `apps/web/app/splash.module.css` menampilkan adegan transaksi kafe dengan logo Posmivo, versi portrait/landscape, video dan poster reduced motion. Splash selalu Terang dan menghormati `prefers-reduced-motion`.

## 3. Ikon & Ilustrasi Operasional

- **Ikon UI standar**: `lucide-react` dan `apps/web/app/navigation-icon.tsx` (`strokeWidth` konsisten `1.75`–`2`).
- **Ikon layanan & ilustrasi status**: `MobileServiceIcon` (`apps/web/app/mobile-home-icons.tsx`) untuk pintasan Beranda dan Semua fitur. Ikon memakai objek datar, bidang pastel organik, dan palet bersama dalam tokens.css. `StateIllustration` memakai 16 ilustrasi kafe WebP dari `apps/web/app/illustrations/` untuk keadaan kosong, konfirmasi, offline, pembayaran, cetak, dan bantuan. Bersifat dekoratif (`alt=""`) dan tidak boleh diinversi otomatis saat OS gelap.

## 4. Aset Operasional yang Dibekukan (Dilarang Diubah)

- **Foto produk kasir**: Seluruh WebP di `apps/web/public/images/products/` (49 berkas) dan `apps/web/public/images/menu-book/` (95 berkas) beserta `apps/web/app/product-image.tsx` (berkas dan URL sumber) **dibekukan**. Sejak 30 Nov 2026 kartu menu Kasir memakai foto penuh (`object-fit: cover`) dengan scrim bawah, atas keputusan pemilik.
- **Logo kedai unggahan & QRIS outlet**: Dikelola lewat Pengaturan dan tidak boleh dimodifikasi oleh perubahan sistem desain.

## 5. Master kafe Blue Ribbon yang disetujui

[Logo](brand-concepts/posmivo-kafe/logo.svg), [simbol](brand-concepts/posmivo-kafe/mesin-kasir.svg), [ikon](brand-concepts/posmivo-kafe/app-icon.png), [splash tablet](brand-concepts/posmivo-kafe/splash-tablet.mp4), dan [splash ponsel](brand-concepts/posmivo-kafe/splash-ponsel.mp4). [Prompt dan daftar 16 state](PROMPT_ILUSTRASI.md).
