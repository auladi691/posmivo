# 12: Perubahan akses di tablet offline

**Yang dibangun:** Tablet mengikuti batas akses terakhir yang diterima, menolak penggunaan baru setelah batas, dan tetap menyinkronkan transaksi sah ketika tersambung kembali.

**Diblokir oleh:** [11: Tambahan fitur per Organisasi](11-tambahan-fitur-organisasi.md).

**Status:** ready-for-agent

**Spesifikasi:** [Pengaturan paket](../spec-pengaturan-paket.md).

- [ ] Tablet menerapkan batas yang diterima untuk fitur periode aktif dan tambahan. Perubahan online diterima saat perangkat tersambung kembali.
- [ ] Setelah batas diketahui terlampaui, tablet menolak penggunaan baru dari fitur yang berakhir. Data dan antrean sah tetap tersimpan setelah aplikasi ditutup.
- [ ] Sinkronisasi transaksi sah berhasil tepat sekali, termasuk saat server sudah beralih periode atau mencabut tambahan. Transaksi di luar cakupan hak lama ditolak.
- [ ] Uji dengan PostgreSQL terpisah dan emulator Android serta fixture sintetis. Gerbang rilis juga memeriksa hasil tiket 08–11 dan akses Beli putus Halmit. Printer fisik dan transaksi produksi tidak dipakai untuk verifikasi ini.
