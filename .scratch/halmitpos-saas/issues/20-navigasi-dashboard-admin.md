# 20: Navigasi dashboard Admin

**Yang dibangun:** Super Admin membuka Beranda, Klien, Paket, Bantuan, dan Audit dari navigasi Velodrome, dengan akses mudah ke kotak masuk.

**Diblokir oleh:** [08: Versi paket dan pembayaran](08-versi-paket-dan-pembayaran.md), [18: Antrean dan kotak masuk](18-antrean-kerja-dan-kotak-masuk.md), [19: Audit lintas klien](19-audit-lintas-klien.md).

**Status:** ready-for-agent

**Spesifikasi:** [Dashboard Admin dan VPS](../spec-dashboard-dan-vps.md).

- [ ] Beranda mengutamakan antrean; menu Paket menyediakan versi aktif, draf, dan riwayat. Aksi navigasi membuka halaman terkait.
- [ ] Daftar panjang dipaginasi di server. Detail dimuat saat dibuka. Halaman, posisi, pencarian, dan filter bertahan saat kembali.
- [ ] Gunakan komponen Velodrome, tampilan ringkas pada layar sempit, keadaan memuat/kosong/gagal, dan navigasi keyboard. Pertahankan layar Kasir.
- [ ] Verifikasi di BrowserOS Neo sesuai matriks perangkat dan tema proyek.
