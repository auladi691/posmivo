# Rilis top bar jaringan — 15 November 2026

Pemilik menyetujui commit, push dan update live perubahan top bar. Tombol Unduh dipindah ke area konten Ringkasan/Pesanan; handler CSV, periode dan kolom tetap sama. Top bar menampilkan satu indikator Online, Menghubungkan…, Offline atau Server terputus, dengan detail saat diketuk. Pada APK, detail tetap Data perangkat dan kesiapan offline dipisahkan dari jaringan. Respons offline lokal yang berhasil tidak lagi dianggap sebagai kegagalan reachability pada tracker presentasi.

## Verifikasi lokal

195 tes web, TypeScript/lint proyek dan build produksi `.next-network-verify` lulus. BrowserOS terautentikasi: 320/360/390 px, 768×1024, 1194×834, 1440×900. Nol ekspor pada top bar, satu indikator jaringan terlihat, tombol 44 px, tanpa overflow dokumen Ringkasan; Kasir juga satu indikator. Detail web terbuka; simulasi bridge native menunjukkan Online dan Offline Belum Siap dapat tampil bersamaan secara terpisah. Ekspor konten tetap tersedia. Pengujian fisik, screen reader dan zoom 200% belum dilakukan pada perubahan ini.

## Batas rilis

Hanya web. API tetap pada rilis `835598c`, PID sebelum aktivasi 1958682, tanpa restart. Tidak menjalankan migration, seed, reset, pelepasan offline atau penghapusan perangkat nyata. APK 0.3.6 tetap digunakan, tanpa build/instal APK baru. Dokumen checkpoint/audit lokal dan output bukti yang sudah ada tidak dimasukkan ke commit perubahan top bar. Generated next-env.d.ts tidak diikutkan.

Web sebelum rilis: `/home/ubuntu/releases/owner-835598c/apps/web`, dist `.next-release-835598c`; rollback diarahkan ke lokasi itu. Web baru dibangun di direktori rilis terpisah dan diuji canary sebelum aktivasi. Status akhir dicatat setelah verifikasi live.


## Status akhir

**LIVE** dari kode `71ce961`, GitHub main sudah di-push. Web aktif dari `/home/ubuntu/releases/network-71ce961/apps/web`, dist `.next-release-71ce961`. API tetap PID 1958682 pada rilis Owner sebelumnya dan tidak direstart. Build VPS/canary lulus. HTTPS dan API readiness 200; kode indikator jaringan dan ekspor konten ditemukan pada aset live. Semua 26 hash manifest offline cocok, generation `d27afce6bc4a4f06c19c4140ddec5a2ad21e2d42ee51ba21a02afb599c68962b`.

Snapshot produk/schema/migration sebelum-sesudah identik: 101 menu aktif dan 24 migration. Tidak ada operasi transaksi, cetak, pelepasan atau penghapusan perangkat nyata untuk pengujian. APK 0.3.6 tetap digunakan; pembaruan tampilan diambil melalui mekanisme Muat ulang existing.
