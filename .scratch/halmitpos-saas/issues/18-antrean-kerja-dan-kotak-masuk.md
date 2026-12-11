# 18: Antrean kerja dan kotak masuk

**Yang dibangun:** Super Admin melihat pekerjaan yang belum tuntas di beranda dan membuka konteksnya langsung dari antrean atau kotak masuk.

**Diblokir oleh:** [17: Penanganan insiden](17-penanganan-insiden.md).

**Status:** ready-for-agent

**Spesifikasi:** [Perluasan Admin Platform](../spec-perluasan-admin-platform.md), [Dashboard Admin dan VPS](../spec-dashboard-dan-vps.md).

- [ ] Antrean menaut ke Langganan hampir habis, undangan belum dipakai, tiket menunggu, dan insiden aktif.
- [ ] Kotak masuk menangani tiket baru, balasan, insiden baru, ambang jatuh tempo tujuh hari, dan undangan kedaluwarsa. Gabungkan pengingat berulang. Dibaca tidak berarti masalah selesai. Tidak ada pengiriman otomatis ke klien.
- [ ] Beranda segar setiap 60 detik hanya ketika tab terlihat, dengan Muat ulang dan waktu pembaruan terakhir. Kegagalan mempertahankan data terakhir dengan pesan jelas.
- [ ] Uji pemicu, deduplikasi, dan status melalui API; verifikasi antrean, kotak masuk, dan penyegaran di BrowserOS Neo.
