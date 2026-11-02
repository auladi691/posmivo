# Pemasangan foto dari buku menu — 2 November 2026

Status: terpasang di produksi https://pos.43.173.41.177.sslip.io/.

## Hasil

- Katalog tetap 114 menu aktif; 87 menu mendapat foto dari buku.
- 85 berkas WebP unik, total 1.159.744 byte (~1,16 MB). Dua pasang varian memakai foto kelompok yang sama dalam buku: Mie Goreng/Godog dan Kwetiau Goreng Ayam/Seafood.
- 27 menu tetap memakai gambar bawaan: 26 menu tidak memiliki padanan pada buku dan Dirty Latte tidak memiliki foto di buku. Daftar lengkap ada pada manifest.
- Empat padanan nama disetujui pengguna: Butter Scothc → Butterscotch Sea Salt; Cotton Cloud Apple → Apple Cloud; Pisang Bakar Keju → Pisang Bakar Keju Coklat; Frenc Toast Brule → French Toast.
- Tidak mengubah nama, harga, kategori, SKU, resep, persediaan, Hot/Ice, pajak, atau transaksi.

## Sumber dan pengolahan

Sumber: MENU BARU HALMIT SIGNATURE.pdf (15 halaman).
SHA-256: b4cf49973851a120af381d7f1c4a5386989586c1dc5f16b52a8436551266235b.

Foto asli diekstrak bersama transparansinya. Margin transparan dipangkas, lalu diberi bidang putih persegi dengan ruang di sekitar produk agar tidak terpotong. Tidak memperbesar resolusi sumber; maksimal 960 piksel; WebP quality 88. Tidak membuat foto sintetis atau menempelkan teks/harga buku.

Manifest: [menu-photo-import-2026-11-02.json](menu-photo-import-2026-11-02.json). Berisi ID menu, nama padanan buku, halaman, objek gambar PDF, dimensi, ukuran berkas, dan SHA-256.

## Validasi dan pemulihan

- Backup penuh database dan snapshot produk dibuat sebelum pemasangan, di penyimpanan privat server dan Mac, di luar Git.
- Transaksi memeriksa tenant, ID dan nama produk, serta mengunci baris sebelum memperbarui image_url/updated_at saja. Dua audit event mencatat pemasangan 83 foto dan tambahan 4 foto yang disetujui.
- Perbandingan sebelum/sesudah lulus: 114 ID produk sama; semua kolom selain image_url/updated_at tetap; 27 menu yang dilewati tidak berubah.
- Seluruh 85 URL publik lulus HTTP 200, Content-Type image/webp, dan pemeriksaan SHA-256.
- Katalog live diperiksa setelah refresh; foto kopi tampil.
- Untuk pemulihan, gunakan snapshot privat dan batasi perubahan pada image_url produk terkait. Jangan restore seluruh database operasional hanya untuk membatalkan foto.

## Aplikasi Android

Tidak perlu memasang ulang APK. Buka aplikasi saat online dan lakukan refresh/sinkronisasi agar katalog dan cache foto diperbarui. Tidak ada perubahan kode native.

## Rilis

Aset disalin ke direktori gambar publik yang telah dilayani Nginx. Tidak memerlukan restart aplikasi atau migrasi skema. Manifest ini dokumentasi pemasangan, bukan seed yang dijalankan ulang otomatis.
