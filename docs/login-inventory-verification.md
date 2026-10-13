# Verifikasi login, bahasa, dan riwayat bahan

13 Oktober 2026. Root: `/Users/definiteuxd/Documents/POS`.
Hasil sesi ini lokal, bukan konfirmasi deployment produksi.

## Hasil

- Login: foto lokal di kiri, form putih di kanan; ponsel menyusun foto di atas form.
- Persediaan: Stok bahan dan Riwayat bahan baku langsung di atas konten.
- Copy: label menu, tim, peran, izin, laporan, pengaturan, shift, status pesanan,
  jejak aktivitas, pesan kosong, jaringan, dan validasi diperjelas.
- Istilah teknis API, nama menu, nama petugas, dan catatan pengguna tidak diubah.
- Foto ilustratif dan alasan pemilihannya dicatat di [pedoman copy](ui-copy.md).

## Pengujian

- 13 unit test web lulus, termasuk pemetaan izin/peran dan pesan validasi.
- TypeScript lima paket lulus. Build produksi web lulus.
- Login kosong: browser menolak kedua isian wajib yang kosong.
- Login akun yang sudah ada: berhasil membuka Ringkasan.
- Menu dibuka, Persediaan dibuka, dan Riwayat bahan baku diaktifkan dengan Space.
- Filter Pemakaian penjualan diaktifkan dengan Enter dan menampilkan 8 pergerakan.
- Pencarian susu menampilkan satu pemakaian 130 ml dengan waktu dan pesanan.
- Pencarian tanpa hasil menampilkan petunjuk mengganti kata kunci/filter.
- Viewport 390 px pada login dan 834 px pada Persediaan tidak membuat dokumen
  lebih lebar dari viewport. Tabel lebar tetap menggunakan area gulir internal.
- Pemuatan bersih setelah reload berhasil. Log memiliki satu peringatan React
  lama saat HMR (00:19:59 UTC); tidak muncul log error baru setelah reload/login.
- Tidak membuat transaksi, menambah bahan, mengganti izin, atau menyimpan pengaturan.

## Anti Slop Delivery Gate

Laporan ini hanya untuk komponen yang diubah, bukan sertifikasi ulang seluruh fitur.
ENERGY 2 / RHYTHM 2 / MOTION 1; arah Clean Soft Minimalism mengikuti referensi pengguna.

- R-02 PASS: copy baru tanpa em dash.
- R-03 PASS: lebar dokumen sesuai viewport pada login 390 px dan Persediaan 834 px.
- R-17 PASS: angka riwayat berasal dari API; batas 200 dinyatakan, bukan arsip lengkap.
- R-18 PASS: tidak menambah testimonial.
- R-23 PASS: foto diminta pengguna; inisial logo tetap placeholder jujur.
- R-24 PASS: navigasi baru adalah toggle konten nyata, tidak memakai link kosong.
- R-25 PASS: putih pada scrim terburuk #6B6B6B 5,33:1; teks tab #686B72
  pada #F4F6FA 4,93:1, diuji dengan contrast-check.py.
- R-26 PASS: tombol stok/riwayat dan filter mengganti data terlihat; form login bekerja.
- R-27 PASS: status memuat, error dengan coba lagi, dan hasil pencarian kosong tersedia.
- R-28 PASS: tidak menambah FAQ.
- R-32 PASS: Space membuka riwayat, Enter mengaktifkan filter, fokus terlihat.
- R-33 PASS: perubahan sumber menggunakan apply_patch, bukan injeksi script.
- R-34 PASS: tidak ada toggle tema baru; light theme dipertahankan.
- R-35 PASS: build dan click-through login, navigasi riwayat, filter, pencarian dilakukan.
- R-36 PASS: tidak menambah klaim keamanan atau pengembalian QRIS otomatis.
- R-37 PASS: arah desain eksplisit dari mockup; dials tercatat di atas.
- R-38 PASS: data pengguna tidak ditulis ulang atau ditambah.
- R-01 PASS: scrim foto untuk keterbacaan, tidak menambah gradient/glow.
- R-04 PASS: ikon form login menunjukkan dokumen masuk, bukan ornamen generik baru.
- R-06 PASS: Urbanist mengikuti referensi; tidak menambah monospace display.
- R-07 PASS: tidak menambah grid/dot dekoratif.
- R-08 PASS: tidak menambah panah dekoratif di CTA.
- R-09 PASS: status/filter menyatakan keadaan nyata, tanpa badge marketing.
- R-10 PASS: tidak menambah glassmorphism.
- R-12 PASS: permukaan dan shadow lembut mengikuti arah yang sudah dicatat.
- R-13 PASS: tidak menambah glow.
- R-14 PASS: login foto/form dibedakan; riwayat memakai tabel untuk data berulang.
- R-19 PASS: tidak menambah animasi template.
- R-22 PASS: foto mesin espresso punya konteks kedai, tidak memakai ilustrasi generik.
- Liveliness PASS: dials eksplisit; foto/form dan judul riwayat menjadi fokus;
  whitespace memisahkan navigasi, pencarian, dan tabel; warna identitas untuk aksi;
  Urbanist dan kontrol rounded mengikuti motif referensi.
- C-1 PASS: alasan foto, posisi riwayat, dan istilah dicatat di ui-copy.md.
- C-2 PASS: kontrol baru memiliki handler nyata dan diuji.
- C-3 PASS: tidak menambah bagian promosi/pengisi template.
- C-4 PASS: loading, kosong, validasi wajib, desktop, tablet, dan ponsel diperiksa.
- C-5 PASS: tidak menambah statistik atau testimoni buatan.
- R-05 PASS: komposisi mengikuti tugas login dan tabel operasional.
- R-11 PASS: panel rounded, input pill, tabel dan foto memiliki peran berbeda.
- R-15 PASS: CTA menyebut tindakan, seperti Masuk dan Tambah bahan.
- R-16 PASS: copy baru tanpa jargon marketing.
- R-20 PASS: foto espresso dan istilah operasional menghubungkan UI ke kedai.
- R-21 PASS: tidak memaksakan dark mode.
- R-29 PASS: warna identitas pengguna tetap dipakai; tidak menambah palet baru.
- R-30 PASS: mengikuti mockup pengguna, bukan clone produk SaaS lain.
- R-31 PASS: keputusan utama dan alasannya tercatat di pedoman copy/desain.

## Batas

Tidak menguji ulang seluruh tindakan mutasi operasional. Pengujian responsive
adalah simulasi viewport browser, bukan pengujian tablet fisik. Menu di kolom
riwayat merupakan daftar menu pada pesanan sesuai API yang ada, bukan pemetaan
baru bahan ke masing-masing menu. Pemeriksaan backend/arsip lengkap di luar sesi ini.

![Login](login-photo-preview.png)

![Riwayat bahan](inventory-history-preview.png)
