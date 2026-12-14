# Matriks Verifikasi Perangkat & Breakpoint — HalmitPOS

Seluruh ukuran di bawah dinyatakan dalam **CSS viewport pixels**. Emulasi viewport di BrowserOS Neo dicatat sebagai verifikasi browser ter-emulasi, bukan pengujian perangkat fisik.

## 1. Matriks Dimensi Representatif

| Kategori | Orientasi | Dimensi CSS (Lebar × Tinggi) |
| :--- | :--- | :--- |
| **Mobile Portrait** | Portrait | `320×568`, `360×800`, `375×667`, `390×844`, `393×852`, `412×915`, `430×932` |
| **Mobile Landscape** | Landscape | `568×320`, `800×360`, `667×375`, `844×390`, `852×393`, `915×412`, `932×430` |
| **Tablet Portrait** | Portrait | `600×960`, `768×1024`, `800×1280`, `820×1180`, `834×1194`, `1024×1366` |
| **Tablet Landscape** | Landscape | `960×600`, `1024×768`, `1280×800`, `1180×820`, `1194×834`, `1366×1024` |
| **Desktop Landscape** | Landscape | `1024×768`, `1280×720`, `1366×768`, `1440×900`, `1536×864`, `1920×1080`, `2560×1440` |
| **Desktop Portrait** | Portrait | `900×1440`, `1080×1920`, `1440×2560` |

## 2. Pemeriksaan Batas Breakpoint (`±1px`)

Uji langsung batas transisi layout HalmitPOS:

- **Dock ponsel ke sidebar tablet**: `767px`, `768px`, `769px`
- **Tabel ke Kartu**: `899px`, `900px`, `901px`
- **Kasir Split View**: `959px`, `960px`, `961px`
- **Grid tablet ke desktop**: `1199px`, `1200px`, `1201px`

## 3. Pemeriksaan Adaptif Wajib

- `scrollWidth <= clientWidth` (`0px` overflow horizontal) di seluruh dimensi uji.
- Transisi orientasi (mis. `390×844` -> `844×390` dan `768×1024` -> `1024×768`) tidak menghilangkan isi keranjang, pencarian, filter, atau input formulir.
- Viewport pendek (`height <= 430px`): dialog, sheet, dan footer aksi tetap bisa digulir dan dijangkau.
- Zoom browser `200%` dan peningkatan ukuran teks tidak memotong label atau menyebabkan tabrakan tombol.
- Target sentuh minimal `44×44px` pada semua kontrol utama.
