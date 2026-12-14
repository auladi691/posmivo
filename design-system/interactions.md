# Sistem Interaksi & Motion — HalmitPOS

Token durasi dan kurva gerak dikelola terpusat di [apps/web/lib/design-system/motion.ts](../apps/web/lib/design-system/motion.ts) dan [apps/web/app/tokens.css](../apps/web/app/tokens.css), dibungkus oleh `<MotionConfig reducedMotion="user">` di [apps/web/components/design-system/providers.tsx](../apps/web/components/design-system/providers.tsx).

## 1. Prinsip Gerak

- **Cepat dan fungsional**: Animasi mendukung umpan balik sentuh dan orientasi lapisan (sheet, popover, toast, item keranjang), tanpa menunda input berulang di meja kasir.
- **Navigasi langsung**: Halaman, tab, dan isinya tampil tanpa animasi masuk, termasuk saat kembali. Gerak sidebar hanya mengikuti tombol buka/tutup; dialog, sheet, dan kontrol tetap memberi umpan balik.
- **Compositor-only**: Animasikan hanya `transform` dan `opacity` untuk mencegah layout shift dan jank di tablet Android.
- **Scroll interaksi normal**: Dock navigasi ponsel tidak mengubah tinggi secara agresif saat scroll agar bebas patah-patah.

## 2. Token Durasi & Kurva

| Token | Durasi | Penggunaan |
| :--- | :--- | :--- |
| `--motion-fast` | `120ms` | Feedback tekan tombol, chip, checkbox |
| `--motion-control` | `180ms` | Switch, segmented tab indicator, hover, popover |
| `--motion-panel` | `260ms`–`300ms` | Dialog, bottom sheet, side sheet, sidebar collapse |
| Kurva standar | `cubic-bezier(0.2, 0, 0, 1)` | Transisi UI umum |
| Kurva settle | `cubic-bezier(0.32, 0.72, 0, 1)` | Sheet dan drawer |

## 3. Umpan Balik Interaksi

- Semua kontrol aktif menampilkan `cursor: pointer`; kontrol nonaktif menampilkan `cursor: not-allowed` (diatur terpusat di `@layer base` `globals.css`).
- Hover-only interaction dilarang: setiap aksi yang tampil saat hover pada desktop wajib tetap terlihat atau dapat dijangkau lewat ketukan pada perangkat sentuh.
- Ketika `prefers-reduced-motion: reduce` aktif, seluruh token durasi CSS otomatis turun ke `0ms` dan animasi `motion/react` serta View Transitions dinonaktifkan.
