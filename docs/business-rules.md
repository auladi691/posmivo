# Aturan Bisnis Terproteksi — Posmivo

Dokumen ini mendefinisikan aturan bisnis dan fungsi inti yang **dilindungi** selama perubahan UI, refactor komponen, atau pembaruan sistem desain. Mengubah perilaku berikut memerlukan persetujuan eksplisit terlebih dahulu.

## 1. Peran, Izin, dan Multi-Outlet

- Lima peran aktif: **Pemilik (`owner`)**, **Manajer (`manager`)**, **Kasir (`cashier`)**, **Staf (`staff`)**, dan **Pelayan (`waiter`)**. Matriks lengkap ada di [ROLE_ACCESS_AND_NOTIFICATIONS.md](ROLE_ACCESS_AND_NOTIFICATIONS.md).
- Menyembunyikan tombol di UI tidak menggantikan validasi izin di API.
- Tab default setelah login mengikuti peran (Kasir ke Kasir, Staf/Pelayan ke Pesanan, Pemilik/Manajer ke Ringkasan).
- Pemindahan outlet aktif memuat ulang konteks operasional outlet tersebut tanpa mencampur data antar-outlet.

## 2. Alur Kasir, Keranjang, dan Tagihan Terbuka

- Pemilihan produk, varian Hot/Ice, modifier, catatan per item (maks 300 karakter), catatan pesanan, nama pelanggan, nomor meja (`1..tableCount`), dan jumlah tamu harus mempertahankan kalkulasi subtotal, diskon (preset maupun manual), biaya layanan, pajak, dan grand total secara akurat.
- Perpindahan antara tab **Daftar menu** dan **Tagihan aktif**, perubahan tema tampilan, atau perubahan orientasi/ukuran layar tidak boleh menghapus isi keranjang, item terpilih, atau input aktif kasir.
- Penambahan item ke tagihan meja terbuka tidak mereset durasi tagihan sejak `created_at` awal dan hanya mengirim tiket produksi untuk item baru.

## 3. Pembayaran, Diskon, dan Pembatalan

- Metode pembayaran: **Tunai**, **QRIS**, **EDC**, serta pembayaran **campuran (split)** (satu porsi tunai + satu porsi non-tunai) dan pembayaran bertahap pada tagihan meja.
- QRIS statis dan EDC tetap mensyaratkan konfirmasi manual kasir sebelum transaksi dicatat; tidak ada klaim konfirmasi otomatis dari pihak bank/mitra.
- Pesanan mitra online (**GoFood**, **GrabFood**) menggunakan harga menu reguler dengan pencatatan pembayaran mitra terpisah dari uang tunai laci.
- Pembatalan (`void` / `refund` / `reversal`) selalu meminta dialog konfirmasi eksplisit yang menjelaskan konsekuensi dan dicatat di audit log.

## 4. Shift & Kas

- Buka shift mencatat kas awal; pergerakan kas (kas masuk / kas keluar) dicatat positif dengan tipe arah yang ditentukan sistem; tutup shift menghitung selisih antara kas seharusnya dan kas fisik aktual.
- Status shift tampil pada header (`ShiftStatusPill`) dan peringatan muncul di Beranda bila shift hari sebelumnya belum ditutup.
- Selama audit atau verifikasi UI, agen dilarang membuka/menutup shift produksi atau mencatat mutasi kas sungguhan.

## 5. Katalog, Resep, dan Ledger Persediaan

- Saldo persediaan diturunkan dari `inventoryMovements` yang immutable; penjualan memotong bahan berdasarkan versi resep pada saat transaksi.
- Pemetaan area bahan hanya **Bar** dan **Dapur** (serta status `Belum diatur` untuk data lama yang belum diklasifikasi).
- Foto produk kasir di `apps/web/public/images/products/` dan `apps/web/public/images/menu-book/` beserta `ProductImage` (berkas, URL, fallback logo Posmivo) **dibekukan**. Kartu menu Kasir menampilkan foto penuh (`cover`) sesuai keputusan pemilik 30 Nov 2026.

## 6. Cetak Tiga Tujuan & Struk

- Tiga tujuan cetak independen: **Pelanggan** (58/80 mm, saat lunas), **Bar**, dan **Dapur** (saat pesanan tersimpan, mengikuti pemetaan kategori). Rincian lengkap di [THREE_PRINTERS.md](THREE_PRINTERS.md).
- Kelas dan atribut yang digunakan bridge Android (`dialog[open]`, `[data-print-target]`, `.printerBridgeHeading`, `.badge`) tidak boleh diubah atau dihapus.
- **Independensi tema cetak**: Struk cetak (`@media print` dan permukaan kertas `.receipt`) selalu menampilkan teks gelap di atas kertas putih agar hasil cetak thermal dan pratinjau kertas akurat terlepas dari mode Light atau Dark aplikasi.

## 7. Operasional Offline

- Jika dua kasir menerima tunai untuk tagihan yang sama, hanya Pemilik outlet boleh menutup konflik setelah memastikan uang kedua sudah dikembalikan. Catat jumlah, tagihan, kasir dan konfirmasi Pemilik di audit. Jangan membuat penjualan, pengembalian dana dari pembayaran pertama, mutasi stok, atau kas titipan untuk menutup konflik.

- Saat offline, pembuatan pesanan atau tagihan belum dibayar disimpan ke antrean lokal dengan UUID dan `Idempotency-Key`.
- Pembayaran Tunai, QRIS statis, dan EDC dapat dicatat saat aplikasi offline. QRIS memerlukan konfirmasi dana masuk; EDC memerlukan konfirmasi berhasil dan nomor referensi. Aplikasi tidak memproses pembayaran ke bank/mitra.
- Web menyimpan pembayaran penuh pesanan bawa pulang baru di antrean lokal, kemudian memeriksa harga dan shift saat sinkronisasi. Pembayaran tagihan yang sudah tersimpan saat offline memakai mode offline tablet Android yang sudah disiapkan. Jangan hapus antrean pembayaran atau catat ulang penerimaan saat terjadi konflik.
- Manajemen perangkat offline di Pengaturan wajib mempertahankan dialog konfirmasi sinkronisasi sebelum pelepasan/penghapusan perangkat.
