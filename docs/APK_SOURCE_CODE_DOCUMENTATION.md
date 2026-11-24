# Dokumentasi Source Code Posmivo POS APK (`@pos/mobile`)

**Lokasi Source Code:** [`apps/pos/`](file:///Users/definiteuxd/Documents/POS/apps/pos/)
**Target Platform:** Android Tablet (minSdkVersion: 24, targetSdkVersion: 36)
**Tipe Aplikasi:** Hybrid Native Shell (React Native / Expo + WebView Container + Native Kotlin ESC/POS Driver)
**Versi APK:** `0.2.1` (Version Code: 3; nama artefak memakai akhiran `-web`)
**Package ID:** `com.coffeeshop.pos`
**Output Rilis:** `~/Downloads/Posmivo-POS-0.2.1-web.apk` (94 MB, Signed Release APK)

---

## 1. Arsitektur & Filosofi Desain

Aplikasi tablet Posmivo POS dibangun menggunakan pendekatan **Hybrid Native Shell**:

- **100% Paritas Desain & Fitur**: Seluruh antarmuka kasir, tata letak meja, split bill, katalog 50 produk, dan Apple Liquid Glass UI dirender langsung oleh engine browser Chromium native Android (`react-native-webview`) yang memuat aplikasi web produksi. Hal ini menjamin **tampilan dan fungsionalitas APK selalu 100% identik dengan versi web**.
- **Integrasi Hardware Native**: Karena browser web biasa tidak memiliki izin akses langsung ke socket TCP jaringan lokal atau Bluetooth SPP Android, lapisan native (`apps/pos`) bertindak sebagai jembatan (_native bridge_) untuk mengontrol **Printer Thermal Kasir (ESC/POS)** secara langsung tanpa hambatan dialog cetak OS.

```
┌────────────────────────────────────────────────────────────────────────┐
│                   Tablet Android (10.1" Landscape)                     │
│                                                                        │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │                WebView (React Native WebView)                    │  │
│  │  Memuat: https://3000-agqxr64567a2lmwjqziamjsf44.instabox.tech  │  │
│  │  - Apple Liquid Glass Design & Kasir Tablet UI                   │  │
│  │  - Katalog 50 Menu, Split Bill, PIN Login, Multi-Role            │  │
│  └─────────────────────────────────┬────────────────────────────────┘  │
│                                    │ window.ReactNativeWebView.postMessage()
│                                    ▼                                   │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │                  Native Bridge (apps/pos/lib/)                   │  │
│  │  - web-bridge.ts: Parsing & dispatch message                     │  │
│  │  - printer.ts: Manajemen preferensi printer lokal                │  │
│  │  - escpos.ts: Generator perintah biner ESC/POS                   │  │
│  │  - print-agent.ts: Polling antrean cetak cloud                   │  │
│  └─────────────────────────────────┬────────────────────────────────┘  │
│                                    │ Native Method Call                │
│                                    ▼                                   │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │       Custom Expo Module: expo-pos-printer (Kotlin/Java)         │  │
│  │  - PosPrinterModule.kt                                           │  │
│  │    ├─ printLan() -> Raw Socket TCP Port 9100 (Epson TM-T82X)     │  │
│  │    └─ printBluetooth() -> RFCOMM SPP UUID (RPP02N 58mm)          │  │
│  └──────────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Struktur Direktori Source Code (`apps/pos/`)

```
apps/pos/
├── app/                               # Layar Aplikasi (Expo Router)
│   ├── _layout.tsx                    # Root layout & gesture handler
│   └── index.tsx                      # WebView, agen cetak, dan modal printer native
├── lib/                               # Logika Jembatan Web & Printer Driver
│   ├── web-bridge.ts                  # Protokol komunikasi WebView <-> Native
│   ├── web-bridge.test.ts             # Unit test untuk bridge message parser
│   ├── printer.ts                     # Tipe data printer & penyimpanan AsyncStorage
│   ├── printer.test.ts                # Unit test driver printer
│   ├── printer-access.ts              # Otorisasi pengaturan printer per role/izin
│   ├── printer-access.test.ts         # Unit test akses Pemilik/Manager
│   ├── agent-error.ts                  # Pesan kegagalan koneksi yang mudah dipahami
│   ├── print-agent.ts                 # Background service penarik antrean cetak
│   ├── printer-settings.tsx           # Modal UI pengaturan printer pada tablet
│   ├── escpos.ts                      # Konversi data pesanan ke biner ESC/POS
│   ├── api.ts                         # Client HTTP ke API Posmivo POS
│   └── ui.tsx                         # Komponen UI modal (Button, Card, Input)
├── modules/
│   └── expo-pos-printer/              # Custom Android Native Module (Kotlin)
│       ├── expo-module.config.json    # Registrasi modul ke runtime Expo
│       ├── src/index.ts               # Interface TypeScript ke modul Kotlin
│       └── android/
│           ├── build.gradle           # Konfigurasi kompilasi modul Android
│           └── src/main/java/com/posmivo/posprinter/
│               └── PosPrinterModule.kt # Driver raw socket TCP & Bluetooth SPP
├── android/                           # Proyek Android Gradle Standalone
│   ├── app/
│   │   ├── build.gradle               # Build variants, versionCode, Keystore signing
│   │   └── src/main/
│   │       ├── AndroidManifest.xml    # Izin Bluetooth, Internet, Network state
│   │       └── res/                   # App icon, splash screen, layout tablet
│   ├── build.gradle                   # Konfigurasi Gradle root & dependensi Android
│   └── gradle.properties              # Memory allocation & konfigurasi JVM
├── app.json                           # Konfigurasi metadata Expo (icon, slug, bundleId)
├── package.json                       # Dependensi Node.js (@pos/mobile)
└── tsconfig.json                      # Konfigurasi TypeScript compiler
```

---

## 3. Rincian Modul & File Utama

### A. Layar Utama: [`apps/pos/app/index.tsx`](file:///Users/definiteuxd/Documents/POS/apps/pos/app/index.tsx)

- **WebView Container**: Merender aplikasi web produksi secara layar penuh (_immersive landscape_).
- **WebView layar penuh**: Area transaksi tidak memiliki tombol printer melayang agar ruang kerja kasir tetap bersih dan tidak memicu perubahan perangkat secara tidak sengaja.
- **Akses dari halaman Pengaturan**: Tombol **Atur printer tablet ini** dikirim melalui native bridge dan hanya ditampilkan oleh web ketika berjalan di dalam APK.
- **Otorisasi native**: Sebelum membuka modal, APK memeriksa sesi `/auth/me`. Hanya Pemilik atau Manager dengan izin `settings.manage` yang dapat mengubah perangkat.
- **Modal Pengaturan Printer**: Menyediakan form konfigurasi printer:
  - IP Address & Port untuk printer dapur (LAN 80mm).
  - Pemilihan perangkat Bluetooth yang sudah dipasangkan (_bonded devices_) untuk printer kasir (58mm).
  - Tombol uji coba cetak langsung (_print test ticket_).

### B. Protokol Jembatan: [`apps/pos/lib/web-bridge.ts`](file:///Users/definiteuxd/Documents/POS/apps/pos/lib/web-bridge.ts)

Menangani pertukaran pesan dua arah antara Next.js dan Android:

1. **Injeksi JavaScript Sebelum Memuat (`injectedBeforeLoad`)**:
   Membuat objek global `window.PosmivoNativeBridge` di browser sehingga web mengetahui bahwa ia sedang berjalan di dalam tablet native.
2. **Pesan yang Didukung (`BridgeMessage`)**:
   - `{ type: 'openPrinterSettings' }`: Membuka modal pengaturan printer tablet.
   - `{ type: 'printReceipt', orderId, target, itemIds, html }`: Mencetak struk kasir atau tiket staf dapur.
   - `{ type: 'printHtml', html }`: Mencetak format dokumen HTML via Expo Print sebagai fallback.
3. **URL Default**:
   ```typescript
   export const WEB_URL = (
     process.env.EXPO_PUBLIC_WEB_URL ??
     'https://3000-agqxr64567a2lmwjqziamjsf44.instabox.tech'
   ).replace(/\/$/, '');
   ```

### C. Driver Native ESC/POS: [`apps/pos/modules/expo-pos-printer/`](file:///Users/definiteuxd/Documents/POS/apps/pos/modules/expo-pos-printer/)

Ditulis dalam bahasa **Kotlin** ([`PosPrinterModule.kt`](file:///Users/definiteuxd/Documents/POS/apps/pos/modules/expo-pos-printer/android/src/main/java/com/posmivo/posprinter/PosPrinterModule.kt)):

- **`getBondedDevices()`**: Mengambil daftar printer Bluetooth yang sudah tersambung di setelan Android.
- **`printLan(host, port, bytes)`**:
  - Membuka koneksi socket TCP mentah (`java.net.Socket`) ke alamat IP printer (misal: `192.168.1.200:9100`).
  - Timeout koneksi: 3000ms.
  - Mengirim byte mentah ESC/POS langsung ke _print buffer_ hardware dan menutup socket secara bersih.
- **`printBluetooth(address, bytes)`**:
  - Membuka koneksi Bluetooth RFCOMM menggunakan standar **Serial Port Profile (SPP)**:
    `UUID: 00001101-0000-1000-8000-00805F9B34FB`.
  - Mengirim biner ESC/POS langsung ke printer mobile kasir.

### D. Generator Biner ESC/POS: [`apps/pos/lib/escpos.ts`](file:///Users/definiteuxd/Documents/POS/apps/pos/lib/escpos.ts)

Menghasilkan byte array standar perintah thermal:

- `ESC @` (`0x1B, 0x40`): Inisialisasi printer.
- `ESC a n` (`0x1B, 0x61, n`): Perataan teks (kiri, tengah, kanan).
- `ESC E n` (`0x1B, 0x45, n`): Teks tebal (bold).
- `GS ! n` (`0x1D, 0x21, n`): Ukuran teks besar (_double height/width_).
- `GS V 66 0` (`0x1D, 0x56, 0x42, 0x00`): Pemotong kertas otomatis (_paper auto-cutter_).
- `DLE DC4` (`0x10, 0x14, ...`): Pulsa pembuka laci kas (_cash drawer kick-out_).

### E. Alur cetak otomatis dua printer

1. Pemilik atau Manager membuka **Pengaturan > Penghubung printer Android > Atur printer tablet ini** pada APK.
2. Printer pelanggan dipasangkan melalui Bluetooth SPP 58 mm. Printer staf diberi alamat IP statis LAN dan port 9100 untuk kertas 80 mm.
3. Profil disimpan per outlet pada tablet. Agen cetak aktif ketika tablet digunakan oleh Pemilik, Manager, atau Kasir dan aplikasi tetap foreground/kiosk.
4. Ketika pesanan tersimpan, API membuat tiket staf untuk item baru. Ketika pembayaran berhasil, API membuat struk pelanggan.
5. Kedua job memiliki target dan kunci idempoten terpisah. Printer yang offline akan mencoba kembali tanpa membatalkan transaksi, tanpa menahan printer lainnya, dan tanpa membuat transaksi baru.
6. Staff dan Pelayan tidak dapat membuka pengaturan perangkat printer.

---

## 4. Konfigurasi Signing & Build Android

Proyek menggunakan sistem build Gradle standar yang berlokasi di `apps/pos/android/`.

### Konfigurasi Signing (`apps/pos/android/app/build.gradle`):

```groovy
android {
    namespace "com.coffeeshop.pos"
    compileSdkVersion 35

    defaultConfig {
        applicationId "com.coffeeshop.pos"
        minSdkVersion 24
        targetSdkVersion 36
        versionCode 3
        versionName "0.2.1"
    }

    signingConfigs {
        debug {
            storeFile file('debug.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }
        if (hasReleaseSigning) {
            release {
                storeFile file(releaseStoreFile)
                storePassword releaseStorePassword
                keyAlias releaseKeyAlias
                keyPassword releaseKeyPassword
            }
        }
    }
}
```

---

## 5. Panduan Kompilasi & Build APK

Jika Anda ingin mengkompilasi ulang berkas APK dari source code:

### 1. Persiapan Dependensi & Environment

Pastikan Android SDK (API 35) dan Java 17 terpasang:

```bash
export ANDROID_HOME=$HOME/Library/Android/sdk
export PATH=$PATH:$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin
```

### 2. Export Bundle JavaScript

```bash
cd /Users/definiteuxd/Documents/POS
pnpm --filter @pos/mobile run build
```

### 3. Compile Release APK Menggunakan Gradle

```bash
cd apps/pos/android
./gradlew assembleRelease
```

_Hasil APK release akan berada di:_
`apps/pos/android/app/build/outputs/apk/release/app-release.apk`

### 4. Memasang APK ke Tablet Fisik / Emulator

Sambungkan tablet Android via kabel USB dengan opsi **USB Debugging** aktif, lalu jalankan:

```bash
adb install -r ~/Downloads/Posmivo-POS-0.2.1-web.apk
```

---

## 6. Pengujian Unit & Verifikasi Otomatis

Source code jembatan dan driver printer dilengkapi dengan pengujian otomatis:

- **Web Bridge Parser Test**: [`apps/pos/lib/web-bridge.test.ts`](file:///Users/definiteuxd/Documents/POS/apps/pos/lib/web-bridge.test.ts)
- **Printer Driver Test**: [`apps/pos/lib/printer.test.ts`](file:///Users/definiteuxd/Documents/POS/apps/pos/lib/printer.test.ts)

Jalankan test suite dengan perintah:

```bash
pnpm --filter @pos/mobile test
```

_Status audit 27 Oktober 2026: semua 19 unit test mobile aktif lulus._

### Batas verifikasi printer

Pengujian emulator membuktikan APK memuat production web, membuka pengaturan dua profil, menyimpan konfigurasi per outlet, serta memuat driver native Bluetooth/LAN. Emulator tidak dapat membuktikan pairing RPP02N atau hasil kertas TM-T82X. UAT final wajib memakai tablet fisik dengan aplikasi foreground/kiosk, Bluetooth pelanggan telah dipasangkan, IP printer staf dapat dijangkau di LAN, lalu menjalankan tes halaman dan satu transaksi nyata.
