# Dokumentasi Source Code Halmit POS APK (`@pos/mobile`)

**Lokasi Source Code:** [`apps/pos/`](file:///Users/definiteuxd/Documents/POS/apps/pos/)
**Target Platform:** Android Tablet (minSdkVersion: 24, targetSdkVersion: 36)
**Tipe Aplikasi:** Hybrid Native Shell (React Native / Expo + WebView Container + Native Kotlin ESC/POS Driver)
**Versi APK:** `0.2.0` (Version Code: 2; nama artefak memakai akhiran `-web`)
**Package ID:** `com.coffeeshop.pos`
**Output Rilis:** `~/Downloads/Halmit-POS-0.2.0-web.apk` (94 MB, Signed Release APK)

---

## 1. Arsitektur & Filosofi Desain

Aplikasi tablet Halmit POS dibangun menggunakan pendekatan **Hybrid Native Shell**:
* **100% Paritas Desain & Fitur**: Seluruh antarmuka kasir, tata letak meja, split bill, katalog 50 produk, dan Apple Liquid Glass UI dirender langsung oleh engine browser Chromium native Android (`react-native-webview`) yang memuat aplikasi web produksi. Hal ini menjamin **tampilan dan fungsionalitas APK selalu 100% identik dengan versi web**.
* **Integrasi Hardware Native**: Karena browser web biasa tidak memiliki izin akses langsung ke socket TCP jaringan lokal atau Bluetooth SPP Android, lapisan native (`apps/pos`) bertindak sebagai jembatan (*native bridge*) untuk mengontrol **Printer Thermal Kasir (ESC/POS)** secara langsung tanpa hambatan dialog cetak OS.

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
│   └── index.tsx                      # Layar utama (WebView + Floating Printer Test)
├── lib/                               # Logika Jembatan Web & Printer Driver
│   ├── web-bridge.ts                  # Protokol komunikasi WebView <-> Native
│   ├── web-bridge.test.ts             # Unit test untuk bridge message parser
│   ├── printer.ts                     # Tipe data printer & penyimpanan AsyncStorage
│   ├── printer.test.ts                # Unit test driver printer
│   ├── print-agent.ts                 # Background service penarik antrean cetak
│   ├── printer-settings.tsx           # Modal UI pengaturan printer pada tablet
│   ├── escpos.ts                      # Konversi data pesanan ke biner ESC/POS
│   ├── api.ts                         # Client HTTP ke API Halmit POS
│   └── ui.tsx                         # Komponen UI modal (Button, Card, Input)
├── modules/
│   └── expo-pos-printer/              # Custom Android Native Module (Kotlin)
│       ├── expo-module.config.json    # Registrasi modul ke runtime Expo
│       ├── src/index.ts               # Interface TypeScript ke modul Kotlin
│       └── android/
│           ├── build.gradle           # Konfigurasi kompilasi modul Android
│           └── src/main/java/com/halmit/posprinter/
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
* **WebView Container**: Merender aplikasi web produksi secara layar penuh (*immersive landscape*).
* **Floating Action Button ("🖨️ Tes Printer")**: Tombol melayang semi-transparan di sudut kanan bawah yang memungkinkan kasir atau teknisi menguji koneksi printer kapan saja tanpa harus login terlebih dahulu.
* **Modal Pengaturan Printer**: Menyediakan form konfigurasi printer:
  * IP Address & Port untuk printer dapur (LAN 80mm).
  * Pemilihan perangkat Bluetooth yang sudah dipasangkan (*bonded devices*) untuk printer kasir (58mm).
  * Tombol uji coba cetak langsung (*print test ticket*).

### B. Protokol Jembatan: [`apps/pos/lib/web-bridge.ts`](file:///Users/definiteuxd/Documents/POS/apps/pos/lib/web-bridge.ts)
Menangani pertukaran pesan dua arah antara Next.js dan Android:
1. **Injeksi JavaScript Sebelum Memuat (`injectedBeforeLoad`)**:
   Membuat objek global `window.HalmitNativeBridge` di browser sehingga web mengetahui bahwa ia sedang berjalan di dalam tablet native.
2. **Pesan yang Didukung (`BridgeMessage`)**:
   * `{ type: 'openPrinterSettings' }`: Membuka modal pengaturan printer tablet.
   * `{ type: 'printReceipt', orderId, target, itemIds, html }`: Mencetak struk kasir atau tiket staf dapur.
   * `{ type: 'printHtml', html }`: Mencetak format dokumen HTML via Expo Print sebagai fallback.
3. **URL Default**:
   ```typescript
   export const WEB_URL = (
     process.env.EXPO_PUBLIC_WEB_URL ??
     'https://3000-agqxr64567a2lmwjqziamjsf44.instabox.tech'
   ).replace(/\/$/, '');
   ```

### C. Driver Native ESC/POS: [`apps/pos/modules/expo-pos-printer/`](file:///Users/definiteuxd/Documents/POS/apps/pos/modules/expo-pos-printer/)
Ditulis dalam bahasa **Kotlin** ([`PosPrinterModule.kt`](file:///Users/definiteuxd/Documents/POS/apps/pos/modules/expo-pos-printer/android/src/main/java/com/halmit/posprinter/PosPrinterModule.kt)):
* **`getBondedDevices()`**: Mengambil daftar printer Bluetooth yang sudah tersambung di setelan Android.
* **`printLan(host, port, bytes)`**:
  * Membuka koneksi socket TCP mentah (`java.net.Socket`) ke alamat IP printer (misal: `192.168.1.200:9100`).
  * Timeout koneksi: 3000ms.
  * Mengirim byte mentah ESC/POS langsung ke *print buffer* hardware dan menutup socket secara bersih.
* **`printBluetooth(address, bytes)`**:
  * Membuka koneksi Bluetooth RFCOMM menggunakan standar **Serial Port Profile (SPP)**:
    `UUID: 00001101-0000-1000-8000-00805F9B34FB`.
  * Mengirim biner ESC/POS langsung ke printer mobile kasir.

### D. Generator Biner ESC/POS: [`apps/pos/lib/escpos.ts`](file:///Users/definiteuxd/Documents/POS/apps/pos/lib/escpos.ts)
Menghasilkan byte array standar perintah thermal:
* `ESC @` (`0x1B, 0x40`): Inisialisasi printer.
* `ESC a n` (`0x1B, 0x61, n`): Perataan teks (kiri, tengah, kanan).
* `ESC E n` (`0x1B, 0x45, n`): Teks tebal (bold).
* `GS ! n` (`0x1D, 0x21, n`): Ukuran teks besar (*double height/width*).
* `GS V 66 0` (`0x1D, 0x56, 0x42, 0x00`): Pemotong kertas otomatis (*paper auto-cutter*).
* `DLE DC4` (`0x10, 0x14, ...`): Pulsa pembuka laci kas (*cash drawer kick-out*).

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
        versionCode 2
        versionName "0.2.0"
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
*Hasil APK release akan berada di:*
`apps/pos/android/app/build/outputs/apk/release/app-release.apk`

### 4. Memasang APK ke Tablet Fisik / Emulator
Sambungkan tablet Android via kabel USB dengan opsi **USB Debugging** aktif, lalu jalankan:
```bash
adb install -r ~/Downloads/Halmit-POS-0.2.0-web.apk
```

---

## 6. Pengujian Unit & Verifikasi Otomatis

Source code jembatan dan driver printer dilengkapi dengan pengujian otomatis:
* **Web Bridge Parser Test**: [`apps/pos/lib/web-bridge.test.ts`](file:///Users/definiteuxd/Documents/POS/apps/pos/lib/web-bridge.test.ts)
* **Printer Driver Test**: [`apps/pos/lib/printer.test.ts`](file:///Users/definiteuxd/Documents/POS/apps/pos/lib/printer.test.ts)

Jalankan test suite dengan perintah:
```bash
pnpm --filter @pos/mobile test
```
*Status audit 27 Oktober 2026: semua 9 unit test mobile aktif lulus.*

### Batas verifikasi printer

Pengujian emulator membuktikan APK memuat production web, membuka pengaturan dua profil, menyimpan konfigurasi per outlet, serta memuat driver native Bluetooth/LAN. Emulator tidak dapat membuktikan pairing RPP02N atau hasil kertas TM-T82X. UAT final wajib memakai tablet fisik dengan aplikasi foreground/kiosk, Bluetooth pelanggan telah dipasangkan, IP printer staf dapat dijangkau di LAN, lalu menjalankan tes halaman dan satu transaksi nyata.
