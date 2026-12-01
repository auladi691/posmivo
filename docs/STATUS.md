# Status pekerjaan Posmivo

> **Proyek operasional.** Server aktif: VPS SumoPod, `https://baru.149.41.201.43.sslip.io/` (aplikasi lama `pos.` masih berjalan sampai cutover). Penyebutan `posmivo.style.dev` di bagian bertanggal adalah riwayat dan bukan lagi bagian proyek ini. Lihat [ENVIRONMENTS.md](ENVIRONMENTS.md).

Status live: https://baru.149.41.201.43.sslip.io/ (VPS SumoPod). Status terbaru ada di [SESSION_CHECKPOINT_2026-12-01.md](SESSION_CHECKPOINT_2026-12-01.md). Bagian paling atas adalah status terbaru; seluruh bagian bertanggal di bawahnya adalah riwayat rilis dan tidak menggantikan status terbaru.

# Status terbaru — 15 November 2026 (riwayat rilis; APK 0.3.6)

Pendaftaran ulang perangkat sudah live dari API/web `5c588d5`: Owner dapat membuka Pengaturan → Outlet & Perangkat → Perangkat yang dihapus → Aktifkan kembali. Pendaftaran dipulihkan tanpa mengaktifkan offline lama otomatis; buka ulang APK lalu periksa Data perangkat. 113 tes API, 196 tes web, TypeScript/lint dan build lulus. Tanpa APK baru atau perubahan schema/menu. [Rincian dan batas pengujian](RELEASE_NAVIGATION_OFFLINE_2026-11-15.md).

Top bar jaringan sudah live dari web `71ce961`: indikator Online/Menghubungkan/Offline dengan detail; ekspor CSV dipindah ke konten Ringkasan/Pesanan. 195 tes web, TypeScript/lint dan build lokal/VPS lulus; HTTPS/readiness dan 26 hash aset cocok. API tetap pada Owner `835598c`, tanpa restart/update database/APK. [Laporan top bar](RELEASE_TOPBAR_NETWORK_2026-11-15.md).

Pengelolaan Owner dari Pengaturan sudah live di API/web `835598c`: status offline per perangkat, Lepaskan offline dengan konfirmasi sinkronisasi, dan Hapus perangkat dari daftar dengan riwayat tetap tersimpan. APK 0.3.6 tetap digunakan, tanpa update APK baru. 112 tes API/191 tes web dan build lulus; katalog/schema identik. Lihat laporan rilis untuk batas konfirmasi manual perangkat lain.

Hotfix umpan balik **Hubungkan offline** sudah live dari `37f6260`: popup gagal/sukses eksplisit, 188 tes web dan build lulus. API tetap pada `132d617`; APK 0.3.6 tetap digunakan. Tidak memutus ikatan perangkat otomatis.

Seluruh perbaikan navigasi/sidebar center, layout tablet/ponsel landscape pendek, kembali ke katalog, pengelolaan hubungkan/lepas offline dan sesi 14 jam sudah di-commit/push serta live dari `132d617`. APK signed **0.3.6 / code 14** siap dipasang sebagai update. HTTPS/API readiness dan 26 hash aset offline lulus; 101 menu aktif, schema dan 24 migration identik sebelum/sesudah. Tanpa migration/seed/impor/reset. 494 tes lulus. [Laporan rilis dan APK](RELEASE_NAVIGATION_OFFLINE_2026-11-15.md).

Bagian berikut adalah riwayat dan tidak menggantikan status rilis di atas.

# Status terbaru — 14 November 2026 (UI Sudah Live)

Perbaikan pesan gagal memuat akses PIN sudah live dari `0d7ba7f`;180 tes web dan build lokal/VPS lulus. Loading/gagal koneksi tidak lagi disebut sebagai PIN belum diatur.101 menu aktif, hash data/struktur dan foto tetap identik; tanpa update database/API/APK. Cache build lama lokal dibersihkan dengan mempertahankan .next-dev. [Rincian rilis PIN](RELEASE_PIN_COPY_2026-11-14.md).

Modernisasi UI, perbaikan audit, login dengan copy/logo baru dan susunan email center-left, serta style foto kartu menu tanpa zoom sudah di-commit/push dan dirilis dari `d5e1ece`. HTTPS, API readiness dan26 aset offline lulus.101 menu tetap aktif, hash menu/struktur database identik,95 foto menu-book tetap ada. Tidak ada migration/seed/sinkronisasi data, restart API atau update APK. Perubahan durasi sesi API12→14 jam tetap lokal dan tidak ikut rilis. [Laporan rilis dan rollback](RELEASE_UI_2026-11-14.md).

# Riwayat sebelum rilis — 14 November 2026 (Lokal)

Di working tree lokal (`http://localhost:3001` & API `:4000`, di atas baseline `c1fc872`), modernisasi UI lintas halaman **Tahap 5–6** serta rangkaian revisi terbaru (kalender `DateRangePicker`, penipisan border & nol bayangan, search langsung terbuka dengan lebar ringkas, halaman Login full-bleed + logo diperbesar + anti-flash warna tema saat refresh, Kasir _keep-alive_ bebas kedip, dan perpanjangan durasi sesi login `12 jam` → `14 jam`) **telah diimplementasikan dan diverifikasi lokal**. **Belum di-commit, belum di-push, dan produksi VPS (`posmivo.style.dev`) belum diubah (tetap pada rilis live sebelumnya).** Lihat [checkpoint lengkap 14 November](SESSION_CHECKPOINT_2026-11-14.md).

# Status historis — 2 November 2026

Web/API penanda GoFood/GrabFood sudah live (`24d6ef1`), harga menu biasa dan pemilih satu baris. APK terbaru **0.3.2/code 10** memperbaiki pembaruan cache UI, tersedia di Downloads/Desktop; instal upgrade emulator berhasil. Pengguna telah melihat “Tampilan baru tersedia”, tetapi konfirmasi dropdown setelah Muat ulang dan uji printer fisik masih diperlukan. Lima snack siap jual kini mempunyai persediaan Dapur 10 pcs masing-masing dan pemakaian 1 pcs per penjualan; harga beli masih sementara 0. Empat menu aktif belum memiliki resep: Capcay Seafood, Garlic Pakcoy, Nasi Putih, Telur Ceplok. QRIS statis offline dan backlog performa belum diimplementasikan.

Lihat [checkpoint lengkap](SESSION_CHECKPOINT_2026-11-02.md) dan [urutan berikutnya](NEXT_PLAN.md). Catatan di bawah adalah riwayat yang tidak menggantikan status terbaru ini.

# Mode operasional offline — checkpoint 2 November 2026

Implementasi lokal, UAT emulator terisolasi, deployment server live, dan build signed APK produksi selesai: cold start tanpa server, tunai, dine-in/bawa pulang, split per pembayaran, tiga tujuan cetak, reprint, shift/kas dan replay tanpa duplikasi. Hasil dua pesanan Rp70.000, tiga pembayaran, kas akhir Rp180.000 cocok di database uji. 50 contracts/63 native/152 web/100 API sumber, TypeScript dan build lulus. Server produksi VPS (`posmivo.style.dev`) aktif dengan `POSMIVO_OFFLINE_OPERATIONS=1`, migrasi DB `0023_offline_workspaces`, dan feature flag `offline_sales=true`. APK produksi bertanda tangan resmi v0.3.0 (code 8) tersedia di Desktop dan direktori build. Data operasional live aman tanpa reset/impor. [Rincian dan langkah operasional](OFFLINE_OPERASIONAL_2026-11-01.md). Bagian berikut merupakan riwayat.

# Status implementasi

## Foto default live — 1 November 2026

Frontend `a496c6c` menampilkan logo Posmivo bila foto kosong/rusak pada kasir, keranjang, daftar menu dan Menu terlaris. Paket hanya enam file frontend; API tetap dengan PID/hash yang sama, tanpa migrasi atau penulisan data. Fingerprint 31 tabel identik sebelum/sesudah aktivasi. Build VPS, 28 aset HTTP/hash, halaman/health/readiness dan layar PIN lulus setelah izin aset publik dikoreksi. [Rincian](MENU_IMAGE_FALLBACK_2026-11-01.md#hasil-rilis-live).

## Rilis aktif — 1 November 2026

Hot/Ice kode `7e8fc96` sudah di GitHub main/live. Rilis hanya kode dan kolom tambahan, tanpa membawa data lokal atau mengaktifkan pilihan suhu otomatis. Backup privat dan restore verifikasi membuktikan baris lama utuh; input bahan/resep baru dari sesi lain dipertahankan. Fingerprint 31/31 tabel identik sebelum/sesudah aktivasi. PM2 online; halaman, health/readiness HTTPS, serta 26 hash aset lulus. Build VPS lulus dan APK tidak perlu instal ulang untuk perubahan web. [Laporan lengkap](HOT_ICE_2026-11-01.md#hasil-rilis-produksi). Bagian di bawah merupakan riwayat sebelum rilis.

## Pembaruan lokal — 1 November 2026

Pilihan wajib Hot/Ice, harga dan resep per suhu, label pada transaksi/struk/tiket/laporan sudah tersedia di lokal. Migrasi 0022 hanya lokal; belum commit/push/live, menu lama tidak diaktifkan otomatis. 152 tes web, 90 tes API dengan PostgreSQL terisolasi, TypeScript dan build web/API lulus. Aturan cup khusus takeaway belum termasuk. [Rincian](HOT_ICE_2026-11-01.md). Bagian status lama di bawah tetap merupakan arsip historis.

## Status aktif — 30 Oktober 2026

**Tambahan lokal:** Tagihan aktif dipisah dari katalog melalui pemilih di atas area menu; durasi sejak tagihan dibuka diperbarui otomatis. 140 tes web dan build lulus, tiga ukuran tablet diperiksa. Belum commit/push/deploy; live tetap kode Ringkasan 9c05d14f. [Rincian](OPEN_BILLS_2026-10-30.md).

Bagian ini dan [checkpoint lengkap](SESSION_CHECKPOINT_2026-10-30.md) mengalahkan status historis di bawah. [Rencana berikutnya](NEXT_PLAN.md) sudah disesuaikan.

**Rilis Ringkasan 30 Oktober:** kode aplikasi `9c05d14f` sudah di main dan live. 129 tes web serta build lokal/VPS lulus; source cocok, health/readiness dan 11 aset berhasil. Koreksi pill aktif, popup lima aktivitas, tiga produk tanpa progres, indikator kondisi dan jarak judul–deskripsi 4px sudah dirilis. Pengguna sudah login; Ringkasan live Pemilik teramati dengan lima aktivitas/tiga menu dan kontrol terbaru. Popup detail live belum diuji; popup lokal sudah diuji. [Rincian rilis](SUMMARY_REFERENCE_2026-10-30.md).

| Area            | Kondisi sekarang                                                                                                                                                                                                                                    |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hosting         | VPS SumoPod, `https://posmivo.style.dev/`; web/API/PostgreSQL pada VPS, PM2 online                                                                                                                                                                  |
| Source          | Kode aplikasi main/live `9c05d14f`; commit dokumentasi sesudahnya hanya mencatat hasil rilis. Source web VPS cocok SHA-256                                                                                                                          |
| Loading Pesanan | Optimasi e11f76b sudah live; log body Nginx terbaru yang terlihat 2.559 byte vs sekitar 19,9 MB tiap 10 detik sebelum perbaikan. Latency tablet end-to-end terbaru belum dicatat                                                                    |
| APK             | 0.2.5/code 7; perubahan web/API terakhir cukup refresh, native baru perlu instal pembaruan                                                                                                                                                          |
| Printer         | Tiga tujuan pelanggan/Bar/Dapur; default 58 mm, Bluetooth pelanggan/Bar, LAN Dapur; routing kategori, auto/manual, antrean dan retry tersedia; kertas fisik belum lulus UAT                                                                         |
| Persediaan      | Bar/Dapur saja, 25/37 bahan pada audit terakhir; tanggal penerimaan, riwayat, filter, template Excel tersedia; tanpa Bersama                                                                                                                        |
| Notifikasi      | Disembunyikan sementara; jangan menganggap deskripsi aktif pada arsip sebagai status saat ini                                                                                                                                                       |
| Database        | 22 migrasi, tanpa reset. Saat diperiksa: 31 pesanan, 35 pembayaran, 65 item, 62 bahan                                                                                                                                                               |
| Pengujian       | Rilis Ringkasan: 129 web, TypeScript dan build lokal/VPS lulus; health/readiness, source dan 11 aset lulus. API/native tidak diubah. Interaksi lokal tiga ukuran tablet lulus; Ringkasan live Pemilik sudah teramati, popup detail live belum diuji |
| Tersisa         | Popup detail Ringkasan live, printer fisik, multi-tablet/jaringan, restore backup dan persiapan operasional; reset hanya dengan persetujuan Pemilik                                                                                                 |

## Arsip progres sampai 29 Oktober 2026

Catatan di bawah adalah riwayat. Versi hosting/APK, jumlah tujuan printer dan notifikasi yang disebut di bagian lama tidak otomatis menggambarkan keadaan sekarang.

## Ringkasan dan top bar tablet — 29 Oktober 2026

Enam rekomendasi telah diimplementasikan: akun/role/outlet terlihat, koneksi server akurat, kondisi kedai lebih awal pada portrait, makna metrik jelas, periode tersimpan, dan aktivitas terbaru ringkas. Stok siap pakai juga konsisten dengan Persediaan. 121 tes web/86 tes API, lima typecheck dan build API/web lulus; pemeriksaan tablet serta gangguan/pemulihan API lokal selesai. Sudah push main dan live dari kode feece7c2; health/readiness, 11 aset, environment, data inti dan paritas source lulus. Pemilik live memverifikasi Ringkasan/Persediaan, periode tersimpan serta portrait/landscape. APK tetap 0.2.5 tanpa instal ulang. [Rincian](RELEASE_SUMMARY_TOPBAR_2026-10-29.md).

## Persediaan tablet dan area bahan — 29 Oktober 2026

Sembilan temuan audit telah diimplementasikan dan diuji. Hanya Bar/Dapur, pengelompokan berdasar resep aktif: 25 Bar/37 Dapur. Stok masuk dipisah dari ubah master, tabel/rincian tablet dirapikan, riwayat mendukung server pagination dan tanggal khusus, Excel diperbarui. Sudah push main dan live (kode f3ab51d2); area produksi 25 Bar/37 Dapur, 0 belum diatur. Ledger, detail bahan dan resep tidak berubah; health, 11 aset, template, environment dan paritas source lulus. APK tetap 0.2.5 (web/API saja). [Rincian](INVENTORY_REDESIGN_2026-10-29.md).

## Pembaruan operasional 11 poin — 29 Oktober 2026

Rincian: [RELEASE_11_POINTS_2026-10-29.md](RELEASE_11_POINTS_2026-10-29.md). Implementasi 11 permintaan selesai dengan 277 tes, lima typecheck, build API/web, dan APK 0.2.5/code 7. Rilis memakai migrasi tambahan 0021; tidak mereset transaksi atau ledger lama. Bukti pembayaran split memerlukan APK minimal 0.2.5; agen lama tidak dapat mengambil job per pembayaran. Live SumoPod dan emulator APK telah diperbarui; jumlah data inti sebelum/sesudah migrasi identik, health dan aset HTTPS 200, environment tetap sama. Laporan bahan, formulir diskon meja, pilihan jenis pesanan dan persediaan diverifikasi secara visual. APK pengguna memerlukan pemasangan pembaruan 0.2.5. Hasil kertas tetap menunggu printer fisik.

## Rilis web/API, 28 Oktober 2026

Perbaikan tablet pada kode `2073230` sudah masuk GitHub `main` dan deployment InstaBox. Build produksi berhasil, API/web online di PM2 dan tiga health check internal merespons 200. Informasi shift tidak lagi muncul di topbar. Tidak ada reset data/migrasi schema. Tes terbaru: 81 web, 21 mobile, 72 API termasuk 30 integrasi database; typecheck workspace lulus. Perubahan native Back/font scale memerlukan APK release baru, bukan hanya refresh web. UAT GUI menyeluruh dan dua printer fisik masih tersisa. Status lokal pada checkpoint di bawah adalah catatan historis.

## Checkpoint perbaikan lokal, 28 Oktober 2026

Perbaikan temuan audit sudah diizinkan dan sedang dikerjakan. Draft persisten, Back Android, notifikasi, produksi dine-in sebelum lunas, dialog pembayaran, shortcut shift, laporan dan struk sudah direvisi di working tree. **Belum commit, push, atau deploy; belum selesai regresi GUI.** Tes web 81, mobile 21, API 72 lulus. Build APK QA debug berhasil; bootstrap QA lokal masih perlu dituntaskan sebelum uji native. Typecheck serta build web harus diulang setelah perubahan terakhir. [Progres dan langkah resume lengkap](SESSION_TABLET_FIXES_2026-10-28.md).

## UAT emulator tablet — 28 Oktober 2026

- Audit dengan APK v0.2.1 pada Android 35 landscape, sekitar 1280 × 800 dp dan pemeriksaan tambahan 1024 × 768 dp. [Laporan lengkap dan bukti](UAT_TABLET_AUDIT_2026-10-28.md).
- Login lima peran, pesanan Meja 25, catatan, split per item/nominal, EDC BCA manual, pelunasan campuran QRIS/tunai, alur Staf → Pelayan dan tampilan struk berhasil diuji. Transaksi simulasi Rp62.800 ditandai UAT pada data demo; bukan omzet nyata.
- Keranjang delapan item, diskon nominal/preset diuji sebagai preview. Transaksi takeaway terpisah Rp28.260 dengan diskon 10% dan bagi rata berhasil dilunasi; total dua transaksi simulasi audit Rp91.060. Kedua pesanan menghasilkan masing-masing satu antrean staf dan satu pelanggan, belum dicetak fisik.
- 30/30 tes integrasi PostgreSQL sekarang benar-benar lulus, termasuk shift/rekonsiliasi dan antrean dua printer; tidak dilewati seperti catatan rilis lama.
- Masih ada penghambat operasional: draft hilang ketika Activity dibuat ulang, Back Android keluar saat dialog HTML terbuka, notifikasi Pemilik/Manajer terpotong, dan produksi pesanan meja terkunci sebelum lunas. Temuan ini belum diperbaiki/deploy oleh audit.
- Dua printer fisik, beberapa tablet bersamaan, notifikasi background dan sebagian UAT GUI masih belum lulus. Jangan mengartikan daftar fitur terimplementasi sebagai seluruh UAT sudah selesai.
- Hosting tetap InstaBox. VPS berbayar baru dibeli di akhir setelah pengujian dan persetujuan client, sesuai keputusan terbaru pemilik.

Tanggal pemeriksaan terbaru: 28 Oktober 2026 (Asia/Jakarta).

## Optimasi performa — 27 Oktober 2026

- Shell web/APK menyimpan bundle ber-hash dan aset lokal pada perangkat tanpa menyimpan respons API atau transaksi.
- Foto login dan logo telah dikompresi; navigasi tablet melakukan preload modul yang dapat diakses pengguna.
- Data halaman menggunakan cache sesi terbatas dan polling autentikasi tidak lagi berjalan setiap 15 detik.
- Typecheck web/APK, 77 tes web, 19 tes APK, dan build production web lulus.
- Cold load setelah mesin tidur masih mengikuti batas paket InstaBox free (auto-suspend 30 menit, maksimum runtime 480 menit). Detail: [optimasi performa web dan APK](PERFORMANCE_OPTIMIZATION_2026-10-27.md).

## Fitur terimplementasi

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

- Menyelesaikan pemindahan dari Vercel (karena limit bandwidth 10 GB Vercel terlampaui) ke VM cloud **InstaBox** (`posmivo-pos`, 4 vCPU, 8 GB RAM, 20 GB Disk).
- **Laporan Lengkap Verifikasi Migrasi**: [MIGRATION_INSTABOX_VERIFICATION.md](MIGRATION_INSTABOX_VERIFICATION.md).
- **Public Production HTTPS URL**: `https://3000-agqxr64567a2lmwjqziamjsf44.instabox.tech` (dipublikasikan langsung via InstaBox port publish).
- **Database**: PostgreSQL 17 mandiri di mesin cloud dengan data lengkap (7 pengguna, 50 menu/produk dengan foto asli, 14 pesanan, 5 PIN tim operasional).
- **Process Management**: PM2 menjalankan `posmivo-api` (:4000) dan `posmivo-web` (:3000).
- **APK Update**: `~/Downloads/Posmivo-POS-0.2.1-web.apk` (94 MB) kini mengarah langsung ke URL InstaBox, teruji login PIN dan membuka katalog kasir 50 menu pada tablet emulator.

## Rilis APK Web Shell & Tablet AVD — 26 Oktober 2026

- APK signed: `~/Downloads/Posmivo-POS-0.2.1-web.apk` (94 MB, package `com.coffeeshop.pos`, v0.2.1, version code 3).
- Desain dan alur mengikuti web production InstaBox (`https://3000-agqxr64567a2lmwjqziamjsf44.instabox.tech`) melalui WebView container native.
- Emulator tablet baru: `Posmivo_POS_Tablet_API_35` (Android 35, 10,1 inci landscape 1920x1200, 240 dpi, 4 vCPU, 3072 MB RAM, akselerasi host GPU Metal).
- Pengaturan dan tes printer dipindahkan ke **Pengaturan > Penghubung printer Android > Atur printer tablet ini**. Tidak ada tombol melayang pada area transaksi.
- Generator ESC/POS, bridge native, dan alur antrean otomatis lulus unit test. Koneksi socket/Bluetooth serta hasil kertas tetap harus dikonfirmasi pada perangkat fisik.

## Audit sinkronisasi production — 27 Oktober 2026

- Build workspace berhasil di mesin InstaBox; PM2 menjalankan API dan web dengan `NODE_ENV=production`.
- Health check publik merespons `200` dengan `{"status":"ok","service":"pos-api"}`.
- Production mencatat 18/18 migrasi dengan hash identik terhadap repository; hardening fungsi ledger aktif.
- Secret server berada hanya di `.env` yang tidak dilacak Git. Secret production sudah dirotasi tanpa mencatat nilainya dan sesi lama dicabut.
- APK rilis v0.2.1 ditandatangani sertifikat Posmivo, lolos APK Signature Scheme v2, memakai logo Posmivo sebagai ikon launcher, dan termuat pada emulator tablet. Popup printer baru diverifikasi pada tampilan pelanggan, staf, kategori, panduan, dan aksi simpan. SHA-256: `ae39358d43c7c1ae12cfed867b65854ee2fd30015e3c4c25795142b6daca5bc7`.
- Cetak otomatis pelanggan dan staf aktif di server. Pairing Bluetooth pelanggan, IP LAN staf, dan hasil kertas dua printer masih merupakan UAT perangkat fisik.

Detail audit terbaru: [audit operasional 10 poin](ten-point-operations-audit-2026-10-25.md).

## Aktivasi database production — 26 Oktober 2026

Audit schema production menemukan tabel PIN dan sebagian kolom pembayaran sudah ada, sementara antrean cetak, notifikasi, dan role Pelayan belum tersedia. Migrasi idempoten telah diterapkan tanpa menghapus transaksi atau data konfigurasi. Verifikasi pasca-migrasi mengonfirmasi: catatan item, split bill, terminal PIN permanen, `print_agents`, `print_jobs`, `notifications`, role `waiter`, dan tiga izin Pelayan tersedia.
