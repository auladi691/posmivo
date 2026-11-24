# Inter, Ringkasan, dan feedback

Lingkup: perubahan UI yang disetujui pemilik, termasuk kelanjutan konsistensi KPI, logo, dan motion. Anti Slop during (session override), ENERGY 2 / RHYTHM 2 / MOTION 2. Tidak mengubah data bisnis atau aturan pembayaran.

## Bukti

- 22 Oktober: typecheck web, 35 tes web pada 6 berkas, dan build produksi Next berhasil. Diff check diperiksa sebelum commit.
- Tes baru mencakup sukses hilang setelah 6 detik, error persisten, Batal tanpa menjalankan aksi, klik ganda saat proses, Escape saat proses, kegagalan dan retry, semantik status/alert, serta retry refresh tanpa menyimpan dua kali.
- Tes Ringkasan mencakup empty state tanpa grafik fiktif, kenaikan/penurunan, serta pembanding nol/negatif. Tes memakai data sintetis terisolasi, tidak dimasukkan ke aplikasi atau database.
- Browser dalam aplikasi 21 Oktober: font computed Inter; login 390px memiliki scrollWidth 390px. Submit kosong memfokuskan email dan menampilkan validasi; mata mengubah password ke text dan kembali; login owner berhasil. Screenshot desktop 1440px: [login](login-inter-2026-10-21.png).
- Ringkasan lokal memuat periode 7 hari, empat KPI, empty state, kondisi kedai, dan pesanan terakhir dari API. Tidak membuat pesanan baru.
- 22 Oktober: pengambilan tab lokal ditolak kebijakan browser. Tidak menggunakan browser lain atau bypass. Uji visual dashboard tablet/ponsel setelah Inter, dialog konfirmasi native, dan reduced motion OS belum selesai.
- Review React: context callback stabil, timer dibersihkan, useId untuk label dialog/field, ref untuk penguncian sinkron, lazy page imports dipertahankan. Happy DOM hanya devDependency; tidak menambah library animasi/runtime UI.

## Pemeriksaan Anti Slop

Catatan ini bukan persetujuan visual menyeluruh. PASS berikut berlaku pada perubahan yang diperiksa; TERBATAS menyatakan bukti yang belum lengkap. Commit yang diminta pengguna tidak mengubah batas verifikasi tersebut.

- R-01 PASS: gradient grafik hanya mengisi area data, tidak menambah gradient dekoratif.
- R-02 PASS: copy baru memakai kalimat langsung tanpa em dash.
- R-03 TERBATAS: login 390px terukur; dashboard dengan font baru belum diuji ulang semua breakpoint.
- R-04 PASS: ikon KPI sesuai metrik; centang/perhatian memberi makna status.
- R-05 PASS: data penjualan dan kondisi kedai menentukan urutan konten.
- R-06 PASS: alasan pergantian Inter dicatat di panduan desain atas persetujuan pemilik.
- R-07 PASS: tidak ada pola latar baru.
- R-08 PASS: panah hanya menandai arah pertumbuhan atau navigasi kategori.
- R-09 PASS: badge menyatakan status operasional, bukan klaim pemasaran.
- R-10 PASS: tidak menambah efek kaca.
- R-11 PASS: radius kontrol/panel memakai sistem yang ada.
- R-12 PASS: shadow toast menandai overlay, bukan dekorasi semua kartu.
- R-13 PASS: tidak menambah glow.
- R-14 PASS: keseragaman SummaryCard membantu perbandingan metrik.
- R-15 PASS: aksi spesifik seperti Muat ulang tampilan dan Lihat 30 hari terakhir.
- R-16 PASS: tidak menambah buzzword pemasaran.
- R-17 PASS: angka runtime tetap dari API; data tes tidak tampil kepada pengguna.
- R-18 PASS: tidak ada testimoni baru.
- R-19 PASS: transisi memakai token 120–220ms; reduced motion ada di CSS.
- R-20 PASS: logo Posmivo, warna hutan dan kanvas hangat dipertahankan.
- R-21 PASS: tema terang sesuai arah pengguna, tidak menambah toggle tema.
- R-22 PASS: tidak menambah ilustrasi generik.
- R-23 PASS: foto dan logo yang telah disetujui digunakan kembali.
- R-24 PASS: tidak menambah tujuan navigasi fiktif.
- R-25 PASS: token teks status dan latar tetap memakai pasangan yang diperiksa pada laporan konsistensi 21 Oktober; warna tombol bahaya dipertahankan saat hover.
- R-26 PASS: kontrol baru memiliki handler; simulasi konfirmasi/simpan/error diuji otomatis.
- R-27 PASS: empty state, proses, error persisten dan sukses tersedia serta diuji.
- R-28 PASS: tidak menambah FAQ.
- R-29 PASS: palet Posmivo dan warna status tetap terpusat.
- R-30 PASS: identitas bakery referensi tidak disalin.
- R-31 PASS: alasan tipografi, feedback, spasi dan kartu dicatat di panduan desain.
- R-32 TERBATAS: validasi dan eye toggle diuji browser; dialog memiliki label native, tetapi focus trap/return dialog baru belum diuji browser.
- R-33 PASS: perubahan fitur melalui patch sumber, bukan script pengganti UI.
- R-34 PASS: tidak ada mode tema tambahan.
- R-35 TERBATAS: build dan tes lulus; click-through visual lanjutan diblokir akses browser.
- R-36 PASS: tidak mengklaim deployment, uji fisik tablet, atau pembayaran end-to-end.
- R-37 PASS: arah Posmivo dan dial dinyatakan sebelum implementasi.
- R-38 PASS: tidak menambahkan konten bisnis palsu.
- C-1 PASS: perbaikan hierarki dan keterbacaan memiliki alasan tertulis.
- C-2 PASS: handler dan tes mencakup perilaku feedback yang ditambahkan.
- C-3 PASS: bagian dashboard berasal dari kebutuhan operasional.
- C-4 TERBATAS: ketahanan state diuji otomatis; pemeriksaan browser yang tersisa disebutkan di atas.
- C-5 PASS: bukti lokal dibedakan dari deployment dan perangkat fisik.

Liveliness: fokus pada angka/aksi utama; whitespace memisahkan kelompok informasi; hijau hutan sebagai aksen; identitas kopi dan logo asli; motion membantu perubahan state. Tidak menambah dekorasi untuk mengisi ruang.
