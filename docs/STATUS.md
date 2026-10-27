# Status implementasi

Tanggal pemeriksaan: 27 Oktober 2026 (Asia/Jakarta).

## Optimasi performa — 27 Oktober 2026

- Shell web/APK menyimpan bundle ber-hash dan aset lokal pada perangkat tanpa menyimpan respons API atau transaksi.
- Foto login dan logo telah dikompresi; navigasi tablet melakukan preload modul yang dapat diakses pengguna.
- Data halaman menggunakan cache sesi terbatas dan polling autentikasi tidak lagi berjalan setiap 15 detik.
- Typecheck web/APK, 77 tes web, 19 tes APK, dan build production web lulus.
- Cold load setelah mesin tidur masih mengikuti batas paket InstaBox free (auto-suspend 30 menit, maksimum runtime 480 menit). Detail: [optimasi performa web dan APK](PERFORMANCE_OPTIMIZATION_2026-10-27.md).

## Siap digunakan

| Area                  | Status                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Auth dan akses        | Email/kata sandi serta PIN enam digit, RBAC, outlet/tenant isolation, sesi dan audit tersedia. Role Pelayan aktif untuk membuat pesanan serta menyerahkan pesanan siap diambil.                                                                                                                                                                                                                                                                                                                                                     |
| Kasir tablet          | Menu, keranjang scroll mandiri, meja/tamu/pelanggan, catatan item/order, diskon nominal/persen/preset/otomatis per kategori, split bill (per item, bagi rata, per nominal), pembayaran Tunai/QRIS/EDC/campuran, tagihan dan struk tersedia. Pesanan belum dibayar dapat diantrikan lokal saat offline; pembayaran tetap ditahan.                                                                                                                                                                                                    |
| Pesanan               | Nama pelanggan eksplisit, detail meja/tipe pesanan, rincian pembayaran split bill, serta alur Antrean–Disiapkan–Siap diambil–Diserahkan dengan pembatasan peran tersedia.                                                                                                                                                                                                                                                                                                                                                           |
| Menu dan persediaan   | CRUD produk/kategori, resep/modifier, SKU otomatis, ledger stok, stok sebelum/sesudah, penerimaan/pemakaian/penyesuaian tersedia.                                                                                                                                                                                                                                                                                                                                                                                                   |
| Shift dan kas         | Satu shift aktif bersama per outlet, kas masuk/keluar, rekonsiliasi, histori detail, produk, tender dan sumber dana tersedia.                                                                                                                                                                                                                                                                                                                                                                                                       |
| Ringkasan dan laporan | KPI/grafik, custom date, pembanding periode, laporan bertab, serta CSV/XLSX tersedia.                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Aset                  | Logo, produk dan QRIS memakai unggah berkas dengan validasi, resize proporsional dan kompresi WebP.                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Notifikasi            | Pusat notifikasi berbasis peran, badge, panel, suara/perangkat opsional, dan tautan ke halaman terkait aktif.                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Printer               | Antrean dan pemetaan dua tujuan (pelanggan/staf) aktif di production; kedua opsi cetak otomatis aktif. APK Android v0.2.1 (WebView container shell) serta pengaturan dua profil telah diverifikasi pada emulator tablet 10,1" landscape (1920x1200). Pengaturan hanya dapat dibuka oleh Pemilik/Manager dari halaman Pengaturan; agen cetak berjalan untuk Pemilik/Manager/Kasir. Driver native LAN ESC/POS 80 mm (TM-T82X) dan Bluetooth SPP 58 mm (RPP02N) tersedia; hasil kertas dua printer fisik masih menunggu UAT di lokasi. |

## Belum diklaim selesai

1. QRIS dinamis sesuai nominal melalui provider resmi.
2. Uji akhir dengan dua printer fisik di lokasi kedai (kabel LAN & Bluetooth nyata).
3. Peninjauan konflik dan rekonsiliasi penuh untuk beberapa tablet; antrean lokal aman untuk pesanan belum dibayar sudah tersedia, tetapi belum menggantikan UAT jaringan nyata.

## Migrasi Penuh ke InstaBox Cloud Machine — 26 Oktober 2026

- Menyelesaikan pemindahan dari Vercel (karena limit bandwidth 10 GB Vercel terlampaui) ke VM cloud **InstaBox** (`halmit-pos`, 4 vCPU, 8 GB RAM, 20 GB Disk).
- **Laporan Lengkap Verifikasi Migrasi**: [MIGRATION_INSTABOX_VERIFICATION.md](MIGRATION_INSTABOX_VERIFICATION.md).
- **Public Production HTTPS URL**: `https://3000-agqxr64567a2lmwjqziamjsf44.instabox.tech` (dipublikasikan langsung via InstaBox port publish).
- **Database**: PostgreSQL 17 mandiri di mesin cloud dengan data lengkap (7 pengguna, 50 menu/produk dengan foto asli, 14 pesanan, 5 PIN tim operasional).
- **Process Management**: PM2 menjalankan `halmit-api` (:4000) dan `halmit-web` (:3000).
- **APK Update**: `~/Downloads/Halmit-POS-0.2.1-web.apk` (94 MB) kini mengarah langsung ke URL InstaBox, teruji login PIN dan membuka katalog kasir 50 menu pada tablet emulator.

## Rilis APK Web Shell & Tablet AVD — 26 Oktober 2026

- APK signed: `~/Downloads/Halmit-POS-0.2.1-web.apk` (94 MB, package `com.coffeeshop.pos`, v0.2.1, version code 3).
- Desain dan alur mengikuti web production InstaBox (`https://3000-agqxr64567a2lmwjqziamjsf44.instabox.tech`) melalui WebView container native.
- Emulator tablet baru: `Halmit_POS_Tablet_API_35` (Android 35, 10,1 inci landscape 1920x1200, 240 dpi, 4 vCPU, 3072 MB RAM, akselerasi host GPU Metal).
- Pengaturan dan tes printer dipindahkan ke **Pengaturan > Penghubung printer Android > Atur printer tablet ini**. Tidak ada tombol melayang pada area transaksi.
- Generator ESC/POS, bridge native, dan alur antrean otomatis lulus unit test. Koneksi socket/Bluetooth serta hasil kertas tetap harus dikonfirmasi pada perangkat fisik.

## Audit sinkronisasi production — 27 Oktober 2026

- Build workspace berhasil di mesin InstaBox; PM2 menjalankan API dan web dengan `NODE_ENV=production`.
- Health check publik merespons `200` dengan `{"status":"ok","service":"pos-api"}`.
- Production mencatat 18/18 migrasi dengan hash identik terhadap repository; hardening fungsi ledger aktif.
- Secret server berada hanya di `.env` yang tidak dilacak Git. Secret production sudah dirotasi tanpa mencatat nilainya dan sesi lama dicabut.
- APK rilis v0.2.1 ditandatangani sertifikat Halmit, lolos APK Signature Scheme v2, memakai logo Halmit sebagai ikon launcher, dan termuat pada emulator tablet. Popup printer baru diverifikasi pada tampilan pelanggan, staf, kategori, panduan, dan aksi simpan. SHA-256: `ae39358d43c7c1ae12cfed867b65854ee2fd30015e3c4c25795142b6daca5bc7`.
- Cetak otomatis pelanggan dan staf aktif di server. Pairing Bluetooth pelanggan, IP LAN staf, dan hasil kertas dua printer masih merupakan UAT perangkat fisik.

Detail audit terbaru: [audit operasional 10 poin](ten-point-operations-audit-2026-10-25.md).

## Aktivasi database production — 26 Oktober 2026

Audit schema production menemukan tabel PIN dan sebagian kolom pembayaran sudah ada, sementara antrean cetak, notifikasi, dan role Pelayan belum tersedia. Migrasi idempoten telah diterapkan tanpa menghapus transaksi atau data konfigurasi. Verifikasi pasca-migrasi mengonfirmasi: catatan item, split bill, terminal PIN permanen, `print_agents`, `print_jobs`, `notifications`, role `waiter`, dan tiga izin Pelayan tersedia.
