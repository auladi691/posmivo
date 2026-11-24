# Verifikasi cetak dua tujuan

Tanggal: 24 Oktober 2026. Status: lokal pada branch `codex/local-hig-refinement`; belum commit, push, deploy, atau mengubah production.

## Cakupan

- Pengaturan menyediakan dua sakelar terpisah: struk pelanggan setelah pembayaran dan tiket staf saat pesanan disimpan.
- Judul tiket staf dapat diubah, dengan nilai awal `TIKET DAPUR / BARISTA`.
- Tagihan meja mengembalikan ID item yang baru ditambahkan. Cetak otomatis staf memakai ID tersebut agar penambahan berikutnya tidak mencetak ulang item lama.
- Pembayaran langsung dapat membuka struk pelanggan dan tiket staf. Pembayaran tagihan meja hanya membuka struk pelanggan karena tiket staf sudah dibuat saat pesanan dikirim.
- Jendela cetak dipesan saat tindakan pengguna dimulai, lalu diarahkan ke struk setelah API berhasil. Bila API gagal, jendela kosong ditutup. Bila browser memblokir popup, hasil transaksi tetap tampil bersama tombol cetak manual.
- Halaman cetak menunggu font dan gambar selesai dimuat, memanggil dialog cetak satu kali, lalu menutup jendela otomatis setelah dialog selesai.

## Verifikasi teknis

- API: 54 tes lulus, termasuk 28 tes integrasi pada database PostgreSQL sementara yang dibuat dan dihapus otomatis.
- Web: 59 tes lulus, termasuk empat tes baru untuk URL dua tujuan, filter item tiket staf, pengiriman ke dua jendela, serta fallback popup terblokir.
- Typecheck API dan Web, build API, serta build produksi Web lulus. Build Web memakai `NODE_ENV=production` dan direktori build terpisah agar server pengembangan tetap berjalan.
- Pemeriksaan browser lokal membuktikan server aktif dan UI Kasir tetap termuat. Halaman Pengaturan tidak diperiksa secara visual karena sesi pemilik lokal tidak tersedia; tidak ada kredensial atau PIN yang diubah untuk memaksakan akses.

## Batas perangkat

Browser web tidak memiliki API standar untuk memilih dua printer fisik secara otomatis tanpa dialog. Implementasi ini membuka dialog cetak untuk masing-masing tujuan. Cetak senyap ke printer pelanggan dan staf yang berbeda memerlukan detail printer dan koneksi fisik, lalu integrasi Android native, mode kiosk, atau print bridge lokal. Printer fisik, kertas 58/80mm, Bluetooth, USB, LAN, dan auto-cut belum diuji.

## Delivery Gate Anti Slop

- R-1 PASS: hanya palet dan token Posmivo yang sudah ada digunakan.
- R-2 PASS: kontrol baru memakai radius dan komponen Switch/Field bersama.
- R-3 PASS: tidak menambah gradient atau efek dekoratif.
- R-4 PASS: tidak menambah kartun, emoji, maskot, atau ikon ilustratif.
- R-5 PASS: pengaturan memakai fieldset fungsional, bukan tumpukan kartu dekoratif.
- R-6 PASS: struktur mengikuti panel Pengaturan yang sudah ada.
- R-7 PASS: judul tiket staf singkat dan dapat diubah.
- R-8 PASS: copy menjelaskan pelanggan, staf, otomatis, dan manual secara konkret.
- R-9 PASS: target, pemicu, dan fallback cetak disebut eksplisit.
- R-10 PASS: tidak menambah narasi promosi atau jargon.
- R-11 PASS: tidak memakai pola judul klise.
- R-12 PASS: tidak ada heading dekoratif yang mengulang konteks.
- R-13 PASS: tidak ada tanda hubung panjang dalam copy baru.
- R-14 PASS: label bukan fragmen kabur.
- R-15 PASS: aksi manual bernama Cetak struk, Cetak tiket staf, Cetak tagihan, dan Tiket staf.
- R-16 PASS: judul tiket tidak memakai serif dekoratif atau italic.
- R-17 PASS: tidak ada teks dekoratif oversized.
- R-18 PASS: tipografi mengikuti skala dan font aplikasi.
- R-19 PASS: tidak menambah font baru.
- R-20 PASS: tidak memakai tipografi monospaced selain struk cetak yang sudah ada.
- R-21 PASS: toggle memakai layout yang sama dengan fitur operasional.
- R-22 PASS: hierarki tetap identitas, pengaturan cetak, pembayaran, meja, diskon, stok.
- R-23 PASS: fitur dua printer diminta eksplisit oleh pemilik.
- R-24 PASS: sakelar terhubung ke perilaku cetak dan bukan dekorasi.
- R-25 PASS: otomatis aktif dari aksi pengguna dan memiliki manual fallback.
- R-26 PASS: tes mencakup URL, item baru, dua jendela, dan popup terblokir.
- R-27 PASS: loading mengikuti transaksi; blocked popup dan API error memiliki state berbeda.
- R-28 PASS: perubahan tidak memuat library berat atau aset baru.
- R-29 PASS: copy mengacu pada transaksi, pelanggan, dapur, barista, dan perangkat.
- R-30 PASS: tidak ada pola testimonial atau marketing palsu.
- R-31 PASS: perubahan terbatas pada alur cetak dan pengaturannya.
- R-32 PASS: tidak menambah aset visual.
- R-33 PASS: tidak ada sumber gambar atau aset eksternal baru.
- R-34 PASS: tidak ada anotasi, panah, atau penjelas dekoratif.
- R-35 PASS: tidak mengklaim verifikasi printer fisik; batas web disebut eksplisit.
