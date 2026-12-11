# 01: Aktifkan tablet pada Outlet yang dipilih Pemilik

**What to build:** Tablet baru menunggu aktivasi Pemilik sebelum login PIN. Terminal sah yang sudah terdaftar tetap bekerja di Outlet sebelumnya.

**Blocked by:** None (can start immediately)

**Status:** Lolos verifikasi lokal

- [x] Tablet tanpa terminal tidak mendapat Outlet atau token otomatis.
- [x] Pemilik hanya bisa mengaktifkan terminal untuk Outlet aktif di Organisasinya.
- [x] Terminal yang sudah terdaftar tetap dapat memakai PIN pada Outlet yang benar.

BrowserOS Neo: masuk dengan email, aktifkan tablet di Pengaturan → Outlet & perangkat, keluar, muat ulang, dan masuk dengan PIN. Dialog diuji pada ponsel, tablet, dan desktop emulasi dalam Terang, Gelap, dan Sistem. Verifikasi APK fisik tetap di tiket 06.
