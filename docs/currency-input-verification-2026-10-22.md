# Verifikasi input uang, 22 Oktober 2026

Ruang lingkup: web POS lokal. Desain mengikuti Posmivo Design System dan Anti Slop DURING yang dipilih dalam sesi. Design Read: input operasional kasir tablet, gaya Posmivo yang tenang dan jelas, ENERGY 2 / RHYTHM 2 / MOTION 2.

## Perubahan dan alasan

- Keypad numeric mengurangi perpindahan dari huruf ke angka pada tablet. Format ribuan membantu membaca nominal sambil mengetik.
- Nilai tampilan Indonesia terpisah dari nilai FormData agar `25.000` dikirim sebagai `25000`. Nilai database bertitik desimal dibaca melalui jalur yang berbeda dari teks yang diketik.
- Biaya bahan mempertahankan presisi empat desimal dengan koma dan keypad decimal. Harga/tunai mengikuti batas integer API, maksimal 100.000.000.
- Pilihan Kas masuk/Kas keluar menggantikan pengetikan tanda minus. Nilai keluar dikirim negatif sesuai kontrak API.
- Komponen input bersama mempertahankan warna, font, radius, jarak, fokus dan tinggi input. Tidak ada aset, navigasi, atau dekorasi baru.

## Bukti pengujian

- 40 tes web lulus. Tes baru memeriksa format database `31400.00`, penyimpanan angka mentah melalui FormData, penghapusan seluruh isi, presisi biaya, input huruf/eksponen/negatif, batas nominal, minimum pembayaran, dan kursor saat edit di tengah.
- Typecheck dan build produksi web lulus. `git diff --check` lulus.
- Edit Americano menampilkan harga tersimpan `31.400`, tidak berubah menjadi kelipatan seratus.
- Input `25000` menjadi `25.000`, atribut inputmode numeric, tinggi 50px.
- Backspace tepat setelah pemisah pada `25.000` menghapus digit sebelumnya menjadi `2.000`, dengan kursor tetap dekat lokasi edit.
- Form menu dengan `1e5` menampilkan validasi angka; kosong menampilkan `Masukkan nominal.` Keduanya mencegah simpan.
- Form kas awal: `500000` tampil `500.000`, dibatalkan tanpa membuka shift.
- Quote keranjang yang sudah ada: total 67.000, input 100.000 menampilkan kembalian 33.000. Input 50.000 dan klik konfirmasi menampilkan minimum 67.000, tidak mencatat pembayaran.
- Pergantian Tunai ke QRIS lalu kembali mempertahankan nominal dan kembalian yang sesuai.
- Diskon `1e5` menampilkan error setelah keluar dari isian dan menonaktifkan Periksa & bayar. Dikembalikan ke 0, tombol kembali aktif. Dua item keranjang tetap sama.
- Dialog menu pada 834px dan 320px tidak membuat overflow dokumen. Escape menutup dialog dan mengembalikan fokus. Log browser tidak memuat error pada pemeriksaan akhir.
- Screenshot: [form harga tablet](currency-input-tablet-2026-10-22.jpg), [form pembayaran tablet](currency-payment-tablet-2026-10-22.jpg).

Tidak ada menu, bahan, shift, transaksi, pembayaran, atau pengaturan yang disimpan selama uji browser ini. Dua item keranjang yang sudah ada tetap dipertahankan. Pemilih arah kas diuji melalui pemeriksaan wiring kode; tidak mencatat mutasi kas uji.

## Delivery Gate Anti Slop

Penilaian terbatas pada perubahan input ini dan formulir yang terdampak.

- R-02 PASS: teks baru tidak memakai em dash.
- R-03 PASS: dialog 320px/834px tanpa overflow, kontrol 50px.
- R-17 PASS: total dan kembalian berasal dari quote aktual.
- R-18 PASS: tidak menambah testimonial atau identitas orang.
- R-23 PASS: tidak menambah aset visual atau navigasi.
- R-24 PASS: navigasi yang ada dipertahankan.
- R-25 PASS: contrast-check.py menghitung teks #252923/putih 14,79:1, error #AF3030/#FFF2F2 5,85:1, fokus #294B38/putih 9,73:1.
- R-26 PASS: input memformat, validasi menghalangi submit salah, kembalian berubah, metode bayar berpindah.
- R-27 PASS: kosong dan invalid memiliki feedback inline; state loading/error form dan permintaan API yang ada dipertahankan.
- R-28 PASS: tidak menambah FAQ.
- R-32 PASS: input tetap native, label terhubung, fokus terlihat, Escape menutup.
- R-33 PASS: perubahan ditulis dengan apply_patch dan diformat Prettier.
- R-34 PASS: memakai tema terang Posmivo yang sama, tidak menambah tema.
- R-35 PASS: build/test/typecheck dan click-through dicatat di atas.
- R-36 PASS: tidak menambah klaim keamanan, pelanggan, atau performa.
- R-37 PASS: arah Posmivo dibaca sebelum penyempurnaan, dial 2/2/2 dipertahankan.
- R-38 PASS: data tampilan bersumber dari menu/quote aktual; contoh nominal dinyatakan sebagai input uji.
- R-01 PASS: warna merek yang ada dipertahankan untuk fokus.
- R-04 PASS: tidak menambah ikon.
- R-06 PASS: Inter yang disetujui tetap dipakai untuk angka dan label.
- R-07 PASS: tidak menambah pola latar.
- R-08 PASS: tidak menambah panah dekoratif.
- R-09 PASS: tidak menambah badge.
- R-10 PASS: tidak menambah glassmorphism.
- R-12 PASS: shadow hanya dialog yang sudah ada.
- R-13 PASS: tidak menambah glow.
- R-14 PASS: tidak menambah kartu fitur.
- R-19 PASS: mempertahankan motion singkat komponen, tidak menambah loop.
- R-22 PASS: tidak menambah ilustrasi.
- Liveliness PASS: dial 2/2/2, nominal dan aksi bayar menjadi fokus dialog; jarak memisahkan label, angka, dan aksi; aksen hijau Posmivo tetap terarah pada aksi utama.
- C-1 PASS: keypad dan grouping mendukung kecepatan input dan keterbacaan nominal.
- C-2 PASS: input dan pilihan terhubung ke nilai form/payload nyata.
- C-3 PASS: penambahan terbatas pada kebutuhan input harga, pembayaran, dan kas.
- C-4 PASS: kosong/invalid/disabled ditangani, presisi biaya dan format database dipertahankan, keyboard dan lebar kecil diperiksa.
- C-5 PASS: tidak menambah data atau klaim fiktif.
- R-05 PASS: struktur form operasional tetap mengikuti data yang perlu diisi.
- R-11 PASS: radius token input yang sama digunakan.
- R-15 PASS: aksi spesifik Simpan, Buka shift, dan Konfirmasi pembayaran tetap dipakai.
- R-16 PASS: tidak menambah buzzword.
- R-20 PASS: identitas hijau/Inter Posmivo tetap konsisten.
- R-21 PASS: tema terang yang disetujui untuk operasional kedai dipertahankan.
- R-29 PASS: tidak menambah warna di luar token merek/status.
- R-30 PASS: tidak meniru produk lain.
- R-31 PASS: alasan keputusan dicatat di bagian perubahan.

## Batas dan status

Keypad numerik adalah petunjuk HTML untuk keyboard perangkat. Kemunculan dan susunan keyboard Android/iPad fisik belum diuji melalui browser desktop. Tidak mengklaim pengujian keyboard menutupi viewport pada perangkat asli. Native Android belum menerima format ini. Kode masih lokal dan belum dipush pada sesi input nominal ini.
