# Rencana percepatan akses halaman - 2 November 2026

Status: backlog, ditunda atas permintaan pengguna. Analisis hanya baca; belum menerapkan optimasi pada kode, konfigurasi, atau database.

## Temuan terukur

- Pada pemeriksaan, load CPU VPS rendah; RAM sekitar 1,1 dari 7,6 GB. Tidak ada bukti perlu upgrade VPS sebagai langkah pertama.
- Sampel API sukses 30 menit terakhir saat audit: median Menu/katalog 9,99 ms (21 permintaan), Ringkasan 6,95 ms (31), Persediaan 4,79 ms (12), Laporan 4,70 ms (4), Pesanan 2,80 ms (13), Pengaturan 3,43 ms (3), auth/me 4,01 ms (9).
- Lima permintaan publik per endpoint: median respons dasar root sekitar 49 ms, health 73 ms, manifest offline 49 ms. Ini bukan waktu total render halaman pada tablet.
- Data saat pengukuran masih sedikit, termasuk belum ada pesanan; bukan uji beban operasional ramai.
- Cache memori/session dan pemanasan halaman sudah tersedia. Katalog kasir masih menerima resep lengkap; Pengaturan mengambil katalog penuh untuk pilihan kategori. Sebagian kode halaman berbagi modul besar; berkas JS produksi terbesar sekitar 404 KB sebelum kompresi.
- Logo organisasi berupa data gambar tertanam sekitar 29,5 KB. Aset statis sudah memakai cache dan gzip; bukan memulai dari kondisi tanpa cache.

## Urutan pekerjaan saat dilanjutkan

1. Ringankan respons per halaman: proyeksi field katalog kasir, ambil detail resep saat dibutuhkan, endpoint kategori ringkas untuk Pengaturan. Pertahankan data yang diperlukan checkout, varian, opsi, stok, dan offline.
2. Cache terarah per user/outlet/resource; invalidasi bagian terkait sesudah perubahan. Pastikan penggantian akun/outlet, reset operasional, arsip menu, perubahan resep dan hak akses segera tercermin.
3. Pisahkan modul halaman yang besar; preload mengikuti alur kasir dan kondisi jaringan. Ukur pembukaan pertama dan kunjungan ulang pada tablet.
4. Pindahkan logo data URL menjadi aset yang dapat dicache. Pertahankan kompatibilitas logo struk/snapshot, PDF, dan APK offline.
5. Paralelkan query Ringkasan yang independen; audit indeks tanggal yang sesuai query (created_at/client_created_at), paginasi dan batas rentang laporan untuk pertumbuhan transaksi. Optimasi berdasarkan EXPLAIN dan pengukuran, bukan menambah indeks secara acak.

## Kriteria selesai

- Catat waktu dari klik sampai data terlihat, ukuran transfer, jumlah permintaan, dan kemampuan cache pada tablet untuk Kasir, Pesanan, Persediaan, Menu/resep, Ringkasan, Laporan dan Pengaturan.
- Bandingkan sebelum/sesudah dalam kondisi cache kosong dan cache hangat, jaringan yang sama, serta riwayat transaksi representatif.
- Validasi harga, resep, stok, pembayaran, peran, cetak dan offline tidak berubah salah. Hindari cache data pribadi lintas akun/outlet.
- Rilis hanya setelah regresi dan build lulus. Tidak reset atau mengimpor data operasional untuk melakukan optimasi.
