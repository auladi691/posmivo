# Pratinjau pemilih meja dan tamu

Riwayat pratinjau pertama. Dialog input bebas pada dokumen ini telah digantikan oleh [pilihan Meja 1–10 dan pengaturan jumlah meja](cashier-numbered-tables-verification-2026-10-22.md).

22 Oktober 2026. Lokal, belum dipush atau dideploy pada sesi ini.

## Tujuan dan keputusan

Kasir tablet perlu melihat item pesanan sambil tetap dapat memilih meja dan total tamu. Dua tombol 48px di bawah jenis pesanan menggantikan isian besar dalam footer. Hijau, Inter, radius 8px pada kontrol, dan dialog bersama mengikuti sistem Posmivo. Ikon meja/orang membedakan fungsi, bukan dekorasi. Footer mengelompokkan keterangan pajak dengan subtotal agar tidak memakan baris terpisah. ENERGY 2 / RHYTHM 2 / MOTION 2; pembukaan dialog memakai motion dan reduced motion bersama.

Nomor meja tetap input bebas karena belum ada master seluruh meja. Hanya tagihan aktif dan pilihan pada sesi perangkat ditampilkan sebagai pilihan cepat. Tidak memberi label tersedia pada meja yang statusnya belum diketahui. Nama panjang diringkas pada tombol; nama lengkap tetap ada dalam dialog dan label aksesibel.

## Bukti

- Build produksi Next.js dan typecheck berhasil; 35 tes web dalam enam file lulus. Tes yang ada bukan tes khusus komponen baru.
- Ukuran 320 × 700, 390 × 844, 834 × 1112, 1024 × 768, dan 1440 × 900 diperiksa dengan browser dalam aplikasi. Lebar dokumen sama dengan viewport pada semua ukuran yang diperiksa.
- Pada 1024 × 768, area daftar setelah footer dirapatkan 229px, footer 192px, dua pemicu masing-masing setinggi 48px. Pada 834 × 1112, daftar 573px. Ukuran ini hasil pengukuran DOM pada draft tiga produk, bukan janji untuk semua tinggi layar/isi pesanan.
- Kontras terhitung: teks utama/putih 14,79:1; teks sekunder/putih 5,48:1; border kontrol/putih 4,02:1 (batas nonteks 3:1); teks merek/latar terpilih 8,66:1.
- Log error browser setelah uji: tidak ada entri.

## Interaksi yang diperiksa

- Makan di sini membuka dua pemicu, bahkan saat keranjang kosong. Bawa pulang menyembunyikannya.
- Pilih meja membuka dialog. Submit kosong dan hanya spasi menampilkan pesan inline dan memfokuskan input.
- Input Teras A dan Gunakan meja memperbarui ringkasan lalu mengembalikan fokus. Membuka ulang menampilkan pilihan terakhir; menekan pilihan itu memilih meja kembali.
- Nama sepanjang 24 karakter diuji pada 320px. Dialog menampilkan nama lengkap; ringkasan tombol menggunakan ellipsis agar tetap ringkas.
- Jumlah tamu membuka dialog. Pilihan 4, tambah, kurangi, dan simpan mengembalikan ringkasan menjadi 4 tamu.
- Input 100 ditolak dengan pesan inline. Batal lalu buka kembali memulihkan 4, bukan 100.
- Shift+Tab dari tombol tutup menuju tombol simpan terakhir; Tab kembali ke tombol tutup. Escape menutup dialog dan mengembalikan fokus ke pemicu.
- Catatan/diskon dapat dibuka/ditutup. Tambah tiga item dan kurangi kembali sampai keranjang kosong bekerja. Subtotal mengikuti item.
- Target tombol dialog terukur 44–50px; stepper masing-masing 48 × 48px. Tombol simpan jumlah tamu membungkus tata letak secara vertikal pada layar 320px tanpa keluar layar.

Tidak menyimpan tagihan uji. Daftar tagihan lokal kosong saat diuji; pemilihan meja aktif dan pengambilan jumlah tamunya diperiksa melalui kode, belum diuji dengan tagihan nyata. Keadaan gagal/memuat daftar diperiksa lewat cabang render, bukan kegagalan jaringan yang disimulasikan. Perangkat tablet fisik, keyboard layar, zoom browser 200%, serta produksi bukan cakupan uji sesi ini. Endpoint, payload simpan tagihan, pembayaran, dan aturan stok tidak diubah.

## Delivery Gate Anti Slop

Cakupan laporan adalah kontrol baru, perubahan keranjang, dan catatan sesi ini, bukan sertifikasi seluruh aplikasi.

- R-02 PASS: copy baru tidak menggunakan em dash.
- R-03 PASS: lima ukuran diperiksa; dokumen tidak melebar; kontrol ringkas minimal 48px.
- R-17 PASS: angka pesanan berasal dari katalog/draft; pilihan jumlah tamu adalah kontrol, bukan statistik.
- R-18 PASS: tidak menambahkan testimonial atau identitas orang.
- R-23 PASS: perubahan layout mengikuti konsep yang disetujui pemilik; tidak membuat logo/foto baru.
- R-24 PASS: tidak menambahkan tujuan navigasi.
- R-25 PASS: pasangan teks dan batas kontrol dihitung, hasil di bagian Bukti.
- R-26 PASS: pemicu, input, pilihan terakhir, stepper, preset, simpan, Batal, dan tutup memiliki perilaku yang diuji; meja aktif diperiksa lewat handler.
- R-27 PASS: cabang daftar memuat, kosong, dan gagal ada; validasi input terlihat dalam uji browser.
- R-28 PASS: tidak menambahkan FAQ.
- R-32 PASS: fokus, Enter untuk membuka kembali, Tab/Shift+Tab, dan Escape diuji pada dialog bersama.
- R-33 PASS: perubahan ditulis langsung melalui patch sumber, bukan skrip penggantian string.
- R-34 PASS: memakai tema terang yang sudah ada; tidak menambah tema atau sakelar baru.
- R-35 PASS: build, browser, ukuran responsif, dan click-through dicatat; batas uji aktif/zoom/perangkat fisik dinyatakan.
- R-36 PASS: tidak menambahkan klaim keamanan atau peningkatan persentase.
- R-37 PASS: design-system.md, design-direction.md, dan referensi pemilik digunakan sebelum perubahan.
- R-38 PASS: tidak membuat daftar meja contoh atau status tersedia yang tidak berasal dari data.
- R-01 PASS: warna merek untuk pilihan aktif; tidak ada gradien baru.
- R-04 PASS: ikon meja, orang, dan chevron memberi petunjuk fungsi yang berbeda.
- R-06 PASS: Inter dan skala teks yang sudah disetujui dipertahankan untuk label/angka.
- R-07 PASS: tidak menambahkan pola latar.
- R-08 PASS: chevron menandai dialog pemilih; tidak ada panah CTA dekoratif.
- R-09 PASS: tidak menambahkan badge dekoratif; label belum dibayar berasal dari tagihan aktif.
- R-10 PASS: tidak menambahkan glassmorphism.
- R-12 PASS: elevasi hanya berasal dari dialog bersama; pilihan meja tetap datar.
- R-13 PASS: tidak menambahkan glow.
- R-14 PASS: tile digunakan hanya untuk pilihan meja yang dapat ditekan, bukan kartu fitur.
- R-19 PASS: memakai transisi dialog bersama; tidak menambahkan loop atau animasi baru.
- R-22 PASS: tidak membuat ilustrasi baru; empty state keranjang memakai komponen yang ada.
- Liveliness/dials PASS: ENERGY 2 / RHYTHM 2 / MOTION 2 dinyatakan sebelum implementasi dan dipertahankan.
- Liveliness/fokus PASS: daftar pesanan dan tombol simpan mendominasi panel; pemilih sekunder ringkas.
- Liveliness/ruang PASS: detail dibuka saat diperlukan dan keterangan subtotal dikelompokkan.
- Liveliness/aksen PASS: hijau Posmivo menandai aksi simpan dan pilihan, tanpa warna tambahan.
- Liveliness/identitas PASS: Inter, hijau hutan, foto menu yang ada, dan radius bersama dipertahankan.
- Liveliness/design read PASS: konteks kasir tablet dan tiga dial diumumkan sebelum edit.
- C-1 PASS: tujuan setiap keputusan utama ditulis pada bagian Tujuan dan keputusan.
- C-2 PASS: fungsi kontrol baru diperiksa; tidak ada kontrol placeholder yang disamarkan sebagai final.
- C-3 PASS: pemilih muncul hanya untuk makan di sini dan memakai data operasional yang relevan.
- C-4 PASS: native dialog, validasi inline, batas angka, target sentuh, dan layout kecil diperiksa; batas pengujian dijelaskan.
- C-5 PASS: bukti pengujian dipisahkan dari inspeksi kode dan hal yang belum diuji.
- R-05 PASS: panel disusun untuk pekerjaan mencatat pesanan, bukan pola halaman generik.
- R-11 PASS: input/tile 8px, dialog mengikuti komponen bersama; tidak semua komponen dijadikan pill.
- R-15 PASS: Gunakan meja dan Simpan jumlah tamu menyatakan tindakan spesifik.
- R-16 PASS: copy menjelaskan pemilihan, total tamu, serta tagihan; tidak ada jargon pemasaran.
- R-20 PASS: identitas Posmivo dipertahankan dengan fungsi POS sebagai isi utama.
- R-21 PASS: tema terang mengikuti arah Posmivo yang disetujui untuk kasir tablet.
- R-29 PASS: memakai token merek dan netral yang sudah ada.
- R-30 PASS: mengadaptasi fondasi Evo tanpa membuat salinan produk eBay.
- R-31 PASS: alasan layout, warna, bentuk, tipografi, dan ikon dicatat.

Pratinjau: [panel tablet](cashier-table-picker-tablet-2026-10-22.jpg) dan [dialog tamu](cashier-guest-picker-2026-10-22.jpg). Draft pada gambar hanya untuk pengujian visual dan telah dikosongkan.
