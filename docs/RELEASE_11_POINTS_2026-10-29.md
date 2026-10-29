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

APK 0.2.5 / versionCode 7 memakai sertifikat release yang sama. Lokasi distribusi di Mac: `~/Downloads/Halmit-POS-0.2.5.apk`. SHA-256: `0b4ef9c85f70b8c285c50ad5c326f5b3a69630746faeb35902699255390b0562`.

Pemeriksaan browser lokal membuktikan jenis pesanan awal tidak terpilih, notifikasi hilang, tautan template, filter area, tanggal penerimaan lama dan baru, serta penghapusan Salin ID. Rilis produksi dan pemeriksaan APK akhir dicatat setelah deploy selesai.

## Syarat rilis

Uji PostgreSQL terpisah dari data operasional. Pemeriksaan akses, perubahan diskon saat pembayaran bersamaan, idempotensi, receipt setiap pembayaran, pemetaan area, tanggal masuk, dan kesesuaian angka laporan. Typecheck, build produksi, pengujian UI tablet dan APK bertanda tangan. Backup sebelum migrasi/deploy, cek jumlah data inti serta health/aset setelah rilis. Jangan menuliskan rahasia dalam dokumentasi.

## Batasan pengujian fisik

Emulator menguji tampilan dan integrasi native. Hasil kertas printer Bluetooth/LAN tetap memerlukan perangkat printer asli.
