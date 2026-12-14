# 33 P0: Monitoring dengan asal dan umur data
Status: API lokal parsial PASS; UI dan sumber lain belum selesai
Blocked by: —

Perluas 21; benchmark kapasitas bukan pengganti pemantauan. Sediakan kontrak sumber CPU, RAM, disk, DB/koneksi, latensi/error API, penyimpanan, sinkronisasi, email, backup dan pemulihan.

- [ ] Sumber lokal aktif menunjukkan waktu pengambilan, cakupan, tindakan dan kegagalan; sumber tak tersedia: Belum terhubung, bukan sehat. Pisahkan sampel simulasi dari pengukuran.
- [ ] Backup sukses tanpa uji restore tidak boleh tampil sebagai pemulihan terbukti. Lampirkan contoh sukses/gagal/kedaluwarsa; jangan akses produksi.
