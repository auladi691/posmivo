## Aset aktif Velodrome

- [Simbol sumber](../apps/web/public/images/brand/posmivo-symbol.svg): Titik Transaksi, siluet P dengan potongan diagonal. Alias `posmivo-symbol-ink.svg` dipakai shell; [`app/icon.svg`](../apps/web/app/icon.svg) memakai bentuk yang sama untuk favicon.
- [`posmivo-logo.png`](../apps/web/public/images/posmivo-logo.png): fallback merek, fallback gambar produk, dan sumber ikon Expo. URL dipertahankan agar pengaturan yang sudah tersimpan tetap berlaku. Logo kedai yang diunggah pengguna tetap didukung.
- [Paket aset](../apps/web/public/images/brand/README.md): ekspor SVG/PNG, susunan logo, palet, ikon Android/PWA, dan lokasi kode splash.
- Android: aset launcher dan splash berada di [`apps/pos/android/app/src/main/res/`](../apps/pos/android/app/src/main/res/). Aset sumber sudah memakai simbol baru; perubahan ikon perangkat memerlukan build APK baru.
- [Hero Posmivo](../apps/web/public/images/velodrome/hero-pos.webp): foto fluted glass hijau khusus Beranda. [Referensi visual](../docs/references/velodrome/README.md) mencatat gambar acuan dan penerapannya.

> Bagian di bawah ini arsip Passport/TDS. Untuk keputusan desain yang berlaku, ikuti [DESIGN.md](../DESIGN.md) dan daftar aset aktif di atas.

# Aset Posmivo — Logo, Ikon Zenith, Ilustrasi & Android

> **Status: Acuan Resmi & Aktif.** Inventaris sumber aset web dan Android Posmivo. Ikon layanan ekspresif dan ilustrasi memakai gaya **Zenith**; palet dan komponen mengikuti **Passport** ([COLORS.md](COLORS.md), [COMPONENT_SYSTEM.md](COMPONENT_SYSTEM.md)).

---

## 1. Logo, Wordmark & Ikon Aplikasi

Semua file di `apps/web/public/` disajikan dari root URL (misalnya `public/images/posmivo-logo.png` → `/images/posmivo-logo.png`).

| Aset | Pemakaian & Konteks |
| :--- | :--- |
| [`posmivo-logo.png`](../apps/web/public/images/posmivo-logo.png) | Logo fallback UI, fallback gambar produk, dan `icon` Expo. Rujukan di [brand.ts](../packages/contracts/src/brand.ts) & [lib.ts](../apps/web/app/lib.ts). |
| [`posmivo-symbol-color.svg`](../apps/web/public/images/posmivo-symbol-color.svg) | Simbol warna identitas Posmivo di sidebar desktop & header mobile. |
| [`app/icon.svg`](../apps/web/app/icon.svg) | Favicon & ikon web aktif (dirujuk dari [layout.tsx](../apps/web/app/layout.tsx)). |
| [`images/brand/`](../apps/web/public/images/brand) | Set lengkap 23 ekspor simbol, wordmark (normal/inverse/mono), app icon light/dark, adaptive foreground (`432px`), favicon, Apple Touch (`180px`), dan PWA (`192`/`512px`). |
| Logo Outlet / Kedai | Diunggah dari Pengaturan dan ditampilkan melalui `BrandLogo` (`apps/web/app/components.tsx`) dengan fallback inisial bersih. |
| [`login-coffee.webp`](../apps/web/public/images/login-coffee.webp) | Foto latar panel login (`posmivoBrand.loginImage`) di [pin-login.tsx](../apps/web/app/pin-login.tsx). |

---

## 2. Ikon & Ilustrasi Zenith

### Ikon Layanan & Navigasi
- **Ikon Layanan Zenith (`ZenithServiceIcon` / `MobileServiceIcon`)**: Diekspor dari `@/components/v8` (sumber di [mobile-home-icons.tsx](../apps/web/app/mobile-home-icons.tsx)). Seluruh 16 ikon layanan (`cashier`, `orders`, `shifts`, `export_csv`, `catalog`, `inventory`, `reports`, `team`, `settings`, `audit`, `outlet`, `device`, `all_menus`, `dashboard`, `alert_stock`, `ok_stock`) memakai **vektor flat-editorial 2.5D Zenith yang tajam tanpa latar bulat**.
- **Ikon KPI, Sidebar & CTA**: Dirender langsung berwarna sesuai semantik (`--primary`, warning, success, critical) tanpa lingkaran background di belakang ikon.
- **Ikon UI & Navigasi**: Ikon outline konsisten (`lucide-react` & [navigation-icon.tsx](../apps/web/app/navigation-icon.tsx)) dengan stroke bersih.

### Hero Beranda Mobile (Zenith)
- [`mobile-home-hero.png`](../apps/web/public/images/mobile-home-hero.png): Ilustrasi barista Posmivo bergaya Zenith untuk hero Beranda mobile (full-bleed dari `y = 0` dengan feathered top mask agar elemen koin & bingkai atas tidak terpotong).

### Ilustrasi Status Zenith (`StateIllustration`)
Seluruh 16 status operasional di [ui-illustration.tsx](../apps/web/app/ui-illustration.tsx) memakai **ilustrasi vektor flat-editorial 2.5D Zenith** (palet biru Posmivo `#007CFF` / `#0064D2`, objek isometrik miring dengan bevel tegas, badge semantik melayang, kilau 4-sudut, tajam di semua DPI & offline-ready, termasuk alias `'success'` → `'action-success'` dan `'error'` → `'general-error'`).

| Key / File | Konteks Penggunaan |
| :--- | :--- |
| `action-success.png` (`success`) | Aksi berhasil diselesaikan (`V8SuccessState`) |
| `action-warning.png` | Peringatan yang membutuhkan perhatian operator |
| `confirm-delete.png` | Dialog konfirmasi sebelum penghapusan data |
| `connection-lost.png` | Koneksi terputus atau gagal memuat dari jaringan |
| `empty-data.png` | Koleksi kosong generik (`V8EmptyState`) |
| `general-error.png` (`error`) | Aksi atau pemuatan gagal (`V8ErrorState`) |
| `information.png` | Informasi umum non-kritis |
| `no-activity.png` | Belum ada aktivitas, notifikasi, atau audit log |
| `no-orders.png` | Belum ada pesanan/tagihan pada periode atau filter aktif |
| `offline-saved.png` | Transaksi tersimpan lokal di perangkat menunggu sinkronisasi |
| `onboarding.png` | Kondisi awal sebelum kedai menyiapkan data |
| `payment-pending-review.png` | Pembayaran menunggu peninjauan/konfirmasi |
| `print-receipt.png` | Status struk atau antrean cetak |
| `printer-error.png` | Kendala printer yang memerlukan pemeriksaan |
| `search-no-results.png` | Pencarian/filter aktif tidak menemukan hasil |
| `stock-empty.png` | Daftar persediaan kosong |

Ilustrasi bersifat dekoratif (`alt=""`, `object-fit: contain`, lazy loading, `144px` default / `96px` compact) dan selalu didampingi judul + penjelasan teks yang jelas.

---

## 3. Aset Operasional yang Dibekukan & Android

- **Pembekuan Foto Produk Kasir**: Seluruh WebP di `apps/web/public/images/products/` (49 file) dan `apps/web/public/images/menu-book/` (95 file) beserta crop, mask, `product-image.tsx`, dan blok cetak struk **dibekukan** dan tidak boleh diubah oleh pekerjaan sistem desain.
- **QRIS (`qris.png`)**: Aset terkait pembayaran; gambar QRIS aktual mengikuti konfigurasi outlet.
- **Splash, Loading & Android APK**:
  - Splash web di [splash.tsx](../apps/web/app/splash.tsx) memakai gaya full-bleed Zenith (gradasi langit biru Posmivo `#007CFF → #3AA3FF → #EAF4FF`, simbol lipatan pita-panah putih Zenith + wordmark **posmivo** `Plus Jakarta Sans` + progress bar putih, dan ilustrasi editorial kafe di bagian bawah; patuh `prefers-reduced-motion`).
  - Indikator loading (`V8Spinner` di [states-feedback.tsx](../apps/web/components/v8/states-feedback.tsx) & Android WebView `ActivityIndicator` `#0064D2` di [apps/pos/app/index.tsx](../apps/pos/app/index.tsx)) memakai warna biru Zenith Posmivo.
  - Seluruh ekspor brand SVG/PNG (`posmivo-logo.png`, `posmivo-symbol-color.svg`, `app/icon.svg`, dan 23 file di `images/brand/*`) telah diseragamkan ke simbol lipatan pita-panah **Zenith** pada biru Posmivo.
