# HalmitPOS: paket aset brand

Simbol **H** berasal dari logo Halmit. Wordmark HalmitPOS memakai Geist 600 dan disimpan sebagai outline agar SVG tidak bergantung pada font perangkat.

| Kebutuhan | Aset |
| --- | --- |
| Logo utama horizontal | [SVG](posmivo-wordmark.svg) · [PNG 1200px](posmivo-wordmark-1200.png) |
| Logo vertikal | [SVG](posmivo-wordmark-stacked.svg) · [PNG 1200px](posmivo-wordmark-stacked-1200.png) |
| Latar gelap | [Putih](posmivo-wordmark-inverse.svg) · [Lime + Putih](posmivo-wordmark-lime.svg) |
| Cetak satu warna | [Hitam murni](posmivo-wordmark-mono.svg) |
| Logo aktif | [Tema Terang](posmivo-symbol.svg) · [Tema Gelap](posmivo-symbol-inverse.svg) |
| App icon | [Gelap](posmivo-app-icon-dark-512.png) · [Terang](posmivo-app-icon-light-512.png) · [Lime](posmivo-app-icon-lime-512.png) · [Bulat](posmivo-app-icon-round-512.png) |
| Android adaptive | Simbol H hitam pada latar putih. Aset Android aktif berada di `apps/pos/assets/`. |
| Web & homescreen | [Favicon 16px](posmivo-favicon-16.png), [32px](posmivo-favicon-32.png) · [Apple 180px](posmivo-apple-touch-180.png) · [PWA 192px](posmivo-pwa-192.png), [512px](posmivo-pwa-512.png), [maskable 512px](posmivo-pwa-maskable-512.png) |

Posmivo memakai simbol dari folder `logo/` dan nama dalam teks. Sidebar memakai pelat hitam di tema Terang dan pelat putih di tema Gelap. Berkas `posmivo-wordmark*` adalah arsip desain lama.

## Splash

- **Web:** [`splash.tsx`](../../../app/splash.tsx) dan [`splash.module.css`](../../../app/splash.module.css) menampilkan logo bulat sesuai tema, wordmark HalmitPOS, dan bilah lime. Refresh hanya menampilkan garis tipis. `prefers-reduced-motion` menonaktifkan gerak.
- **Android:** layar awal OS menampilkan simbol H hitam di tengah latar `#ECECEE`. Saat WebView dimuat, `LaunchSplash` React Native menampilkan simbol H, nama HalmitPOS, dan bilah lime dalam susunan vertikal. Aset launcher dan splash native berada di `apps/pos/android/app/src/main/res/`.
- **Kompatibilitas:** path `posmivo-*` tetap digunakan. Logo outlet bawaan di `/images/posmivo-logo.png` dan logo kedai unggahan tetap berlaku.
