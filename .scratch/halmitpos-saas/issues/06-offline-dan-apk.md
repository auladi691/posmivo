# 06: Berlakukan batas akses offline dan verifikasi APK

**What to build:** Tablet mengikuti masa akses terakhir yang diterima dan menyimpan antrean yang sah. Satu APK bertanda tangan mendukung aktivasi, PIN, sinkronisasi, dan cetak sesuai Outlet.

**Blocked by:** 01, 05

**Status:** UAT fungsional Android lulus di emulator; cetak fisik belum diuji

- [x] Setelah batas akses offline, tablet perlu tersambung untuk mengonfirmasi perpanjangan sebelum membuat penjualan baru.
- [x] Antrean sah sebelum batas akses tersimpan dan disinkronkan satu kali ke Organisasi dan Outlet yang benar.
- [ ] APK bertanda tangan diuji pada tablet dan printer fisik dengan data uji, termasuk PIN dan pemisahan pekerjaan cetak.

- **PASS:** Android menguji satu milidetik sebelum batas, tepat pada batas, sinkronisasi ulang tanpa duplikat, dan penjualan offline setelah pembaruan snapshot. API/PostgreSQL menerima replay yang sah setelah server memblokir penjualan baru, menjaga idempotensi, serta menolak replay lintas Organisasi dan Outlet.
- **PASS:** Antrean browser lama mempertahankan transaksi dan kunci idempotensi saat akses berakhir; pengiriman lewat API reguler menunggu perpanjangan. Replay setelah batas tanpa menunggu perpanjangan memakai workspace Android.
- **PASS (riwayat):** `~/Downloads/HalmitPOS-0.3.8-baru.apk`, `com.halmit.pos`, versionCode `16`. `apksigner` memverifikasi skema v2 dan sertifikat sama dengan rilis 0.3.7. Bytecode Hermes memuat versi 0.3.8. SHA-256 `a47b2d3b7b6ce8cc67137c6a679ce5454aafcf9af70fe9d89c6cc273e07d8b68`.
- **PASS:** APK rilis bertanda tangan terpasang dan terbuka di emulator Android 15 tanpa jaringan. UAT fungsional memakai `com.halmit.pos.offlineuat`, API lokal, dan PostgreSQL terisolasi. Aktivasi Outlet oleh Pemilik, logout, login PIN, dan pembayaran tunai offline Rp35.000 berhasil. Setelah aplikasi ditutup paksa, pembayaran tetap di antrean dan belum masuk PostgreSQL. Emulator menampilkan tiga dokumen tertunda: struk pelanggan, tiket bar, dan tiket dapur. Bukti: `artifacts/ui-verification/halmitpos-saas/emulator-pembayaran-offline.png` dan `emulator-antrean-setelah-restart.png`.
- **PASS:** Setelah masa tenggang berakhir, emulator menolak pembayaran baru dan menyimpan draft. Saat jaringan pulih, transaksi Rp35.000 tersinkron satu kali ke Outlet Tablet Test sebelum perpanjangan, tanpa membuat antrean cetak server kedua. Setelah perpanjangan dimasukkan ke fixture dan aplikasi memuat snapshot baru secara online, draft lama dibayar Rp20.000 tanpa jaringan. PostgreSQL mencatat dua transaksi lunas dengan dua ID event berbeda. Bukti: `artifacts/ui-verification/halmitpos-saas/emulator-batas-offline.png`, `emulator-tersinkron.png`, dan `emulator-offline-setelah-perpanjangan.png`.
- **NOT TESTED:** Keluaran kertas, koneksi printer fisik, dan perilaku pada tablet fisik. Emulator dipakai atas arahan pemilik.
