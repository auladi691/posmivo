# @pos/mobile — Posmivo Android APK Shell

Aplikasi tablet kasir Android untuk Posmivo. Menggunakan arsitektur **Hybrid Native Shell** (React Native / Expo + WebView Container + Native Kotlin Driver) untuk memberikan tampilan 100% identik dengan web Next.js produksi serta kontrol perangkat keras printer thermal kasir (ESC/POS).

---

## 📖 Dokumentasi Lengkap

Dokumentasi teknis menyeluruh mencakup arsitektur, diagram alur, modul Kotlin, dan konfigurasi build dapat dibaca pada:
👉 **[Dokumentasi Source Code APK (`docs/APK_SOURCE_CODE_DOCUMENTATION.md`)](../../docs/APK_SOURCE_CODE_DOCUMENTATION.md)**

---

## 🚀 Quick Start

### 1. Menjalankan Mode Pengembangan

```bash
# Jalankan bundler Expo
pnpm --filter @pos/mobile dev

# Jalankan langsung di emulator/tablet Android
pnpm --filter @pos/mobile android
```

### 2. Menjalankan Unit Test

```bash
pnpm --filter @pos/mobile test
```

### 3. Build Signed Release APK

Tentukan URL web tujuan sebelum membuat APK rilis. Untuk tablet fisik dalam pengembangan, gunakan URL server lokal yang dapat dijangkau tablet.

```bash
# Export static bundle
export EXPO_PUBLIC_WEB_URL=https://pos.example.com
pnpm --filter @pos/mobile run build

# Compile release APK
cd android && ./gradlew assembleRelease
```

Berkas APK rilis tersimpan di `android/app/build/outputs/apk/release/app-release.apk`.

---

## 📂 Struktur Utama

- `app/index.tsx`: Main screen WebView container, background print agent, dan panel pengaturan printer native.
- `lib/web-bridge.ts`: Komunikasi postMessage dua arah antara Web dan Android.
- `lib/escpos.ts`: Binary formatter perintah thermal ESC/POS (cut paper, cash drawer, bold).
- `modules/expo-pos-printer/`: Custom native module Kotlin untuk socket raw TCP Port 9100 (LAN) dan Bluetooth SPP.

Pengaturan printer dibuka dari **Pengaturan > Penghubung printer Android > Atur printer tablet ini** dan hanya tersedia untuk Pemilik atau Manager. Popup memakai tab terpisah untuk struk pelanggan dan tiket staf, sehingga perangkat, koneksi, ukuran kertas, kategori, dan tes cetak dapat diatur tanpa menampilkan dua form panjang sekaligus. Tablet kasir tetap menjalankan agen cetak saat digunakan oleh Pemilik, Manager, atau Kasir. Setelah pesanan disimpan, tiket staf masuk ke printer dapur/bar; setelah pembayaran berhasil, struk pelanggan masuk ke printer kasir. Tombol printer mengambang tidak digunakan pada area transaksi.

- `android/`: Proyek Gradle Android native.
