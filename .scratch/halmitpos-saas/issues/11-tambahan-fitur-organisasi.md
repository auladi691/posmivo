# 11: Tambahan fitur per Organisasi

**Yang dibangun:** Admin memberi atau mencabut tambahan fitur untuk satu Organisasi. Detail klien menjelaskan fitur aktif, batas waktu, dan alasan akses berhenti.

**Diblokir oleh:** [10: Fitur paket dan akses historis](10-fitur-paket-dan-akses-historis.md).

**Status:** ready-for-agent

**Spesifikasi:** [Pengaturan paket](../spec-pengaturan-paket.md).

- [ ] Tambahan hanya menambah fitur untuk Organisasi langganan, dengan alasan wajib dan tanggal berakhir opsional. Pencabutan dini juga wajib beralasan.
- [ ] Tambahan dapat berlaku sebelum perpanjangan. API menghentikan akses online saat tambahan berakhir, dicabut, atau prasyarat hilang. Izin peran dan Outlet tetap berlaku.
- [ ] Detail klien menunjukkan sumber dan status akses serta riwayat perubahan. Akses historis mengikuti periode saat fitur tersedia, termasuk saat fitur diberikan sebagai tambahan.
- [ ] Uji dua Organisasi sintetis, akses tanpa izin, audit, tanggal berakhir, pencabutan, dan prasyarat. Verifikasi panel di BrowserOS Neo.
