# Rencana pekerjaan berikutnya

Pembaruan terakhir: 26 Oktober 2026, Asia/Jakarta.

## Sedang diverifikasi secara lokal

- [x] Peran Pelayan dengan izin pembuatan pesanan terpisah dari pembayaran.
- [x] Pusat notifikasi berbasis peran dengan status sudah dibaca dan peringatan kondisi outlet.
- [x] Verifikasi migrasi, API, tampilan tablet, dan alur end-to-end sebelum commit/push.

Dokumen ini menjadi urutan kerja setelah rilis `a1d172c` (yang telah merilis **Split Bill**, **Diskon Otomatis per Kategori**, **Perapihan UI/UX Tablet**, **Audit Copywriting DNA**, dan **Polish Login & Keypad PIN** ke live). Pekerjaan APK native dan printer fisik tetap berada di tahap terakhir sesuai keputusan pemilik.

## Status saat ini (Sudah Selesai & Live)

- Local, GitHub `main`, web production (`https://coffee-shop-pos-demo.vercel.app/`), dan API production (`https://coffee-shop-pos-api.vercel.app/`) telah merilis fitur:
  - **Split Bill (Bagi Tagihan)**: Per item, bagi rata (per orang), dan per nominal.
  - **Diskon Otomatis per Kategori**: Cakupan semua/kategori tertentu, otomatis/manual, batas potongan maksimum, dan periode aktif.
  - **UI/UX Tablet & Login PIN**: Foto login baru, tombol keypad PIN 100% bulat dengan animasi tekan melingkar halus, serta perapihan layout Kasir, Pengaturan, Menu/Persediaan, dan Laporan.

---

## Prioritas 1–2 (Selesai dan aktif di production)

### 1. Penambahan Role Baru: Waiter / Pelayan (`waiter`) — Aktif

Ruang lingkup yang telah disepakati:

- **Peran & Hak Akses (`catalog.read`, `inventory.read`)**:
  - Menambahkan role `waiter` (_Pelayan / Waiter_) pada kontrak `@pos/contracts`, tabel `roles` & `role_permissions` di database, serta pilihan peran pada halaman **Tim & akses**.
  - Saat login (dengan PIN 6 digit maupun email), akun `waiter` langsung diarahkan ke halaman **Pesanan**.
  - Fokus pada layar **Pesanan** (melihat antrean dan status pesanan meja/bawa pulang) serta dapat melihat **Menu & resep** dan **Persediaan** tanpa membuka akses pembayaran kasir/shift.
- **Alur Pemenuhan Pesanan (`canAdvanceFulfillment`)**:
  - **Antrean → Disiapkan → Siap diambil**: Dikerjakan oleh **Staf (`staff` — Dapur/Barista)**, **Manajer (`manager`)**, dan **Pemilik (`owner`)**.
  - **Siap diambil → Diserahkan**: Dikerjakan oleh **Waiter (`waiter`)** (untuk pengantaran ke meja pelanggan) dan **Kasir (`cashier`)** (untuk penyerahan pesanan bawa pulang di kasir), serta **Manajer (`manager`)** dan **Pemilik (`owner`)**.
- **Akun Pelayan**:
  - Pemilik dapat membuat akun Pelayan dari **Tim & akses**, lalu memasang PIN 6 digit dengan alur yang sama seperti peran lain. Akun QA sementara tidak dipertahankan setelah pengujian.
  - Role dan tiga izin dasarnya sudah dibuat di database production pada 26 Oktober 2026. Tidak ada akun Pelayan contoh yang dibuat otomatis; buat akun staf sebenarnya dari **Tim & akses → Tambah anggota → Pelayan**.

### 2. Fitur Pusat Notifikasi Terpadu (Unified Notification Center) — Aktif

Ruang lingkup yang telah disepakati (mencakup semua pemicu & semua kanal):

- **4 Kategori Pemicu Notifikasi (Menyesuaikan Role Pengguna)**:
  1. **Alur Pesanan & Dapur (`Pesanan`)**:
     - _Pesanan baru masuk ke Antrean_: Memberi tahu **Staf (Dapur/Barista)**, **Manajer**, dan **Pemilik** saat kasir membuat pesanan baru atau menambah item meja.
     - _Pesanan Siap diambil_: Memberi tahu **Waiter**, **Kasir**, **Manajer**, dan **Pemilik** saat dapur mengubah status pesanan menjadi **Siap diambil** (lengkap dengan nomor pesanan, nomor meja, dan nama pelanggan).
     - _Pesanan Diserahkan_: Pembaruan status ketika pesanan telah diantar ke pelanggan.
  2. **Peringatan Persediaan (`Stok`)**:
     - _Stok bahan menipis / habis_: Peringatan otomatis saat saldo bahan menyentuh atau berada di bawah batas minimum (`min_stock`).
     - _Batch mendekati / melewati kedaluwarsa_: Peringatan untuk batch bahan yang memiliki tanggal kedaluwarsa.
  3. **Transaksi & Operasional (`Operasional`)**:
     - _Pembayaran lunas & Split Bill sebagian_: Informasi transaksi masuk beserta metode pembayaran dan sisa tagihan meja.
     - _Shift & Kas_: Pembukaan shift, penutupan shift, dan kas masuk/keluar.
     - _Void & Refund_: Peringatan prioritas tinggi untuk **Manajer** dan **Pemilik** saat ada pembatalan atau pengembalian dana.
  4. **Printer & Perangkat (`Perangkat`)**:
     - _Gagal cetak / Offline_: Peringatan saat ada antrean tugas cetak (`print_jobs`) berstatus `failed` atau layanan cetak tablet terputus (`offline`).
- **3 Kanal Notifikasi**:
  1. **Ikon Lonceng di Topbar + Panel Notifikasi & Toast Real-Time**:
     - Ikon lonceng di _Topbar_ dengan **badge jumlah belum dibaca**.
     - Panel _dropdown/popover_ bergaya _Apple Liquid Glass_ dengan filter kategori (_Semua_, _Belum dibaca_, _Pesanan_, _Stok_, _Operasional_, _Perangkat_), tombol **Tandai semua dibaca**, dan navigasi langsung ke halaman terkait saat item notifikasi diklik.
     - _Toast pop-up_ otomatis di layar saat ada notifikasi baru masuk.
  2. **Suara Notifikasi Tablet (_Web Audio Chime_)**:
     - Nada _chime_ jernih menggunakan _Web Audio API_ (tanpa ketergantungan file audio eksternal), dengan karakter bunyi berbeda untuk _Pesanan baru / Siap diambil_ vs _Peringatan stok / Gagal cetak_.
     - Dilengkapi kontrol ikon **Suara notifikasi (Aktif / Bisu)** di header panel lonceng, dengan status visual dan label aksesibilitas yang jelas.
  3. **Notifikasi Sistem Browser / Tablet (_Browser Notification API_)**:
     - Kontrol ikon **Notifikasi perangkat** (`Notification.requestPermission()`) di header panel agar notifikasi tetap muncul di layar tablet/komputer meskipun tab sedang tidak aktif.

---

## Prioritas Lanjutan Lainnya

### 3. Persiapan Go-Live Database Reset (Reset Transaksi Uji Coba)

Saat pemilik memberi perintah untuk mulai penggunaan _real_ (_Go-Live Reset_):

- **Data yang WAJIB Dipertahankan**:
  - Seluruh akun pengguna, kata sandi, peran (_Owner, Manager, Cashier, Staff, Waiter_), dan **PIN 6 digit** (`users`, `memberships`, `roles`, `permissions`, `role_permissions`, `pin_credentials`, `pin_terminals`).
  - Identitas organisasi, outlet, perangkat terdaftar, dan pengaturan kedai (`organizations`, `outlets`, `feature_flags`, `devices` — termasuk logo, QRIS, akun pembayaran EDC, jumlah meja, dan aturan diskon).
  - Katalog **Kategori, Menu, Pilihan Tambahan (Modifier), Resep, dan Daftar Bahan Baku** (`categories`, `products`, `product_options`, `recipes`, `recipe_items`, `ingredients`).
- **Data Uji Coba yang Dikosongkan Mulai dari Nol (`Rp 0`)**:
  - Seluruh riwayat pesanan & pembayaran uji coba (`orders`, `order_items`, `payments`, `reversals`).
  - Seluruh riwayat shift & kas masuk/keluar (`shifts`, `cash_movements`).
  - Seluruh mutasi stok & batch uji coba (`inventory_movements`, `inventory_batches`) agar saldo stok siap diisi sesuai stok fisik awal kedai.
  - Antrean cetak & log uji coba (`print_jobs`, `audit_logs`).

### 4. UAT Operasional Live Lintas Peran

Migrasi production telah diaudit dan dilengkapi secara aman pada 26 Oktober 2026. Yang aktif: catatan item, split bill, terminal PIN terpercaya tanpa kadaluarsa, role Pelayan dengan tiga izin dasar, notifikasi, serta antrean cetak pelanggan/staf. Tahap ini tinggal menguji alur nyata lintas peran (`Pemilik`, `Manajer`, `Kasir`, `Staf`, dan `Pelayan`) memakai akun staf sebenarnya dan tablet target.

### 5. Ketahanan Koneksi & Multi-Device (Offline-First Queue)

Tahap awal selesai lokal pada 26 Oktober 2026:

- Saat tablet offline, kasir atau pelayan dapat menyimpan **pesanan/tagihan belum dibayar** ke antrean lokal yang dipisahkan per pengguna dan outlet.
- Pembayaran, refund, kas, dan stok sengaja tidak dapat diantrikan. Ini mencegah transaksi finansial atau stok berubah tanpa hasil server yang pasti.
- Top bar dan notice kasir menyatakan status antrean: offline, menunggu sinkron, atau perlu ditinjau. Replay memakai kunci idempoten; kegagalan koneksi mempertahankan seluruh antrean, sedangkan konflik atau validasi menunggu tindakan kasir.

Sisa ruang lingkup:

- Kebijakan konflik untuk dua tablet pada meja yang sama, shift, stok, dan pembayaran.
- Rekonsiliasi serta UAT pada tablet target dengan jaringan yang benar-benar diputus dan dipulihkan.

### 6. QRIS Dinamis (Provider Resmi)

Prasyarat dari pemilik:

- Pilihan provider/acquirer resmi.
- Akun merchant aktif dan lingkungan sandbox bila tersedia.
- Kredensial API disimpan di secret manager, bukan source code atau dokumentasi.
- Keputusan callback, expiry, settlement, refund, dan rekonsiliasi.

QRIS statis/manual tetap tersedia sebagai fallback sampai integrasi dinamis lulus UAT.

### 7. Penyelarasan Aplikasi Android (`apps/pos`), APK Native, dan Uji 2 Printer Fisik (Tahap Terakhir)

Tahap ini dikerjakan paling akhir setelah seluruh fitur web dan API selesai.

Urutan:

1. Siapkan JDK dan Android SDK yang kompatibel.
2. Selaraskan alur aplikasi Android (`apps/pos`) dan build APK native Halmit.
3. Pasang APK pada tablet target dan aktifkan mode kiosk/foreground sesuai kebutuhan operasional.
4. Hubungkan RPP02N Bluetooth 58 mm untuk struk pelanggan.
5. Hubungkan Epson TM-T82X LAN/TCP 80 mm untuk tiket staf.
6. Simpan kedua profil printer, jalankan tes cetak, lalu restart aplikasi dan tablet untuk memastikan profil tetap tersedia.
7. Uji transaksi, reprint, printer offline, retry, duplikasi job, pergantian kertas, dan antrean setelah aplikasi dibuka kembali.

## Quality gate setiap tahap

Sebelum commit dan deployment:

1. Jalankan typecheck, lint, test, build, Prettier scoped, dan `git diff --check`.
2. Jalankan test integrasi database pada database khusus yang namanya berakhiran `_test` ketika schema atau transaksi berubah.
3. Audit tablet portrait dan landscape pada halaman yang berubah.
4. Periksa izin UI dan API dengan semua peran terkait.
5. Pastikan migration production bersifat eksplisit, terurut, dan kompatibel dengan versi API yang sedang live.
6. Kerjakan dan verifikasi di **lokal** terlebih dahulu; jangan push ke branch live (`main`) sebelum ada perintah eksplisit dari pemilik.
7. Saat rilis ke live diperintahkan, verifikasi deployment web dan API memakai SHA yang sama, status `READY`, web HTTP 200, API health, dan API readiness.
