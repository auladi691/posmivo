# Penyempurnaan dashboard dan login

13 Oktober 2026. Perubahan lokal setelah commit 50dabc2.

## Keputusan desain

Revisi copy setelah masukan pengguna: login tidak lagi menampilkan penjelasan
huruf besar/kecil atau penjelasan peran akun. Judul "Masuk" diikuti instruksi
"Masukkan email dan kata sandi akun Anda." Bantuan cukup mengarahkan pengguna
yang lupa kata sandi atau belum memiliki akun ke pemilik kedai. Petunjuk minimal
8 karakter hanya dirender pada setup; aria-describedby hanya menunjuk teks yang
benar-benar tampil. Teks sesi berakhir tidak lagi memuat klaim penyimpanan transaksi.
Pemeriksaan copy Anti Slop PASS: langsung, sesuai fitur, tanpa klaim baru atau
penjelasan teknis yang terus terlihat. Tes web 13/13 dan TypeScript lulus kembali.
Verifikasi browser revisi copy PASS: teks baru tampil, petunjuk lama hilang,
tombol mata tetap mengubah tipe input, dan tidak ada aria-describedby menggantung.
Screenshot login diperbarui. Server web lokal yang tidak merespons dijalankan ulang;
API tetap aktif dan tidak ada data bisnis yang diubah.

Mengikuti arahan pengguna: Clean Soft Minimalism, ENERGY 2 / RHYTHM 2 / MOTION 1.
Dashboard menjawab dua kebutuhan: membaca hasil penjualan periode terpilih dan
mengetahui kondisi operasional saat ini. Angka utama memakai rupiah langsung,
tanggal pembanding jelas, dan tanpa persentase buatan ketika pembanding nol.
Penjelasan berulang di kartu serta rangkuman grafik yang menduplikasi kartu dihapus.
Rincian harian tetap tersedia melalui disclosure.

Kondisi kedai ditempatkan di sebelah grafik: shift, resep menu, dan stok minimum.
Menu terlaris serta pesanan terbaru berada di bagian berikutnya. Produk terlaris
tetap terlihat ketika grafik disembunyikan. Kondisi saat ini dan aktivitas terbaru
dibedakan secara eksplisit dari filter periode penjualan.

Form login dibatasi lebar 400 px untuk menjaga keteraturan label dan input.
Tombol mata 44 px memiliki nama aksesibel, aria-pressed, type=button, dan mengubah
type input tanpa mengirim form. Bantuan akun mengarahkan ke pemilik sesuai fitur
pengaturan akun yang tersedia. Tidak menambah link reset password yang belum ada.

## Bukti dan batas pemeriksaan

- PASS TypeScript lima paket setelah implementasi awal.
- PASS build produksi web setelah implementasi awal.
- PASS periode Hari ini memperlihatkan nilai kosong dan tanggal pembanding yang sesuai.
- PASS switch grafik menyembunyikan grafik dan mempertahankan kondisi kedai/menu terlaris.
- PASS metrik pesanan dan disclosure rincian harian berfungsi di browser.
- PASS lebar dokumen sama dengan viewport 390 px dan 834 px pada dashboard.
- PASS pemeriksaan kode: fitur katalog/persediaan menghormati feature flags;
  tombol pesanan memakai izin catalog.read sesuai navigasi yang ada.
- PASS kontras teks sekunder #686B72 pada putih 5,34:1.
- PASS kontras batas input #858890 pada putih 3,55:1 untuk komponen non-teks.
- PASS pengujian ulang web: 13 test lulus dan TypeScript web lulus.
- PASS login pemilik: tombol Masuk memperlihatkan Memeriksa akun, lalu membuka
  Ringkasan kedai dengan data yang ada.
- PASS eye toggle: klik mengubah input password menjadi text, Space mengembalikan
  ke password, tanpa mengirim form. Pengujian memakai teks dummy, bukan sandi asli.
- PASS keyboard: Tab dari input sandi menuju tombol mata dengan outline solid 3 px.
- PASS form kosong: field email required berstatus invalid; tidak masuk ke dashboard.
- PASS layout akhir login dan dashboard: desktop, tablet 834 x 1112, dan ponsel
  390 x 844. Lebar dokumen sama dengan viewport pada dua ukuran pengujian responsif.
- PASS tombol Buka kasir membuka Kasir: pesanan baru; Kelola shift membuka Shift & kas;
  Periksa menu & resep membuka Menu & resep; Lihat persediaan membuka Persediaan;
  Lihat pesanan membuka Pesanan. Pengujian navigasi tidak membuat transaksi.
- PASS console browser tidak mencatat warning/error selama pengujian lanjutan.
- Screenshot final: [dashboard](dashboard-refinement-preview.png) dan
  [login](login-refinement-preview.png), keduanya dari aplikasi lokal yang berjalan.

Penghalang browser sebelumnya sudah ditelusuri: server lokal berhenti sehingga tab
lama menjadi halaman error browser. Server dijalankan kembali dan aplikasi HTTP
normal dapat dibuka tanpa mengubah kebijakan keamanan browser.

Batas pengujian: tombol CapsLock sintetis pada browser tidak mengaktifkan status
lock sistem. Handler getModifierState dan penghapusan peringatan saat blur diperiksa
pada kode, tetapi respons terhadap Caps Lock keyboard fisik belum diverifikasi.
Tidak menguji ulang setup pemilik pertama karena database sudah terisi, dan tidak
mengubah password atau membuat transaksi untuk pengujian.

## Anti Slop: pemeriksaan akhir untuk perubahan ini

- PASS R-02: copy baru memakai bahasa Indonesia langsung dan tidak menambah em dash.
- PASS R-03: pemeriksaan screenshot dan lebar dokumen pada 390/834 px tidak menemukan overflow.
- PASS R-17/R-18/R-36/R-38: angka berasal dari pesanan tersimpan; tidak menambah statistik atau testimonial buatan.
- PASS R-23: foto login yang telah tersedia dipertahankan sesuai permintaan pengguna; tidak membuat aset identitas baru.
- PASS R-24/R-26: tujuan tombol dashboard dan login diuji seperti daftar di atas; tidak menambah tautan reset palsu.
- PASS R-25: kontras teks sekunder 5,34:1 dan batas input 3,55:1; warna aksi mengikuti tema identitas yang sudah diuji.
- PASS R-27: keadaan kosong diuji dengan Hari ini, loading diamati saat login/navigasi, serta error dan retry diperiksa pada kode.
- PASS R-28: tidak menambahkan FAQ.
- PASS R-32: label form terhubung, tombol mata dapat dioperasikan dengan Space, serta fokus keyboard terlihat.
- PASS R-33: perubahan dilakukan langsung pada sumber, bukan melalui skrip penggantian CSS.
- PASS R-34/R-21: mempertahankan light theme sesuai referensi pengguna; tidak menambahkan toggle tema yang belum berfungsi.
- PASS R-35: build produksi dan tes lulus; interaksi baru dicatat satu per satu, dengan batas pengujian di atas.
- PASS R-37: mengikuti Clean Soft Minimalism dan arahan dashboard ringkas dari pengguna.
- PASS R-01/R-04/R-06: aksen mengikuti identitas kedai; ikon membedakan metrik; Urbanist mengikuti referensi.
- PASS R-07/R-08/R-10/R-13/R-19/R-22: tidak menambah pola latar, panah dekoratif, kaca, glow, animasi berulang, atau ilustrasi generik.
- PASS R-09/R-12/R-14: badge menyatakan perubahan/status nyata; bayangan memisahkan panel; kartu hanya untuk metrik yang sebanding.
- PASS liveliness: ENERGY 2 / RHYTHM 2 / MOTION 1; angka dan grafik menjadi fokus dashboard,
  form menjadi fokus login; jarak memisahkan kelompok informasi; foto espresso dan
  tipografi mempertahankan konteks kedai tanpa menambah dekorasi.
- PASS C-1/C-3/R-05/R-20/R-31: alasan komposisi dicatat di atas; informasi berulang dihapus,
  rincian sekunder disimpan dalam disclosure, dan setiap panel memiliki kebutuhan operasional.
- PASS C-2/C-4/C-5: kontrol utama berfungsi; breakpoint dan state diperiksa sesuai bukti;
  tidak ada klaim keberhasilan yang menggantikan data nyata.
- PASS R-11/R-15/R-16/R-29/R-30: radius panel berbeda dari kontrol pill, CTA menyebut tujuan,
  tidak ada jargon pemasaran, warna status dibatasi pada fungsi, dan referensi berasal dari pengguna.

Anti Slop digunakan untuk alasan komposisi, kontras, copy ringkas, keadaan kosong,
dan keyboard. Hasil visual akhir masih menunggu penilaian pengguna.
Tidak mengubah data bisnis, autentikasi backend, role, atau aturan pembayaran.
