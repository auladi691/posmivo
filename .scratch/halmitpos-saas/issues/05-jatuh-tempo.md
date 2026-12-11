# 05: Tangani jatuh tempo dan perpanjangan

**What to build:** Penjualan berjalan selama jeda tujuh hari. Setelahnya, transaksi baru dibatasi, tagihan lama bisa dilunasi, dan Pemilik tetap dapat membaca serta mengekspor data.

**Blocked by:** 03

**Status:** Kriteria fungsi lulus lokal

- [x] Akses mengikuti masa aktif dan jeda tujuh hari, lalu kembali aktif setelah perpanjangan tercatat.
- [x] Setelah jeda, tagihan lama bisa dilunasi tanpa menambah item atau membuat tagihan baru.
- [x] Pemilik masih bisa membaca, mengekspor, dan menjaga riwayat usahanya.

- **PASS:** API/PostgreSQL menerima penjualan dalam masa tenggang, memblokir penjualan baru serta pembuatan/penambahan tagihan setelah batas, dan tetap menerima pelunasan serta ekspor CSV Owner. BrowserOS Neo memverifikasi pesan batas akses, draft tetap tersimpan, dan pembayaran berhasil setelah Admin mencatat perpanjangan.
