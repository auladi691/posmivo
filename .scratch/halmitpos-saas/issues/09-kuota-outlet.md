# 09: Kuota Outlet

**Yang dibangun:** Admin mengatur batas Outlet paket dan melihat klien yang perlu ditindaklanjuti. Pemilik melihat kuota terpakai dan batas penambahan Outlet.

**Diblokir oleh:** [08: Versi paket dan pembayaran](08-versi-paket-dan-pembayaran.md).

**Status:** ready-for-agent

**Spesifikasi:** [Pengaturan paket](../spec-pengaturan-paket.md).

- [ ] Starter tepat satu Outlet, Bisnis minimal satu, Pro minimal dua. Admin bisa mengatur maksimum Bisnis/Pro.
- [ ] Pratinjau menampilkan klien yang melewati maksimum baru. Penerbitan tidak menutup Outlet atau memotong kuota yang sudah dibayar.
- [ ] Tolak perpanjangan di bawah jumlah Outlet aktif dan penambahan Outlet yang melebihi kuota sekarang atau salah satu periode mendatang yang sudah dibayar.
- [ ] Uji pembayaran bersamaan dengan penambahan Outlet di PostgreSQL terpisah. Verifikasi tampilan kuota dan pratinjau di BrowserOS Neo.
