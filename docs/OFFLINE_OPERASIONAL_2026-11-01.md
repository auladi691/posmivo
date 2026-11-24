# Mode operasional offline — 1 November 2026

Status 2 November 2026: implementasi, UAT emulator, deployment server live (`ba4529e`), dan build signed APK produksi v0.3.0 telah selesai diverifikasi. Server produksi aktif dengan `POSMIVO_OFFLINE_OPERATIONS=1`, migrasi database `0023_offline_workspaces`, dan fitur `offline_sales` aktif. File APK release v0.3.0 telah ditandatangani dengan keystore resmi dan siap dipasang ke tablet kasir fisik.

## Ruang lingkup yang disetujui

Satu tablet kasir Android menyimpan katalog, pilihan Hot/Ice, resep, harga, diskon, meja, akun terakhir dan konfigurasi printer. Tablet harus dapat dibuka ulang tanpa server/internet. Mendukung pesanan meja/bawa pulang, catatan, tambah pesanan, diskon sebelum pembayaran pertama, pembayaran tunai penuh/sebagian/per item, kembalian, buka/tutup shift dan kas masuk/keluar. Cetak pelanggan/bar/dapur otomatis maupun manual mengikuti kategori menu.

QRIS/EDC dan pengelolaan master data tetap memerlukan koneksi. Tidak membuat konfirmasi pembayaran nontunai palsu. Printer LAN tetap membutuhkan jaringan lokal. Tidak menyalin PIN/password ke penyimpanan offline atau dokumentasi. Offline melanjutkan akun yang sebelumnya masuk; pergantian akun tetap online.

## Prinsip integritas

- Penyimpanan lokal harus berhasil sebelum UI menyatakan uang diterima.
- Setiap operasi memiliki ID tetap dan urutan; retry tidak membuat transaksi baru.
- Harga/resep dan perhitungan divalidasi kembali menggunakan snapshot yang disimpan server, bukan menerima total dari tablet begitu saja.
- Data offline yang sudah menerima uang tidak boleh dibuang jika sinkronisasi bentrok. Tampilkan perlu tinjau dengan alasan yang jelas.
- Cetak yang hasilnya tidak pasti tidak diulang otomatis. Sinkronisasi tidak mencetak struk yang sama lagi.
- Semua perubahan database bersifat tambahan. Tidak ada reset, seed, restore, atau impor data lokal ke produksi.
- Perubahan dari chat lain (impor resep/persediaan) dipertahankan.

## Tahap dan pemeriksaan rilis

- [x] Mesin transaksi murni bersama: harga, pajak, diskon, Hot/Ice, split tunai, shift.
- [x] Snapshot server dan replay atomik dengan idempotensi, pembatasan tenant/user/device dan deteksi konflik.
- [x] SQLite privat Android: state + jurnal + antrean cetak tersimpan atomik.
- [x] Shell web/aset tersimpan untuk cold start tanpa jaringan; origin HTTPS tetap sama.
- [x] Integrasi API UI yang ada, status sinkronisasi, resume dan fallback yang jelas.
- [x] Cetak lokal tiga tujuan, per pembayaran, manual dan penanganan hasil tidak pasti.
- [x] Pengujian gangguan: sebelum/sesudah commit, restart, kirim ulang, perubahan harga/akses/stok.
- [x] Emulator tablet: transaksi lengkap, keranjang panjang, cold start, sync dan cetak simulasi.
- [x] Build APK ditandatangani (v0.3.0/code 8), versi dinaikkan; rilis server diverifikasi aktif di live.

Uji printer fisik tetap membutuhkan tablet/printer yang sebenarnya. Jangan menyatakan hasil fisik lulus berdasarkan emulator.

## Implementasi dan hasil uji — 2 November 2026

- Mesin transaksi dipakai bersama native/server: Hot/Ice, resep, stok batch/FEFO, pajak, layanan, diskon manual/preset, pembayaran tunai penuh/per item/bagi rata/per nominal, kembalian, shift dan pergerakan kas.
- Snapshot per akun/outlet/perangkat dan jurnal berurutan. Hak akses dan fitur diperiksa ulang ketika replay. Konflik tagihan/shift/stok/reset menahan sinkronisasi untuk ditinjau; pembayaran lokal tidak dihapus atau ditandai gagal menerima uang.
- Pengganti snapshot baru aktif setelah operasi pertamanya diterima. Respons bootstrap yang hilang tidak membatalkan workspace lama. Record idempotensi bootstrap hanya menyimpan referensi snapshot, bukan salinan katalog/foto lagi. Pemeriksaan revisi ringan menghindari pengunduhan ulang snapshot setiap menit ketika data tidak berubah.
- SQLite privat Android menggunakan revisi CAS, WAL/FULL, dokumen terpotong dalam blob 64 KB, batas 32 MB. State, jurnal, hasil dan job cetak disimpan satu transaksi sebelum UI menyatakan uang diterima. Gagal simpan menghentikan transaksi baru dan meminta aplikasi dibuka ulang. Data URL foto/logo dideduplikasi.
- Shell HTML dan aset build disimpan dengan SHA-256 pada origin yang sama. Aset hash lama tetap dapat diminta oleh halaman yang masih terbuka saat cache HTML berganti. Berkas generasi sebelumnya tidak dihapus ketika masih mungkin dipakai WebView; pemantauan kapasitas cache perlu disertakan dalam pemeliharaan.
- Cetak lokal memakai driver ESC/POS dan antrean per perangkat fisik yang sudah ada, default 58 mm. Pelanggan/bar/dapur terpisah, kategori berasal dari menu/pemetaan outlet. Replay tidak membuat job cetak server kedua. Hasil pengiriman tidak pasti tidak otomatis diulang setelah restart. Manual reprint menyimpan job baru dan tetap memerlukan konfirmasi ketika ada hasil tidak pasti.
- Detail pesanan, struk per pembayaran, bahan yang dipakai (sesuai akses), status produksi, dan rekap shift dapat dibaca dari data tablet. QRIS/EDC tetap memerlukan server dan konfirmasi nyata. Pergantian akun/outlet ditahan ketika jurnal belum tersinkron.
- UI menggunakan komponen Posmivo yang ada: satu kontrol status data tablet di header, rincian tunai menunggu sinkronisasi, dan pesan cetak dikelompokkan agar tidak berulang. Browser/APK lama mempertahankan alur sebelumnya; label “Selalu Aktif” yang tidak mencerminkan dukungan penuh sudah diganti.

### Bukti emulator dan database terisolasi

AVD Android API 35, 1920×1200 landscape; paket terpisah `com.coffeeshop.pos.offlineuat`. API UAT 4101, web UAT 3101, database acak `pos_offline_uat_*`. Tidak menyalin data operasional untuk pengujian.

| Skenario | Hasil |
| --- | --- |
| Web/server pengujian tidak dapat dijangkau, force-stop dan buka APK kembali | Kasir, katalog dan akun terakhir dapat dilanjutkan dari cache |
| Bawa pulang, dua kategori, tunai Rp35.000 | Tercatat dibayar secara lokal, struk dapat dibaca tanpa server |
| Tutup/buka APK sebelum sync | Pembayaran tetap tersimpan, tidak berubah menjadi belum dibayar |
| Server dihidupkan kembali | Tepat satu pesanan dan satu pembayaran pertama, tanpa duplikasi |
| Dine-in meja 1, kopi + snack | Otomatis satu tiket bar hanya kopi dan satu tiket dapur hanya snack |
| Bayar per item Rp20.000 lalu lunasi Rp15.000 | Dua bukti pembayaran terpisah; sisa Rp15.000 lalu Rp0 |
| Modal Rp100.000 + penerimaan Rp70.000 + kas masuk Rp10.000, tutup shift | Kas seharusnya/aktual sama Rp180.000 setelah sync |
| Cetak ulang bukti pembayaran pertama saat server mati | Byte dokumen identik dengan bukti asli Rp20.000, bukan total Rp35.000 |
| Ganti cache build ketika halaman masih terbuka, lalu putus server | Pesanan dan detail tetap dapat dibuka; aset lazy versi sebelumnya dipertahankan |
| Status produksi offline | Berjalan mengikuti urutan dan pemeriksaan role; diteruskan ke replay |

Enam dokumen berhasil ditangkap printer TCP simulasi: tes koneksi, tiket bar, tiket dapur, dua bukti pembayaran, satu salinan pembayaran pertama. Ketiga profil menggunakan koneksi TCP ke satu receiver simulasi untuk memeriksa serialisasi dan pemisahan dokumen. Ini tidak membuktikan Bluetooth atau hasil kertas printer fisik; uji RPP02N/TM-T82X tetap diperlukan.

Pemeriksaan otomatis: **50 tes contracts, 63 tes native JS, 152 tes web, 100 tes API dari 9 file sumber dengan PostgreSQL terisolasi**, lima workspace TypeScript, build produksi web dan kompilasi/build Kotlin+Java Android lulus. Tes API mengabaikan `dist/**` agar tidak menghitung hasil kompilasi sebagai tes tambahan. Skenario mencakup idempotensi/respons hilang, konflik, reset, hak akses, waktu, disk penuh dan hasil cetak tidak pasti.

### Pengoperasian setelah aktivasi

1. Pasang APK 0.3.0 sebagai pembaruan, **jangan uninstall/clear data**. Konfigurasi printer lama dipertahankan. APK lama/browser tidak memperoleh dukungan offline penuh hanya dari refresh web.
2. Pakai satu tablet kasir utama. Masuk saat online dan tunggu persiapan data tablet berhasil. Periksa status header dan lakukan tes cetak setelah konfigurasi printer.
3. Saat internet/server terputus, lanjutkan akun yang sudah masuk dan pembayaran tunai. Meja, tambah menu, catatan, diskon, pembayaran bertahap serta shift tetap tersedia. Login akun baru, QRIS/EDC dan perubahan master data memerlukan koneksi.
4. LAN printer harus tetap berada pada jaringan lokal tablet; kehilangan internet tidak sama dengan kehilangan Wi-Fi lokal. Bluetooth membutuhkan perangkat tetap menyala/terhubung.
5. Saat tersambung kembali, buka Data tablet dan pastikan tidak ada operasi menunggu/tinjauan sebelum keluar atau berganti perangkat. Jangan menerima pembayaran untuk tagihan sama pada tablet lain selama tablet utama belum sync.
6. Jika ada konflik atau cetak tidak pasti, periksa catatan/kertas dan hubungi Pemilik. Jangan hapus data, reset aplikasi, atau membuat transaksi pengganti. Cetak ulang manual tersedia pada Pesanan/struk per pembayaran.
7. Penggantian tablet dilakukan setelah semua data tersinkron dan perangkat lama dicabut oleh Pemilik. Mode ini tidak menjanjikan sinkronisasi multi-tablet tanpa jaringan atau login PIN baru tanpa server.

### Rilis dan rollback

- Migrasi tambahan `0023_offline_workspaces` saja. Tidak ada reset/seed/restore/impor data lokal. Sumber/aset serta data yang telah diinput Pemilik tetap dipertahankan.
- Server memakai `POSMIVO_OFFLINE_OPERATIONS=1` dan fitur `offline_sales` pada organisasi/outlet. Dukungan native baru diperlukan sebelum persiapan data offline dapat berhasil.
- Keystore rilis lama tersedia pada Mac privat. Konfigurasi build lama menunjuk sandi di Keychain; sertifikat SHA-256 diverifikasi cocok dengan APK 0.2.5. Tidak menyimpan sandi/PIN/private key di dokumentasi atau repository.
- Rollback kode tidak boleh membuang database/jurnal tablet. Jangan mencabut fitur/perangkat yang masih menyimpan uang belum tersinkron. Flag rollout server dapat menahan workspace baru; replay data yang sudah diterima harus tetap ditangani sampai selesai.
- Build signed produksi, hash APK, commit dan hasil health/aset/data produksi dicatat pada bagian hasil rilis setelah pemeriksaan selesai.
