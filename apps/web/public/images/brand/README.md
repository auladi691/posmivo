# Posmivo: paket aset Titik Transaksi

Versi aktif: **opsi 1**, siluet P dengan potongan diagonal. Wordmark `posmivo` memakai Geist 600 dan disimpan sebagai outline, jadi SVG tidak bergantung pada font perangkat.

| Kebutuhan | Aset |
| --- | --- |
| Logo utama horizontal | [SVG](posmivo-wordmark.svg) · [PNG 1200px](posmivo-wordmark-1200.png) |
| Logo vertikal | [SVG](posmivo-wordmark-stacked.svg) · [PNG 1200px](posmivo-wordmark-stacked-1200.png) |
| Latar gelap | [Putih](posmivo-wordmark-inverse.svg) · [Lime dan putih](posmivo-wordmark-lime.svg) |
| Cetak satu warna | [Hitam murni](posmivo-wordmark-mono.svg) |
| Simbol saja | [Hitam](posmivo-symbol.svg) · [Putih](posmivo-symbol-inverse.svg) · [Lime](posmivo-symbol-lime.svg) · [Lavender](posmivo-symbol-violet.svg) |
| App icon | [Gelap](posmivo-app-icon-dark-512.png) · [Terang](posmivo-app-icon-light-512.png) · [Lime](posmivo-app-icon-lime-512.png) · [Bulat](posmivo-app-icon-round-512.png) |
| Android adaptive | [Foreground transparan 432px](posmivo-app-icon-foreground-432.png), latar `#111111` |
| Web & homescreen | [Favicon 16px](posmivo-favicon-16.png), [32px](posmivo-favicon-32.png) · [Apple 180px](posmivo-apple-touch-180.png) · [PWA 192px](posmivo-pwa-192.png), [512px](posmivo-pwa-512.png), [maskable 512px](posmivo-pwa-maskable-512.png) |

Gunakan hitam `#111111` pada latar terang dan putih `#FFFFFF` pada latar gelap. Lime `#C5D94A` untuk aksen pada latar gelap, lavender `#7A5CD6` untuk varian visual. Pakai simbol saja untuk ruang sempit; pertahankan proporsi dan potongan diagonal.

## Splash

- **Mobile, tablet, dan desktop web:** [`splash.tsx`](../../../app/splash.tsx) dan [`splash.module.css`](../../../app/splash.module.css). Logo menyesuaikan lebar layar, muncul lewat sapuan pendek, lalu fade. Refresh menampilkan garis tipis. `prefers-reduced-motion` menghentikan sapuan.
- **Android:** layar awal OS memakai simbol, lalu layar tunggu React Native menampilkan wordmark yang sama, fade, dan indikator selama WebView dimuat. Preferensi pengurangan gerak menonaktifkan animasi non-esensial. Aset sumber launcher dan splash berada di `apps/pos/android/app/src/main/res/`. Gunakan build APK baru untuk memasang ikon di perangkat.
- **Kompatibilitas:** URL lama `/images/posmivo-logo.png` tetap tersedia untuk fallback dan konfigurasi yang sudah tersimpan. Logo kedai unggahan pengguna tetap berlaku.
