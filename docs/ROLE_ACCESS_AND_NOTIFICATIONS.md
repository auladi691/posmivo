# Akses Peran dan Notifikasi

Dokumen ini menjadi acuan akses UI, pemeriksaan izin API, dan notifikasi operasional. Menyembunyikan tombol saja tidak dianggap sebagai pembatasan akses; setiap tindakan tetap diperiksa oleh API.

## Matriks akses

| Area / tindakan                                | Pemilik | Manajer              | Kasir                | Staf                | Pelayan       |
| ---------------------------------------------- | ------- | -------------------- | -------------------- | ------------------- | ------------- |
| Ringkasan dan laporan                          | Ya      | Ya                   | Tidak                | Tidak               | Tidak         |
| Buat / tambah pesanan meja                     | Ya      | Ya                   | Ya                   | Tidak               | Ya            |
| Terima pembayaran                              | Ya      | Ya                   | Ya                   | Tidak               | Tidak         |
| Konfirmasi pesanan mandiri (QR) di meja       | Ya      | Ya                   | Ya                   | Tidak               | Ya, masuk tagihan meja (bayar di kasir) |
| Berikan diskon                                 | Ya      | Ya                   | Ya                   | Tidak               | Tidak         |
| Siapkan pesanan (`queued → preparing → ready`) | Ya      | Ya                   | Tidak                | Ya                  | Tidak         |
| Sajikan pesanan (`ready → served`)             | Ya      | Ya                   | Ya                   | Tidak               | Ya            |
| Lihat menu dan daftar pesanan                  | Ya      | Ya                   | Ya                   | Ya                  | Ya            |
| Kelola menu dan resep                          | Ya      | Ya                   | Tidak                | Tidak               | Tidak         |
| Lihat ketersediaan stok                        | Ya      | Ya                   | Ya                   | Ya                  | Ya, baca saja |
| Ubah persediaan                                | Ya      | Ya                   | Tidak                | Ya jika diberi izin | Tidak         |
| Shift dan kas                                  | Ya      | Ya                   | Ya                   | Tidak               | Tidak         |
| Void / refund (wajib alasan, tercatat audit)   | Ya      | Ya                   | Ya                   | Tidak               | Tidak         |
| Tim, peran, pengaturan, audit                  | Ya      | Terbatas sesuai izin | Tidak                | Tidak               | Tidak         |

Pelayan memakai izin `orders.create`, `catalog.read`, dan `inventory.read`. Izin `orders.create` sengaja dipisahkan dari `sales.create`, sehingga Pelayan dapat mengirim pesanan tanpa memperoleh akses pembayaran dan shift. Navigasi Pelayan hanya menampilkan **Pesanan baru** dan **Pesanan**; izin baca katalog dipakai untuk memilih menu, sedangkan data stok tidak menjadi halaman kerja terpisah untuk Pelayan.

## Notifikasi per peran

| Peran   | Notifikasi                                                                                                                                                                                                                                                                          |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pemilik | Pesanan mandiri (QR) baru, pesanan baru/ditambah, pembayaran lunas atau sebagian (termasuk metode dan sisa tagihan), pesanan siap dan selesai disajikan, pembatalan/refund, aktivitas shift dan kas, stok minimum, batch mendekati kedaluwarsa, layanan printer offline, serta struk/tiket yang gagal dicetak. |
| Manajer | Sama dengan Pemilik untuk aktivitas operasional outlet yang sedang dipilih.                                                                                                                                                                                                         |
| Kasir   | Pesanan mandiri (QR) baru, pesanan siap diserahkan/disajikan dan kegagalan cetak struk pelanggan.                                                                                                                                                                                                              |
| Staf    | Pesanan baru/ditambah, stok minimum, batch mendekati kedaluwarsa, dan kegagalan cetak tiket staf.                                                                                                                                                                                   |
| Pelayan | Pesanan mandiri (QR) baru dan pesanan yang sudah berstatus siap untuk disajikan kepada pelanggan.                                                                                                                                                                                                                 |

Aturan umum:

- Notifikasi hanya untuk outlet aktif dan pengguna yang sedang masuk.
- Aktor tidak menerima notifikasi untuk tindakan yang baru dilakukannya sendiri.
- Pesanan yang dibuat Pelayan diberitahukan kepada Pemilik, Manajer, dan Staf produksi. Kasir dan Pelayan lain tidak menerima duplikasi karena belum membutuhkan tindakan pada tahap tersebut.
- Teks pesanan memakai konteks yang dikenali manusia, yaitu nomor meja, nama pelanggan, atau jenis layanan; nomor transaksi internal tidak ditampilkan di pusat notifikasi.
- Peringatan stok, kedaluwarsa, dan perangkat otomatis selesai ketika kondisinya pulih.
- Nada hanya berbunyi untuk notifikasi prioritas tinggi dan harus diaktifkan sendiri pada tablet tersebut.
- Bunyi bukan satu-satunya penanda; badge, titik status, judul, dan pesan tetap tersedia.
- Pusat notifikasi melakukan sinkronisasi setiap 10 detik ketika aplikasi terbuka.
- Toast muncul untuk notifikasi baru. Notifikasi sistem browser dapat diaktifkan per tablet dan muncul ketika tab berada di latar belakang; aplikasi yang sepenuhnya ditutup belum menerima push notification.
