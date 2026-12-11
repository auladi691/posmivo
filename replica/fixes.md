# Posmivo vs Moka: temuan awal dan kelayakan SaaS

Sampel: 32 ulasan (22 Google Play, 10 App Store Indonesia). Ulasan App Store yang terlihat berasal dari 2021. Thread Reddit yang ditemukan meminta verifikasi usia; isinya tidak dihitung. Sampel kecil dan tidak representatif. Seluruh tema keluhan hanya didukung satu sumber. Tidak ada perbandingan operasional langsung atau bukti Posmivo sudah menang.

## Keluhan, permintaan, dan pekerjaan yang belum beres

1. **Sulit mulai** (8 ulasan, 1 sumber): [“error pas pilih kota”](https://play.google.com/store/apps/details?id=com.mokapos.android&hl=id#:~:text=error%20pas%20pilih%20kota). Berikutnya: **koneksi/sinkronisasi** (3/1), **mutasi kas/tutup shift** (2/1), dan **kompatibilitas printer** (1/1). Kutipan dan tanggal ada di [data ulasan](reviews.csv) dan [hasil pemeringkatan](feedback.md).
2. **Permintaan fitur eksplisit**: [“tolong tambahkan fitur pemilihan tanggal di opsi riwayat transaksi, agar lebih memudahkan memilih tanggal tanpa harus scroll secara manual”](https://play.google.com/store/apps/details?id=com.mokapos.android&hl=id#:~:text=tolong%20tambahkan%20fitur%20pemilihan%20tanggal) (1/1). [“saran saya ada opsi Bahasa Indonesia di backoffice”](https://apps.apple.com/id/app/moka-pos-aplikasi-kasir/id955811575?see-all=reviews) (1/1, 2021). Belum diverifikasi apakah permintaan ini sudah dipenuhi Moka terbaru.
3. **Pekerjaan yang harus dimenangkan**: mulai shift pertama tanpa tertahan aktivasi pembayaran (hipotesis dari pendaftaran, 8/1); pulih setelah koneksi putus dan tutup kas dengan angka yang bisa ditelusuri (koneksi 3/1 dan kas 2/1); memakai perangkat yang tersedia tanpa salah beli printer (1/1).

## Rencana perbaikan

1. **P01 · M · `mobile-testing`**: APK rilis pada tablet fisik. Putuskan koneksi, restart, sambungkan kembali. Cek transaksi tidak hilang atau ganda; cocokkan laporan dan setiap status cetak. Bukti: tema koneksi 3/1.
2. **P02 · M · `tdd`**: lindungi mutasi kas dan tutup shift dari regresi, termasuk transaksi tersinkron terlambat. Kasir bisa menelusuri selisih sebelum tutup. Bukti: tema kas 2/1.
3. **P03 · M · `replica-backend`**: pisahkan demo/transaksi tunai dari aktivasi pembayaran digital; tetap ikuti verifikasi wajib penyedia saat aktivasi. Bukti: tema pendaftaran 8/1.
4. **P04 · S · `mobile-testing`**: publikasikan daftar model printer LAN/Bluetooth yang benar-benar diuji. Uji cetak sebelum pelanggan membayar atau membeli perangkat. Bukti: tema printer 1/1.
5. **P05 · S · `exploratory-testing`**: cek apakah kasir dapat menemukan transaksi berdasarkan tanggal dari riwayat. Tutup gap bila ada. Bukti: permintaan filter 1/1, status Moka belum terverifikasi.
6. **P06 · M · `replica-test`**: uji pindah dengan impor menu/harga, pasang printer, dan dampingi shift pertama. Ukur waktu dan biaya per outlet lalu batasi cakupan paket. Bukti: tema pendaftaran 8/1 dan printer 1/1.

`original=no` di [matriks](features.csv) menandai usulan pembeda untuk Posmivo. Itu bukan klaim bahwa Moka tidak memiliki kemampuan terkait. QRIS dinamis dan rekonsiliasi tetap gap terhadap [Moka Payment](https://www.mokapos.com/payment), tetapi estimasi integrasi menunggu biaya serta kontrak penyedia. QR pesanan meja, pembelian/transfer stok, dan loyalitas tetap di belakang pilot.

## Tiga posisi yang akan diuji

1. **Rekomendasi:** untuk kedai yang tidak bisa menghentikan antrean saat internet putus, Posmivo menjaga alur kasir dan menunjukkan apa yang masih menunggu sinkronisasi. Bukti awal: koneksi 3/1. Pakai klaim setelah uji fisik dan pembanding Moka.
2. Untuk pemilik kedai yang tertahan saat daftar, Posmivo memisahkan coba kasir dari aktivasi pembayaran digital. Bukti awal: pendaftaran 8/1.
3. Untuk kasir yang harus menjelaskan selisih tiap malam, Posmivo menunjukkan transaksi dan mutasi pembentuk saldo shift. Bukti awal: kas 2/1.

## Harga dan hosting untuk UMKM

[Harga resmi Moka](https://www.mokapos.com/harga): Rp299.000/Rp499.000/Rp799.000 per outlet per bulan. Pemilik menetapkan Posmivo mulai dari F&B kecil (1–3 outlet), dengan shift andal sebagai pembeda, paket gratis berbatas, dan harga berbayar di bawah Rp50.000. Harga lama masih tercatat di [dokumen paket](../docs/PAKET_POSMIVO.md); jangan digunakan untuk penawaran baru sebelum skema pengganti disetujui.

**Free, Rp0 tanpa tenggat:** 1 outlet, 1 perangkat kasir, Pemilik + 1 Kasir, maksimal 50 produk aktif, tunai dan QRIS statis dengan konfirmasi manual, kasir Android offline sesuai metode yang lulus uji, shift dasar, dan cetak struk pelanggan. Tidak ada kuota transaksi yang menghentikan kasir. Riwayat dan ekspor transaksi tetap dapat diakses. Dukungan mandiri; batas 40 outlet Free aktif untuk pilot, sisanya bisa ikut daftar tunggu.

**Pro Rp49.000/outlet/bulan:** maksimal 3 outlet per organisasi dan 30 akun aktif per outlet termasuk pemilik, tanpa biaya per akun. Multi-perangkat sesuai kemampuan yang lulus uji, peran staf, meja dan pembayaran campuran, cetak ke bar/dapur, resep dan HPP, laporan serta ekspor operasional, bantuan via chat pada jam kerja. Alasan upgrade muncul saat kedai menambah staf, perangkat, atau area produksi. Langganan berakhir saat shift berjalan: lanjutkan shift, simpan transaksi, dan selesaikan sinkronisasi; terapkan batas paket setelah shift, tanpa menghapus data. Bantuan pemasangan di lokasi menjadi jasa opsional terpisah. QRIS dinamis belum termasuk; biaya penyedia belum diketahui. Lihat [penawaran paket](../docs/PAKET_POSMIVO.md).

**Penawaran:** tidak ada trial. Calon pelanggan mulai di Free dan naik ke Pro saat butuh fitur tambahan. Setelah pilot membuktikan margin, tawarkan Pro Rp549.000/outlet/tahun (setara Rp45.750/bulan, hemat Rp39.000 dibanding bayar bulanan).

**Custom:** sesuaikan alur dengan kebutuhan bisnis klien. Harga dasar Pro tetap Rp49.000/outlet/bulan. Dasbor gabungan, menu antaroutlet, integrasi, migrasi, atau penyiapan khusus masuk penawaran sesuai cakupan; pisahkan biaya sekali bayar dan biaya berulang. Jangan menjanjikan fitur lintas outlet sebelum lulus uji. Nama publik yang dipilih: **Free, Pro, Custom**.

**Hosting:** [IDCloudHost Basic Standard](https://idcloudhost.com/cloud-vps/) Rp87.000/bulan untuk 2 vCPU, RAM 2 GB, dan penyimpanan 20 GB. Pilihan uji, belum terbukti sanggup menjalankan Web/API/PostgreSQL. Cadangan [Biznet Gio NEO Lite MS 4.2](https://www.biznetgio.com/product/neo-lite), 2 vCPU/4 GB/60 GB, Rp209.000/bulan dengan kode tahunan pada halaman publik. Tarif perpanjangan, pajak, backup eksternal, dan batas layanan harus diperiksa sebelum sewa. Keduanya VPS yang butuh pengelolaan sendiri. Pakai satu instalasi dengan isolasi organisasi/outlet serta uji beban jam sibuk dan pulihkan backup di lingkungan terpisah sebelum pelanggan berbayar masuk.

**Simulasi bulanan**, bukan laba bersih: Rp250.000 biaya tetap (VPS Rp87.000 + Rp163.000 cadangan domain, backup eksternal, monitoring, dan operasi server), Rp8.000/outlet Pro untuk tagihan dan dukungan, Rp1.000/outlet Gratis untuk biaya penggunaan. Rumus kontribusi `Rp41.000 × Pro bulanan + Rp37.750 × Pro tahunan − Rp1.000 × Gratis − biaya tetap`. Pada 5 Pro + 20 Gratis: minus Rp65.000 bila seluruh Pro bulanan, minus Rp81.250 bila seluruh Pro tahunan; 7 + 28: plus Rp9.000 atau minus Rp13.750; 10 + 40: plus Rp120.000 atau Rp87.500. Jika 4 GB membuat biaya tetap Rp400.000, 10 + 40 masih minus Rp30.000 atau Rp62.500. Pada biaya tetap Rp400.000 dan 40 Gratis, perlu 11 Pro bulanan atau 12 Pro tahunan untuk menutup biaya model. Pendapatan tahunan dibagi 12; pembayaran di muka bukan laba. Belum termasuk pajak atas pendapatan, pengembangan, akuisisi, perangkat, dan kunjungan. Biaya variabel dan kapasitas belum terukur.

**Gerbang pilot:** target awal 40 Free aktif + 10 outlet berbayar, bukan janji kapasitas. Ukur biaya dukungan berdasarkan menit terpakai, jumlah transaksi harian, ukuran backup, memori, latensi kasir saat sinkronisasi serentak dan waktu pemulihan. Pada skenario ini, dukungan dan tagihan yang mencapai Rp20.000 per outlet Pro per bulan menghabiskan seluruh kontribusi paket bulanan; paket tahunan merugi Rp32.500. Naikkan RAM jika hasil uji menunjukkan perlu; tahan undangan baru jika kapasitas belum lolos. Tawarkan tahunan setelah kontribusi nyata stabil positif.

**Bukti unggul:** jalankan skenario identik pada Posmivo dan Moka dengan tablet/printer setara. Ukur waktu mulai jualan, transaksi/tiket bermasalah setelah putus koneksi, serta waktu dan selisih tutup kas. Jangan klaim menang sebelum hasilnya ada.
