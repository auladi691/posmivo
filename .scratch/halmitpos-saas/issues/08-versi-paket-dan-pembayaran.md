# 08: Versi paket dan pembayaran

**Yang dibangun:** Admin membuat draf, melihat perubahan tarif, menerbitkan versi, lalu mencatat pembayaran. Klien dapat melihat masa aktif dan periode mendatang yang sudah dibayar.

**Diblokir oleh:** Tidak ada.

**Status:** ready-for-agent

**Spesifikasi:** [Pengaturan paket](../spec-pengaturan-paket.md).

- [ ] Versi awal mempertahankan aturan, harga, akses, masa aktif, dan riwayat klien. Halmit tetap Beli putus.
- [ ] Draf tidak berdampak sebelum terbit. Pratinjau menunjukkan perubahan. Penerbitan mencatat pelaku dan alasan; koreksi menambah versi tanpa mengubah pembayaran lama.
- [ ] Pembayaran pertama dan perpanjangan mengunci versi, nominal, fitur, dan kuota per periode. Perpanjangan satu bulan kalender Jakarta; pembayaran awal bertumpuk dan upgrade aktif sesuai urutan periode, tanpa prorata atau turun paket.
- [ ] Form menolak tarif basi. Tarif penawaran lama memerlukan versi, referensi, dan alasan. Pro menggunakan nominal kontrak. Retry maupun penerbitan bersamaan tidak menduplikasi atau mencampur versi pembayaran.
- [ ] Uji API dengan PostgreSQL terpisah, termasuk migrasi dan batas akhir bulan. Verifikasi alur Admin di BrowserOS Neo.
