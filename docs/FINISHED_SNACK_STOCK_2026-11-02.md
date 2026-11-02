# Snack jadi: persediaan dan pemakaian per penjualan

2 November 2026, diterapkan pada database produksi atas permintaan Pemilik. Empat menu sudah ada dan tetap dipakai, tidak dibuat duplikat.

| Menu | SKU persediaan baru | Stok awal | Satuan | Pemakaian per menu |
|---|---|---:|---|---:|
| Croissant Dubai Kunafa | CROISSANT-DUBAI-KU-DA7FA1 | 10 | pcs | 1 |
| Croissant Triple Choco | CROISSANT-TRIPLE-C-98E05C | 10 | pcs | 1 |
| Cromboloni Chocolate | CROMBOLONI-CHOCOLA-772511 | 10 | pcs | 1 |
| Cromboloni Tiramisu | CROMBOLONI-TIRAMIS-0C705F | 10 | pcs | 1 |

- Kategori menu SNACK, area persediaan Dapur. Harga jual keempatnya tetap Rp30.000; nama, foto, harga, kategori dan status menu tidak diubah.
- Empat bahan/barang jadi baru, empat penerimaan stok masing-masing 10 pcs tanggal 2 November 2026, empat resep versi 1 dengan yield 1, serta empat baris pemakaian 1 pcs.
- Harga beli belum diberikan. Unit cost sementara 0, ditandai `unitCostPending` pada audit penambahan; Pemilik perlu mengisinya agar HPP/laba mencerminkan biaya beli sebenarnya. Tidak mengasumsikan biaya snack gratis.
- Tidak mengarang tanggal kedaluwarsa atau batas minimum stok. Penerimaan berikutnya dapat dicatat melalui Stok masuk.
- Backup database privat disiapkan sebelum perubahan. Transaksi memeriksa scope Owner/outlet, empat nama/harga/kategori, ketiadaan bahan ganda dan resep aktif; menolak pengulangan agar tidak menggandakan stok.
- Pemeriksaan hash dalam transaksi membuktikan seluruh produk, bahan lama, resep lama, pesanan, pembayaran dan pergerakan stok lama tidak berubah. Dua belas audit entri mencatat penambahan bahan, penerimaan dan resep.
- Pembacaan ulang setelah COMMIT membuktikan saldo tiap bahan 10 pcs, area kitchen, unit pcs, yield 1 dan pemakaian 1 pcs.
- Tidak membuat transaksi penjualan uji pada live. Tidak perlu deployment kode atau pembaruan APK; data akan mengikuti refresh/sinkronisasi.

## Tambahan Dubai Chewy Cookie

Atas permintaan lanjutan Pemilik, Dubai Chewy Cookie juga diperlakukan sebagai snack jadi. Menu existing tetap aktif di SNACK dengan harga jual Rp32.000. Persediaan baru SKU `DUBAI-CHEWY-COOKIE-8E3B9A`, area Dapur, satuan pcs, stok masuk 10 pcs tanggal 2 November 2026, dan harga pokok sementara 0. Resep versi 1, yield 1, memakai 1 pcs per menu. Backup privat tersendiri, guard anti-duplikasi/scope, tiga audit dan hash data lain lulus; saldo 10 pcs serta relasi resep diverifikasi setelah COMMIT. Tidak membuat menu ganda atau mengubah harga/foto.

Menu aktif yang masih belum memiliki resep: Capcay Seafood, Garlic Pakcoy, Nasi Putih, Telur Ceplok.
