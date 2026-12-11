# 23: Akun Super Admin dan MFA

Status: selesai lokal. Belum diterapkan di server.
Blocked by: tidak ada.
Spesifikasi: [Super Admin](../spec-super-admin-pendaftaran.md#super-admin).

- [x] Bootstrap akun pertama lewat server; login pribadi dengan kata sandi dan autentikator, terpisah dari akun toko.
- [x] Kode cadangan sekali pakai, pemulihan server yang diaudit, pencabutan sesi, serta MFA ulang untuk cabut sesi klien, reset sandi Pemilik lama, dan cabut perangkat. Aksi baru di tiket 24/26 harus memakai pemeriksaan yang sama.
- [x] Uji akses, pencabutan, pemulihan, dan pemisahan akun toko dengan PostgreSQL lokal. BrowserOS Neo menguji login, penolakan kode cadangan bekas, logout, serta dialog pencabutan sesi.

Prosedur: [Akun Super Admin](../../../docs/development.md#5-akun-super-admin). Pemeriksaan diff penuh masih terblokir objek Git yang hilang.
