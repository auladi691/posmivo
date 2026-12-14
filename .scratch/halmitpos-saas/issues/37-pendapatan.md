# 37 P1: Pendapatan langganan dan rekonsiliasi
Status: penerimaan langganan API PASS; MRR, ARR, retensi, churn dan UI belum selesai
Blocked by: 31, 35 untuk metrik kontrak dan retensi

`GET /v1/platform/analytics/revenue?from=YYYY-MM-DD&until=YYYY-MM-DD`, Super Admin saja. Periode Jakarta, akhir eksklusif, maksimum 366 hari. Satuan rupiah dikembalikan sebagai string bilangan bulat agar tidak kehilangan presisi. Data bersumber dari `subscription_payments`, bukan omzet kasir atau mutasi bank. Pembayaran asli menentukan periode dan jumlah penerimaan. Koreksi terakhir dalam rantai mengganti nominal untuk tampilan terkoreksi pada periode asli; bukan penerimaan baru. Dua angka dipisahkan agar perubahan historis bisa direkonsiliasi. Dengan `includeSources=true`, API memberi hingga 25 referensi terbaru dari snapshot yang sama, termasuk sequence asli dan efektif, tanpa kontak atau gambar bukti.

- [x] Tes PostgreSQL: persetujuan serentak tetap satu penerimaan Rp98.000; dua koreksi berantai menghasilkan satu nilai terkoreksi Rp96.000. Pemilik toko dan sesi kosong ditolak; rentang terbalik ditolak.
- [ ] Sediakan paginasi sumber lengkap dan tautan ke detail koreksi; ukur kueri dengan data sintetis besar.
- [ ] MRR/ARR: perlu kontrak dengan nominal berulang, interval dan biaya satu kali terpisah. Nominal penerimaan Custom tidak boleh dipakai sebagai MRR.
- [ ] UI Analitik dan verifikasi BrowserOS Neo; tampilkan pembilang, penyebut, periode, keterbatasan cakupan serta status data tidak lengkap.
