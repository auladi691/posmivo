> **Diganti Velodrome (2026-11-26).** Isi di bawah adalah arsip Passport/TDS dan tidak berlaku lagi. Acuan aktif: [../DESIGN.md](../DESIGN.md).

# Motion & Micro-interaction — Passport (`tiket.design` / TDS)

> **Status: Acuan Resmi & Aktif.** Token durasi & kurva gerak dikelola terpusat di [lib/v8/motion.ts](../apps/web/lib/v8/motion.ts) dan [v8-tokens.css](../apps/web/app/v8-tokens.css).

---

## 1. Prinsip Gerak

- **Cepat, fungsional, dan tidak menghalangi kasir**: Setiap animasi mendukung orientasi ruang (sheet masuk dari bawah, drawer dari kanan, popover dekat pemicu) tanpa menunda input transaksi.
- **Compositor-only**: Animasikan hanya properti `transform` dan `opacity` (hindari animasi `width`/`height`/`top`/`left` yang memicu layout thrashing).
- **Wajib dukung `prefers-reduced-motion`**: Saat pengguna mengaktifkan pengurangan gerak, `resolveTransition()` dan CSS media query memangkas durasi menjadi `0ms` dan menonaktifkan transisi perpindahan.

---

## 2. Skala Durasi & Easing (`V8_DURATION` / `V8_EASE`)

| Token (`V8_DURATION`) | Durasi | Penggunaan |
| :--- | :--- | :--- |
| `checkboxBounce` | `100ms` | Umpan balik centang `V8Checkbox` & kontrol biner |
| `press` | `120ms` | Tekan tombol, chip, dan item daftar |
| `popover` | `150ms` | `V8Popover`, `Tooltip`, `V8DropdownActionMenu` |
| `control` | `180ms` | Transisi `V8Switch`, `SegmentedTabs`, fokus input |
| `sheetSlide` | `200ms` | Masuk/keluar `V8BottomSheet`, `MobileMoreMenuSheet` |
| `stepperFade` | `240ms` | Transisi langkah `V8Stepper` & `V8Accordion` |
| `panel` / `sheet` | `260ms` | `V8Dialog`, `V8ConfirmDialog`, `V8SideSheet`, `V8ToastViewport` |

### Kurva Easing (`V8_EASE`)
- **Standard**: `cubic-bezier(0.2, 0, 0, 1)` untuk sebagian besar transisi kontrol dan panel.
- **Decelerate**: `cubic-bezier(0, 0, 0.2, 1)` untuk elemen yang masuk dari tepi layar (bottom sheet, side sheet, toast).
- **Spring**: Kurva `linear()` dengan fallback `cubic-bezier(0.34, 1.56, 0.64, 1)` khusus mikro-interaksi ringan (`V8Checkbox` / indikator tab).
- **View Transitions**: Perpindahan tab utama memakai `document.startViewTransition` cross-fade ringan dengan fallback instan saat tidak didukung atau saat `prefers-reduced-motion: reduce`.
