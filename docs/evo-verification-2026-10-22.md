# Verifikasi adaptasi eBay Evo

22 Oktober 2026, Asia/Jakarta. Root: `/Users/definiteuxd/Documents/POS`.

## Hasil dan cakupan

Token semantik, bentuk, kontrol, tipografi, ikon, tabel, tile produk, dialog, dan snackbar disatukan mengikuti [Posmivo Design System](design-system.md). Logo, foto login, Inter, dan hijau Posmivo dipertahankan. Lima ilustrasi SVG dibuat khusus untuk konteks POS, bukan mengambil aset eBay. Anti Slop during, ENERGY 2 / RHYTHM 2 / MOTION 2.

Typecheck, 35 tes web dalam enam file, dan build produksi Next berhasil setelah perubahan terakhir. `git diff --check` bersih. Ini verifikasi perubahan UI, bukan sertifikasi seluruh proses operasional atau transaksi produksi.

## Bukti browser dan interaksi

Pemeriksaan menggunakan browser dalam aplikasi pada localhost. Data metrik berasal dari API yang sudah ada. Tidak menambahkan data bisnis untuk membuat grafik terlihat terisi.

| Elemen           | Tindakan dan hasil aktual                                                                                                                                                               |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Login            | Form tampil pada 390px dan desktop 1440px, input 16px; login pemilik berhasil dan kembali ke halaman terpilih. Foto hanya di sisi kiri desktop.                                         |
| Navigasi         | Ringkasan, Kasir, Pesanan, Shift & kas, Menu & resep, Persediaan, Laporan, Tim & akses, Pengaturan, dan Jejak aktivitas terbuka. Lebar dokumen sama dengan viewport pada 320px.         |
| Ringkasan        | Empat KPI berikon, periode, grafik, dan kondisi kedai diperiksa pada 390/1024/1440px. Periode 7 hari menampilkan kondisi kosong yang jelas.                                             |
| Periode grafik   | Lihat 30 hari terakhir mengubah periode dan memuat Rp71.200 dari satu pesanan yang sudah ada. Perbandingan dasar nol ditulis Belum terukur, bukan persentase buatan.                    |
| Switch grafik    | Space mematikan lalu menyalakan grafik, state akhir aktif.                                                                                                                              |
| Katalog kasir    | Tablet 834px menampilkan produk dan tagihan berdampingan; tidak ada overflow dokumen. Nama, harga, dan kategori terbaca.                                                                |
| Pencarian kasir  | Kata tanpa hasil menampilkan ilustrasi search. Tampilkan semua menu mengosongkan filter dan mengembalikan 49 menu yang sudah ada.                                                       |
| Keranjang        | Tambah Americano mengisi draft lokal satu item. Pada 390px, Lihat pesanan memindahkan fokus ke tagihan. Kurangi mengembalikan keranjang kosong; tidak melakukan pembayaran.             |
| Menu & resep     | Pencarian tanpa hasil menampilkan judul, penjelasan, dan ilustrasi; pengosongan pencarian mengembalikan data.                                                                           |
| Persediaan       | Tab Riwayat bahan terlihat di bagian atas. Tabel lebar bergulir di panel sendiri pada 834px, bukan membuat seluruh halaman melebar.                                                     |
| Riwayat bahan    | Pencarian tanpa hasil menampilkan Catatan tidak ditemukan dan petunjuk memperbaiki filter. Pencarian dikosongkan kembali.                                                               |
| Form bahan       | Simpan tanpa nama/SKU memunculkan error inline dan memfokuskan isian pertama. Nama aksesibel tetap Nama setelah error. Tidak ada bahan disimpan.                                        |
| Modal form       | Escape menutup form dan mengembalikan fokus ke Tambah bahan.                                                                                                                            |
| Konfirmasi hapus | Hapus membuka dialog berisi konsekuensi dan Batal. Shift+Tab dari Batal menuju aksi terakhir, Tab kembali ke Batal. Escape mengembalikan fokus ke Hapus. Tidak menjalankan penghapusan. |
| Outlet           | Dropdown terbuka; Escape menutup dan mengembalikan fokus ke pemilih outlet. Tidak mengubah outlet.                                                                                      |
| Pengaturan       | Form, sepuluh switch, label 14px/input 16px, dan layout 834px diperiksa tanpa menyimpan pengaturan bisnis.                                                                              |
| Console          | Pemeriksaan log error/warn menemukan peringatan Fast Refresh selama penyuntingan. Tidak ada entri error pada pembacaan akhir; tidak mengklaim bebas warning development.                |

## Kontras dan batas

- Putih di atas merek `#294B38`: 9,73:1.
- Teks sekunder `#656B62` di kanvas `#F7F7F2`: 5,10:1.
- Border kontrol `#7A8176` di putih: 4,02:1, melewati syarat nonteks 3:1; warna ini bukan teks normal.
- Teks perhatian `#775013` di `#FFF5DF`: 6,59:1.
- Reduced motion ditinjau pada CSS, bukan simulasi pengaturan OS fisik.
- Pembayaran nyata, printer, tablet fisik, seluruh kombinasi hak akses, dan skenario jaringan gagal tidak dijalankan pada sesi ini. Logika bisnis tidak diubah. Hasil pengujian unit feedback/validasi tidak menggantikan uji operasional tersebut.

## Delivery Gate Anti Slop

Status berikut berlaku untuk perubahan visual dan kontrol yang dicatat di atas. Bukan klaim bahwa setiap aksi mutasi bisnis telah dijalankan.

### Hard Gate

- R-02 PASS: copy baru tidak memakai karakter em dash.
- R-03 PASS: sepuluh halaman pada 320px tidak melebar; login, dashboard, dan kasir diperiksa pada ukuran tambahan, kontrol sentuh 44/48px.
- R-17 PASS: grafik memakai pesanan yang sudah ada, tanpa menambahkan angka demonstrasi.
- R-18 PASS: tidak menambah testimoni atau identitas fiktif.
- R-23 PASS: ilustrasi diminta secara eksplisit; logo asli tetap dipakai, tidak membuat identitas baru.
- R-24 PASS: sepuluh tujuan menu terbuka pada pemeriksaan browser.
- R-25 PASS: pasangan teks utama/sekunder, merek, dan perhatian diuji; batas kontrol dibedakan dari teks.
- R-26 PASS: pencarian/reset, periode, switch, draft keranjang, tab, dropdown, validasi, dan dialog menunjukkan perilaku nyata sebagaimana tabel bukti.
- R-27 PASS: loading tetap muncul ketika data dimuat, empty state diuji, dan notice error/validasi tetap tersedia dalam komponen bersama.
- R-28 PASS: tidak menambahkan FAQ.
- R-32 PASS: Space pada switch, siklus Tab dialog, Escape, pengembalian fokus, serta label error diuji di browser.
- R-33 PASS: perubahan berada langsung di sumber React/CSS, tidak memakai script pengganti teks untuk menulis fitur.
- R-34 PASS: hanya tema terang yang dikirim, tidak membuat toggle tema yang belum berfungsi.
- R-35 PASS: aplikasi dijalankan, 35 tes/typecheck/build berhasil, log dibaca, dan click-through perubahan dicatat per elemen di atas.
- R-36 PASS: tidak menambahkan klaim keamanan, sertifikasi, atau persentase performa.
- R-37 PASS: arahan Posmivo dan permintaan adaptasi eBay menjadi dasar sebelum perubahan, dials tercatat.
- R-38 PASS: metrik memakai data API; ilustrasi dekoratif tanpa angka atau klaim produk, bukan foto produk palsu.

### Purpose Gate

- R-01 PASS: hijau hutan berasal dari Posmivo; tidak menambahkan gradient/glow dekoratif.
- R-04 PASS: ikon penerimaan, struk, rata-rata, dan biaya membedakan arti KPI; navigasi memakai ikon fungsi yang sudah ada.
- R-06 PASS: Inter mempertahankan keterbacaan angka/input pada tablet, bukan mengganti font hanya untuk dekorasi.
- R-07 PASS: kanvas polos menempatkan perhatian pada menu dan tagihan, tanpa grid latar.
- R-08 PASS: chevron menunjukkan pilihan/disclosure, bukan menghias semua CTA.
- R-09 PASS: badge mengkomunikasikan status pembayaran, persiapan, atau pertumbuhan aktual.
- R-10 PASS: tidak menambahkan glassmorphism pada panel operasional.
- R-12 PASS: shadow hanya menandai elevasi navigasi/overlay; kartu data tidak mengambang.
- R-13 PASS: focus outline memberi penanda keyboard, tanpa glow dekoratif.
- R-14 PASS: KPI seragam agar bisa dibandingkan; grafik, daftar, form, dan tagihan memakai komposisi sesuai isinya.
- R-19 PASS: transisi kontrol 120/180ms dan panel 220ms memberi respons state; ilustrasi/KPI tidak bergerak.
- R-22 PASS: cangkir, kertas pesanan, stoples, botol, dan menu berkaitan langsung dengan konteks kedai; pemetaan varian ada di panduan.

### Liveliness

- Dials PASS: ENERGY 2 / RHYTHM 2 / MOTION 2 dinyatakan di panduan dan dipakai untuk perubahan.
- Kesesuaian PASS: operasi tenang dengan foto/ilustrasi kontekstual, bukan animasi presentasi.
- Fokus PASS: login memusatkan form masuk, kasir menekankan tagihan, dashboard menekankan penerimaan dan grafik.
- Whitespace PASS: 16px dalam kelompok dan 24px antar keputusan, bukan ruang kosong tanpa struktur.
- Aksen PASS: hijau menandai tindakan/pilihan, status mempertahankan makna semantiknya.
- Motif PASS: kopi, bahan, kertas hangat, dan foto kedai menghubungkan tampilan dengan Posmivo.
- Design Read PASS: POS coffee & resto untuk pemilik/kasir, fondasi Evo dengan identitas Posmivo dan dials 2/2/2.

### Craftsmanship dan Quality Locks

- C-1 PASS: alasan warna, font, radius, jarak, ikon, dan ilustrasi ditulis di design-system.md.
- C-2 PASS: kontrol yang diubah memiliki bukti interaksi, bukan tombol dekoratif.
- C-3 PASS: komposisi mengikuti pekerjaan penjualan, resep, persediaan, dan pengaturan yang sudah ada.
- C-4 PASS: responsif, loading/empty, validasi, dialog dan keyboard diperiksa dengan batas uji yang disebutkan.
- C-5 PASS: sumber angka nyata; tidak menambah klaim atau social proof.
- R-05 PASS: dashboard memadukan metrik/grafik/kondisi, kasir katalog/tagihan, persediaan tabel, bukan susunan landing page generik.
- R-11 PASS: input 8px, panel 16px, tile/tagihan 24px, tombol/status pill; tidak semua objek pill.
- R-15 PASS: CTA spesifik, termasuk Buka kasir, Simpan, Tambah bahan, dan Tampilkan semua menu.
- R-16 PASS: copy baru menjelaskan tindakan, tanpa buzzword pemasaran.
- R-20 PASS: hijau hutan, kertas hangat, kopi, dan konten operasional Posmivo menjadi identitas.
- R-21 PASS: tema terang dipertahankan sesuai arahan ruang kerja clean dan tablet; tidak memaksakan dark default.
- R-29 PASS: merek forest/sage dengan aksen kertas, warna sukses/kritis/perhatian dibatasi untuk status.
- R-30 PASS: adaptasi Evo diminta pengguna, tetapi logo, palet, bahasa, dan komposisi POS tetap Posmivo.
- R-31 PASS: setiap keputusan utama memiliki alasan satu kalimat pada panduan.

## Bukti visual

- [Ringkasan desktop](evo-dashboard-2026-10-22.png)
- [Kasir tablet](evo-cashier-tablet-2026-10-22.png)
- [Pencarian kosong](evo-empty-search-2026-10-22.png)
- [Persediaan tablet](evo-inventory-tablet-2026-10-22.png)
- [Konfirmasi](evo-confirmation-2026-10-22.png)
- [Login desktop](evo-login-desktop-2026-10-22.png)
- [Login ponsel](evo-login-mobile-2026-10-22.png)
