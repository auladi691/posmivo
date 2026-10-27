# Optimasi performa web dan APK

Tanggal verifikasi: 27 Oktober 2026 (Asia/Jakarta).

## Temuan utama

- Web dan API dari dalam mesin InstaBox merespons sekitar 1–4 ms.
- URL publik InstaBox menambahkan sekitar 1–4,8 detik pada sebagian request dan pernah membutuhkan lebih dari 20 detik untuk satu bundle JavaScript.
- Lapisan publik mengganti header cache aset menjadi `Cache-Control: no-store`, termasuk bundle Next.js yang pada origin sudah `public, max-age=31536000, immutable`.
- Mesin `halmit-pos` masih menggunakan paket InstaBox free. Mesin memiliki auto-suspend 30 menit dan batas runtime 480 menit; jeda ketika mesin bangun tetap merupakan batas infrastruktur, bukan beban aplikasi.

## Perbaikan aplikasi

1. Service worker menyimpan hanya `/_next/static/*` dan `/images/*` pada perangkat. Endpoint `/api/*`, HTML transaksi, dan respons autentikasi tidak pernah dimasukkan cache.
2. Bundle ber-hash memakai strategi cache-first. Gambar lokal memakai stale-while-revalidate agar perubahan aset tetap dapat diperbarui.
3. Header origin untuk gambar menjadi cache publik tujuh hari dengan satu hari stale-while-revalidate. Service worker sendiri selalu `no-store` agar pembaruan aturan cache ditemukan.
4. Foto login dikompresi dari 370.008 menjadi 70.958 byte. Logo dikompresi dari 203.811 menjadi 84.720 byte tanpa mengubah rasio tampilannya.
5. Modul halaman yang dapat diakses pengguna dipanaskan bertahap setelah login. Preload sentuhan dimulai pada `pointerdown`, bukan bergantung pada hover desktop.
6. Data halaman terakhir disimpan terbatas di `sessionStorage` per pengguna, outlet, dan endpoint. Batas satu entri 750 KB, maksimum umur 30 menit, dan seluruh cache dibersihkan saat keluar atau konteks akun berubah.
7. Pemeriksaan sesi berkala dikurangi dari setiap 15 detik menjadi paling sering setiap lima menit, dengan pemeriksaan saat tab kembali aktif setelah minimal satu menit.
8. Duplikasi request `/auth/me` setelah login PIN dihapus.
9. WebView Android memakai cache perangkat dengan mode `LOAD_DEFAULT`. Service worker web memberi manfaat pada APK lama setelah web production diperbarui; properti native eksplisit berlaku pada build APK berikutnya.

## Verifikasi

- Typecheck web dan Android lulus.
- 77 tes web dan 19 tes Android lulus.
- Build production Next.js lulus; halaman utama tetap static prerendered.
- Header origin terverifikasi: bundle Next.js immutable satu tahun, gambar lokal cache tujuh hari, dan `sw.js` tidak di-cache.
- Waktu origin lokal: halaman sekitar 30 ms pada request pertama; service worker dan gambar sekitar 1–3 ms.
- Tidak ada perubahan database, transaksi, izin, pembayaran, atau alur printer.

## Batas tersisa

Cold load pertama tetap mengikuti kualitas tunnel publik InstaBox. Cache perangkat mempercepat pembukaan kedua dan perpindahan halaman, tetapi tidak dapat menghapus waktu bangun mesin free atau latensi TLS/tunnel. Perbaikan infrastruktur berikutnya adalah paket tanpa auto-suspend serta custom domain/reverse proxy yang mempertahankan header cache origin.
