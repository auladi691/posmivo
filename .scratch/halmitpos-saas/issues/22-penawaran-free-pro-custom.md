# 22: Terapkan paket Free, Pro, dan Custom

**Spesifikasi:** [Free, Pro, Custom](../spec-free-pro-custom.md).

**Status:** tahap API diterapkan lokal. UI dan verifikasi fisik belum dikerjakan.

**Diblokir oleh:** pemulihan dependensi Web dan objek Git untuk verifikasi tahap UI dan tinjauan diff.

- [x] Admin Platform dapat mengundang klien Free tanpa tagihan atau kedaluwarsa.
- [x] API mencatat Pro Rp49.000 per Outlet dan nominal penawaran Custom. Identitas, akses periode aktif, dan riwayat paket lama dipertahankan.
- [x] API membatasi Outlet, akun, perangkat, dan produk pada jalur mutasi. Uji PostgreSQL mencakup perebutan slot akun terakhir dan replay Free saat kuota penuh.
- [ ] Tampilkan paket, harga, dan batas di panel Admin. Verifikasi di BrowserOS Neo.
- [ ] Uji APK rilis, printer fisik, dan skenario pembanding Moka.
