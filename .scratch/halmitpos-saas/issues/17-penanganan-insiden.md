# 17: Penanganan insiden

**Yang dibangun:** Super Admin menangani insiden dari Terdeteksi sampai Selesai dan melihat sinyal, tiket terkait, serta riwayat tindakan.

**Diblokir oleh:** Tidak ada.

**Status:** ready-for-agent

**Spesifikasi:** [Perluasan Admin Platform](../spec-perluasan-admin-platform.md).

- [ ] Pertahankan ambang deteksi yang ada. Gabungkan sinyal selama insiden terbuka. Jika ambang kembali tercapai setelah selesai, buat insiden baru dan tautkan riwayatnya.
- [ ] Penyelesaian wajib mencatat hasil tanpa menutup tiket klien atau memperluas visibilitasnya.
- [ ] Uji pengulangan, deduplikasi, dan isolasi dengan PostgreSQL sintetis. Verifikasi penanganan insiden di BrowserOS Neo.
