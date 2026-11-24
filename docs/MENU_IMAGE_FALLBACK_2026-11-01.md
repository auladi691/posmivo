# Gambar menu pengganti — 1 November 2026

Status: perubahan foto default kode `a496c6c` sudah di GitHub main dan live. Paket runtime hanya enam berkas frontend; tidak ada API, migrasi, seed, skrip impor, database atau perubahan foto/menu tersimpan.

- Menu tanpa foto memakai logo resmi Posmivo yang sudah tersedia di `/images/posmivo-logo.png`. Aset yang sama dapat digunakan ulang dari cache browser; tidak membuat foto makanan/minuman yang berpotensi berbeda dari menu sebenarnya.
- Komponen `ProductImage` digunakan pada kartu kasir, keranjang, thumbnail Menu & resep, dan Menu terlaris di Ringkasan.
- URL kosong, null atau hanya spasi menampilkan gambar pengganti. Jika foto gagal dimuat, komponen beralih ke gambar pengganti tanpa menyembunyikan area gambar atau melakukan retry berulang.
- Resolusi alamat foto menu yang sudah ada tetap mengikuti perilaku sebelumnya. Perubahan hanya menambah fallback untuk foto kosong atau gagal dimuat; nilai alamat foto tersimpan tidak ditulis ulang.
- Logo ditampilkan utuh dengan `object-fit: contain`; foto menu tetap memakai tampilan crop yang sudah ada. Ukuran slot gambar dipertahankan agar kartu dan keranjang konsisten.
- Tidak mengubah nilai foto, menu, harga, resep, stok, transaksi atau database. Form unggah foto tetap kosong bila pengguna belum mengunggah foto; default hanya diterapkan pada tampilan.

## Verifikasi

- 152 tes web, pemeriksaan TypeScript web, build produksi web, dan diff check lulus.
- Browser tablet 1063 × 724: empat gambar pengganti yang terlihat di kasir berhasil dimuat, tidak ada overflow dokumen, thumbnail Menu & resep memakai fallback yang sama.
- Keranjang pengguna yang sudah berisi dua item dipertahankan; pemeriksaan tidak membuat pesanan atau mengubah data.
- Bukti lokal: `docs/screenshots/menu-default-2026-11-01/kasir.png`.
- Rilis frontend disetujui pengguna pada 1 November 2026. API, database dan APK native tidak termasuk paket. Setelah rilis web, cukup muat ulang halaman atau tutup/buka APK tanpa instal ulang.

## Hasil rilis live

- Enam sumber frontend diperiksa terhadap baseline live sebelum dikirim, lalu hash sesudah rilis cocok 6/6. Skrip impor/data yang sedang dikerjakan sesi lain tidak dimasukkan ke paket.
- Web dibangun di VPS pada `.next-release-a496c6c`; hanya proses PM2 `posmivo-web` dimuat ulang. PID API dan hash seluruh berkas build API tidak berubah.
- Tidak menjalankan migrasi, seed, impor atau query penulisan database. Fingerprint data 31/31 tabel identik sebelum dan sesudah aktivasi web.
- Sumber frontend lama dicadangkan privat pada server; build dan aset lama tetap tersedia untuk rollback kode.
- Pemeriksaan awal HTTPS menangkap 403 pada aset baru akibat izin baca. Izin direktori aset publik dinormalisasi menjadi 755 dan berkas 644; seluruh 28 aset JS/CSS/font/logo kemudian merespons sukses dengan SHA-256 sesuai build. Untuk rilis berikutnya, gunakan izin publik yang eksplisit ketika menyalin static, misalnya `rsync -a --chmod=D755,F644 --ignore-existing`.
- Halaman utama, `/api/health`, `/api/ready` merespons 200 dan layar PIN terlihat normal di browser aplikasi. Tidak membuat transaksi atau menyimpan data uji di live.
