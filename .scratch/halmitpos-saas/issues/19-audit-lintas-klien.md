# 19: Audit lintas klien

**Yang dibangun:** Super Admin menelusuri audit lintas klien dan mengekspor hasil yang sesuai dengan filter.

**Diblokir oleh:** [13: Sesi Super Admin](13-akun-dan-sesi-super-admin.md), [14: Penangguhan](14-penangguhan-organisasi.md), [15: Koreksi pembayaran](15-koreksi-pembayaran.md), [16: Detail transaksi](16-detail-transaksi-dari-tiket.md).

**Status:** ready-for-agent

**Spesifikasi:** [Perluasan Admin Platform](../spec-perluasan-admin-platform.md).

- [ ] Filter Organisasi, tindakan, dan tanggal berlaku sama pada daftar dan ekspor. Catatan mencakup tindakan sesi, perubahan akses, pembayaran, serta pembukaan transaksi.
- [ ] Audit tidak memuat sandi, token, atau isi transaksi. Ekspor tidak melewati izin akses Admin.
- [ ] Uji filter, izin, dan isi ekspor di API; verifikasi navigasi dan daftar audit di BrowserOS Neo.
