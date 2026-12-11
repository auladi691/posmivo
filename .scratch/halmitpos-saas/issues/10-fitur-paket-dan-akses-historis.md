# 10: Fitur paket dan akses historis

**Yang dibangun:** Admin memilih fitur bisnis yang didukung. Akses mengikuti periode berjalan. Pemilik masih bisa membaca data historis, dan Kasir bisa melunasi tagihan sah ketika fitur berakhir.

**Diblokir oleh:** [08: Versi paket dan pembayaran](08-versi-paket-dan-pembayaran.md).

**Status:** ready-for-agent

**Spesifikasi:** [Pengaturan paket](../spec-pengaturan-paket.md).

- [ ] Admin hanya dapat memilih fitur yang dapat dipaketkan. Prasyarat divalidasi sebelum terbit. Login, izin peran, isolasi Organisasi, dan Bantuan tetap tersedia sesuai aturan masing-masing.
- [ ] API dan UI mengikuti fitur periode aktif, lalu periode terakhir selama tenggang tujuh hari. Setelah tenggang, pembatasan yang ada tetap berlaku. Halmit mempertahankan akses Beli putus.
- [ ] Setelah fitur berakhir, operasi baru diblokir. Tagihan sah tetap bisa dilunasi tanpa menambah item.
- [ ] Pemilik bisa membaca dan mengekspor riwayat dari periode saat fitur aktif. Rentang laporan campuran tidak membuka data baru dari periode tanpa akses.
- [ ] Uji API dua Organisasi, izin peran, batas periode, dan ekspor. Verifikasi alur Admin dan perubahan akses online di BrowserOS Neo.
