# Rilis UI Halmit, 14 November 2026

Pemilik menyetujui commit, push dan deployment web pada 14 November 2026, dengan syarat tidak memperbarui database dan tidak mengurangi menu. Perubahan yang dirilis mencakup shared foundation, modernisasi halaman yang sudah tersedia, perbaikan audit, login dengan logo/copy baru dan susunan email center-left, serta kartu foto menu dengan fade/blur CSS tanpa zoom.

Rencana deployment: arsip commit GitHub ke direktori release terpisah pada VPS, build output baru, tambahkan static chunks tanpa menghapus versi sebelumnya, lalu alihkan proses PM2 web. API dan APK tidak diganti. Tidak menjalankan migration, seed, reset, impor atau sinkronisasi data lokal ke production.

Pemeriksaan database sebelum rilis bersifat read-only:101 produk, seluruh101 aktif,24 migrasi. Hash seluruh baris produk dan struktur kolom disimpan privat di VPS untuk dibandingkan setelah rilis. Inventaris/hash aset publik sebelum rilis juga disimpan. File foto produk asli tidak diubah; perubahan style berada pada komponen kartu dan CSS Module.

Backup privat source/config tersedia di VPS. Build live sebelumnya tetap dipertahankan agar rollback hanya memerlukan pengalihan proses web. Snapshot data/PM2/environment, log dan screenshot operasional tidak dimasukkan GitHub.

Perubahan lokal `apps/api/src/modules/auth/session.ts` yang memperpanjang sesi12→14 jam tidak termasuk rilis UI ini. Generated `next-env.d.ts` dan folder `output/` tetap lokal. Skill proyek dan AGENTS.md disertakan sebagai instruksi pengembangan; bukan kode runtime atau fitur baru.

Hasil pengujian UI terakhir sebelum rilis: web TypeScript/lint/build PASS dan177 tes web PASS. Pemeriksaan kartu pada320/360/390/768/1194/1440px tidak menemukan overflow atau overlap. Audit sebelumnya juga menjalankan contracts55, API110 dan mobile81 tes dengan hasil PASS. Pengujian printer/perangkat fisik tidak diklaim.

Status awal: disiapkan untuk deployment. Hasil deployment dan verifikasi data dicatat setelah proses selesai.
