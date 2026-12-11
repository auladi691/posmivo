# 27: Verifikasi pilot pendaftaran mandiri

Status: **NO-GO untuk pilot.** Hasil lokal 11 Desember ada di [checkpoint pilot](../../../quality/local-pilot-checkpoint.md).

Konflik kas ganda: konfirmasi Pemilik di Pengaturan sudah tersedia. API dan PostgreSQL lulus uji jumlah, audit, retry dan integritas stok. Verifikasi dua UI kasir dan pemulihan terminal masih terbuka.
Blocked by: 22 (panel dan verifikasi APK), 23, 24, 25, 26; akses lingkungan pilot.
Spesifikasi: [Sebelum pilot](../spec-super-admin-pendaftaran.md#sebelum-pilot).

- [ ] Uji pengiriman email nyata, pemulihan, klaim slot serentak, isolasi data, dan tindakan Super Admin yang diaudit.
- [ ] Uji pendaftaran hingga transaksi pertama di BrowserOS Neo dan APK pada tablet; cek printer dan sinkronisasi pada kondisi jaringan putus.
- [ ] Uji kapasitas VPS kandidat dan pulihkan backup di lingkungan terpisah. Catat hasil dan minta izin sebelum membuka pilot.

Cold start MuMu tanpa jaringan melanjutkan sesi terakhir. APK lama membuka Kasir dengan katalog Free kosong; filter diperbaiki dan tes mobile lulus. Login baru dan pindah akun tetap online. Pengiriman ulang pembayaran QR setelah respons hilang diverifikasi dengan kunci yang sama di tes terminal, belum lewat APK baru.

Lulus lokal: restore PostgreSQL sintetis, benchmark 3 outlet dan rekonsiliasi 96 pembayaran, koreksi upgrade, suspensi/replay, antrean Free dan konfirmasi QR lewat API. Bukti emulator mencakup transaksi offline dan retry setelah respons hilang. Pengiriman email riil, kapasitas VPS kandidat, cetak fisik dan shift lapangan belum dibuktikan. Konflik dua UI sampai resolusi Pemilik, PIN offline saat cold start, serta pendaftaran sampai transaksi pertama di kedua UI tetap terbuka.
