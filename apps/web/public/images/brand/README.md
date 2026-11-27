# Posmivo: paket aset Titik Transaksi (Velodrome Precision P)

Versi aktif: monogram **P kurva kontinyu terbuka** dengan **titik inti Velodrome Lime** di pusat lengkungan. Wordmark `posmivo` memakai Geist 600 dan disimpan sebagai outline, jadi SVG tidak bergantung pada font perangkat.

| Kebutuhan | Aset |
| --- | --- |
| Logo utama horizontal | [SVG](posmivo-wordmark.svg) · [PNG 1200px](posmivo-wordmark-1200.png) |
| Logo vertikal | [SVG](posmivo-wordmark-stacked.svg) · [PNG 1200px](posmivo-wordmark-stacked-1200.png) |
| Latar gelap | [Putih + Lime](posmivo-wordmark-inverse.svg) · [Lime + Putih](posmivo-wordmark-lime.svg) |
| Cetak satu warna | [Hitam murni](posmivo-wordmark-mono.svg) |
| Simbol saja | [Hitam + Lime](posmivo-symbol.svg) · [Putih + Lime](posmivo-symbol-inverse.svg) · [Lime](posmivo-symbol-lime.svg) · [Lavender](posmivo-symbol-violet.svg) |
| App icon | [Gelap](posmivo-app-icon-dark-512.png) · [Terang](posmivo-app-icon-light-512.png) · [Lime](posmivo-app-icon-lime-512.png) · [Bulat](posmivo-app-icon-round-512.png) |
| Android adaptive | [Foreground transparan 432px](posmivo-app-icon-foreground-432.png), latar `#111111` |
| Web & homescreen | [Favicon 16px](posmivo-favicon-16.png), [32px](posmivo-favicon-32.png) · [Apple 180px](posmivo-apple-touch-180.png) · [PWA 192px](posmivo-pwa-192.png), [512px](posmivo-pwa-512.png), [maskable 512px](posmivo-pwa-maskable-512.png) |

Gunakan pita hitam `#111111` + titik lime `#9DBF3A` pada latar terang, dan pita putih `#FFFFFF` + titik lime `#C5D94A` pada latar gelap. Gunakan `posmivo-wordmark-mono.svg` untuk cetak struk satu warna.

## Splash

- **Mobile, tablet, dan desktop web:** [`splash.tsx`](../../../app/splash.tsx) dan [`splash.module.css`](../../../app/splash.module.css). Emblem squircle obsidian muncul dengan pegas fisika, memancarkan riak lime, menggambar pita P kontinyu, lalu membuka wordmark `posmivo` dan bilah sinyal lime (tumpuk vertikal di ponsel, sejajar horizontal di tablet/desktop). Refresh hanya menampilkan garis tipis di atas. `prefers-reduced-motion` menonaktifkan gerak dan langsung menampilkan state akhir.
- **Android:** layar awal OS menampilkan emblem squircle obsidian di atas `#ECECEE`, lalu `LaunchSplash` React Native melanjutkan motion emblem, wordmark, dan bilah sinyal lime selama WebView dimuat. Aset launcher dan splash berada di `apps/pos/android/app/src/main/res/`.
- **Kompatibilitas:** URL `/images/posmivo-logo.png` dan `/images/posmivo-symbol-ink.svg` tetap dipertahankan dan sudah diperbarui ke logo baru. Logo kedai unggahan pengguna tetap berlaku.
