# Inventaris Aset — Posmivo (Velodrome)

Dokumen ini mencatat seluruh aset brand, hero, ikon, ilustrasi, dan aset produk yang dilindungi pada Posmivo. Semua berkas di `apps/web/public/` disajikan dari root URL.

## 1. Identitas Brand & Logo (Titik Transaksi)

Paket ekspor lengkap terdokumentasi di [apps/web/public/images/brand/README.md](../apps/web/public/images/brand/README.md).

| Aset | Path | Penggunaan |
| :--- | :--- | :--- |
| Simbol utama (latar terang) | `apps/web/public/images/brand/posmivo-symbol.svg` & `apps/web/public/images/posmivo-symbol-ink.svg` | Sidebar, header, menu pada mode Terang |
| Simbol inverse (latar gelap) | `apps/web/public/images/brand/posmivo-symbol-inverse.svg` | Sidebar, header, menu, dan latar gelap pada mode Gelap |
| Wordmark horizontal | `apps/web/public/images/brand/posmivo-wordmark.svg` & `posmivo-wordmark-inverse.svg` | Brand lockup pada Light & Dark |
| Wordmark cetak monokrom | `apps/web/public/images/brand/posmivo-wordmark-mono.svg` | Cetak struk satu warna |
| Favicon & app icons | `apps/web/app/icon.svg`, `apps/web/public/images/brand/posmivo-apple-touch-180.png`, `posmivo-pwa-192.png`, `posmivo-pwa-512.png` | Browser tab, iOS home screen, PWA |
| Logo fallback & Expo | `apps/web/public/images/posmivo-logo.png` | Fallback logo outlet (`BrandLogo`), fallback foto produk (`ProductImage`), ikon Expo |
| Aset Android launcher & splash | `apps/pos/android/app/src/main/res/` | Launcher icon & splash native Android APK |

## 2. Hero & Latar Velodrome

- **Hero Beranda & Login**: `apps/web/public/images/velodrome/hero-pos.webp` — foto fluted-glass hijau orisinal dengan objek 3D POS. Dilindungi scrim kontras agar teks putih di atasnya selalu memenuhi WCAG AA di mode Terang maupun Gelap.
- **Splash Web**: `apps/web/app/splash.tsx` dan `apps/web/app/splash.module.css` — emblem squircle obsidian + monogram P + titik lime + wordmark `posmivo`, sudah mendukung mode Light & Dark serta `prefers-reduced-motion`.

## 3. Ikon & Ilustrasi Operasional

- **Ikon UI standar**: `lucide-react` dan `apps/web/app/navigation-icon.tsx` (`strokeWidth` konsisten `1.75`–`2`).
- **Ikon layanan & ilustrasi status**: `ZenithServiceIcon` (`apps/web/app/mobile-home-icons.tsx`) dan `StateIllustration` (`apps/web/app/ui-illustration.tsx`) digunakan untuk keadaan kosong, error, offline, dan konfirmasi sampai set Velodrome pengganti disetujui. Bersifat dekoratif (`alt=""`) dan tidak boleh diinversi otomatis pada Dark mode.

## 4. Aset Operasional yang Dibekukan (Dilarang Diubah)

- **Foto produk kasir**: Seluruh WebP di `apps/web/public/images/products/` (49 berkas) dan `apps/web/public/images/menu-book/` (95 berkas) beserta `apps/web/app/product-image.tsx` (crop, rasio aspek, `object-fit`, dan URL sumber) **dibekukan**.
- **Logo kedai unggahan & QRIS outlet**: Dikelola lewat Pengaturan dan tidak boleh dimodifikasi oleh perubahan sistem desain.
