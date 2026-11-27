# Verifikasi konsistensi UI Posmivo

Dicatat 21 Oktober 2026. Pemeriksaan visual dilakukan pada 18–21 Oktober. Cakupan: empat prioritas UI yang disetujui serta konsistensi kartu ringkasan. Ini bukan sertifikasi seluruh aplikasi atau seluruh aturan bisnis.

## Hasil implementasi

1. Branding online disimpan melalui Pengaturan: nama Posmivo Coffee & Resto, logo yang telah tersedia, hijau #294b38, alamat/Maps milik pengguna, outlet Posmivo Signature Cibadak. Toast sukses, drawer, dan login setelah logout diverifikasi. Pajak, layanan, QRIS, kebijakan stok, dan snapshot struk lama tidak diubah.
2. Tabel lebih ringkas, subteks 13px, bobot teks lebih tenang, area sentuh tetap minimal 44px. Menu pada 1024 × 768 memperlihatkan sekitar enam baris lengkap; tinggi baris terukur sekitar 69–72px. Dialog bersama memiliki nama aksesibel dari judul.
3. Kategori kasir dipadatkan, dilengkapi kontrol geser. Keranjang ponsel dapat dicapai dari tombol tetap di bawah. Kategori terpilih dijaga agar terlihat ketika viewport berubah.
4. Riwayat bahan memiliki enam kolom utama dan rincian yang dapat dibuka. Jumlah, petugas, waktu, saldo, batch, tanggal kedaluwarsa, alasan, dan isi pesanan tidak dihapus. Label menegaskan bahwa daftar menu bukan alokasi bahan per menu.
5. Sepuluh KPI memakai `SummaryCard`: empat Ringkasan, tiga Laporan, tiga Shift. Ikon, jarak, tipografi, radius, dan bayangan berasal dari satu komponen. Pertumbuhan hanya ditampilkan pada dashboard yang menyediakan pembanding.

## Bukti pemeriksaan

- `pnpm --filter @pos/web test`: 21 tes lulus dalam tiga file; tujuh tes baru mencakup enam jenis ikon, angka nol, unit, detail, dan pembanding opsional.
- `pnpm --filter @pos/web typecheck`: lulus.
- `pnpm --filter @pos/web build`: lulus; halaman utama statis serta API/struk dinamis berhasil dibangun.
- `git diff --check`: lulus.
- Login owner lokal berhasil. Ringkasan memuat data asli lokal; periode 30 hari menunjukkan penerimaan Rp71.200 dan satu pesanan, sedangkan pembanding nol ditulis “Belum terukur”, bukan persentase palsu.
- Menu: pencarian Americano, pencarian tanpa hasil, buka resep, dan tutup dengan Escape berhasil.
- Pesanan: tabel dan detail pesanan lama terbaca; dialog memuat menu dan bahan serta dapat ditutup dengan Escape. Tidak menekan pembatalan/refund.
- Laporan: tiga kartu berikon tampil dengan nilai nol yang sesuai periode; keadaan tanpa transaksi tetap terlihat.
- Persediaan: tab riwayat, filter pemakaian penjualan, pencarian Americano, pencarian tanpa hasil, dan buka rincian bekerja. Contoh transaksi memuat Americano dan Butterscoth Sea Salt; label tidak mengklaim hubungan per-menu yang belum tersimpan.
- Kasir: kategori Tea menampilkan dua produk. Menambah Lemon Tea ke keranjang lokal menampilkan subtotal Rp30.000; pada lebar 390px “Lihat pesanan” menggulir dan memfokuskan panel pesanan. Item uji dihapus kembali tanpa menyimpan transaksi.
- Responsive: kasir diperiksa pada 1024, 834, dan 390px. Dashboard diperiksa pada 1024, 390, dan 320px; lebar dokumen terukur sama dengan viewport 390 dan 320, tanpa overflow halaman.
- Pemeriksaan lanjutan 21 Oktober: panah berikutnya menggeser kategori 240px, Enter pada panah sebelumnya mengembalikan daftar. Setelah memilih Tea dan mengubah viewport ke 834px, batas kategori terpilih tetap berada di dalam daftar; lebar dokumen 834px. Console browser pada pemeriksaan terakhir tidak mencatat error. Viewport dikembalikan ke ukuran default.
- Kontras pasangan token: ink/putih 14,79:1; muted/kanvas 5,10:1; hijau aksi/putih 9,73:1; hijau status/latar 6,39:1; merah status/latar 5,85:1. Semua melampaui 4,5:1 untuk teks normal. Ini tidak menyatakan semua kombinasi warna kustom pengguna otomatis tersertifikasi.

## Bukti gambar

- `posmivo-brand-online-2026-10-18.png` (arsip lokal sebelum migrasi Velodrome).
- [Dashboard lokal pada tablet](dashboard-ui-2026-10-19.png).
- [Riwayat bahan lokal](inventory-ui-2026-10-18.png).
- [Kasir tablet portrait](cashier-tablet-2026-10-21.png).

## Anti Slop delivery gate

Status berikut hanya untuk perubahan UI pada sesi ini, dengan bukti di atas dan pemeriksaan source. Kontrol transaksi yang tidak diubah tidak dinyatakan diuji ulang.

### Hard gate

- R-02 PASS: copy baru tidak memakai em dash.
- R-03 PASS: viewport yang diperiksa tidak membuat root melebar; kategori/tabel memakai scroll internal.
- R-17 PASS: nilai KPI tetap berasal dari API, bukan angka contoh yang ditanam di komponen.
- R-18 PASS: tidak menambahkan testimoni.
- R-23 PASS: memakai logo/aset yang sudah disetujui; tidak membuat identitas atau foto pengganti.
- R-24 PASS: tidak menambah tujuan navigasi baru.
- R-25 PASS: pasangan warna yang dipakai komponen diuji dengan contrast checker, hasil tercatat di atas.
- R-26 PASS: kontrol baru memiliki aksi geser, buka rincian, atau menuju keranjang; kartu KPI bukan tombol palsu.
- R-27 PASS: loading/error dari halaman dipertahankan; keadaan kosong pencarian dan data nol diuji.
- R-28 PASS: tidak ada FAQ baru.
- R-32 PASS: kontrol menggunakan button/details native; dialog memiliki aria-labelledby, Escape bekerja, keranjang menerima fokus.
- R-33 PASS: perubahan ditulis di source menggunakan patch, bukan script penambal eksternal.
- R-34 PASS: tidak menambah tema atau toggle tema.
- R-35 PASS: build, tes komponen, dan click-through kontrol UI terdampak dicatat; bukan klaim pengujian transaksi menyeluruh.
- R-36 PASS: tidak menambah klaim keamanan, kepatuhan, atau performa yang tidak terukur.
- R-37 PASS: Design Read mempertahankan Posmivo clean, ENERGY 2 / RHYTHM 2 / MOTION 1.
- R-38 PASS: tidak menambahkan data demo baru atau mengarang hubungan bahan dengan menu.

### Purpose gate

- R-01 PASS: tidak menambah gradient/glow dekoratif.
- R-04 PASS: receipt untuk pesanan, tren untuk penerimaan, uang untuk kas/laba; ikon diminta pengguna dan terkait metrik.
- R-06 PASS: Urbanist dipertahankan dari referensi pemilik, tidak menambah typeface/uppercase berjarak.
- R-07 PASS: tidak menambah pola latar.
- R-08 PASS: panah kategori menggeser daftar; panah growth menunjukkan arah perubahan, bukan hiasan CTA.
- R-09 PASS: badge/status menyampaikan data nyata; tidak ada slogan pill.
- R-10 PASS: tidak menambah glassmorphism.
- R-12 PASS: shadow kartu memakai token ringan; shadow bar keranjang hanya memisahkan elemen tetap dari konten.
- R-13 PASS: tidak ada glow tambahan.
- R-14 PASS: KPI sengaja seragam untuk perbandingan angka lintas halaman, sesuai permintaan pengguna.
- R-19 PASS: tidak menambah animasi ornamental; scroll tidak memakai smooth motion wajib.
- R-22 PASS: tidak menambah ilustrasi generik.

### Liveliness

- Dials PASS: ENERGY 2, RHYTHM 2, MOTION 1 tetap dinyatakan di panduan.
- Kesesuaian dials PASS: warna tenang, kelompok data berbeda kepadatan, tanpa animasi berlebihan.
- Fokus PASS: KPI/grafik di Ringkasan, produk/keranjang di Kasir, daftar/filter di Persediaan.
- Whitespace PASS: jarak panel memisahkan pekerjaan, sementara baris tabel dipadatkan untuk pemindaian.
- Aksen PASS: hijau Posmivo untuk tindakan/seleksi; warna status tetap fungsional.
- Identitas PASS: logo asli, Urbanist, hijau hutan, dan kanvas putih hangat dipertahankan.
- Design Read PASS: arah dinyatakan sebelum implementasi dan dicatat di panduan.

### Craftsmanship dan consistency locks

- C-1 PASS: setiap perubahan memiliki alasan operasional pada daftar implementasi.
- C-2 PASS: aksi baru terhubung ke perilaku nyata; tidak ada placeholder tombol.
- C-3 PASS: tidak menambah panel dekoratif atau metrik tanpa data.
- C-4 PASS: ukuran layar terdampak, data nol, pencarian kosong, dan Escape diperiksa; perangkat tablet fisik tetap di luar cakupan.
- C-5 PASS: angka berasal dari data lokal; batas “belum tersedia per menu” dinyatakan.
- R-05 PASS: komposisi mengikuti pekerjaan POS, bukan template landing page.
- R-11 PASS: kartu 18px, kontrol 12px, ikon 12px, status pill tetap dibedakan.
- R-15 PASS: CTA spesifik: “Lihat pesanan”, “Kategori berikutnya”, “Menu dalam pesanan”.
- R-16 PASS: tidak menambah buzzword pemasaran.
- R-20 PASS: identitas Posmivo dan konteks menu/resep/kas/bahan tetap mendominasi.
- R-21 PASS: tema terang sesuai arah yang disetujui; tidak memaksakan dark mode.
- R-29 PASS: token hijau/putih hangat/ink dipakai kembali, warna sukses/peringatan tetap semantik.
- R-30 PASS: referensi pengguna diadaptasi ke Posmivo, tidak meniru identitas produk lain.
- R-31 PASS: alasan warna, ikon, jarak, kepadatan, dan komponen bersama tertulis di panduan desain.

## Batas dan status rilis

Kode layout belum di-commit, push, atau deploy. Hanya perubahan pengaturan merek telah tersimpan online. Kartu Shift memakai komponen bersama dan lolos pemeriksaan kode/tes komponen; visualnya dengan role cashier aktif belum diuji ulang. Tidak menguji refund, printer, offline, seluruh role, perangkat Android fisik, serta kegagalan jaringan dalam sesi ini. Tidak ada pembayaran, pesanan, stok, atau shift baru dibuat selama uji visual.

Pemetaan bahan per item menu adalah pekerjaan backend/data tersendiri, bukan bagian yang diam-diam dianggap selesai oleh perubahan label. Peningkatan visual berikut yang disarankan: konsistensi framing foto menu asli dan penyederhanaan aksi sekunder pada tabel yang padat, setelah persetujuan pengguna.
