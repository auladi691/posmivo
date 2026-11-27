# Verifikasi identitas Posmivo

14 Oktober 2026, Asia/Jakarta. Lingkup: aplikasi web lokal dan identitas kedai lokal.
Belum commit, push, atau deploy ke Vercel. Ini bukan pengujian APK Android.

## Hasil

- Nama kedai dan outlet lokal: Posmivo Coffee & Resto. Kode outlet MAIN tetap.
- Logo asli pemilik digunakan pada login dan navigasi. Tidak menggambar ulang logo.
- Aksen hijau #294B38, kanvas putih hangat, Urbanist, radius kontrol 12px dan panel 18–24px.
- Pengaturan identitas tetap sumber data; warna khusus pengguna masih didukung.
- Alamat Cibadak dan tautan Maps tersimpan pada pengaturan. Alamat diverifikasi dari
  [lokasi yang diberikan pemilik](https://share.google/2R2ssGG001D4lqy0Z), bukan ditebak.
- Foto kopi yang sudah ada di workspace dipertahankan. Tidak diklaim sebagai foto
  produk/lokasi Posmivo. Poster asli disimpan terpisah sebagai referensi.
- Pemilik dapat mengubah nama outlet tanpa mengubah ID/kode. Riwayat transaksi
  dan snapshot pengaturan struk lama tidak ditulis ulang.

## Pemeriksaan

- PASS: 10 tes contracts, 14 tes web, 19 tes API; tes API memakai database terisolasi.
- PASS: pemeriksaan tipe web/API dan build produksi web.
- PASS: API menolak logo tidak aman; menerima logo bawaan dan HTTPS yang valid.
- PASS: tes nama outlet mencakup owner, cashier 403, ID tidak ditemukan 404,
  nama kosong 400, serta kode outlet yang tidak berubah.
- PASS: simpan pengaturan melalui browser dengan nilai yang sama selesai; form
  nama outlet terbuka dengan nilai tersimpan dan tertutup setelah simpan.
- PASS: navigasi memperlihatkan logo asli, nama Posmivo, dan pilihan outlet Posmivo.
- PASS: ringkasan dan kasir tablet 834px memakai aksen hijau; lebar dokumen 834px.
- PASS: login desktop 1440px, tablet 834px, ponsel 390px tanpa overflow horizontal.
  Ponsel menyembunyikan foto agar form langsung terlihat; desktop/tablet dua kolom.
- PASS: tombol mata mengubah password ke text; Space mengembalikannya ke password.
  Form kosong ditolak dan fokus menuju email; fokus berbingkai terlihat.
- PASS: foto dan logo termuat (naturalWidth > 0).
- PASS: kontras hijau/putih 9,73:1, teks sekunder/putih 5,48:1,
  teks sekunder/kanvas 5,10:1, batas input/latar input 3,37:1.
- Console tidak memperlihatkan error aplikasi; ada dua peringatan Fast Refresh
  tentang reload penuh ketika berkas komponen diedit, khusus lingkungan development.
- Tidak membuat pesanan, mengubah stok, mengganti password, atau mengubah cloud.

## Bukti visual

- `posmivo-login-preview.png` (arsip lokal sebelum migrasi Velodrome)
- `posmivo-login-mobile.png` (arsip lokal sebelum migrasi Velodrome)
- `posmivo-dashboard-preview.png` (arsip lokal sebelum migrasi Velodrome)

## Anti Slop delivery gate

Gate ini menilai perubahan identitas di atas, bukan sertifikasi seluruh produk.
Arah: clean operational UI, hijau dari poster pemilik, foto kiri/form kanan,
logo asli, informasi singkat. Panduan lengkap: [arah desain](design-direction.md).

- PASS R-02: copy baru tidak menggunakan em dash; instruksi login satu kalimat.
- PASS R-03: lebar dokumen sama dengan viewport pada ukuran yang dicatat di atas.
- PASS R-17: angka dashboard berasal dari transaksi tersimpan, tidak membuat angka demo baru.
- PASS R-18: tidak menambahkan testimonial atau avatar orang rekaan.
- PASS R-23: logo/poster berasal dari lampiran pemilik; foto workspace dipertahankan tanpa klaim asal baru.
- PASS R-24: navigasi yang diperiksa membuka pengaturan, ringkasan, kasir, dan keluar.
- PASS R-25: rasio kontras perubahan warna dicatat di atas; warna khusus diuji unit test.
- PASS R-26: kontrol baru Ubah nama/Simpan nama dan pengaturan identitas berfungsi di browser/API.
- PASS R-27: keadaan kasir kosong, navigasi loading, validasi kosong diamati; error API diuji otomatis.
- PASS R-28: tidak menambahkan FAQ.
- PASS R-32: tombol mata berfungsi dengan Space; validasi memindahkan fokus ke email, outline terlihat.
- PASS R-33: perubahan ditulis langsung pada berkas sumber, bukan skrip tambal CSS.
- PASS R-34: tetap satu light theme; tidak menambah toggle tema kosong.
- PASS R-35: build, tes, dan click-through perubahan dicatat pada bagian pemeriksaan.
- PASS R-36: tidak menambah klaim keamanan, performa, atau kepatuhan.
- PASS R-37: arah Posmivo disetujui pengguna sebelum implementasi; referensi bakery hanya untuk kerapian layout.
- PASS R-38: alamat bersumber Maps pemilik; tidak menambahkan jam buka/nomor telepon yang tidak diketahui.
- PASS R-01: aksen hijau solid untuk aksi/seleksi; tidak menambah glow/gradien dekoratif.
- PASS R-04: ikon yang dipertahankan bermakna fungsi kasir, metrik, navigasi, dan visibilitas sandi.
- PASS R-06: Urbanist dipertahankan sesuai referensi pengguna, tanpa monospace atau label uppercase dekoratif.
- PASS R-07: kanvas putih hangat polos, tanpa grid/dot pattern dekoratif.
- PASS R-08: tidak menambahkan panah dekoratif ke tombol.
- PASS R-09: pill digunakan untuk status/kategori nyata, bukan klaim pemasaran.
- PASS R-10: tidak menambahkan panel kaca atau blur berlapis.
- PASS R-12: bayangan tipis memisahkan kontrol/panel; foto tidak diberi shadow berat.
- PASS R-13: tidak menambahkan glow.
- PASS R-14: foto/form mempunyai fungsi dan proporsi berbeda; kartu KPI dipertahankan untuk angka sebanding.
- PASS R-19: tidak menambahkan animasi dekoratif atau perulangan.
- PASS R-22: tidak menambahkan ilustrasi generik; foto kopi menghubungkan login dengan konteks kedai.
- PASS dials: ENERGY 2 / RHYTHM 2 / MOTION 1 ditetapkan dalam panduan.
- PASS kesesuaian dials: aksen terbatas, kelompok berjarak, tidak menambah motion dekoratif.
- PASS focal point: form login, angka/grafik ringkasan, dan menu/tagihan kasir menjadi fokus sesuai tugas.
- PASS whitespace: jarak memisahkan identitas, input, aksi, dan bantuan pada login.
- PASS accent: hijau menjadi aksen utama; warna merah/hijau status tetap bermakna semantik.
- PASS motif: logo asli, hijau hutan, putih hangat, dan Urbanist berulang di login/navigasi/aplikasi.
- PASS Design Read: tujuan operasional dan karakter merek dicatat sebelum perubahan pada panduan/komunikasi kerja.
- PASS C-1: alasan warna dari poster, font dari referensi, foto dari konteks kedai dicatat eksplisit.
- PASS C-2: tidak menambahkan kontrol mati; penyimpanan pengaturan/nama outlet dibuktikan.
- PASS C-3: tidak menambah section promosi; login tetap identitas, form, dan bantuan.
- PASS C-4: breakpoint dan keyboard perubahan diuji sesuai ruang lingkup di atas.
- PASS C-5: tidak membuat klaim foto asli Posmivo atau angka pertumbuhan buatan.
- PASS R-05: komposisi mengikuti kerja POS, bukan template landing page.
- PASS R-11: radius kontrol 12px berbeda dari panel 18–24px dan pill status.
- PASS R-15: CTA spesifik: Masuk, Ubah nama, Simpan nama outlet, Simpan pengaturan kedai.
- PASS R-16: tidak menambahkan jargon pemasaran.
- PASS R-20: palet mengikuti poster Posmivo dan logo pemilik; tidak menyamakan merek dengan bakery biru.
- PASS R-21: light theme dipertahankan sesuai kebutuhan POS dan arahan pengguna.
- PASS R-29: palet dibatasi hijau hutan, putih hangat, charcoal; warna status didokumentasikan terpisah.
- PASS R-30: memakai referensi pengguna sebagai arah kerapian, bukan menyalin merek produk lain.
- PASS R-31: alasan keputusan utama tercatat pada panduan desain.

## Batas

Belum menguji tablet fisik, Caps Lock fisik, aplikasi Android native, atau deployment.
Tidak menguji ulang semua transaksi/fitur lama hanya karena warna komponen bersama berubah.
Penilaian akhir kesesuaian visual tetap oleh pemilik. Foto yang benar-benar berasal
dari Posmivo dapat menggantikan foto workspace setelah tersedia aset yang disetujui.
