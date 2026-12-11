# 02: Tambah Organisasi dan undang Pemilik

**What to build:** Admin Platform membuat Organisasi dan Outlet, lalu mengundang Pemilik melalui tautan yang bisa disalin.

**Blocked by:** None (can start immediately)

**Status:** Lolos verifikasi lokal

- [x] Hanya Admin Platform dapat membuat Organisasi; pengiriman ulang tidak menduplikasi Organisasi atau Outlet.
- [x] Undangan cocok dengan email tujuan, berlaku 24 jam, sekali pakai, dan batal saat diterbitkan ulang.
- [x] Sesi Pemilik terbatas pada Organisasi yang dipilih. Akun yang memang diundang ke beberapa Organisasi dapat memilih saat masuk dengan email.

API dan PostgreSQL lokal: uji pengiriman paralel, batas waktu, penerimaan paralel, penolakan akses lintas Organisasi, dan perlindungan kata sandi akun bersama. BrowserOS Neo: buat klien, salin dan terbitkan ulang tautan, tolak tautan lama serta email yang salah, terima sebagai akun baru dan akun yang sudah ada, lalu pilih Organisasi saat masuk kembali. Uji tampilan di ponsel, tablet, dan desktop emulasi. Produksi belum diubah.
