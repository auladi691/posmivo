# 13: Akun dan sesi Super Admin

**Yang dibangun:** Satu Super Admin masuk dengan sandi, mengelola sesi aktif, dan dapat mengonfirmasi identitas untuk tindakan berisiko.

**Diblokir oleh:** Tidak ada.

**Status:** done (lokal)

**Spesifikasi:** [Perluasan Admin Platform](../spec-perluasan-admin-platform.md).

- [x] Login dibatasi percobaannya. Akun dan sesi POS tidak memperoleh izin Admin Platform.
- [x] Super Admin bisa melihat dan mencabut sesi. Server menolak sesi tercabut. Ganti atau pulihkan sandi lewat server untuk mencabut semua sesi lama, tanpa reset publik.
- [x] Verifikasi ulang sandi tersedia untuk tindakan berisiko, tanpa Admin kedua. Sandi tidak masuk audit atau log.
- [x] Uji sesi dan batas akses melalui API; verifikasi pengelolaan sesi di BrowserOS Neo.

**Bukti lokal:** 130 tes API dan 240 tes Web lulus. Audit masuk, keluar, dan pencabutan sesi bersifat append-only. Server memverifikasi sandi Super Admin di permintaan yang memulihkan akses Pemilik, mencabut sesi akun, atau mencabut perangkat. Penangguhan, pengaktifan kembali, dan koreksi pembayaran tetap di tiket 14–15. BrowserOS Neo menguji sandi salah dan benar, pembatalan dan pencabutan sesi, keluar, Escape, pengembalian fokus, serta persistensi tema Sistem. Dialog sesi tidak overflow pada 47 ukuran emulasi; tombol tutup 44 px. Reflow pada 640 px lulus; zoom browser 200% belum diuji langsung. Migrasi `0033`–`0034` hanya diuji di PostgreSQL lokal sintetis.
