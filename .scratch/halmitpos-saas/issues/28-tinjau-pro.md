# 28 P0: Satu keputusan untuk bukti Pro
Status: konkurensi dua tab end-to-end PASS; sisa alur tinjauan terbuka
Blocked by: —

Delta 24/26; [spesifikasi dan bukti](../spec-super-admin-posmivo.md). Buka satu detail dari Beranda, Langganan dan Klien. Jangan buat jalur pembayaran kedua.

- [ ] Tampilkan ID Organisasi/tagihan, pemilik, jumlah outlet, nominal, tenggat, waktu unggah, catatan dan gambar atas permintaan. Konfirmasi mutasi simulasi dan dampak sebelum/setelah; tolak dengan alasan. Free tetap Free sampai disetujui.
- [ ] Dua tab menyetujui bersamaan, keputusan berlawanan, klik ganda atau respons hilang: baca ulang hasil server; satu pembayaran, satu perpanjangan Jakarta dan satu audit keputusan. Uji terlambat dan koreksi terhadap pembayaran asli.
- [ ] Reload panel dan toko memberi periode sama. Dari audit kembali ke halaman, filter, fokus dan gulir antrean. Lampirkan bukti lokal tanpa gambar transfer asli.

## Bukti lokal

`apps/api/src/saas-pilot-operations.test.ts`: dua POST persetujuan serentak memberi pembayaran dan periode yang sama; retry memberi sequence yang sama; penolakan setelah persetujuan mendapat 409. PostgreSQL memuat satu penerimaan, satu audit `platform.upgrade_approved`, dan masa aktif tepat satu bulan kalender Jakarta dari pembayaran pertama. Koreksi merujuk sequence asli. Respons hilang di jaringan belum diuji.

BrowserOS Neo, dua tab dalam satu grup, aplikasi dan PostgreSQL lokal terisolasi: Kedai Uji Paralel berawal dari Free tanpa pembayaran. Klik `Cocok & aktifkan` di kedua tab untuk tagihan sintetis `da7ff9c5-7011-4dbc-b1e0-3b02f2c3b03d`. Barrier hanya pada server fixture membuktikan kedua permintaan HTTP tiba sebelum handler dilepas. Kedua respons HTTP 200 mengembalikan `payment.sequence=1` dan waktu akhir identik. PostgreSQL: `approved`, `pro`, Rp49.000, satu penerimaan dan satu `platform.upgrade_approved`; akhir periode satu bulan kalender Jakarta pada 14 Januari 2027 pukul 09.01 WIB. Kedua tab setelah reload menampilkan Pro aktif, satu outlet, sampai 14 Januari 2027. Tidak mengirim WhatsApp. Ini bukan verifikasi penolakan, jaringan putus, atau reload aplikasi toko.
