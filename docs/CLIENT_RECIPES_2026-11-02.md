# Resep dari pengguna - 2 November 2026

## V60 Japanese - sudah diterapkan di live

Hasil resep: 1 porsi. Single Origin (Arabica): 15 gram. Menggunakan bahan existing yang aktif dan satuannya gram. Resep aktif versi 1 dibuat tanpa mengubah harga, foto, kategori, atau stok bahan. Tidak menambahkan air, es, atau kemasan yang tidak disebutkan pengguna.

Validasi: menu dan bahan dicocokkan berdasarkan ID tenant; menolak jika resep aktif sudah ditambahkan sejak pemeriksaan. Hasil query pasca-commit menunjukkan jumlah 15,0000 g, yield 1, versi 1. Backup penuh database tersimpan privat sebelum perubahan. Audit event recipe.client_provided.

## Red Candy - menunggu kepastian padanan/satuan

Takaran asli pengguna:

| Bahan | Takaran yang diberikan |
| --- | --- |
| Juice cranberry | 100 ml |
| Syrup mint | 10 ml |
| Zoda | 100 (satuan belum disebut; Air Soda (Zoda) existing memakai ml) |
| Transwhip | 20 ml |
| UHT | 10 ml |
| Syrup caramel | 5 (satuan belum disebut) |

Padanan yang sudah jelas: Juice Cranberry (ml), Air Soda (Zoda) (ml), Transwhip Cream (ml). Perlu konfirmasi: syrup mint apakah Mojito Mint (existing gram); Syrup Caramel existing gram; UHT apakah Omela UHT. Belum membuat resep aktif parsial atau menambahkan konversi gram/ml berdasarkan dugaan.

## Kopi Halmit Literan - menunggu kepastian padanan/satuan

| Bahan | Takaran yang diberikan |
| --- | --- |
| Milk UHT | 400 ml |
| Creamer | 200 gr |
| Whipcream (ditulis Whifcream) | 150 gt (perlu konfirmasi gram) |
| Brown sugar | 130 ml |
| Espresso | 230 ml |

Padanan jelas: Creamer (g), Espresso (ml). Perlu konfirmasi: UHT apakah Omela UHT; Whipcream apakah Transwhip Cream yang memakai ml atau bahan terpisah gram; Brown sugar apakah Gula Aren yang memakai gram atau bahan cair terpisah. Tidak mengubah satuan master bahan existing karena dapat memengaruhi seluruh resep dan saldo persediaan.

## Langkah berikutnya

1. Tunggu jawaban pengguna terkait padanan bahan dan satuan/konversi, termasuk takaran caramel dan whipcream.
2. Baca ulang resep live agar tidak menimpa resep yang mungkin sudah ditambahkan pengguna.
3. Pasang dua resep lengkap dengan versi baru, validasi yield dan takaran; pertahankan stok dan riwayat resep.
4. Refresh katalog online. Tidak membutuhkan APK baru.

Rencana optimasi akses halaman ditunda dan disimpan di [PERFORMANCE_NEXT_PLAN_2026-11-02.md](PERFORMANCE_NEXT_PLAN_2026-11-02.md).
