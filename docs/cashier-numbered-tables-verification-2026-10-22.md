# Pilihan nomor meja dan pengaturan

22 Oktober 2026. Implementasi lokal, belum dipush/deploy.

## Perilaku dan keputusan

Pemilik meminta pemilihan tanpa mengetik, menyetujui Meja 1–10, dan meminta pengaturan. `tableCount` memakai default 10, tersimpan bersama pengaturan kedai, tervalidasi bilangan bulat 1–100. Kontrol ada di Pengaturan > Meja makan di sini > Jumlah meja dan memakai tombol Simpan pengaturan kedai. Nilai berlaku untuk semua outlet, sesuai cakupan pengaturan kedai yang ada.

Kasir mengubah jumlah tersebut menjadi pilihan Meja 1 sampai N. Grid lima kolom di tablet/desktop memuat sepuluh pilihan dalam dua baris; layar kecil memakai tiga kolom. Nomor ditonjolkan untuk pemindaian cepat; label Meja tetap terlihat. Tidak ada input nomor/nama atau tombol konfirmasi tambahan di dialog: satu sentuhan memilih meja dan menutup dialog. Batal/Escape menutup tanpa mengubah meja. Jumlah tamu mempertahankan pemilih sebelumnya.

Meja dengan tagihan aktif diberi label dan membawa jumlah tamu ketika berpindah ke meja tersebut. Tagihan lama di luar daftar baru tetap ditampilkan dalam kelompok tersendiri. Tidak mengklaim status fisik kosong/terisi dari keberadaan tagihan. Jika daftar tagihan gagal dimuat, pilihan ditahan dan tombol Muat ulang meja tersedia untuk menghindari penggantian jumlah tamu tanpa mengetahui tagihan aktif.

Tidak mengubah schema tabel database, endpoint transaksi, stok, pembayaran, atau aplikasi Android native. Build Android ikut dijalankan sebagai pemeriksaan kompatibilitas paket bersama.

## Verifikasi

- Browser lokal, role owner: Pengaturan menampilkan jumlah 10; input 0 menghasilkan pesan Jumlah meja minimal 1.
- Simpan jumlah 12 berhasil. Buka kasir menampilkan 12 pilihan sampai Meja 12.
- Simpan kembali 10 berhasil. Reload halaman lalu buka Pengaturan tetap menampilkan 10. Dua penyimpanan lokal menghasilkan jejak audit pengaturan; jumlah akhir 10.
- Kasir menampilkan tepat 10 tombol pilihan dan nol input. Memilih Meja 6 memperbarui ringkasan; buka ulang menandai meja tersebut terpilih. Escape menutup dialog.
- Layout 320 × 700 dan 1024 × 768 diperiksa. Lebar dokumen sama dengan viewport; dialog dapat digulir bila isi lebih tinggi. Tile minimum 80px tinggi dan target tutup 44px. Pemilih tamu tetap memakai komponen yang sudah diperiksa sebelumnya.
- Build dan typecheck lima paket berhasil. Sebanyak 35 tes web dan 12 tes API nonintegrasi lulus. Sebanyak 18 tes integrasi database dilewati karena TEST_DATABASE_URL tidak tersedia.
- Tes baru `apps/api/src/settings.test.ts`: default lama menjadi 10, batas 1/100 valid, 0/negatif/pecahan/101/string/null ditolak.
- Pemeriksaan runtime memperlihatkan API health 200; error pemuatan saat watcher API restart diselesaikan dengan reload. Penyimpanan pengaturan dan pembacaan ulang setelahnya berhasil.

Daftar tagihan lokal kosong saat uji: penggabungan tagihan, preservasi tamu saat memilih meja aktif, dan tagihan lama di luar daftar diperiksa melalui kode, belum memakai pesanan nyata. Cabang gagal/memuat ditinjau pada sumber tanpa simulasi jaringan. Tablet fisik, keyboard layar, zoom 200%, dan produksi belum diuji dalam revisi ini. Keranjang tetap kosong; tidak membuat pesanan atau pembayaran.

## Delivery Gate Anti Slop

Cakupan: revisi pemilih nomor dan pengaturannya, di atas [gate pratinjau pertama](cashier-picker-verification-2026-10-22.md).

- R-02 PASS: copy baru tidak memakai em dash.
- R-03 PASS: grid 3/5 kolom, dua ukuran diperiksa tanpa overflow dokumen, target sentuh minimal 44px.
- R-17 PASS: sepuluh meja berasal dari persetujuan pemilik dan pengaturan, bukan data contoh.
- R-18 PASS: tidak menambahkan testimonial atau orang.
- R-23 PASS: pemilik menyetujui daftar 1–10 dan pengaturannya; tidak membuat aset baru.
- R-24 PASS: memakai halaman Pengaturan dan Kasir yang sudah ada.
- R-25 PASS: token teks/border sama dengan gate sebelumnya (14,79:1, 5,48:1, border 4,02:1).
- R-26 PASS: pilih Meja 6, status terpilih, Batal/Escape, validasi dan simpan pengaturan diperiksa; daftar aktif ditinjau melalui handler.
- R-27 PASS: cabang memuat/gagal menahan pilihan; Muat ulang meja menggunakan reload dari useData; grid berisi nomor dari pengaturan.
- R-28 PASS: tidak menambahkan FAQ.
- R-32 PASS: tombol native dan Modal bersama mempertahankan fokus/keyboard; Escape diuji.
- R-33 PASS: perubahan ditulis langsung melalui patch sumber.
- R-34 PASS: tema terang Posmivo dan komponen bersama dipertahankan.
- R-35 PASS: build/typecheck, tes schema, browser simpan/baca ulang, dan ukuran layar dicatat; batas uji dinyatakan.
- R-36 PASS: tidak menambah klaim keamanan/performa.
- R-37 PASS: arah Posmivo dan revisi pemilik menjadi sumber keputusan.
- R-38 PASS: nomor berdasarkan jumlah yang disetujui; label tagihan aktif hanya dari API.
- R-01 PASS: warna merek hanya menandai pilihan/tagihan, tanpa gradien baru.
- R-04 PASS: ikon meja/orang/chevron mempertahankan petunjuk fungsi yang sama.
- R-06 PASS: Inter, body, caption, dan title dari token digunakan untuk keterbacaan nomor.
- R-07 PASS: tidak menambahkan pola latar.
- R-08 PASS: chevron hanya pada pemicu dialog; tidak ada panah dekoratif.
- R-09 PASS: tagihan aktif adalah status data, tanpa badge promosi.
- R-10 PASS: dialog memakai permukaan solid bersama.
- R-12 PASS: tile tetap datar, elevasi hanya pada dialog.
- R-13 PASS: tidak menambah glow.
- R-14 PASS: tile mewakili pilihan nomor, bukan kartu fitur dekoratif.
- R-19 PASS: transisi/reduced motion dialog yang sudah ada dipakai kembali.
- R-22 PASS: tidak membuat ilustrasi baru.
- Liveliness/dials PASS: ENERGY 2 / RHYTHM 2 / MOTION 2 dari arah Posmivo dipertahankan.
- Liveliness/fokus PASS: nomor menjadi fokus dialog; daftar pesanan tetap fokus panel kasir.
- Liveliness/ruang PASS: lima kolom mempersingkat sepuluh pilihan menjadi dua baris di tablet; tiga kolom mempertahankan lebar target di ponsel.
- Liveliness/aksen PASS: hijau merek hanya untuk pilihan dan tagihan aktif.
- Liveliness/identitas PASS: warna hutan, Inter, radius, dan modal Posmivo dipertahankan.
- Liveliness/design read PASS: revisi meneruskan design read kasir tablet dari sesi yang sama.
- C-1 PASS: tujuan nomor besar, grid responsif, dan pengaturan jumlah dijelaskan di atas.
- C-2 PASS: pilih satu sentuhan dan simpan pengaturan memiliki hasil yang teramati.
- C-3 PASS: dialog tidak memuat form ketik atau riwayat perangkat yang tidak diperlukan.
- C-4 PASS: angka divalidasi di UI dan API, pengaturan lama mendapat default, tagihan lama dipertahankan melalui cabang kode.
- C-5 PASS: hasil tes/baca ulang dibedakan dari inspeksi kode dan batas uji.
- R-05 PASS: komposisi mengikuti pemilihan meja, bukan template halaman.
- R-11 PASS: tile 8px dan dialog dari sistem yang sama.
- R-15 PASS: Muat ulang meja dan Simpan pengaturan kedai menyatakan tindakan spesifik.
- R-16 PASS: copy operasional tanpa jargon pemasaran.
- R-20 PASS: pola visual tetap Posmivo dan konten sesuai resto.
- R-21 PASS: tema terang mengikuti arah kasir yang sudah disetujui.
- R-29 PASS: memakai merek dan netral tanpa warna tambahan.
- R-30 PASS: tidak menyalin produk eBay; fondasi disesuaikan untuk pemilihan meja.
- R-31 PASS: alasan grid, tipografi, status, dan cakupan pengaturan tercatat.

Pratinjau: [grid nomor meja](cashier-numbered-tables-2026-10-22.jpg) dan [pengaturan jumlah meja](table-count-settings-2026-10-22.jpg).
