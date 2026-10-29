# Rilis operasional — 29 Oktober 2026

## Cakupan dan urutan verifikasi

- [x] 1. Struk tersendiri untuk setiap pembayaran split bill, otomatis dan manual, termasuk pembayaran campuran.
- [x] 2. Area bahan Bar/Dapur/Bersama, filter persediaan dan kolom pada template Excel. Data lama tetap Belum diatur sampai dipilih.
- [x] 3. Tanggal masuk penerimaan bahan, riwayat dan daftar persediaan.
- [x] 4. Diskon pada tagihan dine-in yang sudah disimpan, sebelum pembayaran pertama. Hitung ulang pajak dan layanan, audit dan cegah konflik.
- [x] 5. Jenis pesanan awal belum dipilih; Makan di sini di kiri, Bawa pulang di kanan; pilih sebelum menyimpan/membayar.
- [x] 6. Bahan pemakaian aktual serta rincian resep menu terjual pada laporan, dengan bahasa yang membedakan keduanya.
- [x] 7. Tata letak laporan dengan kelompok Ringkasan, Menu terjual, Bahan baku dan Transaksi.
- [x] 8. Hapus Salin ID dari persediaan.
- [x] 9. Perjelas filter riwayat: Semua aktivitas dan Dipakai untuk pesanan, beserta penjelasannya.
- [x] 10. Navigasi memuat data lebih awal, mempertahankan cache aman, dan mengurangi permintaan latar yang tidak diperlukan.
- [x] 11. Sembunyikan pusat notifikasi dan hentikan polling/suara/notifikasi perangkat dari fitur tersebut.

## Perilaku penting

- Kasir memilih jenis pesanan untuk pesanan baru. Draft yang sudah memiliki jenis tetap dapat dipulihkan. Sesudah pesanan berhasil disimpan, pilihan direset.
- Diskon tagihan tersedia pada Kasir → Tagihan meja aktif → Diskon/Ubah diskon. Memerlukan izin penjualan dan diskon. Diskon mengganti diskon sebelumnya, bukan menumpuk. Sesudah pembayaran pertama, perubahan ditolak agar struk dan pembagian tagihan tetap sesuai.
- Satu langkah pembayaran campuran tunai + QRIS/EDC menghasilkan satu bukti pembayaran, bukan dua salinan tagihan. Bukti mencatat nominal langkah itu, pembayaran sebelumnya, dan sisa saat pembayaran. Metadata serta rincian item disimpan pada pembayaran agar perubahan pesanan berikutnya tidak mengubah bukti lama. Cetak ulang tersedia di rincian Pesanan dan riwayat pembayaran di dialog Bayar.
- APK minimal 0.2.5 diperlukan untuk struk per pembayaran. Agen versi lama tidak boleh mengambil pekerjaan cetak dengan paymentId. Struk penuh dan tiket produksi lama tetap kompatibel.
- Area bahan adalah pengelompokan persediaan tersendiri, bukan aturan tujuan printer/menu. Bahan bersama muncul dalam filter Bar maupun Dapur. Data lama tidak dikategorikan dengan tebakan nama.
- Tanggal masuk mencatat tanggal penerimaan, terpisah dari waktu pencatatan ledger dan kedaluwarsa. Daftar bahan menunjukkan penerimaan terakhir. Riwayat menampilkan tanggal setiap penerimaan; catatan lama memakai tanggal pencatatan sesuai zona outlet.
- Unduh template terbaru dari Persediaan → Unduh template Excel. Satuan g/ml/pcs, angka, tanggal, area dan status tersedia dengan panduan. Impor otomatis Excel belum termasuk rilis ini.
- Menu terjual menampilkan bahan menurut versi resep pada pesanan. Bahan tambahan transaksi lama yang belum menyimpan metadata ditandai sebagai perkiraan. Bahan baku menampilkan jumlah pengurangan stok aktual pada tagihan lunas.
- Ekspor laporan Excel berisi Ringkasan, Transaksi, Menu terjual serta pemakaian stok dan bahan per menu sesuai akses pengguna. Label CSV/Excel memakai bahasa Indonesia. Nilai uang dan jumlah tersimpan sebagai angka.
- Data persediaan dan riwayat dimuat terpisah. Navigasi memulai permintaan saat disentuh/diarahkan, memakai deduplikasi dan cache per pengguna/outlet. Sesudah perubahan, data lama hanya dipakai selama penyegaran; cache persisten dibuang. Pergantian identitas tetap membersihkan seluruh cache.

## Hasil pemeriksaan sebelum rilis

83 tes API (termasuk 34 integrasi PostgreSQL), 104 web, 52 mobile, dan 38 contracts: total 277. Lima typecheck, build API/web produksi, serta build Android release diperiksa. Uji database menggunakan database sementara yang dibuat dan dihapus runner, bukan transaksi operasional.

APK 0.2.5 / versionCode 7 memakai sertifikat release yang sama. Lokasi distribusi di Mac: `~/Downloads/Halmit-POS-0.2.5.apk`. SHA-256: `ae0666c9001e95399b9c8a809e274d15a26b2ab459e5f82dc3ebd88dfc3be506`.

Pemeriksaan browser lokal dan live membuktikan jenis pesanan awal tidak terpilih, notifikasi hilang, tautan template, filter area, tanggal penerimaan lama, formulir penerimaan baru, serta penghapusan Salin ID. Formulir diskon untuk tagihan Meja 4 yang sudah tersimpan dapat dibuka dengan nominal/persen tanpa mengubah transaksi operasional. Laporan tujuh hari menampilkan 23 tagihan lunas, rincian bahan menu dan pengurangan stok aktual.

## Rilis produksi dan APK

- Kode operasional di-commit ke main sebagai `f6ce245`, lalu live SumoPod dirilis ke `https://pos.43.173.41.177.sslip.io/`. Penyempurnaan teks pengaturan printer menegaskan struk pada setiap pembayaran, termasuk split bill.
- Backup sebelum migrasi: `/home/ubuntu/backups/operations-f6ce2456/` (database, manifest, environment privat, source dan proses). Migrasi 0021 aktif; total 22 migrasi. Tidak ada reset database.
- Jumlah data sebelum/sesudah identik: 29 pesanan, 33 pembayaran, 59 baris item, 62 bahan. Environment server dibandingkan dengan backup dan tetap identik. PM2 API/web online, HTTPS health 200, 11 aset awal 200, template Excel 200 dan ZIP valid.
- APK 0.2.5/code 7 terpasang sebagai pembaruan pada emulator Android 35; data/sesi tetap ada. Startup menampilkan halaman live terbaru tanpa ikon notifikasi. Sertifikat release tetap sama (`9a1859f2d11ab31b9a27b2cfe81d4cf135eb87b20fe44585370573732f80b48e`). APK final juga merapikan keterangan struk per pembayaran.
- Bukti visual tersimpan privat pada workspace proyek: `outputs/halmit-release-20261029/report-materials.png` dan `apk-025-tablet.png`. Tidak ada pembayaran percobaan dibuat di live.
- APK perangkat pengguna perlu dipasang sebagai pembaruan untuk kode native struk per pembayaran. Data bahan lama memerlukan pemilihan area lewat Edit; nama bahan tidak diklasifikasi otomatis dengan tebakan.


## Syarat rilis

Uji PostgreSQL terpisah dari data operasional. Pemeriksaan akses, perubahan diskon saat pembayaran bersamaan, idempotensi, receipt setiap pembayaran, pemetaan area, tanggal masuk, dan kesesuaian angka laporan. Typecheck, build produksi, pengujian UI tablet dan APK bertanda tangan. Backup sebelum migrasi/deploy, cek jumlah data inti serta health/aset setelah rilis. Jangan menuliskan rahasia dalam dokumentasi.

## Batasan pengujian fisik

Emulator menguji tampilan dan integrasi native. Hasil kertas printer Bluetooth/LAN tetap memerlukan perangkat printer asli.
