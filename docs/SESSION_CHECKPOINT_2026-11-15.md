# Checkpoint Halmit POS — 15 November 2026

Checkpoint terbaru, menggantikan status historis yang masih menyebut perubahan hanya lokal/API lama/APK 0.3.2. Permintaan terakhir pengguna: simpan sesi. Tidak menjalankan commit/push/deploy baru untuk permintaan penyimpanan ini.

## Rilis aktif dan GitHub

- Repository: https://github.com/auladi691/coffee-shop-operating-system.git, branch main.
- HEAD GitHub/source saat checkpoint: `5fe8b1e` (dokumentasi rilis Owner).
- Kode API dan web live: `835598c`, direktori VPS `/home/ubuntu/releases/owner-835598c`; dist web `.next-release-835598c`.
- Live: https://pos.43.173.41.177.sslip.io/ . PM2: halmit-api :4000 dan halmit-web :3000.
- Riwayat rilis sesi: `132d617` navigasi responsif + pergantian offline + sesi 14 jam; `37f6260` popup hasil Hubungkan offline; `835598c` pengelolaan perangkat oleh Owner dari Pengaturan. Jangan rollback ke API/web historis tanpa membaca laporan rilis.
- SSH memakai identitas privat Halmit existing. Konfigurasi server rahasia tidak disimpan dalam checkpoint. Environment production existing dipertahankan.

## APK

- APK terbaru: **0.3.6 / versionCode 14**, package com.coffeeshop.pos.
- File: `/Users/definiteuxd/Downloads/Halmit-POS-0.3.6.apk`, 98.994.324 byte.
- SHA-256: `06ab79c70e5a61450c146ebc8d286437c5ac6f890bb833db57313e0976ea089d`.
- Sertifikat sama dengan APK 0.3.4/0.3.5; apksigner lulus. Pasang menimpa, tanpa uninstall/clear data.
- Orientasi default/unspecified, tidak lagi dikunci landscape. Rotasi nyata mengikuti pengaturan perangkat.
- Memuat koordinator connect/disconnect offline. APK 0.3.5 tidak memuat fitur pelepasan ini.
- Hotfix popup dan pengelolaan Owner terakhir adalah API/web; pengguna yang sudah memakai 0.3.6 tidak perlu APK baru lagi. Pilih Muat ulang jika pembaruan tampilan tersedia.

## Perubahan yang selesai

- Sidebar compact 72 px, ikon tanpa label, tombol PanelLeftOpen, kelompok navigasi center dengan safe center agar item awal tetap bisa digulir pada layar pendek. Drawer tablet menampilkan nama lengkap.
- Layout ponsel landscape pendek, tinggi tabel stok tidak terkunci pada 120 px, katalog dan keranjang satu kolom pada layar pendek. Tombol Kembali ke menu mempertahankan draft dan mengembalikan fokus ke katalog.
- Sesi API 14 jam sudah ikut live, bukan lagi perubahan lokal seperti catatan lama.
- Data perangkat memiliki Hubungkan offline dan Lepaskan offline. Pelepasan lokal native memeriksa transaksi/hasil belum pasti dan cetakan; intent/idempotensi disimpan agar lost ACK/restart/disk failure tidak mengizinkan transaksi baru saat pelepasan belum pasti. Riwayat lokal tidak dihapus.
- Klik Hubungkan offline sekarang memberi popup gagal/sukses; sukses hanya jika native mengonfirmasi ready. Log sebelumnya mengonfirmasi 409 karena outlet masih terikat perangkat lain, bukan tombol tanpa handler.
- Owner: Pengaturan → Outlet & Perangkat → Perangkat kasir → Lainnya. Daftar menampilkan Offline Terhubung/Tidak terhubung. Ada Lepaskan offline dan Hapus perangkat.
- Pelepasan perangkat lain membutuhkan konfirmasi Owner bahwa perangkat lama sudah berhenti dipakai dan sudah disinkronkan. Revision dicek ulang untuk menolak data yang berubah. **Server tidak dapat memastikan antrean lokal perangkat lain**; ini attestation Owner, bukan pemeriksaan otomatis transaksi pada perangkat jauh. Jangan mengklaim sebaliknya.
- Untuk perangkat sendiri di APK 0.3.6, tombol Pengaturan menggunakan pelepasan native existing agar antrean lokal benar-benar diperiksa.
- Hapus perangkat mencabut pendaftaran memakai revoked_at dan menyembunyikannya dari daftar aktif; tidak melakukan SQL DELETE riwayat. Ditolak bila masih terikat offline atau cetakan processing/sending/unknown. Ini tidak menghapus seluruh sesi akun pengguna. ID perangkat yang sudah dicabut tidak bisa didaftarkan ulang dengan ID sama.
- Aturan satu perangkat offline per outlet tetap berlaku. Jangan melepas/menghapus ikatan perangkat nyata hanya untuk pengujian tanpa instruksi pengguna.

## Verifikasi dan data

- Rilis awal sesi: 111 API + 185 web + 88 mobile + 110 contracts = 494 tes lulus.
- Hotfix feedback: 188 tes web lulus. Rilis Owner terakhir: 112 tes API termasuk integrasi PostgreSQL terisolasi, 191 tes web, TypeScript/lint dan build API/web lulus. Tidak menjumlahkan suite dari tahap berbeda sebagai tes baru yang dijalankan bersama.
- Gradle signed APK 0.3.6 lulus; kode connect/disconnect ditemukan pada bundle final, versi/orientasi/cert diverifikasi.
- Canary proses terpisah lulus sebelum aktivasi. Verifikasi akhir live: HTTPS dan API readiness 200; seluruh 26 hash aset offline cocok, kode kontrol Owner tersedia.
- 101 menu tetap aktif. Fingerprint produk `cb5a842fd4f0afe18044102f744f4080`, schema `ef05b9535d136e949e187aa3cb48cb86`, 24 migration identik sebelum/sesudah. Tidak menjalankan migration, seed, impor, reset, atau pelepasan perangkat live untuk tes. Seluruh 167 file gambar nyata dipertahankan; metadata AppleDouble lama tidak dibawa.
- Ukuran UI yang diperiksa dalam sesi: 320/360/390 px, tablet portrait 768×1024, landscape 1194×834, desktop 1440×900, layar pendek 854×370. Tombol baru Data perangkat 47 px; pengukuran yang dilakukan tidak menunjukkan overflow horizontal.
- Kontrol offline browser diuji memakai bridge simulasi, bukan operasi perangkat nyata. Interaksi Pengaturan Owner diuji DOM; halaman internal production terautentikasi tidak diuji ulang pada rilis terakhir. UAT Redmi/rotasi, printer fisik, screen reader dan zoom/text resize 200% belum diklaim lulus.
- Beberapa percobaan suite paralel mengalami timeout 5 detik pada tes existing saat build APK berjalan; rerun terbatas worker lulus tanpa melemahkan assertion/timeout.

## Working tree dan melanjutkan

- Sebelum checkpoint ini dibuat, sisa lokal hanya generated `apps/web/next-env.d.ts` dan `output/` bukti/log. Jangan reset/clean/menghapusnya sembarangan. Source perubahan sesi sebelumnya sudah di-commit/push/live.
- Checkpoint ini dan penunjuk SESSION.md adalah perubahan dokumentasi lokal dari permintaan simpan sesi; belum di-commit/push.
- Local URL yang terakhir dipakai: http://localhost:3001/ (web) dan :4000 (API). Periksa proses bila melanjutkan; jangan menganggap dev server tetap hidup antar-turn.
- Baca AGENTS.md, design-system/design-direction dan skill relevan saat melanjutkan UI. Referensi enam gambar tersimpan di docs/references/halmit-primary-ui; hijau Halmit dan font sistem dipertahankan. Tidak menggunakan eBay Evo atau mengklaim paket Astryx terpasang.
- Izin rilis terakhir berlaku pada pekerjaan yang telah dirilis; jangan menganggap permintaan simpan sesi sebagai izin untuk perubahan fitur atau rilis berikutnya.

## Rujukan

- RELEASE_NAVIGATION_OFFLINE_2026-11-15.md: rilis, hash, lokasi server, pengujian dan rollback.
- OFFLINE_DEVICE_TRANSFER_2026-11-15.md: implementasi connect/disconnect dan batasnya.
- STATUS.md: status terkini di bagian paling atas; bagian bawah merupakan riwayat.
- output/navigation-review-2026-11-14/ dan output/release-2026-11-15/: bukti lokal, bukan sumber credential atau data untuk diimpor ke live.
