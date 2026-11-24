# Persediaan tablet dan penataan area bahan — 29 Oktober 2026

## Permintaan dan batas perubahan

Menuntaskan sembilan temuan [audit persediaan](AUDIT_UI_PERSEDIAAN_2026-10-29.md), memperbaiki area bahan berdasarkan bahan/resep nyata, serta mengikuti keputusan terakhir: **hanya Bar dan Dapur**. Tidak tersedia kategori Bersama. Area menunjukkan penanggung jawab bahan; resep lintas area tetap boleh memakai bahan yang sama dan tidak menggandakan saldo.

## Perubahan

1. **Stok masuk** menjadi tindakan utama tersendiri, juga bisa dibuka dari rincian bahan. Form meminta bahan, jumlah, tanggal masuk; kedaluwarsa/batch opsional atau wajib mengikuti bahan. Ini tidak mengubah nama, biaya, area, atau batas minimum bahan. Tanggal masa depan, jumlah nol dan kedaluwarsa sebelum masuk ditolak server.
2. **Ubah bahan** hanya mengubah data induk. Stok awal tersedia saat menambah bahan. Satuan bahan lama tidak dapat diganti melalui form agar ledger tetap konsisten. SKU/status ditempatkan pada bagian lanjutan.
3. **Toolbar ringkas**: tab stok/riwayat, pencarian, area dan kondisi. Kondisi mencakup menipis, habis, kedaluwarsa dan arsip. Kondisi menggunakan teks, tidak hanya warna.
4. **Tabel stok** berfokus pada bahan, stok siap pakai, minimum dan kondisi. Rincian tetap terlihat pada tablet portrait; biaya, tanggal masuk, batch dan identitas dibuka lewat dialog. Angka rata kanan; biaya pecahan seperti Rp1,5 tidak dibulatkan menjadi Rp2.
5. **Pilihan massal** hanya untuk bahan yang dipilih. Pilih semua mengikuti hasil filter. Penyesuaian area menggunakan endpoint yang memeriksa organisasi, hak inventory.manage, dan mencatat audit; bahan dari organisasi lain membatalkan seluruh operasi.
6. **Riwayat** memakai pencarian server dan halaman 20 entri, dengan area, jenis aktivitas, periode cepat dan tanggal khusus. Riwayat lama dapat dicari melampaui 200 entri. Saldo sebelum/sesudah dihitung dari ledger lengkap sebelum filter/paginasi. Tanggal masuk dipertahankan terpisah dari waktu pencatatan.
7. **Kepadatan tablet** diperbaiki: tabel memiliki scroll sendiri dan header menetap. Ukuran 1024×768, 768×1024 dan 1280×800 diperiksa. Tombol Rincian dan kolom penting tidak memerlukan scroll horizontal pada ukuran tablet yang diuji; kontrol seleksi mempunyai target sentuh 44px dengan kotak visual lebih kecil.
8. **Keadaan kosong/gagal** membedakan belum ada bahan dengan filter tanpa hasil, menyediakan reset, coba lagi dan semua tanggal. Riwayat rincian menampilkan pelaku, alasan, pesanan, batch, tanggal masuk dan saldo sebelum/sesudah.
9. **Template Excel** hanya menawarkan Bar/Dapur, mempertahankan tanggal masuk, rumus stok minimum dan validasi lainnya, serta mengarahkan penerimaan berikutnya melalui Stok masuk.

## Dasar pengelompokan 62 bahan

Pemeriksaan menggunakan menu aktif, versi resep aktif dan opsi produk aktif di data kedai. Hasil: **25 bahan Bar, 37 bahan Dapur, 0 belum diatur**. Daftar keputusan tersimpan dalam `scripts/data/posmivo-ingredient-areas-2026-10-29.json` bersama alasan dan kategori resep. Tidak memakai tebakan kata seperti “keju pasti Bar”. Bubuk Malted Cheese dipakai French Fries, Meses Cokelat dipakai Pisang Bakar; keduanya Dapur.

Air Mineral dikelola Bar karena dipakai enam menu minuman aktif dan satu menu dapur, Mie Godog Posmivo. Resep dapur tetap memakai bahan dan stok Air Mineral yang sama; tidak menambah area gabungan.

| Bahan                | Area  | Contoh menu aktif / penggunaan                                           |
| -------------------- | ----- | ------------------------------------------------------------------------ |
| Air Mineral          | Bar   | Americano, Lemon Tea, Lychee Freeze                                      |
| Air Soda             | Bar   | Blue Lemonade, Lychee Freeze, Mojito Lychee                              |
| Bawang Merah         | Dapur | Nasi Goreng Seafood, Nasi Goreng Special                                 |
| Bawang Putih         | Dapur | Kwetiaw Goreng Ayam, Kwetiaw Goreng Seafood, Mie Godog Posmivo            |
| Beras Premium        | Dapur | Nasi Ayam Bakar Bumbu Rujak, Nasi Ayam Bakar Manis, Nasi Ayam Cabe Ijo   |
| Biji Kopi Arabica    | Bar   | Americano, Butterscoth Sea Salt, Caramel Machiato                        |
| Bubuk Cokelat        | Bar   | Chocolate                                                                |
| Bubuk Malted Cheese  | Dapur | French Fries Malted Cheese                                               |
| Bubuk Matcha         | Bar   | Matcha                                                                   |
| Bubuk Red Velvet     | Bar   | Red Velvet                                                               |
| Bubuk Taro           | Bar   | Taro Milk                                                                |
| Bumbu Ayam Serbaguna | Dapur | Nasi Ayam Serundeng                                                      |
| Bumbu Rujak          | Dapur | Nasi Ayam Bakar Bumbu Rujak                                              |
| Bumbu Sambal Matah   | Dapur | Nasi Ayam Sambal Matah, Nasi Beef Sambal Matah, Nasi Dori Sambal Matah   |
| Cabai Hijau          | Dapur | Nasi Ayam Cabe Ijo                                                       |
| Cabai Merah          | Dapur | Nasi Ayam Geprek, Nasi Cumi Cabe Garam, Nasi Daun Jeruk Ayam Geprek      |
| Cheese Roll Beku     | Dapur | Cheese Roll, Flater Mix                                                  |
| Cumi Bersih          | Dapur | Kwetiaw Goreng Seafood, Nasi Cumi Cabe Garam, Nasi Cumi Saos Padang      |
| Daging Ayam Fillet   | Dapur | Kwetiaw Goreng Ayam, Mie Godog Posmivo, Nasi Ayam Bakar Bumbu Rujak       |
| Daging Sapi Iris     | Dapur | Nasi Beef Sambal Matah, Nasi Beef Teriyaki                               |
| Daun Jeruk           | Dapur | Nasi Daun Jeruk Ayam Bakar, Nasi Daun Jeruk Ayam Geprek                  |
| Dimsum Beku          | Dapur | Dimsum Goreng/Kukus, Flater Mix                                          |
| Es Batu              | Bar   | Americano, Blueberry Milk, Blue Lemonade                                 |
| Fillet Dori          | Dapur | Nasi Dori Sambal Matah                                                   |
| Gelas Plastik 16 oz  | Bar   | Americano, Blueberry Milk, Blue Lemonade                                 |
| Gula Aren Cair       | Bar   | Ice Coffee Posmivo, Susu Aren                                             |
| Gyoza Beku           | Dapur | Flater Mix, Gyoza Goreng/Kukus                                           |
| Kecap Manis          | Dapur | Kwetiaw Goreng Ayam, Kwetiaw Goreng Seafood, Nasi Ayam Bakar Bumbu Rujak |
| Keju Parut           | Dapur | Pisang Bakar Keju Coklat                                                 |
| Kelapa Serundeng     | Dapur | Nasi Ayam Serundeng                                                      |
| Kemasan Snack        | Dapur | Cheese Roll, Dimsum Goreng/Kukus, Flater Mix                             |
| Kentang Goreng Beku  | Dapur | Flater Mix, French Fries, French Fries Malted Cheese                     |
| Kotak Makan          | Dapur | Kwetiaw Goreng Ayam, Kwetiaw Goreng Seafood, Mie Godog Posmivo            |
| Kwetiau Basah        | Dapur | Kwetiaw Goreng Ayam, Kwetiaw Goreng Seafood                              |
| Meses Cokelat        | Dapur | Pisang Bakar Keju Coklat                                                 |
| Mie Telur            | Dapur | Mie Godog Posmivo                                                         |
| Minuman Yoghurt      | Bar   | Yoghurt Blueberry, Yoghurt Strawberry                                    |
| Minyak Goreng        | Dapur | Cheese Roll, Dimsum Goreng/Kukus, Flater Mix                             |
| Perasan Lemon        | Bar   | Lemon Tea, Mojito Lychee, Mojito Orgin                                   |
| Pisang Raja          | Dapur | Pisang Bakar Keju Coklat                                                 |
| Roti Tawar           | Dapur | Pisang Bakar Keju Coklat                                                 |
| Saus Cocol           | Dapur | Cheese Roll, Dimsum Goreng/Kukus, Flater Mix                             |
| Saus Padang          | Dapur | Nasi Cumi Saos Padang, Nasi Udang Saos Padang                            |
| Saus Teriyaki        | Dapur | Nasi Ayam Teriyaki, Nasi Beef Teriyaki                                   |
| Sayuran Campur       | Dapur | Kwetiaw Goreng Ayam, Kwetiaw Goreng Seafood, Mie Godog Posmivo            |
| Sea Salt Powder      | Bar   | Butterscoth Sea Salt                                                     |
| Sedotan              | Bar   | Americano, Blueberry Milk, Blue Lemonade                                 |
| Sendok Garpu Kayu    | Dapur | Kwetiaw Goreng Ayam, Kwetiaw Goreng Seafood, Mie Godog Posmivo            |
| Sirup Blueberry      | Bar   | Blueberry Milk, Blue Lemonade, Yoghurt Blueberry                         |
| Sirup Butterscotch   | Bar   | Butterscoth Sea Salt                                                     |
| Sirup Caramel        | Bar   | Caramel Machiato                                                         |
| Sirup Lemon          | Bar   | Blue Lemonade, Lemon Tea, Mojito Orgin                                   |
| Sirup Lychee         | Bar   | Lychee Freeze, Lychee Tea, Mojito Lychee                                 |
| Sirup Mint           | Bar   | Mint Latte Vanilla                                                       |
| Sirup Strawberry     | Bar   | Strawberry Milk, Yoghurt Strawberry                                      |
| Sirup Vanilla        | Bar   | Mint Latte Vanilla                                                       |
| Susu Kental Manis    | Bar   | Blueberry Milk, Chocolate, Matcha                                        |
| Susu UHT Full Cream  | Bar   | Blueberry Milk, Butterscoth Sea Salt, Caramel Machiato                   |
| Tahu Putih           | Dapur | Tahu Cabe Garam                                                          |
| Teh Celup            | Bar   | Lemon Tea, Lychee Tea                                                    |
| Telur Ayam           | Dapur | Kwetiaw Goreng Ayam, Kwetiaw Goreng Seafood, Mie Godog Posmivo            |
| Udang Kupas          | Dapur | Kwetiaw Goreng Seafood, Nasi Goreng Seafood, Nasi Udang Cabe Garam       |

## Integritas dan verifikasi

- API: 85 tes lulus, termasuk integrasi PostgreSQL (tidak dilewati); web 108 tes lulus. Mobile 52 dan contracts 38 pada baseline yang sama; native tidak diubah. Lima typecheck dan build produksi API/web lulus.
- Tes mencakup penerimaan bertanggal, biaya pecahan, larangan lintas organisasi, izin hanya-baca, perubahan massal dengan ID deduplikasi, penolakan area gabungan, paginasi 225 entri dan saldo benar setelah pencarian/filter.
- Backup database lokal privat dibuat sebelum perubahan area. Pengelompokan lokal mengubah area/updated_at dan audit saja; tidak mengubah jumlah stok, transaksi, resep, batch atau tanggal masuk.
- Paket APK tetap 0.2.5/code 7. Perubahan kali ini merupakan web/API yang dimuat WebView; tidak ada perubahan driver printer atau kode native, sehingga tidak membutuhkan APK baru. Tutup lalu buka aplikasi untuk memuat rilis web terbaru.
- Pemeriksaan sentuhan pada tablet asli, keyboard perangkat dan kertas printer fisik tetap memerlukan perangkat pemilik. Pemeriksaan viewport browser tidak menggantikan uji perangkat tersebut.

## Rilis

Kode aplikasi `f3ab51d2` sudah di-push ke main dan dirilis ke SumoPod. Health, root HTML, 11 aset build dan template Excel melalui HTTPS merespons 200. Template produksi identik dengan workbook Git. Kedua proses PM2 online, environment identik dengan backup dan paritas hash seluruh file source Git/server lulus.

Pengelompokan produksi disimpan melalui UI Pemilik dalam dua operasi audit: 25 Bar dan 37 Dapur. Sisa belum diatur 0. Hash seluruh 261 baris ledger, 62 detail bahan selain area/updated_at, 50 resep dan 314 baris recipe_items identik sebelum/sesudah. Jumlah inti sebelum/sesudah deployment tetap 29 pesanan, 33 pembayaran, 59 item dan 62 bahan. Backup database/source/environment/proses disimpan privat di server sebelum deployment; tidak ada migrasi skema atau reset.

UI produksi diverifikasi pada landscape/portrait. Riwayat menampilkan 261 entri dalam 14 halaman dan pindah halaman berhasil. Header tabel tetap terlihat setelah daftar digulir sampai akhir; tidak ada overflow horizontal tablet atau error konsol pada pemeriksaan akhir. Bukti visual disimpan di direktori output sesi `inventory-redesign-20261029` (di luar Git). APK tetap 0.2.5 karena tidak ada perubahan native.
