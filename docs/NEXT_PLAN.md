# Rencana pekerjaan berikutnya

> **Proyek operasional.** Server aktif: VPS SumoPod, `https://baru.149.41.201.43.sslip.io/` (aplikasi lama `pos.` masih berjalan sampai cutover). Penyebutan `posmivo.style.dev` di bagian bertanggal adalah riwayat dan bukan lagi bagian proyek ini. Lihat [ENVIRONMENTS.md](ENVIRONMENTS.md).

Status aktual: aplikasi live di https://baru.149.41.201.43.sslip.io/ (VPS SumoPod). Pekerjaan tertunda terbaru ada di [SESSION_CHECKPOINT_2026-12-01.md](SESSION_CHECKPOINT_2026-12-01.md), bagian "Tertunda". Bagian paling atas adalah rencana aktif; bagian bertanggal di bawahnya adalah riwayat.

## Rencana aktif — 24 November 2026

Pekerjaan yang sedang berjalan (dari sesi redesign terbaru, branch lokal `feat/revamp-pill-2026-11`):

1. Selesaikan redesign UI berjalan di branch `feat/revamp-pill-2026-11`, uji lintas ukuran ponsel/tablet/desktop.
2. Jalankan typecheck, test, dan build sebelum rilis berikutnya.
3. Rilis UI berikutnya ke live mengikuti prosedur deployment di README (build terpisah, tanpa menimpa build aktif).

Bagian di bawah menyimpan konteks rencana sebelumnya dan tidak menggantikan rencana aktif di atas.

## Checkpoint 2 November 2026 (riwayat)

1. Konfirmasi dropdown APK 0.3.2 setelah Muat ulang, lalu uji printer fisik Bar/Dapur/pelanggan.
2. Lengkapi harga beli lima snack jadi (stok 10 pcs per item sudah masuk live, HPP sementara 0).
3. Lengkapi resep Capcay Seafood, Garlic Pakcoy, Nasi Putih, Telur Ceplok berdasarkan takaran pengguna.
4. QRIS statis offline dan optimasi performa masih rencana; QRIS dinamis tetap ditunda.

[Sesi lengkap dan batas verifikasi](SESSION_CHECKPOINT_2026-11-02.md). Bagian di bawah menyimpan konteks rencana sebelumnya.

## 🚀 Rencana Fitur Mendatang (Disimpan 2 November 2026)

1. **Dukungan QRIS Statis saat Offline**: Membuka izin pembayaran `qris_static` pada mesin transaksi offline tablet kasir Android, memisahkan rekap uang fisik laci kasir vs saldo rekening bank saat offline.
2. **Pencatatan Saluran Pesanan Online (GoFood dan GrabFood saja)**:
   - Status terbaru: kode `24d6ef1` di main dan web/API live; APK signed 0.3.2/code 10 menggantikan 0.3.1 untuk memperbaiki UI offline tertinggal. Update emulator tanpa uninstall sukses; berikutnya konfirmasi visual dan uji printer tablet fisik. [Verifikasi APK terbaru](APK_0_3_2_SHELL_REFRESH_2026-11-02.md).
   - Harga sama dengan menu biasa. Client hanya membutuhkan penanda kanal; tanpa harga khusus, markup, integrasi platform, atau rekonsiliasi komisi/pencairan.
   - Cakupan dikonfirmasi Pemilik 2 November 2026. ShopeeFood tidak termasuk; tahap awal input manual dari aplikasi merchant, belum integrasi penerimaan pesanan otomatis.
   - Penambahan tipe pesanan agregator online di kasir (selain Dine-in dan Takeaway).
   - Sesuai penyederhanaan client: hanya penanda kanal, tanpa field wajib nomor order/nama driver. Nama pelanggan/catatan existing tetap tersedia.
   - Metode pembayaran piutang non-laci (uang tidak masuk laci kasir tunai).
   - Cetak tiket Bar & Dapur dengan format dan penanda delivery khusus.
   - Pemotongan stok bahan baku resep (BOM) otomatis.
3. **Strategi Pembaruan terbaru**: APK 0.3.1 sudah dibuat untuk kanal GrabFood/GoFood sesuai permintaan pengguna. QRIS statis offline belum dikerjakan dan akan memerlukan rilis berikutnya; rencana lama menggabungkan keduanya di 0.3.1 tidak lagi berlaku.
   _Rincian lengkap_: [RENCANA_PENGEMBANGAN_QRIS_DAN_ONLINE_DELIVERY.md](RENCANA_PENGEMBANGAN_QRIS_DAN_ONLINE_DELIVERY.md).

---

Identitas tiga akun live diperbarui 31 Oktober 2026: **Owner — owner@posmivo.com; Manager — manager@posmivo.com; Kasir — kasir@posmivo.com**. Ini akun yang sama dengan tiga akun bernama Aldi pada catatan reset historis, dengan PIN/kata sandi/hak akses tetap sama. [Rincian](ACCOUNT_IDENTITIES_2026-10-31.md).

## Prioritas setelah reset — 31 Oktober 2026

Reset produksi selesai; data lokal pengembangan tetap terpisah. Gunakan live `https://posmivo.style.dev/`. Kode aplikasi terbaru `9153ebc`; APK native tidak berubah. Urutan sebelum reset di bawah hanya riwayat.

1. Tutup/buka APK dan login ulang dengan salah satu dari tiga akun yang dipertahankan.
2. Isi kategori dan menu/foto/harga secara manual.
3. Isi bahan Bar/Dapur, satuan, harga pokok, resep, stok fisik awal dan tanggal penerimaan.
4. Atur pajak/diskon serta unggah QRIS/tambah akun EDC bila akan digunakan. Saat ini QRIS nonaktif dan akun nontunai kosong; tunai tetap tersedia.
5. Petakan kategori baru ke Bar/Dapur dan aktifkan kembali cetak otomatis produksi. Koneksi printer serta cetak otomatis pelanggan dipertahankan.
6. Periksa koneksi lewat tes printer, lalu buka shift dengan kas awal dan mulai transaksi operasional. Jangan membuat transaksi demo lagi tanpa keputusan pemilik.

Backup server dan Mac telah diverifikasi dan diuji pemulihannya. Rincian hasil/jumlah data: [Reset operasional](RESET_OPERASIONAL_2026-10-31.md#hasil-pelaksanaan).

## Perubahan cakupan reset — 31 Oktober 2026

Pengguna meminta reset katalog beserta foto/harga/kategori, resep, seluruh bahan dan atributnya, pajak, diskon, QRIS/EDC, serta akun selain **Aldi Owner, Aldi Manager, Aldi Cashier**. Pilihan Kasir telah dikonfirmasi: Aldi Cashier dipertahankan, Aldi 2 tidak. Ini menggantikan daftar retensi katalog dan seluruh akun pada rencana 26–30 Oktober di bawah. Identitas/logo outlet, meja, aplikasi dan koneksi printer dipertahankan; pemetaan kategori printer diisi ulang. **Sudah dijalankan di live pada 31 Oktober 2026 pukul 01.42 WIB; jangan diulang.** Cakupan, urutan, pengamanan dan estimasi terbaru: [Reset awal operasional](RESET_OPERASIONAL_2026-10-31.md). Setelah reset perlu memasukkan ulang master data sebelum berjualan.

Pembaruan: 30 Oktober 2026, Asia/Jakarta. Checkpoint utama: [sesi lengkap](SESSION_CHECKPOINT_2026-10-30.md). Bagian rencana lama di bawah disimpan sebagai riwayat dan tidak mengalahkan keputusan terbaru berikut.

## Riwayat urutan sebelum reset (30 Oktober 2026)

Rilis main/live sudah selesai pada kode aplikasi `9c05d14f`; header dan Ringkasan terbaru ikut dirilis. Login ulang pengguna masih diperlukan untuk pemeriksaan visual terautentikasi live.

1. Uji printer fisik memakai APK 0.2.5: pelanggan dan Bar Bluetooth (boleh satu printer bersama, berurutan), Dapur LAN/Wi-Fi. Uji minuman, makanan/snack, campuran, dine-in/takeaway, tambahan meja, setiap pembayaran split, struk panjang 58 mm, auto-print dan manual. Periksa retry, printer mati dan hasil pengiriman tidak pasti dengan melihat kertas sebelum mengulang.
2. UAT beberapa tablet/jaringan kedai: keranjang panjang, navigasi, draft, login/peran yang dipakai, konflik meja dan pembayaran bersamaan. Offline hanya antrean pesanan belum dibayar; pembayaran/refund/kas/stok tetap membutuhkan server. Pelayan live dilewati sesuai instruksi pengguna dan Staf produksi belum diaktifkan.
3. Verifikasi restore backup pada database terisolasi. Backup tersedia, tetapi bukti restore penuh masih perlu dicatat. Jangan menimpa produksi untuk latihan.
4. Finalisasi menu/kategori, resep, bahan Bar/Dapur, stok awal/tanggal penerimaan, pajak/layanan, QRIS/EDC manual, diskon, pengguna, meja, printer dan rutinitas backup/pemantauan.
5. Reset data demo satu kali menjelang operasional, hanya setelah UAT lulus, backup-restore tervalidasi dan persetujuan eksplisit Pemilik. Susun dahulu daftar data yang dihapus/dipertahankan, lalu isi stok awal yang benar dan cek shift/transaksi/laporan.

## Keputusan terbaru yang menggantikan rencana lama

- VPS SumoPod sudah dibeli dan aktif. Web/API/PostgreSQL produksi berada di VPS; URL aktif `https://posmivo.style.dev/`. Tidak perlu mengulang pembelian atau migrasi InstaBox awal.
- APK signed 0.2.5/code 7 tersedia. Web/API cukup dimuat ulang; native printer/bridge/izin atau URL bawaan memerlukan APK baru.
- Tiga tujuan cetak: pelanggan, Bar, Dapur; semua default 58 mm. Routing mengikuti kategori menu yang dipetakan Pemilik. Area bahan persediaan terpisah dan hanya Bar/Dapur, tanpa Bersama.
- Notifikasi disembunyikan sementara. Informasi buka/tutup shift tidak ditambahkan ke top bar. QRIS dinamis ditunda. Rekap shift tetap as-is.
- Impor Excel otomatis belum dibuat; template tersedia. Ringkasan antrean Staf/Pelayan masih rekomendasi. Pemilihan titik grafik lewat sentuhan/keyboard sudah dibuat dan dirilis.
- Domain bisnis permanen dapat diputuskan kemudian; HTTPS sementara VPS masih dipakai.
- Periksa git status dan perubahan sesi lain. Jangan otomatis memasukkan `docs/flow-screenshots/`. Jangan menyimpan password/PIN/token/private key/URL database berkredensial ke dokumentasi.
- Pisahkan bukti unit/integrasi, emulator, browser responsif dan printer fisik. Build lulus bukan bukti semua perangkat sudah lulus.

---

# Arsip rencana sampai 28 Oktober 2026

Bagian ini menjelaskan keputusan dan status lama. Hosting, versi APK, jumlah tujuan cetak, notifikasi dan tahapan pembelian di bawah sudah digantikan bagian terbaru di atas.

# Rencana pekerjaan berikutnya

Pembaruan terakhir: 28 Oktober 2026, Asia/Jakarta.

Pembaruan rilis: kode web/API `2073230` sudah di GitHub `main` dan live InstaBox. Informasi shift topbar sudah dihapus sesuai instruksi terbaru. Tahap berikutnya adalah regresi GUI tablet dan build APK release dengan perubahan native Back/font scale, lalu UAT dua printer fisik. Catatan checkpoint lokal di bawah tetap disimpan sebagai riwayat.

## Titik lanjut setelah save session

Implementasi perbaikan audit sedang berlangsung secara lokal dan belum dirilis. Baca [checkpoint perbaikan tablet](SESSION_TABLET_FIXES_2026-10-28.md) terlebih dahulu. Langkah terdekat: selesaikan bootstrap APK QA lokal yang masih Menyiapkan akses, periksa seluruh revisi pada emulator tablet, ulang typecheck/build/format/diff, lalu lengkapi laporan resolusi. Tes web 81, mobile 21, API 72 sudah lulus; ini belum menggantikan UAT GUI atau printer fisik. Jangan mengulang audit awal sebagai pekerjaan kosong atau menganggap live sudah memuat revisi ini.

## Urutan yang berlaku setelah audit tablet

1. Perbaiki penghambat UAT: pemulihan draft, tombol Back Android, panel notifikasi, serta keputusan produksi pesanan meja sebelum lunas. Lanjutkan penyederhanaan pembayaran dan akses shift di topbar. Bukti dan kriteria lulus: [audit tablet](UAT_TABLET_AUDIT_2026-10-28.md).
2. Uji ulang APK, shift baru pada data uji, filter laporan, suara/notifikasi, koneksi putus dan dua tablet; lakukan regresi seluruh mode split bill yang sudah lulus, lalu lanjutkan dua printer fisik di kedai.
3. Verifikasi backup-restore, finalisasi APK dan demonstrasikan kepada client. Jangan reset data demo sebelum pengujian selesai.
4. Setelah seluruh pengujian selesai dan client menyetujui, baru beli VPS SumoPod Tencent Jakarta yang dipilih: 2 vCPU, RAM 8 GB, disk 80 GB. Harga pada konfigurasi yang diberikan pemilik Rp150.000/bulan; cek ulang saat pembelian. Pembelian dan migrasi tidak dilakukan sekarang. Selama itu production tetap InstaBox, bukan Vercel/Supabase.
5. Sesudah VPS tersedia, migrasikan dengan backup dan audit paritas, ubah tujuan APK bila perlu, lalu smoke test. Reset data demo satu kali hanya setelah persetujuan eksplisit pemilik sebelum operasional nyata.

APK sudah dibuat; pembuatan dari nol bukan pekerjaan tersisa. UAT emulator sudah membuktikan login lima peran, pesanan meja lintas peran, split item/nominal, EDC manual, QRIS campuran, serta struk. Sebanyak 30 tes integrasi PostgreSQL lulus. Kelulusan penuh tablet/printer tetap menunggu gate pada audit tersebut. QRIS dinamis tetap ditunda.

## Checkpoint rilis terakhir

- [x] Peran Pelayan, pusat notifikasi, dan antrean pesanan offline aman telah masuk ke `main`.
- [x] Web, API, PostgreSQL, dan APK production telah dipindahkan serta diverifikasi pada InstaBox.
- [x] Typecheck, test, build, dan pemeriksaan diff lulus sebelum rilis.

Dokumen ini mencatat urutan setelah migrasi InstaBox dan rilis APK tablet. APK sudah tersedia; pengujian dua printer fisik tetap menjadi quality gate sebelum operasional.

## Keputusan hosting production dan demo APK

Web, API, dan PostgreSQL production sekarang berjalan pada mesin InstaBox `posmivo-pos`. Vercel dan Supabase tidak lagi menjadi backend production. URL aktif adalah `https://3000-agqxr64567a2lmwjqziamjsf44.instabox.tech` dan APK memuat URL yang sama.

Kode production berada di `/data/home/pos`, dikelola PM2, sedangkan secret hanya berada pada `.env` server yang tidak dilacak Git. PostgreSQL 17 berjalan lokal pada mesin yang sama. Detail verifikasi berada di `MIGRATION_INSTABOX_VERIFICATION.md`.

Sebelum operasional, lakukan UAT tablet/printer, uji backup-restore, lalu reset data demo satu kali setelah persetujuan eksplisit pemilik. Snapshot/backup InstaBox dan PostgreSQL menjadi jalur pemulihan; jangan mengandalkan deployment lama sebagai sumber data.

## Status saat ini (Sudah Selesai & Live)

- Local, GitHub `main`, dan production InstaBox telah merilis fitur:
  - **Split Bill (Bagi Tagihan)**: Per item, bagi rata (per orang), dan per nominal.
  - **Diskon Otomatis per Kategori**: Cakupan semua/kategori tertentu, otomatis/manual, batas potongan maksimum, dan periode aktif.
  - **UI/UX Tablet & Login PIN**: Foto login baru, tombol keypad PIN 100% bulat dengan animasi tekan melingkar halus, serta perapihan layout Kasir, Pengaturan, Menu/Persediaan, dan Laporan.
  - **Pelayan dan notifikasi**: Akses Pelayan terbatas pada Pesanan baru dan Pesanan; notifikasi memakai konteks yang mudah dibaca per peran.
  - **Antrean offline**: Pesanan belum dibayar dapat disimpan per pengguna dan outlet ketika koneksi putus. Pembayaran, refund, kas, dan stok tetap menunggu server.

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

## Rincian pekerjaan dan gate operasional

### UAT operasional pada tablet target

Uji alur nyata memakai data demo yang ada sebelum database dibersihkan. Cakupan minimum:

- Masuk dengan seluruh peran: Pemilik, Manajer, Kasir, Staf, dan Pelayan.
- Pesanan meja dan bawa pulang, pelanggan, catatan, diskon, split bill, Tunai, QRIS manual, dan EDC manual.
- Status pesanan dari dibuat sampai diserahkan, termasuk pembatasan aksi per peran.
- Shift bersama per outlet, kas masuk/keluar, penutupan shift, rekap sumber dana, laporan, dan struk.
- Landscape pada tablet target, termasuk target sentuh, keranjang dengan banyak item, serta notifikasi. APK saat ini mengunci landscape; jangan menandai portrait lulus.

Catatan hasil UAT harus memisahkan temuan yang menghambat operasional dari perbaikan kosmetik. Jangan melakukan reset sebelum seluruh temuan penghambat selesai.

### Uji koneksi putus dan beberapa tablet

Antrean offline sudah tersedia di production untuk pesanan belum dibayar. Tahap ini membuktikan perilakunya pada perangkat dan jaringan sebenarnya:

- Putuskan lalu pulihkan koneksi ketika Pelayan atau Kasir membuat pesanan belum dibayar.
- Pastikan replay memakai idempotensi, tidak menggandakan pesanan, dan tidak menghapus antrean sebelum server menerima data.
- Uji konflik dua tablet pada meja yang sama dan prosedur Kasir untuk meninjau, mencoba ulang, atau menghapus antrean secara sadar.
- Pembayaran, refund, kas, dan stok harus tetap ditahan ketika offline.

### Persiapan go-live dan reset database satu kali

Reset hanya dilakukan setelah UAT pada data demo lulus, konfigurasi final selesai, dan pemilik memberi persetujuan eksplisit untuk memulai operasional nyata. Jalankan sekali, tepat sebelum hari pertama penggunaan.

Urutan wajib:

1. Finalisasi konfigurasi outlet, meja, menu, kategori, resep, bahan, stok awal, pajak, akun QRIS/EDC, diskon, user/PIN, serta profil printer.
2. Buat backup dan verifikasi bahwa backup dapat dipulihkan. Catat waktu, pelaksana, serta versi aplikasi yang dipakai.
3. Jalankan reset transaksi uji coba sesuai daftar di bawah.
4. Masukkan stok fisik awal dan kas awal. Periksa saldo serta konfigurasi tanpa membuat transaksi penjualan baru.
5. Mulai operasional. Setelahnya, jangan reset database lagi. Gunakan void, refund, koreksi kas, dan penyesuaian stok yang tercatat.

- **Data yang WAJIB Dipertahankan**:
  - Seluruh akun pengguna, kata sandi, peran (_Owner, Manager, Cashier, Staff, Waiter_), dan **PIN 6 digit** (`users`, `memberships`, `roles`, `permissions`, `role_permissions`, `pin_credentials`, `pin_terminals`).
  - Identitas organisasi, outlet, perangkat terdaftar, dan pengaturan kedai (`organizations`, `outlets`, `feature_flags`, `devices` — termasuk logo, QRIS, akun pembayaran EDC, jumlah meja, dan aturan diskon).
  - Katalog **Kategori, Menu, Pilihan Tambahan (Modifier), Resep, dan Daftar Bahan Baku** (`categories`, `products`, `product_options`, `recipes`, `recipe_items`, `ingredients`).
- **Data Uji Coba yang Dikosongkan Mulai dari Nol (`Rp 0`)**:
  - Seluruh riwayat pesanan & pembayaran uji coba (`orders`, `order_items`, `payments`, `reversals`).
  - Seluruh riwayat shift & kas masuk/keluar (`shifts`, `cash_movements`).
  - Seluruh mutasi stok & batch uji coba (`inventory_movements`, `inventory_batches`) agar saldo stok siap diisi sesuai stok fisik awal kedai.
  - Antrean cetak & log uji coba (`print_jobs`, `audit_logs`).

### Finalisasi konfigurasi printer dan antrean cetak

Konfigurasi antrean dua tujuan serta APK native sudah tersedia. Kedua opsi cetak otomatis production aktif. Selesaikan pada tablet target:

1. Pasangkan RPP02N Bluetooth dan simpan profil pelanggan 58 mm.
2. Isi IP TM-T82X yang dapat dijangkau tablet pada LAN dan simpan profil staf 80 mm.
3. Pastikan pemetaan struk pelanggan dan tiket staf tidak tertukar, termasuk isi cetak dan aksi reprint.
4. Uji antrean, retry, printer offline, kertas habis, restart tablet, dan pencegahan cetak ganda.

Aplikasi harus tetap foreground/kiosk agar agen cetak berjalan. Kelulusan baru dicatat setelah kedua printer menghasilkan kertas dari satu transaksi nyata.

### Ketahanan operasional

- Siapkan backup database terjadwal, prosedur pemulihan, dan pemantauan error.
- Tinjau audit aktivitas, kegagalan sinkronisasi, transaksi void/refund, serta antrean cetak secara berkala.
- Tetapkan penanggung jawab outlet untuk penutupan shift dan penanganan selisih kas.

### APK Android native dan uji printer fisik

APK rilis `Posmivo-POS-0.2.1-web.apk` sudah dibuat dengan sertifikat Posmivo dan
terhubung ke production InstaBox. APK memakai WebView agar UI sama dengan web,
serta native bridge Kotlin untuk printer Bluetooth SPP dan LAN TCP 9100.

Tahap yang masih wajib dilakukan pada tablet target adalah pemasangan APK, login
seluruh peran, RPP02N Bluetooth 58 mm untuk struk pelanggan, Epson TM-T82X LAN/TCP
80 mm untuk tiket staf, restart perangkat, reprint, printer offline, retry, cetak
ganda, dan pergantian kertas. APK native diperlukan untuk mode kiosk/foreground
dan integrasi printer yang lebih andal.

### 7. QRIS dinamis melalui provider resmi

Prasyarat dari pemilik:

- Pilihan provider/acquirer resmi.
- Akun merchant aktif dan lingkungan sandbox bila tersedia.
- Kredensial API disimpan di secret manager, bukan source code atau dokumentasi.
- Keputusan callback, expiry, settlement, refund, dan rekonsiliasi.

QRIS statis/manual tetap tersedia sebagai fallback sampai integrasi dinamis lulus UAT.

## Quality gate setiap tahap

Sebelum commit dan deployment:

1. Jalankan typecheck, lint, test, build, Prettier scoped, dan `git diff --check`.
2. Jalankan test integrasi database pada database khusus yang namanya berakhiran `_test` ketika schema atau transaksi berubah.
3. Audit tablet portrait dan landscape pada halaman yang berubah.
4. Periksa izin UI dan API dengan semua peran terkait.
5. Pastikan migration production bersifat eksplisit, terurut, dan kompatibel dengan versi API yang sedang live.
6. Kerjakan dan verifikasi di **lokal** terlebih dahulu; jangan push ke branch live (`main`) sebelum ada perintah eksplisit dari pemilik.
7. Saat rilis ke live diperintahkan, verifikasi deployment web dan API memakai SHA yang sama, status `READY`, web HTTP 200, API health, dan API readiness.
