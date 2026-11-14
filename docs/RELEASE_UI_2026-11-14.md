# Rilis UI Halmit, 14 November 2026

Pemilik menyetujui commit, push dan deployment web pada 14 November 2026, dengan syarat tidak memperbarui database dan tidak mengurangi menu. Perubahan yang dirilis mencakup shared foundation, modernisasi halaman yang sudah tersedia, perbaikan audit, login dengan logo/copy baru dan susunan email center-left, serta kartu foto menu dengan fade/blur CSS tanpa zoom.

Rencana deployment: arsip commit GitHub ke direktori release terpisah pada VPS, build output baru, tambahkan static chunks tanpa menghapus versi sebelumnya, lalu alihkan proses PM2 web. API dan APK tidak diganti. Tidak menjalankan migration, seed, reset, impor atau sinkronisasi data lokal ke production.

Pemeriksaan database sebelum rilis bersifat read-only:101 produk, seluruh101 aktif,24 migrasi. Hash seluruh baris produk dan struktur kolom disimpan privat di VPS untuk dibandingkan setelah rilis. Inventaris/hash aset publik sebelum rilis juga disimpan. File foto produk asli tidak diubah; perubahan style berada pada komponen kartu dan CSS Module.

Backup privat source/config tersedia di VPS. Build live sebelumnya tetap dipertahankan agar rollback hanya memerlukan pengalihan proses web. Snapshot data/PM2/environment, log dan screenshot operasional tidak dimasukkan GitHub.

Perubahan lokal `apps/api/src/modules/auth/session.ts` yang memperpanjang sesi12→14 jam tidak termasuk rilis UI ini. Generated `next-env.d.ts` dan folder `output/` tetap lokal. Skill proyek dan AGENTS.md disertakan sebagai instruksi pengembangan; bukan kode runtime atau fitur baru.

Hasil pengujian UI terakhir sebelum rilis: web TypeScript/lint/build PASS dan177 tes web PASS. Pemeriksaan kartu pada320/360/390/768/1194/1440px tidak menemukan overflow atau overlap. Audit sebelumnya juga menjalankan contracts55, API110 dan mobile81 tes dengan hasil PASS. Pengujian printer/perangkat fisik tidak diklaim.

## Hasil deployment

**PASS.** Commit aplikasi `d5e1ece` sudah di-push ke `origin/main` dan aktif di https://pos.43.173.41.177.sslip.io/. Build VPS lulus. Proses web berjalan dari `/home/ubuntu/releases/ui-d5e1ece/apps/web` dengan output `.next-release-d5e1ece`. API tetap pada proses/build sebelumnya, tanpa restart.

| Pemeriksaan sesudah rilis | Hasil |
| --- | --- |
| HTTPS halaman utama, API health, API readiness, manifest offline | HTTP200 |
| Aset pada manifest offline |26 file, seluruh hash respons HTTPS cocok dengan manifest |
| CSS kartu menu live | Fade/mask dan blur4px ditemukan pada stylesheet yang disajikan HTTPS |
| Produk sebelum / sesudah |101 /101; aktif101 /101 |
| Hash seluruh baris produk | Identik sebelum / sesudah |
| Hash struktur kolom database | Identik sebelum / sesudah |
| Jumlah migrasi |24 /24; tidak menjalankan migrasi |
| File foto menu-book |95 file tetap ada; seluruh aset publik lama cocok hash sebelum rilis |
| Verifikasi browser live | Login menampilkan headline manfaat dan copy PIN baru; tidak membuat transaksi |
| Preflight lokal final |423 tes PASS:177 web,110 API,55 contracts,81 mobile; TypeScript/lint/build PASS |

Pengalihan pertama mengalami502 karena PM2 mempertahankan cwd lama. Web dipulihkan ke build lama dan diverifikasi200, lalu proses web didaftarkan ulang dengan cwd release yang eksplisit. Pemeriksaan HTTPS terakhir200 dan API tetap berjalan. Jangan memakai reload yang menganggap cwd pasti ikut berubah ketika deployment memindahkan direktori release.

Rollback tanpa database: hapus hanya proses PM2 `halmit-web`, kemudian jalankan kembali `/home/ubuntu/pos/ecosystem.config.cjs` dengan `HALMIT_APP_ROOT=/home/ubuntu/pos`, `NEXT_DIST_DIR=.next-release-fa8e246` dan `--only halmit-web`; verifikasi HTTP200 sebelum `pm2 save`. Build/aset lama tidak dihapus.

APK tidak dibangun ulang. Aplikasi yang masih menampilkan cache lama dapat menggunakan Muat ulang saat tampilan baru tersedia. Pengujian transaksi produksi/printer fisik tidak dilakukan. Folder bukti lokal `output/release-2026-11-14/` tidak di-push.
