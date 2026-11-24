# Resep dari pengguna - 2 November 2026

Status: ketiga resep sudah diterapkan dan diverifikasi di live.

## V60 Japanese

Resep aktif versi 1, hasil 1 porsi: Single Origin (Arabica) 15 gram. Tidak menambahkan air/es/kemasan yang tidak diberikan pengguna.

## Red Candy

Resep aktif versi 1. Hasil resep: 1 menu terjual; Kopi Posmivo Literan dihitung per 1 botol/menu literan.

| Bahan persediaan | Takaran |
| --- | --- |
| Juice Cranberry | 100 ml |
| Mojito Mint | 10 g |
| Air Soda (Zoda) | 100 ml |
| Transwhip Cream | 20 ml |
| Omela UHT | 10 ml |
| Syrup Caramel | 5 g |

## Kopi Posmivo Literan

Resep aktif versi 1. Hasil resep: 1 menu terjual; Kopi Posmivo Literan dihitung per 1 botol/menu literan.

| Bahan persediaan | Takaran |
| --- | --- |
| Omela UHT | 400 ml |
| Creamer | 200 g |
| Transwhip Cream | 150 ml |
| Gula Aren | 130 g |
| Espresso | 230 ml |

## Konfirmasi pengguna

- Syrup mint dipadankan dengan Mojito Mint; UHT dengan Omela UHT; brown sugar dengan Gula Aren; whipcream dengan Transwhip Cream.
- Pengguna secara eksplisit menyetujui takaran akhir: Mojito Mint 10 g, Syrup Caramel 5 g, Gula Aren 130 g, dan Transwhip Cream untuk Kopi Literan 150 ml. Ini merupakan takaran resep yang disetujui, bukan konversi fisik umum 1 ml = 1 gram. Zoda dicatat 100 ml.
- Tidak mengubah satuan master bahan, harga pokok, saldo stok, harga jual, foto, atau kategori menu.

## Verifikasi

- Backup penuh dibuat di server sebelum penerapan V60 dan sebelum dua resep akhir. Backup tetap privat, tidak masuk Git.
- Simulasi rollback dan penerapan transaksi lulus; resep baru hanya dibuat jika belum ada resep aktif agar tidak menimpa perubahan pengguna.
- Dua resep akhir menambah 2 versi resep dan 11 baris bahan. Query pasca-commit memverifikasi seluruh nama, takaran, satuan, versi 1 dan yield 1.
- Hash seluruh tabel selain recipes/recipe_items/audit_logs harus tetap sama sebelum/sesudah transaksi. Riwayat resep dan recipe_items lama utuh.
- Audit event: recipe.client_provided pada masing-masing ID menu.
- Ketiga menu kini memenuhi syarat resep aktif di kasir; stok bahan tetap diperiksa pada transaksi. Tidak membuat transaksi uji di live.
- Cukup refresh/sinkronisasi saat online; tidak memerlukan instal ulang APK.

## Menu aktif yang masih membutuhkan resep (9)

- Capcay Seafood
- Croissant Dubai Kunafa
- Croissant Triple Choco
- Cromboloni Chocolate
- Cromboloni Tiramisu
- Dubai Chewy Cookie
- Garlic Pakcoy
- Nasi Putih
- Telur Ceplok

Rencana percepatan halaman tetap ditunda: [PERFORMANCE_NEXT_PLAN_2026-11-02.md](PERFORMANCE_NEXT_PLAN_2026-11-02.md).
