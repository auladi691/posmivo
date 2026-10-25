# Audit operasional 10 poin

Tanggal: 25 Oktober 2026 (Asia/Jakarta)

Audit ini menutup permintaan terakhir sebelum rilis production. Fokus utamanya adalah alur kerja tablet, kejelasan informasi, pembatasan peran, dan konsistensi input aset.

| No. | Area                      | Hasil                                                                                                                                                                                                                                                                                                                   |
| --- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Nama pelanggan di Pesanan | Tabel Pesanan dan aktivitas Ringkasan memiliki kolom **Atas nama**. Nilai kosong ditulis **Tanpa nama**, bukan disembunyikan. Detail pesanan dan struk tetap menampilkan nama bila diisi.                                                                                                                               |
| 2   | Kelola kategori menu      | Persediaan > Menu menyediakan tambah, ubah nama, hapus, dan filter kategori. Kategori yang masih dipakai produk tidak dapat dihapus sampai produknya dipindahkan/dihapus. Produk juga dapat diedit dan dihapus.                                                                                                         |
| 3   | Shift dan kas             | Satu outlet memakai satu shift aktif bersama. Seluruh transaksi outlet masuk ke shift itu, walau operator berganti. Kas masuk/keluar mencatat pelaku dan alasan. Penutupan menghitung kas yang diharapkan, kas aktual, dan selisih. Histori memuat tender Tunai, QRIS, EDC, refund, produk, serta sumber dana/provider. |
| 4   | Tata letak tablet         | Tabel responsif memperoleh label sel untuk layar sempit; kontrol, tab laporan, rentang tanggal, editor kategori, dan pesan alur pesanan mengikuti komponen/radius yang sama. Kasir tetap memisahkan area menu dan keranjang agar daftar pesanan mempunyai scroll mandiri.                                               |
| 5   | Batasan peran             | Staf/Pemilik/Manajer dapat mengubah **Antrean → Disiapkan → Siap diambil**. Kasir/Pemilik/Manajer dapat mengonfirmasi **Siap diambil → Diserahkan**. API memvalidasi aturan yang sama sehingga pembatasan tidak hanya visual.                                                                                           |
| 6   | Laporan                   | Laporan dibagi menjadi tab **Ringkasan**, **Transaksi**, dan **Bahan terbuang**, dengan preset Hari ini/7 hari/30 hari. Tabel transaksi menyertakan pelanggan, tipe pesanan, nomor meja, pembayaran, dan nilai transaksi. Ekspor CSV/XLSX mengikuti kolom yang sama.                                                    |
| 7   | Custom date               | Ringkasan mendukung rentang tanggal khusus hingga 90 hari. Pembanding otomatis memakai periode sebelumnya dengan durasi sama. Validasi mencegah tanggal terbalik atau rentang kosong.                                                                                                                                   |
| 8   | Informasi struk           | Struk pelanggan hanya menampilkan informasi yang relevan: identitas kedai, nomor/waktu, pelanggan bila ada, item, potongan/pajak/layanan bila nilainya tidak nol, rincian sumber pembayaran, total, dan footer. Nama kasir serta jumlah tamu hanya berada di tiket staf bila diperlukan.                                |
| 9   | Unggah aset               | Logo, foto produk, gambar QRIS, dan gambar akun pembayaran memakai pemilih berkas. Gambar divalidasi, dikecilkan bertahap untuk menjaga proporsi/ketajaman, dan dikonversi WebP dengan target ukuran berbeda untuk produk/logo/QRIS. URL tetap dipakai hanya untuk data yang memang berupa tautan, seperti Google Maps. |
| 10  | Sisa kebutuhan            | Split bill per item/orang, diskon otomatis per kategori, QRIS dinamis dari provider, dan uji printer fisik/APK native masih merupakan pekerjaan berikutnya. Fitur tersebut tidak disamarkan sebagai selesai.                                                                                                            |

## Quality gate

- `pnpm typecheck`: lulus lima package.
- `pnpm lint`: lulus lima package.
- `pnpm test`: 133 test aktif lulus; 29 test integrasi database dilewati ketika `TEST_DATABASE_URL` tidak tersedia.
- `pnpm build`: lulus untuk API, web production, contracts/database, dan Expo Android export.
- Prettier scoped seluruh berkas perubahan: lulus.
- `git diff --check`: lulus.

`pnpm format:check` seluruh repo tetap mencatat berkas referensi vendor Apple Design dan dua berkas lama di luar perubahan ini. Berkas yang dirilis pada audit ini lulus pemeriksaan format terpisah.
