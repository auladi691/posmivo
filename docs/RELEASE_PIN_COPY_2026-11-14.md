# Rilis perbaikan pesan akses PIN, 14 November 2026

Pemilik menyetujui commit, push dan update live setelah perbaikan temuan2 serta pembersihan cache lokal temuan4.

Commit aplikasi `0d7ba7f` berisi perubahan presentation pada `apps/web/app/pin-login.tsx` dan tiga tes regresi baru di `pin-login.test.tsx`. UI membedakan loading, gagal memuat akses, PIN yang memang belum diatur dan akses email biasa. Handler, API, autentikasi dan data operasional tidak diubah. Perubahan API durasi sesi yang sudah ada tetap lokal, tidak ikut commit/deploy.

## Hasil verifikasi

- TypeScript, lint script web dan build lokal PASS;180 tes web PASS. Simulasi error di browser lokal terisolasi menampilkan pesan yang benar pada ponsel/tablet/desktop.
- Push aplikasi ke `origin/main` berhasil. Build VPS PASS pada direktori terpisah `/home/ubuntu/releases/pin-0d7ba7f` dengan output `.next-release-0d7ba7f`.
- Canary sebelum aktivasi: HTTP200, stylesheet foto fade/blur tetap ada, string pesan PIN baru ditemukan pada JavaScript yang dilayani, dan foto menu HTTP200.
- PM2 hanya proses web yang diganti, cwd eksplisit pada release baru. API tetap pada proses lama tanpa restart. Build lama `ui-d5e1ece` dipertahankan untuk rollback.
- HTTPS live HTTP200, API readiness ready, login PIN normal tampil di browser. Tidak menguji kegagalan dengan memutus API production dan tidak membuat transaksi.
-26 aset manifest offline dapat diunduh lewat HTTPS dan seluruh hash cocok. Pesan PIN baru serta style foto menu terkonfirmasi pada aset yang benar-benar disajikan.
- Snapshot READ ONLY sebelum/sesudah:101 produk, seluruh101 aktif; hash seluruh baris produk dan struktur kolom identik; jumlah migrasi tetap24. Seluruh aset foto publik lama cocok hash.
- Tidak menjalankan migration/seed/reset/sinkronisasi database, tidak mengubah resep, tidak membangun APK baru. Vanilla latte yang belum memiliki resep tetap menjadi temuan terpisah, bukan dihapus.

Pembersihan23 folder cache lama hanya dilakukan pada Mac lokal.22 folder terhapus penuh dan residu sekitar148KiB yang terkunci root dipindahkan ke Trash. `.next-dev`, source, foto dan bukti pengujian dipertahankan; pemeriksaan1009 file tracked tidak menemukan file hilang. Pembersihan ini tidak menghapus build/aset rollback VPS.

Bukti privat snapshot/metadata ada di `/home/ubuntu/backups/pin-copy-20261114/`; hasil hash aset dan pengujian lokal pada `output/pin-release-2026-11-14/` serta `output/pin-copy-cleanup-2026-11-14/`. Folder bukti tidak dimasukkan GitHub.

Rollback web tanpa database: daftarkan ulang hanya `posmivo-web` memakai `POSMIVO_APP_ROOT=/home/ubuntu/releases/ui-d5e1ece`, `NEXT_DIST_DIR=.next-release-d5e1ece` dan ecosystem pada release sebelumnya; cek HTTP200 sebelum `pm2 save`. Jangan menjalankan API atau migrasi sebagai bagian rollback UI.

**Status akhir: PASS, perbaikan pesan PIN sudah live.** APK existing cukup memuat ulang tampilan baru jika masih menggunakan cache lama.
