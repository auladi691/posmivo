# 14: Penangguhan dan pengaktifan kembali Organisasi

**Yang dibangun:** Super Admin menangguhkan atau mengaktifkan kembali Organisasi Langganan setelah melihat dampak dan mengonfirmasi tindakan.

**Diblokir oleh:** [12: Akses offline](12-perubahan-akses-tablet-offline.md), [13: Sesi Super Admin](13-akun-dan-sesi-super-admin.md).

**Status:** ready-for-agent

**Spesifikasi:** [Perluasan Admin Platform](../spec-perluasan-admin-platform.md).

- [ ] Tampilkan dampak dan batas tablet offline; wajibkan sandi ulang dan alasan. Pratinjau basi tidak dapat dipakai. Audit perubahan.
- [ ] Batasi penjualan baru dan tambahan item. Pertahankan pelunasan lama, replay sah, baca/ekspor Pemilik, dan Bantuan. Halmit Beli putus dikecualikan.
- [ ] Pembayaran tidak mencabut penangguhan. Pengaktifan kembali tidak memperpanjang Langganan. Tampilkan kedua status terpisah.
- [ ] Uji API, panel di BrowserOS Neo, dan transisi tablet offline di emulator dengan fixture sintetis.
