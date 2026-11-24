# Rilis navigasi responsif dan pergantian perangkat offline — 15 November 2026

Pemilik mengizinkan commit, push, update live dan penyelesaian seluruh perubahan sebelumnya pada 15 November 2026. Paket mencakup sidebar ikon dengan kelompok menu center dan tombol panel Lucide, drawer tablet, perbaikan layar pendek/tabel stok, akses kembali ke katalog, orientasi APK adaptif, serta hubungkan/lepas perangkat offline dengan pengaman sinkronisasi. Durasi sesi 14 jam yang sebelumnya lokal ikut diselaraskan. APK berikutnya 0.3.6 / code 14, menggunakan signing resmi yang sama.

Implementasi pergantian perangkat dijelaskan di [catatan fitur](OFFLINE_DEVICE_TRANSFER_2026-11-15.md). Verifikasi lokal terakhir: 111 tes API termasuk PostgreSQL terisolasi, 185 tes web dan 88 tes mobile lulus; TypeScript/lint dan build API/web/bundle Android lulus. Browser emulasi ponsel 320/360/390, tablet portrait/landscape serta desktop; pengujian kontrol offline di browser memakai bridge simulasi. Belum mengklaim UAT printer/rotasi/pergantian perangkat fisik.

## Pengamanan rilis

- Release directory baru untuk API dan web; build sebelum mengganti proses PM2.
- Environment privat tetap menggunakan konfigurasi server existing.
- Tidak menjalankan migration, seed, impor menu, reset operasional, atau pelepasan perangkat nyata untuk pengujian.
- Snapshot awal live: 101 produk, 101 aktif, fingerprint produk `cb5a842fd4f0afe18044102f744f4080`; fingerprint schema `ef05b9535d136e949e187aa3cb48cb86`; 24 migration.
- Fingerprint katalog/schema dan jumlah migration dibandingkan kembali setelah aktivasi. Jumlah transaksi dapat berubah karena pemakaian operasional, bukan dibekukan untuk rilis.
- Rollback proses: API sebelumnya `/home/ubuntu/pos/apps/api`; web sebelumnya `/home/ubuntu/releases/pin-0d7ba7f/apps/web`, dist `.next-release-0d7ba7f`. Data tidak di-restore/reset sebagai bagian rollback kode.
- Aset Next ber-hash dipertahankan pada direktori static bersama agar sesi lama tidak kehilangan file.
- `output/`, log, snapshot operasional, credentials dan generated `next-env.d.ts` tidak masuk commit.

Status final: **LIVE**, kode aplikasi `132d617`, GitHub main sudah di-push. API dan web aktif dari `/home/ubuntu/releases/nav-offline-132d617` dengan dist `.next-release-132d617`; rollback tidak diperlukan.

## APK terverifikasi

Signed APK 0.3.6 / code 14: 98.994.324 byte, SHA-256 `06ab79c70e5a61450c146ebc8d286437c5ac6f890bb833db57313e0976ea089d`. Sertifikat sama dengan 0.3.4/0.3.5; orientasi unspecified dan kode hubungkan/lepas offline ada dalam bundle final. Keempat ABI dipertahankan. File lokal `~/Downloads/Posmivo-POS-0.3.6.apk`; jangan mengganti APK 0.3.5 yang sudah dibagikan.

Preflight ulang: TypeScript ketiga aplikasi lulus; tes API/web/mobile/contracts lulus dengan satu worker. Percobaan awal tes API printer timeout 5 detik bersamaan build APK; rerun penuh lulus tanpa mengubah assertion atau timeout.


## Verifikasi setelah aktivasi

- HTTPS halaman, `/api/health`, `/api/ready`: HTTP 200. Endpoint pelepasan offline tanpa login: HTTP 401.
- Semua 26 aset manifest offline lolos HTTP dan SHA-256. Generation `26fde4c9f46b1cd265597866d066847dc31870750592f187dbf985958d07af30`.
- Kedua proses PM2 online pada direktori rilis baru, restart count 0 setelah aktivasi. Environment rahasia existing dipertahankan; mode offline server tetap aktif.
- Snapshot produk/schema/migration identik sebelum/sesudah: 101 menu aktif dan 24 migration. Tidak menjalankan migration/seed/impor/reset atau pelepasan offline perangkat nyata.
- Seluruh 167 file gambar nyata identik dengan rilis sebelumnya; lima file metadata AppleDouble `._*` dari paket lama tidak dibawa. Tidak ada foto menu yang dihapus atau diganti.
- Canary API/web terpisah lulus sebelum aktivasi. Browser publik mencapai layar PIN; belum login ke halaman internal produksi, tidak membuat transaksi atau menguji pelepasan nyata. Pemeriksaan UI internal sebelumnya dilakukan lokal, termasuk bridge simulasi untuk kontrol native.
- Preflight akhir: 111 tes API, 185 web, 88 mobile, 110 contracts: **494 lulus**. TypeScript/lint dan build server API/web lulus. APK signed Gradle lulus dalam 1m33s dan sertifikat cocok.
- APK 0.3.6 siap di Downloads untuk dipasang sebagai update. APK 0.3.5 belum memuat pengelolaan perangkat offline; gunakan 0.3.6 untuk fitur tersebut. UAT Redmi/printer fisik tetap dilakukan pengguna; tidak diklaim lulus oleh rilis ini.

## Hotfix umpan balik Hubungkan offline

Laporan pengguna: klik Hubungkan offline terlihat tidak merespons. Log API mengonfirmasi penolakan 409 karena outlet masih terikat ke perangkat lain. Pesan error sama dengan status yang sudah ditampilkan, sehingga pembaruan inline tidak kentara. Tombol sekarang menampilkan popup hasil pada setiap percobaan: kegagalan menyebut langkah melepas dari perangkat lama; sukses hanya setelah response native mengonfirmasi ready. Tidak melepas/memindahkan perangkat otomatis dan tidak mengubah aturan satu perangkat.

188 tes web, TypeScript/lint dan build produksi lokal lulus. Tiga tes baru mencakup error identik berulang, sukses terkonfirmasi, serta hasil belum siap yang tidak boleh disebut sukses. Browser lokal mencapai layar login; popup pada perangkat fisik belum diuji. Rilis hotfix hanya web, tanpa restart API, perubahan database atau APK baru. Gunakan pembaruan tampilan web pada APK 0.3.6.

Hotfix final sudah live dari `37f6260`, web `/home/ubuntu/releases/connect-37f6260`, dist `.next-release-37f6260`. API tetap PID 1942855 pada rilis `132d617`. Canary, HTTPS 200, keberadaan kode popup dan seluruh 26 hash aset offline terverifikasi. Tidak mengubah database/ikatan perangkat dan tidak membutuhkan APK baru.


## Pengelolaan perangkat oleh Owner dari Pengaturan

Pemilik meminta Lepaskan offline dan Hapus perangkat pada daftar Pengaturan → Outlet & Perangkat. API/web diperbarui tanpa perubahan APK/schema/migration. Status offline dan revision opaque ditambahkan pada daftar; Owner dapat melepas dengan konfirmasi bahwa perangkat lama telah berhenti dipakai dan disinkronkan. Server membandingkan revision saat konfirmasi; perubahan workspace menyebabkan penolakan. Ini konfirmasi manual Owner, bukan klaim server mengetahui antrean lokal perangkat lain. Perangkat lama tidak boleh dipakai kembali sebelum status Data perangkat diperiksa. Jika target adalah APK yang sedang digunakan, web memakai pelepasan native existing 0.3.6 sehingga antrean lokal diperiksa sebelum pelepasan.

Hapus perangkat adalah pencabutan pendaftaran (`revoked_at`) dan penghilangan dari daftar aktif, bukan DELETE riwayat. Dilarang jika masih ada workspace offline aktif atau cetakan processing/sending/unknown. Tidak mencabut seluruh sesi akun pengguna; autentikasi existing tidak diubah. Rekam audit menyimpan tindakan Owner. Route pengelolaan tetap memakai verifikasi password sensitive-action existing. Non-Owner ditolak server.

112 tes API termasuk integrasi PostgreSQL terisolasi, 191 tes web, TypeScript/lint dan build API/web lulus. Tes mencakup Owner/non-Owner, konfirmasi wajib, revision kedaluwarsa, perangkat tidak ditemukan, replay idempotent, perpindahan ke perangkat baru, cetakan belum pasti, riwayat utuh, hilang dari daftar, larangan daftar ulang ID yang dicabut, serta jalur native saat mengelola perangkat sendiri. Pengujian fisik/antrean perangkat lain tidak dilakukan dan tidak ada ikatan live yang dilepas untuk tes. Browser internal dengan data Owner belum diuji ulang pada perubahan ini; interaksi Pengaturan/konfirmasi diuji DOM.

Pengelolaan Owner sudah live dari `835598c` pada API/web `/home/ubuntu/releases/owner-835598c`, dist `.next-release-835598c`. Canary API/web lulus sebelum aktivasi; HTTPS dan readiness 200, kode kontrol Owner serta seluruh 26 hash aset offline terverifikasi. Snapshot katalog/schema/migration identik: 101 menu aktif, 24 migration. Tidak menjalankan migration atau tindakan release/delete perangkat nyata. APK 0.3.6 tetap digunakan.

## Perbaikan pendaftaran ulang perangkat yang dihapus

Laporan pengguna: seluruh perangkat sudah dihapus dan belum ada cara daftar ulang. Pendaftaran existing memakai ID tersimpan, sedangkan ID yang revoked ditolak; login ulang saja tidak menyelesaikan kasus tersebut. Sekarang GET /devices menambahkan removedDevices untuk Owner saja. Pengaturan menampilkan Perangkat yang dihapus → Aktifkan kembali dengan konfirmasi. Endpoint POST /devices/:id/restore memerlukan Owner, settings.manage, konfirmasi dan verifikasi password sensitive-action existing; scope organisasi/outlet tetap diperiksa. Restore hanya mengosongkan revoked_at pendaftaran dan membuat audit device.restored. Tidak menghapus transaksi, mengganti identitas, menghidupkan workspace offline lama, atau mengambil ikatan offline perangkat lain.

Restore ditolak bila perangkat revoked lama masih memiliki workspace offline aktif yang perlu ditinjau; tidak membypass antrean lokal. Perangkat yang dihapus melalui alur Hapus terbaru sudah diwajibkan lepas offline sebelumnya. Setelah pendaftaran dipulihkan, buka ulang APK dan periksa Data perangkat untuk pengelolaan offline. Tidak perlu reinstall/clear data atau APK baru; tidak otomatis memulihkan perangkat nyata sebagai pengujian.

113 tes API pada PostgreSQL terisolasi, 196 tes web, TypeScript/lint dan build API/web lulus. Tes mencakup Manager dengan izin settings.manage tetap ditolak restore, daftar removed tidak diberikan kepada Manager, konfirmasi wajib, ID tidak ditemukan/outlet lain, penolakan legacy workspace aktif, retry idempotent, daftar aktif kembali, pendaftaran ID yang sama berhasil, offline lain tidak direbut, riwayat utuh dan satu audit restore. UI menguji daftar setelah seluruh perangkat aktif kosong dan tombol memerlukan konfirmasi. Browser lokal mencapai layar login; pemeriksaan internal/rotasi/printer fisik tidak diklaim dilakukan pada perubahan ini. Tidak ada schema/migration baru dan file lokal lain dipertahankan.


Aktivasi final: `5c588d5` sudah di-push dan live di API/web `/home/ubuntu/releases/restore-5c588d5`, web dist `.next-release-5c588d5`. Canary API/web lulus; proses baru terverifikasi, HTTPS/readiness 200 dan restore tanpa login 401. Snapshot katalog/schema/migration sebelum/sesudah identik: 101 menu aktif, 24 migration. Tidak menjalankan migration atau tindakan restore perangkat nyata.

Browser live terautentikasi Owner mengonfirmasi bagian Perangkat yang dihapus dan kontrol Aktifkan kembali tersedia. Pemeriksaan overflow halaman pada 390×844, 768×1024, 1024×768 dan 1440×900 menunjukkan scrollWidth sama dengan viewport. Ini pemeriksaan struktur/overflow, bukan klaim seluruh visual, 320/360px, zoom 200%, kontras, dialog dan perangkat fisik telah diperiksa ulang. Konfirmasi pemulihan nyata sengaja tidak dijalankan. APK 0.3.6 tetap digunakan.
