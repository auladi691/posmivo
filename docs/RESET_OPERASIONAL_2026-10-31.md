# Reset awal operasional

Tanggal: 31 Oktober 2026, Asia/Jakarta.

Status: **reset produksi selesai pada 31 Oktober 2026 pukul 01.42 WIB**, setelah perintah eksplisit pengguna untuk mulai. Aplikasi live kembali aktif. Dokumen ini menggantikan rencana lama yang mempertahankan katalog dan seluruh pengguna. Database lokal pengembangan tidak direset. Jangan menjalankan reset lagi saat mengisi data operasional.

## Akun yang dipertahankan

Hasil pemeriksaan baca saja pada database live dan pilihan pengguna:

- Aldi Owner — Owner.
- Aldi Manager — Manager.
- Aldi Cashier — Kasir.

Pertahankan kredensial serta hak akses ketiga akun tersebut. Hapus akun lain dalam cakupan kedai, termasuk Aldi 2 dan Waiters, beserta keanggotaan, akses PIN, dan sesi terkait. Jangan menghapus definisi role/permission yang diperlukan aplikasi. Jangan mencatat password, PIN atau token dalam dokumentasi.

## Data yang dikosongkan

1. Pesanan, tagihan aktif, item/catatan pesanan, pembayaran termasuk split/campuran, pembatalan dan refund percobaan.
2. Shift dan seluruh pergerakan kas percobaan.
3. Mutasi serta batch stok, tanggal penerimaan stok, dan saldo persediaan percobaan.
4. Menu, foto menu aktif, harga menu, kategori, pilihan tambahan, resep dan komponen resep.
5. Daftar bahan, termasuk SKU, satuan, harga pokok, batas stok dan penetapan area Bar/Dapur. Pilihan area Bar/Dapur pada aplikasi tetap tersedia; yang dihapus adalah data bahannya.
6. Pajak menjadi nol/nonaktif; seluruh preset dan aturan diskon dikosongkan.
7. QRIS: gambar/payload, nama tujuan, akun dan pengaturan terkait. EDC: akun/tujuan tersimpan dan konfigurasi terkait. Pembayaran QRIS/EDC harus tidak dapat dipakai sebelum dikonfigurasi ulang; pembayaran tunai tetap tersedia.
8. Antrean dan riwayat cetak percobaan serta notifikasi percobaan. Arsipkan catatan audit lama dalam backup, lalu sisakan catatan pelaksanaan reset yang diperlukan.
9. Pemetaan kategori ke tiket Bar/Dapur dibersihkan karena kategori lama dihapus. Profil koneksi printer dan ukuran kertas dipertahankan. Cetak otomatis Bar/Dapur dinonaktifkan sementara karena belum ada kategori yang dapat dipetakan; aktifkan kembali setelah kategori baru dipilih. Cetak otomatis pelanggan tetap aktif.
10. Draft dan antrean offline percobaan pada setiap tablet harus dibersihkan/dibatalkan dengan aman agar tidak mengirim ulang data lama. Reset server saja tidak membersihkan penyimpanan tablet.
11. Tinjau catatan idempotensi terkait data yang dihapus agar retry lama tidak mengembalikan hasil transaksi yang sudah tidak ada.

## Data dan sistem yang tetap tersedia

- Tiga akun di atas beserta kredensial dan hak aksesnya.
- Identitas organisasi/outlet, logo kedai dan daftar meja.
- Koneksi printer, perangkat yang tetap dipakai, ukuran kertas dan pengaturan cetak otomatis; pemetaan kategori perlu diisi ulang.
- Aplikasi, database schema/migrasi, definisi role/permission, konfigurasi server dan backup.
- Biaya layanan tidak disebut untuk dihapus dalam permintaan terbaru; jangan mengubahnya tanpa keputusan pengguna.

Foto/aset yang akan dibersihkan harus dicadangkan terlebih dahulu. Bersihkan referensi dan aset milik proyek yang tidak lagi dipakai; jangan menghapus logo kedai atau aset milik layanan pihak lain. Backup bukan tempat menyimpan kredensial di repository.

## Urutan pelaksanaan

1. Hentikan sementara transaksi dan agen cetak pada perangkat terkait. Verifikasi akun yang dipertahankan berdasarkan ID, bukan nama saja.
2. Ambil backup konsisten database, aset dan konfigurasi privat; uji pemulihan pada database terisolasi. Catat versi aplikasi dan jumlah data sebelum reset.
3. Susun dan periksa daftar tabel serta perubahan settings berdasarkan schema yang benar-benar terpasang. Gunakan transaksi database dan daftar eksplisit; jangan mengandalkan TRUNCATE CASCADE tanpa pemeriksaan.
4. Jalankan pembersihan sesuai cakupan di atas. Pertahankan pengamanan akses dan buat catatan reset baru.
5. Bersihkan draft/antrean percobaan di tablet; muat ulang data aplikasi. Pastikan tiket lama tidak terkirim saat agen cetak diaktifkan kembali.
6. Periksa login tiga akun, katalog/persediaan kosong, laporan nol, tidak ada shift/tagihan/antrean lama, dan konfigurasi printer masih benar.
7. Isi ulang kategori, menu/foto/harga, bahan/resep, pemetaan Bar/Dapur, pajak/diskon serta QRIS/EDC yang akan digunakan. Masukkan stok fisik/tanggal penerimaan dan buka shift dengan kas awal yang benar.

## Estimasi sebelum pelaksanaan

Alokasikan 45–90 menit untuk persiapan, backup/pemeriksaan pemulihan, pembersihan yang diperluas, pembersihan tablet dan verifikasi. Ini perkiraan, bukan hasil pengukuran pelaksanaan. Perkiraan tidak termasuk kendala pemulihan, banyaknya tablet, menghitung stok fisik, atau memasukkan ulang katalog/resep/pembayaran. Setelah reset aplikasi masih kosong dan belum siap berjualan sampai data operasional minimum diisi kembali. Tidak menjanjikan siap operasional dalam 30–60 menit apabila seluruh master data ikut dihapus.

## Hasil pelaksanaan

- Kode aplikasi `9153ebc` sudah di-push ke `main` dan dirilis ke VPS. API/web dibangun ulang; tidak mengubah APK native maupun schema/migrasi database.
- Backup final diambil ketika API/web dihentikan sementara dan Nginx menampilkan pemeliharaan. Pemulihan penuh ke database terisolasi lulus dengan jumlah seluruh tabel identik. Reset terlebih dahulu diuji pada salinan tersebut; guard menolak eksekusi ulang.
- Backup privat server: `/home/ubuntu/backups/go-live-reset-20261031T013221/`. Salinan Mac: `/Users/definiteuxd/Library/Application Support/Posmivo/backups/go-live-reset-20261031T013221/`. Hash dump/aset/source sudah cocok. Folder tersebut berisi data sensitif, bukan untuk Git atau dibagikan ke client.
- Script memakai transaksi database, pemeriksaan tenant/akun berdasarkan ID, urutan penghapusan eksplisit dan pemeriksaan data yang dilindungi. Dua trigger append-only dinonaktifkan hanya di dalam transaksi reset, lalu kembali aktif sebelum commit. Seluruh foreign key tetap aktif.
- Kata sandi/PIN ketiga akun, keanggotaan/hak akses, identitas outlet, 50 meja, 23 perangkat, 4 terminal PIN dan 8 registrasi agen cetak tetap utuh. Lingkungan server dan tiga aset branding diperiksa tidak berubah. Semua sesi login lama diakhiri.
- Foto menu dan QRIS lama di lokasi aset aktif dipindahkan ke backup privat. Logo dan foto login tetap tersedia.
- Pajak nol, diskon kosong, akun/gambar QRIS dan EDC kosong; QRIS dinonaktifkan, tunai tetap aktif. Biaya layanan tetap nol seperti sebelum reset.
- Tersisa satu audit baru `operations.reset`. Riwayat lama tersedia dalam backup.
- Web membersihkan draft, pembayaran tertunda, antrean pesanan offline dan cache data lama satu kali setelah login ke konteks reset. Profil printer dan ID perangkat tidak dibersihkan. Draft baru sesudah penanda reset diterapkan tidak dihapus saat login berikutnya.
- 150 tes web dan 88 tes API termasuk pengujian PostgreSQL terisolasi lulus. Build API/web lokal dan VPS lulus; 130/130 berkas sumber runtime cocok. Halaman live, `/api/health` dan `/api/ready` merespons HTTPS 200 setelah layanan dibuka kembali.
- Halaman login live menampilkan identitas Posmivo dan PIN enam digit. Login ulang akun pengguna serta hasil kertas perangkat fisik tidak diklaim telah diuji pada sesi reset ini.

| Data | Sebelum | Sesudah reset |
|---|---:|---:|
| Pengguna | 9 | 3 |
| PIN tersimpan | 7 | 3 |
| Pesanan | 34 | 0 |
| Pembayaran | 40 | 0 |
| Item pesanan | 72 | 0 |
| Kategori | 6 | 0 |
| Menu | 50 | 0 |
| Resep / komponen resep | 50 / 314 | 0 / 0 |
| Bahan | 62 | 0 |
| Mutasi stok | 305 | 0 |
| Shift | 6 | 0 |
| Antrean/riwayat cetak | 44 | 0 |
| Notifikasi | 176 | 0 |
| Audit | 211 | 1 catatan reset |

Berikutnya pengguna mengisi kategori/menu, bahan/resep dan stok awal/tanggal penerimaan, mengatur kembali pembayaran dan pemetaan/cetak otomatis Bar–Dapur, lalu membuka shift dengan kas awal. Cukup tutup/buka APK dan login ulang agar web terbaru dimuat; tidak perlu instal ulang APK untuk reset ini.
