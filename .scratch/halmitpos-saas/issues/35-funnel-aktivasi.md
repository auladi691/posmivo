# 35 P1: Funnel aktivasi per Organisasi
Status: agregat API lokal PASS; UI dan rekonsiliasi historis belum selesai
Blocked by: —

Lihat [spesifikasi](../spec-super-admin-posmivo.md), bagian Analitik. `GET /v1/platform/analytics/activation?from=YYYY-MM-DD&until=YYYY-MM-DD` hanya untuk Super Admin. Awal termasuk, akhir tidak termasuk, maksimal 366 hari kalender Jakarta. Kohor berdasarkan tanggal pembuatan Organisasi pendaftaran mandiri melalui email. Akun undangan, telepon, dan Beli putus tidak termasuk. Domain sintetis `.test`, `.invalid`, `.example`, `.localhost` tidak dihitung di luar tes; bukan pengganti pemisahan DB atau penandaan fixture.

- `registered`: Organisasi yang sudah tercipta, bukan permintaan kode. Pendaftaran belum terverifikasi belum menghasilkan Organisasi, sehingga total permintaan verifikasi historis tidak tersedia dari sumber ini.
- `outlet`, `product`: langkah penyiapan tersimpan `>=1` dan `>=2`. Bukan hitungan record Outlet atau Produk.
- `firstSale`: setidaknya satu pesanan lunas atau sudah dikembalikan. `upgradedPro` dan `renewedPro`: satu dan dua penerimaan Pro asli; koreksi tidak dihitung. Metrik adalah pencapaian independen sampai waktu pengamatan, bukan urutan wajib.
- [ ] Lengkapi sumber untuk permintaan awal, verifikasi, aktif berjualan, titik berhenti dan filter data uji eksplisit. Verifikasi pesanan void/refund historis sesuai definisi yang disepakati. Ukur beban DB.
- [ ] Tampilkan tahapan, penyebut, cakupan dan tanggal pengamatan di Analitik; verifikasi di BrowserOS Neo.

Bukti: `saas-pilot-operations.test.ts` memakai satu Organisasi yang melakukan penyiapan outlet, produk dan upgrade, termasuk retry persetujuan. Masing-masing dihitung satu kali.
