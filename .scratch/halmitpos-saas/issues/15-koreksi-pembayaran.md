# 15: Koreksi pembayaran

**Yang dibangun:** Super Admin mencatat koreksi pembayaran dengan pratinjau dampak tanpa menimpa pembayaran asli.

**Diblokir oleh:** [08: Versi paket dan pembayaran](08-versi-paket-dan-pembayaran.md), [12: Akses offline](12-perubahan-akses-tablet-offline.md), [13: Sesi Super Admin](13-akun-dan-sesi-super-admin.md).

**Status:** ready-for-agent

**Spesifikasi:** [Perluasan Admin Platform](../spec-perluasan-admin-platform.md).

- [ ] Koreksi merujuk pembayaran asli, mewajibkan alasan dan sandi ulang, tercatat di audit, serta tidak tercatat ganda saat retry. Tidak mengembalikan uang otomatis.
- [ ] Nominal lama bisa dikoreksi. Masa aktif dan akses hanya bisa dikoreksi pada periode terakhir tanpa menggeser periode berbayar lain. Tolak pratinjau basi.
- [ ] Perubahan yang melewati tenggang menampilkan dan menerapkan pembatasan penjualan baru. Pertahankan riwayat, hak yang disepakati, dan status penangguhan.
- [ ] Uji periode, akses, dan retry lewat API, alur koreksi di BrowserOS Neo, serta replay bila koreksi mengubah batas akses offline.
