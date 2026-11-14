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

Status aktivasi dan APK final dicatat setelah verifikasi live selesai; bagian ini bukan klaim bahwa deploy telah selesai.

## APK terverifikasi

Signed APK 0.3.6 / code 14: 98.994.324 byte, SHA-256 `06ab79c70e5a61450c146ebc8d286437c5ac6f890bb833db57313e0976ea089d`. Sertifikat sama dengan 0.3.4/0.3.5; orientasi unspecified dan kode hubungkan/lepas offline ada dalam bundle final. Keempat ABI dipertahankan. File lokal `~/Downloads/Halmit-POS-0.3.6.apk`; jangan mengganti APK 0.3.5 yang sudah dibagikan.

Preflight ulang: TypeScript ketiga aplikasi lulus; tes API/web/mobile/contracts lulus dengan satu worker. Percobaan awal tes API printer timeout 5 detik bersamaan build APK; rerun penuh lulus tanpa mengubah assertion atau timeout.
