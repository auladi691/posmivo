# Verifikasi motion dan logo

21 Oktober 2026. Cakupan hanya perubahan motion CSS dan presentasi logo, bukan audit ulang seluruh aplikasi. Anti Slop during; ENERGY 2 / RHYTHM 2 / MOTION 2.

## Hasil

- 25 tes web lulus, termasuk empat tes logo: aset bawaan, logo kustom, URL tidak valid, dan tanpa logo. Typecheck dan diff check lulus.
- Browser dalam aplikasi: drawer dan dropdown terbuka; Escape pada dropdown mengembalikan fokus ke pemilih outlet; Escape pada drawer mengembalikan fokus ke Buka menu.
- Sakelar grafik diuji mati dan hidup, lalu dikembalikan hidup. Tidak ada transaksi, pembayaran, stok, atau pengaturan produksi yang diubah.
- Logo navigasi termuat 88 × 88px, login 104 × 104px. Gambar tetap utuh, garis tipis tepi screenshot disembunyikan hanya pada aset Posmivo bawaan.
- Screenshot navigasi: [bukti](logo-navigation-2026-10-21.png). Login diperiksa langsung. Lebar dokumen dan viewport sama-sama 902px. Override ukuran ponsel tidak terkonfirmasi, sehingga pengujian 390px tidak diklaim; override sudah direset.
- Source reduced motion mematikan animasi elemen/pseudo-element/backdrop dan perpindahan tombol. Preferensi OS tersebut belum diemulasi langsung.
- Animasi masuk saja, 120–220ms. Penutupan segera. Tidak ada library baru, animasi berulang, atau animasi kartu data pasif.
- Belum menjalankan build ulang pada perubahan ini. Belum commit/push/deploy.

## Delivery gate perubahan ini

- R-01 PASS: tidak menambah gradient.
- R-02 PASS: tidak menambah copy dengan em dash.
- R-03 TERBATAS: layout 902px diperiksa; ponsel perlu pemeriksaan lanjutan.
- R-04 PASS: tidak menambah ikon dekoratif.
- R-05 PASS: komposisi POS dipertahankan.
- R-06 PASS: tidak mengubah typeface tanpa persetujuan.
- R-07 PASS: tidak menambah pola latar.
- R-08 PASS: chevron berputar sesuai status dropdown.
- R-09 PASS: tidak menambah badge.
- R-10 PASS: tidak menambah kaca/transparansi permanen.
- R-11 PASS: radius kontrol dan panel tetap; logo tanpa bingkai dekoratif.
- R-12 PASS: transisi memakai shadow kontrol yang sudah ada.
- R-13 PASS: tidak menambah glow.
- R-14 PASS: tidak menambah grid kartu.
- R-15 PASS: label aksi yang sudah ada dipertahankan.
- R-16 PASS: tidak menambah buzzword.
- R-17 PASS: tidak mengubah atau mengarang data.
- R-18 PASS: tidak menambah testimoni.
- R-19 PASS: motion hanya membantu masuknya panel dan perubahan kontrol; reduced motion tersedia di CSS.
- R-20 PASS: memakai logo Posmivo asli.
- R-21 PASS: tema terang tetap.
- R-22 PASS: tidak membuat ilustrasi pengganti logo.
- R-23 PASS: aset asli tidak diedit; logo kustom tidak terkena clipping tepi screenshot.
- R-24 PASS: tidak mengubah tautan.
- R-25 PASS: pasangan warna utama tidak berubah; outline fokus tidak dianimasikan.
- R-26 PASS: tidak menambah kontrol palsu.
- R-27 PASS: fallback logo tetap ada; tes missing/invalid lulus, network failure belum disimulasikan.
- R-28 PASS: tidak menambah FAQ.
- R-29 PASS: token motion dipusatkan di stylesheet bersama.
- R-30 PASS: identitas mengikuti Posmivo, bukan identitas mockup bakery.
- R-31 PASS: alasan motion dan logo dicatat di panduan desain.
- R-32 PASS: Escape/fokus diuji; ukuran tombol tutup tetap 44px.
- R-33 PASS: perubahan melalui source patch.
- R-34 PASS: tidak menambah tema atau toggle tema.
- R-35 TERBATAS: unit/typecheck dan interaksi di atas lulus; animasi dialog generik, perangkat tablet fisik, dan reduced motion OS belum diuji langsung.
- R-36 PASS: batas verifikasi dinyatakan, tidak mengklaim deployment.
- R-37 PASS: arah desain dinyatakan sebelum perubahan.
- R-38 PASS: tidak menambah data demo.
- C-1 PASS: motion berhubungan dengan interaksi, logo diberi ruang agar tidak berdesakan.
- C-2 PASS: tidak mengubah handler bisnis.
- C-3 PASS: tidak menambah elemen dekoratif.
- C-4 TERBATAS: cakupan browser dinyatakan di atas.
- C-5 PASS: klaim dibatasi bukti tes dan screenshot.

Liveliness: fokus konten, whitespace, warna Posmivo, dan identitas dipertahankan. Motion tidak dipasang pada KPI pasif. Consistency locks mengikuti docs/design-direction.md. Penilaian font dan feedback dari permintaan berikutnya masih rekomendasi, bukan perubahan implementasi.
