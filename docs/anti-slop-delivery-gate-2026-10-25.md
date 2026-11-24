# Anti Slop Delivery Gate

Tanggal: 25 Oktober 2026  
Mode: during, session override  
Design Read: POS Posmivo untuk pemilik, kasir, dan staf; tenang, premium, taktil; ENERGY 1 / RHYTHM 2 / MOTION 1; hijau Posmivo untuk aksi, glass hanya untuk navigasi dan overlay.

## Block 1: Hard Gate

- R-02 PASS: pencarian pada UI dan dokumen redesign tidak menemukan em dash.
- R-03 PASS: Playwright mengukur lebar dokumen sama dengan viewport pada 1280px dan 390px; kasir 768px juga tidak meluber.
- R-17 PASS: semua KPI berasal dari API lokal; tidak ada statistik pemasaran buatan.
- R-18 PASS: tidak ada testimonial atau avatar fiktif.
- R-23 PASS: logo dan foto memakai aset Posmivo yang diberikan; tidak ada aset visual baru yang dibuat tanpa permintaan.
- R-24 PASS: setiap item drawer membuka halaman nyata yang berhasil dirender dalam click-through.
- R-25 PASS: delapan pasangan warna diuji; rasio terendah 5,29:1 dan seluruhnya lulus AA untuk teks normal.
- R-26 PASS: kontrol memakai event nyata atau href; dialog, filter, tab, drawer, unduh, keypad, dan navigasi diperiksa lewat browser atau test.
- R-27 PASS: komponen loading, empty, notice/error, disabled, dan feedback sukses tersedia; state terisi dan kosong diperiksa.
- R-28 PASS: aplikasi tidak memiliki FAQ.
- R-32 PASS: Tab menghasilkan focus ring 3px dengan offset 2px; Escape menutup dialog yang diperiksa.
- R-33 PASS: perubahan ditulis langsung pada source dengan patch; tidak ada script rewrite CSS yang disimpan.
- R-34 PASS: tidak ada theme toggle atau dark mode yang diklaim.
- R-35 PASS: aplikasi dijalankan dan dibangun; seluruh halaman utama dibuka; kontrol aman lintas form, filter, dialog, tab, download, serta scroll diperiksa; test otomatis lulus.
- R-36 PASS: tidak ada klaim keamanan, kepatuhan, performa, atau pelanggan yang dibuat.
- R-37 PASS: design direction dan dials dinyatakan sebelum edit serta dicatat di dokumen sistem.
- R-38 PASS: isi produk, pengguna, transaksi, dan metrik berasal dari data lokal yang sudah ada; tidak ada konten realistis baru yang difabrikasi.

## Block 2: Purpose Gate

- R-01 PASS: tidak ada gradient atau glow pada source redesign; garis grafik memakai warna merek karena menunjukkan data.
- R-04 PASS: ikon menggunakan SVG spesifik fungsi untuk penerimaan, pesanan, rata-rata, laba, navigasi, dan kontrol.
- R-06 PASS: system UI dipilih untuk startup ringan dan rasa native tablet; tidak ada monospace besar atau tracking dekoratif.
- R-07 PASS: tidak ada background grid, blueprint, atau dot pattern.
- R-08 PASS: hanya aksi keluar memakai simbol arah sebagai penanda meninggalkan sesi; CTA lain tidak dihiasi panah.
- R-09 PASS: pill terbatas pada status, filter, dan segmentasi yang memang membutuhkan pengelompokan state.
- R-10 PASS: glass dibatasi pada top bar, drawer, dialog, dropdown, toast, dan bar aksi yang tidak tampil bersamaan sebagai lapisan konten.
- R-12 PASS: shadow kartu sangat tipis; shadow kuat hanya untuk elemen mengambang dan overlay.
- R-13 PASS: tidak ada glow.
- R-14 PASS: KPI seragam untuk perbandingan angka; panel dashboard dan halaman lain mengikuti kebutuhan konten yang berbeda.
- R-19 PASS: motion 120/180/240ms hanya memberi hover, press, drawer, dan feedback; reduced motion mematikannya.
- R-22 PASS: empty-state SVG adalah objek kopi, struk, inventaris, pencarian, dan penjualan yang spesifik pada POS Posmivo.

## Block 3: Liveliness

- Dials PASS: ENERGY 1 / RHYTHM 2 / MOTION 1 tertulis di design direction dan design system.
- Konsistensi dials PASS: komposisi tenang, variasi ritme antar dashboard/kasir/tabel, dan motion rendah terlihat pada screenshot.
- Focal point PASS: login berfokus pada PIN, dashboard pada KPI, kasir pada katalog/pesanan, halaman operasional pada judul dan aksi utama.
- Whitespace PASS: ruang memisahkan heading, kontrol, data, dan tindakan; bukan ruang kosong dekoratif.
- Accent PASS: hijau Posmivo dipakai untuk aksi dan pilihan utama, tidak pada semua permukaan.
- Identity motif PASS: logo Posmivo, hijau hutan, foto kopi, garis tipis, serta panel solid yang tenang berulang lintas layar.
- Design Read PASS: dinyatakan sebelum implementasi lanjutan dan dicatat di bagian atas laporan ini.

## Block 4: Craftsmanship dan Quality Locks

- C-1 PASS: keputusan utama memiliki alasan pada audit, design direction, atau design system.
- C-2 PASS: tidak ditemukan kontrol dekoratif tanpa perilaku; click-through dan test komponen lulus.
- C-3 PASS: setiap bagian mewakili tugas kasir, data, pengaturan, atau feedback yang nyata.
- C-4 PASS: state kosong/terisi/loading/error, keyboard, reduced motion, empat viewport, serta overflow tabel diperiksa; batas perangkat fisik dicatat.
- C-5 PASS: tidak ada testimoni, statistik, atau klaim buatan.
- R-05 PASS: struktur mengikuti pekerjaan POS, bukan pola hero, bento, pricing, atau landing page generik.
- R-11 PASS: radius 8/12/18/22/28 digunakan menurut fungsi; pill tidak dipakai pada semua elemen.
- R-15 PASS: CTA menyebut tindakan nyata seperti Buka kasir, Tambah bahan, Simpan pengaturan kedai, dan Periksa & bayar.
- R-16 PASS: pencarian source tidak menemukan buzzword pemasaran terlarang.
- R-20 PASS: logo, warna, foto kopi, Bahasa Indonesia, data outlet, serta pola kasir membuat produk tetap spesifik Posmivo.
- R-21 PASS: light appearance dipertahankan karena aplikasi tidak memiliki dukungan dark mode sebelumnya.
- R-29 PASS: palet inti memakai putih/netral, hijau Posmivo, dan warna status semantik yang terdokumentasi.
- R-30 PASS: prinsip Apple dipakai untuk disiplin material dan interaksi; komposisi serta identitas tidak menyalin aplikasi Apple atau produk populer lain.
- R-31 PASS: alasan warna, layout, tipografi, spacing, kartu, glass, motion, dan ilustrasi tertulis dalam design system.
