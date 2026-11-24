# Kategori buku dan resep Hot/Ice - 2 November 2026

Status: diterapkan dan diperiksa pada produksi. Melanjutkan penyelarasan buku MENU BARU POSMIVO SIGNATURE REVISI.pdf.

## Hasil

- Seluruh 100 menu/varian buku sudah berada pada kategori yang sesuai buku.
- Total 126 produk dipertahankan; 26 menu di luar buku tetap disimpan.
- Delapan kategori tampil berurutan: COFFEE, NON COFFEE, COLD DRINK, MAIN COURSE, VEGETABLE, SNACK, TEA, ADDITIONAL.
- 27 produk dipindahkan kategori: 13 menu buku dan 14 paket Daun Jeruk tambahan.
- SIGNATURE dan DAUN JERUK sudah kosong setelah pemindahan dan dikeluarkan dari daftar kategori. Tidak ada produk yang dihapus.
- Harga, nama, foto, SKU, status aktif, opsi tambahan, dan ID produk tetap.

## Pemetaan printer

- Bar: COFFEE, NON COFFEE, COLD DRINK, TEA.
- Dapur: MAIN COURSE, VEGETABLE, SNACK, ADDITIONAL.
- TEA sebelumnya terpetakan ke Dapur; sekarang disesuaikan ke Bar sebagai kategori minuman.
- Pemetaan mengikuti ID kategori yang sudah ada. Tidak mengubah perangkat printer atau koneksinya.

## Resep Hot/Ice

- Sesuai arahan pengguna, bahan dan takaran selain es sama untuk tiap pasangan.
- Takaran es 100 g per porsi diambil dari resep Americano Ice yang sudah tersimpan. Hot tidak memiliki Ice Cube.
- Americano Hot dibuat dari resep Americano Ice tanpa Ice Cube.
- Kopi Posmivo Hot dibuat dari resep Kopi Posmivo Ice tanpa es; resep Ice dibuat versi 2 dengan tambahan Ice Cube 100 g.
- Caffe Latte Ice dibuat dari resep Caffe Latte Hot dengan tambahan Ice Cube 100 g.
- Empat versi resep baru dibuat; satu versi lama dinonaktifkan. Seluruh baris resep lama dan takarannya tetap tersimpan untuk riwayat.
- Keenam menu Hot/Ice kini memiliki resep aktif dan lolos syarat katalog kasir. Ini tidak menjamin semua bahan tersedia; stok tetap diperiksa ketika transaksi.

## Daftar pemindahan kategori

| Menu | Sebelum | Sesudah |
| --- | --- | --- |
| Cotton Cloud Orange | SIGNATURE | COFFEE |
| Berry Matcha | SIGNATURE | NON COFFEE |
| Matcha Ube | SIGNATURE | NON COFFEE |
| Matcha Cheese | SIGNATURE | NON COFFEE |
| Yogurt Strawberry | COLD DRINK | NON COFFEE |
| Yogurt Blueberry | COLD DRINK | NON COFFEE |
| Popchicken With Frenc Fries | SNACK | MAIN COURSE |
| Cotton Cloud Apple | SIGNATURE | COFFEE |
| Dirty Latte | SIGNATURE | COFFEE |
| Nasi Daun Jeruk Bakar Rujak | DAUN JERUK | MAIN COURSE |
| Nasi Daun Jeruk Ayam Bakar Manis | DAUN JERUK | MAIN COURSE |
| Nasi Daun Jeruk Ayam Serundeng | DAUN JERUK | MAIN COURSE |
| Nasi Daun Jeruk Ayam Cabe Ijo | DAUN JERUK | MAIN COURSE |
| Nasi Daun Jeruk Ayam Geprek | DAUN JERUK | MAIN COURSE |
| Nasi Daun Jeruk Ayam Teriyaki | DAUN JERUK | MAIN COURSE |
| Daun Jeruk Ayam Sambal Matah | DAUN JERUK | MAIN COURSE |
| Nasi Daun Jeruk Beef Teriyaki | DAUN JERUK | MAIN COURSE |
| Daun Jeruk Beef Sambal Matah | DAUN JERUK | MAIN COURSE |
| Daun Jeruk Cumi Cabe Garam | DAUN JERUK | MAIN COURSE |
| Daun Jeruk Cumi Saos Padang | DAUN JERUK | MAIN COURSE |
| Daun Jeruk Udang Saos Padang | DAUN JERUK | MAIN COURSE |
| Daun Jeruk Udang Cabe Garam | DAUN JERUK | MAIN COURSE |
| Daun Jeruk Dori Sambal Matah | DAUN JERUK | MAIN COURSE |
| Lion Tamer | SIGNATURE | COFFEE |
| Golden Bloom | SIGNATURE | COFFEE |
| Ocean Sky Candy | SIGNATURE | COLD DRINK |
| Blue Sunrise Signature | SIGNATURE | COLD DRINK |

## Rincian versi resep baru

### Americano - Hot - versi 1

Hasil resep: 1.0 porsi.

| Bahan | Jumlah per resep |
| --- | --- |
| Galon Cleo | 100 |
| Espresso | 36 |

### Kopi Posmivo (Gula Aren) - Hot - versi 1

Hasil resep: 1.0 porsi.

| Bahan | Jumlah per resep |
| --- | --- |
| Gula Aren | 25 |
| Milk Based | 120 |
| Espresso | 36 |

### Kopi Posmivo (Gula Aren) - Ice - versi 2

Hasil resep: 1.0 porsi.

| Bahan | Jumlah per resep |
| --- | --- |
| Gula Aren | 25 |
| Milk Based | 120 |
| Espresso | 36 |
| Ice Cube | 100 |

### Caffe Latte - Ice - versi 1

Hasil resep: 1.0 porsi.

| Bahan | Jumlah per resep |
| --- | --- |
| Omela UHT | 120 |
| Espresso | 36 |
| Ice Cube | 100 |

## Menu yang masih belum siap (17)

Setelah ketiga varian baru mendapat resep, jumlah menu belum siap turun dari 20 menjadi 17. Resep menu lain tidak diubah/diarang.

- Air Mineral
- Berry Cloud Tea
- Berry Fun Blast
- Black Coffe Signature
- Capcay Seafood
- Croissant Dubai Kunafa
- Croissant Triple Choco
- Cromboloni Chocolate
- Cromboloni Tiramisu
- Dubai Chewy Cookie
- Garlic Pakcoy
- Kopi Posmivo Literan
- Mint vanilla late
- Nasi Putih
- Red Candy
- Telur Ceplok
- V60 Japanese

## Pengujian dan cadangan

- Backup penuh database disimpan di server dan Mac secara privat, di luar Git.
- Simulasi dijalankan dengan rollback sebelum perubahan live.
- Seluruh snapshot produk/kategori/resep diperiksa agar perubahan bersamaan tidak tertimpa.
- Hash tabel operasional lain dibandingkan sebelum-sesudah; stok, pesanan, pembayaran, pengguna, serta transaksi tetap.
- Validasi pasca-commit lulus: seluruh 100 kategori buku cocok, semua 126 produk utuh, nama/harga/foto tetap, dan setiap pasangan Hot/Ice identik kecuali 100 gram es.
- Pemeriksaan memastikan hanya satu resep aktif per produk dan tidak mengubah baris recipe_items lama.
- Audit event: catalog.book_categories_and_ice_recipes_applied / book-categories-recipes-20261102.
- Tidak perlu build web atau instal APK ulang. Refresh/sinkronisasi saat online untuk mengambil kategori, resep, dan pemetaan cetak terbaru.

Manifest: [menu-book-category-recipe-alignment-2026-11-02.json](menu-book-category-recipe-alignment-2026-11-02.json).
