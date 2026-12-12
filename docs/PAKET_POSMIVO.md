# Paket Posmivo

Status: acuan penawaran SaaS untuk UMKM F&B. Harga dan kuota tahap awal tersedia di API lokal; panel Admin dan verifikasi perangkat fisik belum selesai. Tidak ada trial; pelanggan bisa mulai dari Free.

| Paket | Harga langganan | Batas outlet | Akun aktif |
| --- | --- | --- | --- |
| Free | Rp0 | 1 per organisasi | Pemilik + 1 kasir |
| Pro | Rp49.000/outlet/bulan | Maks. 3 per organisasi | Maks. 30 per outlet, termasuk pemilik |
| Custom | Harga dasar Pro + penawaran khusus | Sesuai kebutuhan | Sesuai kontrak |

Pro mencakup hosting standar. Tiga outlet berbiaya Rp147.000/bulan; setiap outlet punya laporan sendiri. Tidak ada biaya tambahan per akun dalam kuota Pro. Custom untuk lebih dari tiga outlet atau kebutuhan khusus. Harga tahunan Rp549.000/outlet baru ditawarkan setelah margin pilot terbukti.

## Perbandingan paket

`Ya` = termasuk, `—` = tidak termasuk, `Opsi` = dapat ditambahkan lewat penawaran Custom.

| Fitur | Free | Pro | Custom |
| --- | --- | --- | --- |
| **Akun dan perangkat** | | | |
| Outlet | 1 | Maks. 3 | Sesuai kontrak |
| Akun aktif | Pemilik + 1 kasir | Maks. 30 per outlet | Sesuai kontrak |
| Peran Manajer, Pelayan, Staf Bar/Dapur | — | Ya | Ya |
| Atur izin per peran | — | Ya | Ya |
| Hak akses per cabang | — | — | Opsi |
| Tablet kasir per outlet | 1 | Beberapa, sesuai alur yang lulus uji | Sesuai kontrak |
| Masuk dengan PIN untuk staf | Ya | Ya | Ya |
| **Kasir dan pesanan** | | | |
| Makan di sini (langsung bayar) dan bawa pulang | Ya | Ya | Ya |
| Varian Hot/Ice dan catatan item | Ya | Ya | Ya |
| Tagihan meja terbuka, tambah menu ke tagihan | — | Ya | Ya |
| Pesan mandiri lewat QR (`/pesan`), kasir mendatangi pelanggan untuk konfirmasi | Ya, satu QR outlet tanpa nomor meja | Ya, QR per meja (nomor meja otomatis) + QR umum bawa pulang | Ya |
| Popup + notifikasi pesanan mandiri masuk ke kasir, lalu detail pesanan | Ya | Ya | Ya |
| Menu pesanan mandiri tampil seperti Kasir (foto, kategori, Hot/Ice) dan menandai menu **Habis** | Ya | Ya | Ya |
| Pelayan mengonfirmasi pesanan mandiri di meja (masuk tagihan, bayar di kasir) | — | Ya | Ya |
| Setelah konfirmasi: bayar sekarang | Ya | Ya | Ya |
| Setelah konfirmasi: bayar nanti (masuk tagihan aktif meja; pesanan berikutnya dari meja sama ditambahkan) | — | Ya | Ya |
| Catat pesanan GoFood/GrabFood | — | Ya | Ya |
| Diskon | Ya | Ya | Ya |
| Void dan refund, wajib alasan dan tercatat di audit | Pemilik dan Kasir | Pemilik, Manajer, dan Kasir | Pemilik, Manajer, dan Kasir |
| **Pembayaran** | | | |
| Tunai | Ya | Ya | Ya |
| QRIS statis, konfirmasi manual | Ya | Ya | Ya |
| EDC dengan nomor referensi | Ya | Ya | Ya |
| Pembayaran sebagian dan campuran | — | Ya | Ya |
| QRIS dinamis | — (belum terhubung) | — (belum terhubung) | — (belum terhubung) |
| **Cetak** | | | |
| Jumlah printer per outlet | 1 (struk pelanggan) | 3 (pelanggan, Bar, Dapur) | Sesuai kontrak |
| Koneksi & kertas printer (APK, ESC/POS) | LAN, Bluetooth, USB OTG; 58/76/80 mm/kustom | Sama | Sama |
| Kirim struk dan rekap shift via WhatsApp (tautan `wa.me`, tanpa API/biaya) | Ya | Ya | Ya |
| Struk pelanggan | Ya | Ya | Ya |
| Tiket Bar dan Dapur otomatis per kategori | — | Ya | Ya |
| Logo dan format struk sendiri | — | — | Opsi |
| **Menu, resep, dan stok** | | | |
| Produk aktif | Maks. 50 | Tanpa batas | Tanpa batas |
| Stok produk jadi | Ya | Ya | Ya |
| Resep, potong stok bahan otomatis, HPP dan laba | — | Ya | Ya |
| Stok masuk, kedaluwarsa, koreksi, dan stok opname | — | Ya | Ya |
| Bahan untuk modifier | — | Ya | Ya |
| Impor/ekspor menu Excel | Menu saja | Menu dan resep | Menu dan resep |
| Menu dan harga terpusat antaroutlet | — | — | Opsi |
| **Shift dan kas** | | | |
| Buka dan tutup shift | Ya | Ya | Ya |
| Kas masuk/keluar dan penelusuran selisih | — | Ya | Ya |
| **Laporan** | | | |
| Riwayat penjualan dan ekspor | Ya | Ya | Ya |
| Laporan per outlet, kanal mitra, dan rekap shift | — | Ya | Ya |
| Dasbor gabungan antaroutlet | — | — | Opsi |
| Laporan khusus | — | — | Opsi |
| **Offline** | | | |
| Kasir Android offline dengan sinkronisasi | Ya | Ya | Ya |
| **Bantuan** | | | |
| Bantuan | Mandiri | Chat pada jam kerja | Sesuai kontrak |
| Migrasi data, penyiapan outlet, pelatihan staf | — | — | Opsi |

Kolom Free dan Pro mengikuti batasan paket yang berlaku di API (`hasBasicSales`). Opsi Custom yang belum ada di kode (dasbor gabungan, akses per cabang, menu terpusat, struk berlogo) wajib divalidasi sebelum dijanjikan ke klien.

## Free: mulai jualan

- Kasir untuk pesanan makan di sini dan bawa pulang.
- Terima tunai dan catat QRIS statis dengan konfirmasi manual.
- Kasir Android offline untuk metode yang lulus uji, lalu sinkronkan saat koneksi kembali.
- Satu printer untuk struk pelanggan.
- Kelola maksimal 50 produk aktif: menu, kategori, harga, dan stok produk jadi. Satu tablet kasir.
- Buka dan tutup shift dasar.
- Lihat dan ekspor riwayat penjualan. Tidak ada kuota transaksi yang menghentikan kasir.
- Pemilik dan kasir punya akun masing-masing; kasir bisa masuk dengan PIN. Bantuan mandiri.

## Pro: jalankan tim, meja, dan dapur

Semua manfaat Free, ditambah:

- **Tim per shift:** akun terpisah dan hak akses sesuai peran bagi pemilik, manajer, kasir, pelayan, serta staf bar/dapur. Gunakan beberapa perangkat sesuai alur yang lulus uji.
- **Pesanan meja:** tambah pesanan ke tagihan terbuka yang sama. Terima pembayaran sebagian, campuran tunai dan QRIS, serta EDC dengan konfirmasi manual.
- **Bar dan dapur:** tiga printer per outlet (pelanggan, Bar, Dapur); tiket otomatis sesuai kategori menu, terpisah dari struk pelanggan.
- **Stok dan margin:** kurangi stok bahan otomatis sesuai resep; lihat HPP dan laba berdasarkan biaya bahan yang diisi. Batas 50 produk Free tidak berlaku.
- **Tutup kas:** catat kas masuk/keluar dan telusuri selisih saat tutup shift.
- **Laporan dan bantuan:** lihat penjualan per outlet dan kanal, termasuk pesanan GoFood/GrabFood yang dicatat staf. Bantuan chat pada jam kerja; kunjungan ditawarkan terpisah.

## Custom

Fitur Pro, ditambah akses dan layanan sesuai kebutuhan bisnis. Biaya satu kali dan biaya berulang dirinci terpisah:

- Dasbor gabungan untuk membandingkan penjualan dan laba antaroutlet, dengan rincian per cabang.
- Hak akses per cabang: pemilik bisa melihat semua outlet; manajer hanya melihat cabang yang ditugaskan.
- Menu dan harga terpusat, dengan opsi harga berbeda per outlet.
- Logo dan format struk sesuai identitas usaha.
- Laporan atau penyesuaian fitur yang disepakati.
- Bantuan migrasi data, penyiapan outlet, dan pelatihan staf sesuai cakupan penawaran.

## Catatan akses dan penawaran

- Paket menentukan fitur dan batas outlet; peran menentukan siapa yang boleh memakai fitur tersebut.
- Pesanan makan di sini tersedia di Free. Pengelolaan meja dan tagihan terbuka masuk Pro. QRIS dinamis belum terhubung.
- Pencatatan GoFood dan GrabFood dilakukan manual oleh staf; belum mencakup penerimaan pesanan otomatis.
- Validasi kesiapan dasbor gabungan dan pengelolaan menu/harga terpusat sebelum menjanjikannya. Verifikasi alur offline dan cetak pada APK rilis, tablet, dan printer fisik sebelum mengandalkannya sebagai klaim penjualan.
- Pembanding: [Moka menampilkan](https://www.mokapos.com/harga) Rp299.000/Rp499.000/Rp799.000 per outlet/bulan dengan kuota hingga 5/10/20 karyawan per outlet sebelum biaya tambahan. Posmivo menawarkan 30 akun aktif per outlet pada Pro, termasuk pemilik; satuan kuota kedua produk berbeda. Uji tablet dan printer setara sebelum mengklaim kasir, cetak, atau rekonsiliasi lebih andal.
