# 16: Detail transaksi dari tiket

**Yang dibangun:** Super Admin membuka satu transaksi terkait tiket secara baca-saja dengan alasan tercatat.

**Diblokir oleh:** [13: Sesi Super Admin](13-akun-dan-sesi-super-admin.md).

**Status:** ready-for-agent

**Spesifikasi:** [Perluasan Admin Platform](../spec-perluasan-admin-platform.md).

- [ ] Tolak transaksi di luar Organisasi atau Outlet tiket. Tidak ada pintasan masuk sebagai klien atau ekspor transaksi.
- [ ] Tampilkan hanya nomor, waktu, Outlet, status, metode, nominal, dan status cetak. Audit pelaku, waktu, alasan, dan referensi tanpa isi transaksi atau kredensial.
- [ ] Uji dua Organisasi dan dua Outlet sintetis melalui API; verifikasi alur Bantuan di BrowserOS Neo.
