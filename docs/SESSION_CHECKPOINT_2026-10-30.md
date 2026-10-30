# Checkpoint lengkap sesi Halmit POS

Pembaruan rilis setelah checkpoint: kode aplikasi `9c05d14f` sudah di main dan live, termasuk Ringkasan baru dan header. 129 tes web, build lokal/VPS, health/readiness, 11 aset serta paritas source lulus. Jumlah data bisnis dan environment tetap. Visual terautentikasi live menunggu login ulang. [Hasil terbaru](SUMMARY_REFERENCE_2026-10-30.md) dan [status aktif](STATUS.md) mengalahkan snapshot versi di bawah.


Disimpan 30 Oktober 2026, Asia/Jakarta. Pemeriksaan server sesi ini bersifat baca saja. Dokumentasi diperbarui ke GitHub; tidak melakukan deploy aplikasi, reset database, perubahan akun atau konfigurasi printer.

## Source dan produksi

| Komponen | Status terverifikasi |
| --- | --- |
| Repository lokal | `/Users/definiteuxd/Documents/POS`, branch main |
| GitHub | `auladi691/coffee-shop-operating-system`, main sebelum commit dokumentasi `13bb214822628341a455f899f6067b7c23cb55be` |
| Rilis live | `e11f76b27c4ee81a17b9d2fc85061b4d3a279343`; hash workspace-header.tsx cocok dengan source e11f76b |
| URL aktif | `https://pos.43.173.41.177.sslip.io/` |
| Hosting | VPS SumoPod, Ubuntu; web/API/PostgreSQL pada VPS |
| Proses | PM2 halmit-api dan halmit-web online; port internal 4000 dan 3000 |
| Database | 22 migrasi; tidak direset |
| APK | Signed 0.2.5 / versionCode 7, WebView dan bridge printer native |

Selisih yang diketahui: commit `13bb214` menampilkan nama depan dan peran pada header satu baris, serta copy terkait. Sudah di main, belum terverifikasi terpasang di live. Jangan menandai source lokal/main/live identik sebelum rilis susulan. Riwayat InstaBox/Vercel/Supabase tetap disimpan sebagai catatan historis, bukan hosting aktif.

## Yang telah diselesaikan

1. **Kasir tablet:** katalog dan keranjang terpisah, keranjang scroll mandiri, kontrol jumlah ringkas, catatan item/pesanan, pelanggan, pilihan meja/tamu. Jenis pesanan baru belum terpilih; Makan di sini/Bawa pulang wajib dipilih. Meja dapat dikonfigurasi.
2. **Pembayaran:** Tunai, QRIS statis/manual dengan sumber dana, EDC manual, campuran, split per item/bagi rata/nominal, diskon nominal/persen/preset/kategori. Diskon dine-in tersimpan dapat diubah sebelum pembayaran pertama. Struk setiap langkah pembayaran split tersedia otomatis/manual pada APK minimal 0.2.5.
3. **Pesanan dan akses:** nama pelanggan/meja, rincian pembayaran, status produksi/penyerahan dengan pembatasan peran. PIN enam digit mendeteksi akun tanpa aktivasi awal Pemilik; terminal dipertahankan selama penyimpanan perangkat tersedia. Akses printer Kasir dipisahkan dari pengaturan bisnis Pemilik/Manager. Nilai PIN tidak dicatat.
4. **Shift/kas/laporan:** shift bersama per outlet, kas masuk/keluar, histori/detail/rekonsiliasi dan sumber dana seperti QRIS/EDC; laporan bertab dan ekspor. Rekap shift tetap as-is. Laporan membedakan bahan menurut resep menu terjual dari stok yang benar-benar terpakai.
5. **Persediaan:** hanya Bar/Dapur, tanpa Bersama; peninjauan resep aktif menghasilkan 25 Bar/37 Dapur. Tambah bahan berbeda dari stok masuk. Tanggal penerimaan terpisah dari waktu pencatatan/kedaluwarsa. Tabel/filter/rincian tablet, riwayat berpaginasi/tanggal khusus, stok sebelum/sesudah, penghapusan Salin ID dan template Excel 10 kolom selesai. Impor otomatis Excel belum tersedia.
6. **Ringkasan:** KPI berikon, grafik selalu tampil, periode/custom date dan pembanding, label Penjualan lunas/Tagihan lunas/Rata-rata tagihan/Laba kotor, periode tersimpan per akun/outlet selama sesi. Kondisi kedai lebih awal pada portrait, stok siap pakai konsisten dengan Persediaan, enam aktivitas terbaru memakai konteks pelanggan/meja.
7. **Tampilan:** identitas Halmit, login foto kiri/PIN kanan full-screen, logo di atas tulisan, font/warna/radius/touch target mengikuti sistem yang disepakati. Top bar menunjukkan halaman/outlet/koneksi/akun, identitas lengkap pada dialog. Notifikasi disembunyikan sementara dan shift tidak ditambahkan ke top bar.
8. **Aset:** unggah berkas dengan validasi, resize proporsional dan kompresi WebP untuk aset yang didukung; URL bukan alur input utama.
9. **Hosting:** migrasi Vercel/Supabase ke InstaBox lalu VPS SumoPod telah dilaksanakan. Sumber produksi saat ini VPS. Rahasia hanya pada environment privat.

## Printer

- Tiga tujuan logis: pelanggan, Bar dan Dapur. Semua default 58 mm; ukuran profil dapat disesuaikan dengan kertas sebenarnya.
- Pelanggan dan Bar Bluetooth; satu printer fisik boleh menerima keduanya berurutan. Dapur LAN/Wi-Fi. Label printer hanya nama tampilan Halmit, bukan kata kunci pencarian perangkat.
- Routing berdasarkan ID kategori menu yang dipilih untuk Bar/Dapur. Area bahan persediaan tidak menentukan printer. Minuman saja menawarkan Bar, makanan/snack saja Dapur, campuran menghasilkan tiket terpisah. Tujuan tanpa item tidak ditawarkan.
- Auto-print mencakup alur dine-in/takeaway yang didukung: tiket produksi sesuai item tujuan dan struk pembayaran saat pembayaran sukses. Cetak manual memakai antrean native/profil tersimpan tanpa dialog browser. Tambahan meja dan pembayaran split memiliki konteks cetaknya sendiri.
- Antrean persisten, serialisasi per perangkat, idempotensi, retry per tujuan dan penanganan hasil tidak pasti tersedia. Periksa kertas sebelum mengulang jika data mungkin sudah diterima printer. Riwayat lama diringkas, bukan dicetak massal.
- Pencarian LAN/IP manual/tes cetak/kalibrasi/simpan profil per tablet-outlet tersedia. Hasil kertas RPP02N Bluetooth dan TM-T82X LAN fisik belum dinyatakan lulus.

## Investigasi loading terbaru

Log 29 Oktober menunjukkan `/api/sales` mengirim sekitar 19.899.000 byte tiap 10 detik. Kolom receipt_settings beserta aset snapshot struk ikut seluruh daftar. Readiness internal sekitar 0,008 detik dan beban VPS rendah.

Commit e11f76b memakai proyeksi kolom yang diperlukan untuk daftar Pesanan/tagihan meja. Snapshot tetap tersimpan dan tersedia untuk detail/struk; polling tetap 10 detik. Tidak mengubah nilai transaksi, ledger, resep atau routing printer.

Pemeriksaan checkpoint menemukan enam respons `/api/sales` terakhir yang terlihat pada log 29 Oktober berstatus 200 dengan **2.559 byte body terkirim menurut Nginx**. Ini ukuran transfer server, bukan ukuran JSON setelah dekompresi atau waktu buka tablet. Waktu end-to-end tablet terbaru dan UI live setelah rilis header susulan masih perlu dicatat.

## Bukti validasi dan batasnya

- Baseline e11f76b: 87 tes API + 121 web lulus, lima workspace typecheck, build produksi API/web lulus. Integrasi PostgreSQL memakai database uji terisolasi.
- Regresi aset struk 1 MB: daftar fixture tetap di bawah 20 KB, endpoint receipt masih memuat aset utuh. Tes dialog akun menjaga identitas/aksi keluar.
- Lokal 1024×768: akun minimum 44 px, tanpa overflow. Percobaan viewport portrait pada sesi tersebut belum menghasilkan ukuran aktual yang diminta; bukan bukti portrait terbaru.
- Deploy e11f76b selesai dengan backup `/home/ubuntu/backups/operations-e11f76b2`. Build server lulus; sebelum/sesudah tetap 30 pesanan, 34 pembayaran, 63 item dan 62 bahan.
- Checkpoint 30 Oktober: readiness publik 200 sekitar 0,051 detik, PM2 online, environment identik dengan backup. Ini pengamatan saat pemeriksaan, bukan jaminan latency semua endpoint.
- Data terkini: 31 pesanan, 35 pembayaran, 65 item, 62 bahan, 271 inventory_movements, 50 resep, 314 recipe_items. Sesi dokumentasi tidak membuat transaksi; jangan restore backup lama untuk menyamakan hitungan.
- Browser/emulator bukan bukti printer fisik atau multi-tablet di kedai. Pelayan live dilewati atas instruksi pengguna; Staf produksi belum diaktifkan.

## Pekerjaan berikutnya

1. Tuntaskan selisih main/live header dan bukti visual/performa tablet.
2. Uji printer fisik tiga tujuan, printer bersama, struk panjang 58 mm, manual/otomatis dan pemulihan gagal/hasil tidak pasti.
3. UAT multi-tablet, jaringan putus/pulih, konflik dan peran yang dipakai.
4. Verifikasi restore backup pada lingkungan terisolasi.
5. Finalisasi konfigurasi operasional, lalu reset data demo satu kali hanya dengan persetujuan eksplisit Pemilik.

QRIS dinamis dan aktivasi ulang notifikasi ditunda. Impor Excel otomatis belum tersedia. Ringkasan antrean Staf/Pelayan dan pemilihan titik grafik lewat sentuhan masih rekomendasi. Detail prioritas: [NEXT_PLAN.md](NEXT_PLAN.md).

## Rujukan dan pengamanan sesi

- [Status](STATUS.md), [11 poin operasional](RELEASE_11_POINTS_2026-10-29.md), [persediaan](INVENTORY_REDESIGN_2026-10-29.md), [Ringkasan/top bar](RELEASE_SUMMARY_TOPBAR_2026-10-29.md), [payload/header](RELEASE_COMPACT_HEADER_PERFORMANCE_2026-10-29.md).
- [Keandalan printer](PRINTER_RELIABILITY_2026-10-29.md), [UI printer](PRINTER_UI_2026-10-29.md), [tiga tujuan](THREE_PRINTERS.md), [source APK](APK_SOURCE_CODE_DOCUMENTATION.md). Status lokal/belum rilis pada dokumen historis harus dibaca bersama checkpoint terbaru.
- `docs/flow-screenshots/` tidak dilacak dan berasal dari sesi lain; tidak dimasukkan otomatis ke commit ini.
- Tidak menyimpan password, PIN, token, private key atau URL database berkredensial dalam dokumentasi/Git. Checkpoint ini tidak mengubah credential atau izin akses.
