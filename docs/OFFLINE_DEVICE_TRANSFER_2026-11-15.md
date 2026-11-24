# Hubungkan dan lepaskan perangkat offline — lokal

15 November 2026. Implementasi lokal berdasarkan izin pemilik untuk melengkapi pergantian perangkat offline. Catatan ini merekam verifikasi lokal sebelum rilis. Pemilik kemudian menyetujui commit/push/deploy; status final ada di RELEASE_NAVIGATION_OFFLINE_2026-11-15.md.

## Alur pengguna

Pada perangkat lama, login sebagai pengelola perangkat dan buka indikator status → **Data perangkat** → **Coba sinkronkan**. Selesaikan transaksi/cetakan yang masih tertunda atau perlu ditinjau. Pilih **Lepaskan offline**, lalu konfirmasi. Status menjadi **Offline dilepas**; perangkat lama tetap dapat dipakai saat online.

Pada perangkat baru, hubungkan internet dan login pada outlet yang sama. Penyiapan otomatis yang sudah ada tetap berjalan. Pengelola juga mendapat tombol **Hubungkan offline** di Data perangkat, termasuk untuk mengaktifkan kembali perangkat yang sebelumnya dilepas.

Satu perangkat offline per outlet tetap berlaku. Pelepasan dilakukan dari perangkat lama; tidak menyediakan pemutusan paksa dari perangkat lain yang tidak dapat memastikan isi antrean lokal. Kasus perangkat hilang/rusak memerlukan pemeriksaan tersendiri.

## Perubahan

- `apps/api/src/modules/offline.ts`: endpoint idempotent POST `/offline/release`, izin `settings.manage`, scope organisasi/outlet/perangkat, pencocokan checkpoint transaksi tersinkron, dan pencabutan workspace offline saja. Perangkat/agen printer tidak dinonaktifkan. Workspace yang sudah dilepas dapat dikonfirmasi ulang setelah idempotency record kedaluwarsa. Perangkat yang dilepas tidak otomatis mengikat offline kembali; reconnect eksplisit diperiksa server. Bootstrap lama tidak mengembalikan workspace yang sudah dicabut. Memakai tabel/kolom existing, tanpa migration baru.
- `apps/pos/lib/offline-terminal.ts`: tindakan native `/offline/disconnect` dan `/offline/connect`; pemeriksaan antrean semua akun lokal untuk outlet terkait, transaksi dengan hasil belum pasti, serta cetakan yang belum beres. Menyimpan intent dan kunci idempotensi sebelum menghubungi server; memblokir operasi baru selama pelepasan belum pasti. Tidak menghapus riwayat lokal. Status dilepas bertahan setelah login/restart dan hanya reconnect eksplisit yang menyiapkan ulang.
- `apps/web/app/offline-status.tsx`: tombol dengan konfirmasi, penanda Offline dilepas, pesan penyebab yang relevan dan tanpa duplikasi. Kontrol baru hanya ditampilkan jika APK melaporkan dukungan dan akun punya izin pengelolaan. Kegagalan tidak menghasilkan notifikasi sukses.
- `apps/web/app/native-offline.ts`: status opsional released/releasing.
- `apps/web/app/settings.tsx`: nama audit `offline.released`.
- Tes: `apps/api/src/offline.test.ts`, `apps/pos/lib/offline-terminal.test.ts`, `apps/web/app/offline-status.test.tsx`.

## Verifikasi

- TypeScript/lint API, web, mobile lulus; lint proyek adalah pemeriksaan TypeScript.
- API: 111 tes lulus, termasuk integrasi PostgreSQL di database uji baru yang terpisah dan dibersihkan oleh suite. Handoff A → B, stale/unknown checkpoint, izin pengelolaan, konflik perangkat kedua, retry setelah idempotency record kedaluwarsa dan reconnect eksplisit diuji. Tes transaksi existing tetap lulus.
- Web: 185 tes lulus dengan dua worker. Percobaan paralel awal mengalami dua timeout 5 detik pada tes existing; rerun lulus tanpa mengubah assertion/timeout. Build sempat menemukan dua akses mock test yang mungkin undefined; diperbaiki pada test, kemudian build web lulus.
- Mobile: 88 tes lulus. Termasuk lost ACK, restart, larangan transaksi selama pelepasan, kegagalan penyimpanan setelah server menerima, izin, koneksi terputus, cetakan belum beres, dan transaksi yang memerlukan review.
- Build API, produksi web lokal `.next-nav-verify`, dan bundle Android `expo export --platform android` lulus. Tidak menghasilkan APK release baru pada tahap fitur ini.
- BrowserOS neo: simulasi bridge native di tab audit sendiri, bukan pelepasan perangkat nyata. Konfirmasi → status dilepas → hubungkan kembali berjalan. Ukuran 320×800, 360×800, 390×844, 768×1024, 1194×834, 1440×900; tanpa overflow horizontal dokumen/dialog pada pengukuran. Tombol aksi 47 px. Escape menutup modal dan mengembalikan fokus ke pemicu.
- Kontras aktual: putih pada rgb(41,75,56) = 9.73:1; rgb(17,17,17) pada putih = 18.88:1. Token/komponen Posmivo existing dipakai, tanpa dependency/aset/animasi baru. Tidak mengklaim paket Astryx terpasang.
- Belum diuji: APK pada Redmi fisik, kegagalan jaringan/disk pada perangkat fisik, printer fisik, screen reader dan zoom/text resize 200%. Browser memakai bridge simulasi; pengujian koordinasi sebenarnya dilakukan melalui unit native dan integrasi API terpisah.

## Status rilis

**Pembaruan final:** API/web sudah live dari `132d617`; APK 0.3.6 / 14 sudah dibangun, ditandatangani dan diverifikasi. Lihat [laporan rilis](RELEASE_NAVIGATION_OFFLINE_2026-11-15.md). Paragraf berikut merekam kondisi sebelum rilis.

APK 0.3.5 yang sebelumnya diberikan hanya mencakup orientasi dan **belum memuat fitur pelepasan ini**. Penggunaan oleh client membutuhkan rilis API + web + APK baru bersama-sama. Metadata APK berikutnya sudah diselaraskan ke 0.3.6 / 14 pada app.json, package.json, build.gradle dan APP_VERSION; signing resmi serta host dipertahankan. Tidak mengirim atau mengaktifkan perubahan ini pada live tanpa izin eksplisit.

Perubahan lokal dari pekerjaan sebelumnya tetap dipertahankan, termasuk sesi API dan perbaikan navigasi. Rollback fitur baru harus membalik patch fitur ini saja; jangan reset/clean atau mencabut workspace nyata sebagai percobaan.
