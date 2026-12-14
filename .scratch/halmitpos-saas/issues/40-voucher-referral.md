# 40 P2: Voucher dan referral di Langganan
Status: simulasi nominal API PASS; kampanye, klaim dan UI belum selesai
Blocked by: 28, 31

`POST /v1/platform/promotions/preview` khusus Super Admin menghitung harga publik Pro untuk 1–3 outlet, dengan satu manfaat persentase, nominal, atau tambahan hari. Potongan nominal tidak melebihi subtotal. Dengan `organizationId`, bedakan penerimaan baru dari perpanjangan Pro, tolak target tidak ditemukan/ditutup, Custom, paket historis aktif, dan kuota di bawah jumlah Outlet aktif. Ini bukan keputusan kelayakan promo. Tidak menyimpan atau menerbitkan promo, tidak mengubah tagihan, pembayaran, maupun masa aktif. `saas-pilot-operations.test.ts` menguji batas nilai, penolakan tanpa sesi, dan tidak adanya perubahan DB.

- [ ] Simpan draf kampanye dan ketentuan baru/perpanjangan, periode, kelayakan, limit dan penggabungan. Pisahkan manfaat dari syarat. Jangan aktifkan kampanye nyata tanpa ketentuan yang ditetapkan pemilik.
- [ ] Tambahkan atribusi referral, klaim atomik, retry, pembatalan dengan audit dan tes klaim serentak. Pertahankan nominal tagihan yang sudah dibuat.
- [ ] Hubungkan Langganan ke draf dan simulasi; verifikasi alur di BrowserOS Neo.
