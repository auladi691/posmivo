# Penanda GoFood dan GrabFood: implementasi lokal

Tanggal: 2 November 2026. Status terbaru: kode `24d6ef1` sudah di-push ke GitHub main dan web/API sudah aktif di produksi. APK signed 0.3.1/code 9 telah dibangun setelah rilis web; [artefak dan verifikasi](APK_0_3_1_RELEASE_2026-11-02.md). Data operasional live tidak direset atau diimpor.

## Verifikasi rilis live

- Tujuan: https://pos.43.173.41.177.sslip.io/.
- Baseline seluruh 24 berkas source server yang dirilis cocok sebelum penyalinan; hash hasil 24/24 cocok. Tidak menimpa perubahan di luar paket rilis.
- Backup database, source, dist API/contracts dan konfigurasi PM2 tersimpan privat di server. Tidak masuk GitHub; tidak ada sandi/PIN/token di dokumen ini.
- Build contracts/API/web server lulus. Web menggunakan `.next-online-24d6ef1`; PM2 API dan web online, konfigurasi proses disimpan. Aset hash lama dipertahankan di direktori static publik Nginx.
- Halaman utama dan health HTTPS publik HTTP 200. Seluruh 12 aset halaman utama dan 28 aset manifest offline dapat diakses; hash SHA-256 28/28 cocok.
- Jumlah sebelum/sesudah aktivasi identik: produk 126, bahan 158, pesanan 0, pembayaran 0, pergerakan persediaan 138. Tidak menjalankan migrasi, seed, reset, atau impor.
- Browser live diperiksa setelah login Owner oleh pengguna: pemilih ringkas dan empat ikon berbeda tampil. Quote Air Mineral melalui GoFood dan GrabFood memakai harga biasa Rp7.000. Hanya membuka konfirmasi, tidak menyimpan transaksi. Keranjang uji dibersihkan.
- Bukti: `output/order-type-picker-live-24d6ef1.png` dan `output/online-order-live-confirmation-24d6ef1.png`.
- APK lama tetap perlu pembaruan untuk skema quote native dan label ESC/POS kanal baru. Rilis ini belum menghasilkan atau memasang APK. QRIS statis offline tetap ditunda.

## Cakupan yang disepakati

- Hanya GoFood dan GrabFood, dengan harga menu biasa.
- Kasir memilih kanal, memilih menu, memeriksa total, lalu mengonfirmasi pesanan yang telah diterima di aplikasi merchant.
- Tidak ada harga khusus, markup, integrasi API platform, atau rekonsiliasi komisi/pencairan.
- Tidak menambah input wajib nomor platform atau driver karena kebutuhan terbaru hanya penanda kanal.
- Nama pelanggan dan catatan yang sudah ada tetap dapat dipakai.

## Perilaku

Pembaruan visual terakhir setelah review Pemilik: empat tombol permanen dibatalkan karena mengurangi area kerja keranjang tablet. Diganti satu pemilih setinggi 48 px dengan chevron dan nama pilihan aktif. Empat opsi muncul hanya saat diketuk, memakai dropdown yang sudah dipakai di aplikasi (posisi mengikuti pemicu, Escape/keyboard dan klik luar didukung). Ikon tiap opsi berbeda: alat makan, tas, tudung saji GoFood, dan motor pengantaran GrabFood; ini ikon fungsi, bukan logo resmi platform. Hint panjang di bawah pemilih dihilangkan karena sudah ada placeholder dan validasi saat menyimpan. Versi ini telah disetujui dan dirilis ke web/API live.

1. Kasir memiliki satu pemilih jenis pesanan dengan opsi Makan di sini, Bawa pulang, GoFood, GrabFood. Pilihan mitra tidak ditampilkan kepada Pelayan karena pencatatan melalui pembayaran mitra membutuhkan akses kasir.
2. Pilihan mitra tidak membutuhkan meja, jumlah tamu, uang diterima, QRIS atau EDC. Dialog memeriksa nominal dan mengonfirmasi pesanan merchant.
3. Server tetap menghitung harga, diskon, pajak, layanan dan resep dari data yang sudah ada. Tidak ada perubahan harga atau data menu.
4. Jenis pesanan disimpan sebagai `order_type=gofood/grabfood`; pembayaran menggunakan metode mitra yang sama dengan nama sumber dana GoFood/GrabFood. Server menolak mitra yang berbeda, pembayaran mitra pada pesanan biasa, dan tunai pada pesanan mitra.
5. Pesanan berstatus lunas secara pencatatan POS, tetapi nominal mitra bukan konfirmasi dana bersih yang sudah cair ke rekening. Penerimaan mitra dikecualikan dari hitungan tunai laci dengan aturan kas yang sudah ada.
6. Stok dan antrean cetak mengikuti alur checkout yang sudah ada. Pelanggan menerima struk lengkap; bar/dapur hanya menerima item kategori masing-masing. Tujuan tanpa item tidak mendapat tiket. Pengulangan permintaan dengan kunci yang sama tidak menggandakan transaksi, stok, pembayaran atau cetak.
7. Penanda muncul di Pesanan, detail pesanan, aktivitas Ringkasan, struk web, sumber pembayaran, laporan dan ekspor. Laporan memiliki pilihan filter GoFood/GrabFood dan kolom jenis pesanan.
8. Cetak manual tetap memakai alur yang sudah ada. Sumber ESC/POS Android telah disesuaikan agar jenis pesanan tercetak pada struk pelanggan/bar/dapur.

## Batas tahap lokal

- Transaksi mitra memerlukan internet. Guard mesin offline menolak transaksi kanal mitra, termasuk percobaan mencatatnya sebagai tunai; state offline tetap utuh.
- Quote native versi sumber baru mengenali kanal mitra, sementara pembayaran nontunai menggunakan jalur online terminal yang sudah ada.
- APK lama belum menerima perubahan skema quote native dan label ESC/POS ini. Sebelum rilis ke tablet perlu build APK pembaruan serta uji emulator/perangkat. APK belum dibangun pada sesi ini.
- Dukungan QRIS statis offline dalam roadmap terpisah masih belum dikerjakan.
- Tidak perlu migrasi database: jenis pesanan dan metode pembayaran disimpan pada kolom teks yang sudah tersedia. Tidak ada seed, reset, impor, atau penyalinan data lokal ke live.

## Verifikasi

- API: 106 tes lulus dengan PostgreSQL uji terpisah; database uji dibuat dan dibersihkan otomatis. Tes baru membuktikan kesamaan harga, pembayaran mitra, idempotensi, stok, tiga antrean cetak, filter/ekspor laporan, serta kas shift yang tidak berubah.
- Web: 156 tes lulus; build produksi dan TypeScript lulus. Tes pemilih ringkas membuktikan opsi tersembunyi saat tertutup, empat ikon berbeda, perubahan nilai, pembatasan Pelayan dan Escape tanpa mengubah pilihan.
- Native: 65 tes lulus; label GoFood/GrabFood diuji pada dokumen 58 mm pelanggan/bar/dapur; TypeScript lulus. Tidak mengklaim uji printer fisik.
- Contracts: 53 tes lulus, termasuk quote harga biasa dan penolakan transaksi mitra offline tanpa perubahan state.
- API build lulus. `git diff --check` bersih.
- Browser dalam aplikasi: login Owner lokal, pilih GrabFood dan GoFood, tambah minuman + makanan, periksa total Rp62.800 dan dialog konfirmasi. Pemeriksaan pada viewport tablet sekitar 920 × 724. Pesanan tidak disubmit ke database pengembangan; keranjang uji dikosongkan kembali.
- Bukti visual: `output/online-order-local-confirmation-2026-11-02.png`.

## Pemeriksaan desain dan React

- PASS, arah visual: mengikuti komponen dan token Halmit yang ada; warna hijau untuk pilihan/aksi. ENERGY 1 / RHYTHM 1 / MOTION 1, tanpa dekorasi atau animasi baru.
- PASS, kegunaan: satu CTA konfirmasi, pemilihan kanal dengan nama jelas dan `aria-pressed`, dialog dapat ditutup, status sibuk dan pesan kegagalan memakai alur lama.
- PASS, tata letak terbaru: pemilih satu baris 48 px menggantikan dua baris tombol permanen. Browser 919 × 723 diperiksa dengan draft pengguna dua item dine-in; pemilih dibuka dan ditutup tanpa mengubah pilihan, meja, tamu atau isi keranjang. Screenshot `output/order-type-picker-compact-tablet-2026-11-02.png` dan `output/order-type-picker-open-tablet-2026-11-02.png` memperlihatkan daftar pesanan mendapat ruang tambahan. Dialog mitra tetap lebih pendek dari dialog pembayaran biasa.
- PASS, perilaku React: tidak menambah efek atau fetch berulang; memakai state keranjang dan mekanisme permintaan/idempotensi yang sudah ada. Label kanal dibagi melalui contracts; tidak ada paket UI tambahan.
- PASS, bukti: pengujian otomatis dan browser di atas, tanpa klaim integrasi otomatis platform, pencairan rekening, atau keberhasilan printer fisik.
