# Checkpoint HalmitPOS per 4 Desember 2026

## Status terakhir · Perbaikan kasir masih lokal

**Seluruh perbaikan kasir di bawah hanya ada di working tree lokal. Belum di-stage, belum di-commit, belum di-push, dan belum di-deploy.** Sesi QA memakai database sementara di mesin lokal. Aplikasi baru di SumoPod, aplikasi lama, data outlet, dan pengaturan printer tidak diubah selama QA dan perbaikan ini. Penyalinan historis pada bagian terpisah di bawah sudah dijalankan sebelumnya.

### Sudah dikerjakan di lokal

| Area | Perubahan | Lokasi |
| --- | --- | --- |
| Pemulihan pembayaran Android | Permintaan online yang belum terkonfirmasi disimpan dengan kunci yang sama untuk pemulihan. Hasil pembayaran yang sudah diterima tetap tersedia jika penyegaran data tablet gagal. Tablet menahan transaksi baru saat hasil pembayaran sebelumnya belum pasti. | [offline-terminal.ts](../apps/pos/lib/offline-terminal.ts), [tes Android](../apps/pos/lib/offline-terminal.test.ts) |
| Simpan tagihan dari Android | Pendaftaran dan penyimpanan menggunakan ID perangkat Android, termasuk saat data offline belum siap atau masih ada ID web lama. | [sales.tsx](../apps/web/app/sales.tsx), [offline-terminal.ts](../apps/pos/lib/offline-terminal.ts) |
| Tambah menu ke tagihan bawa pulang | ID tagihan tujuan ikut tersimpan dalam antrean dan dipakai saat sinkronisasi. Pengiriman ulang setelah respons hilang menambahkan item sekali ke tagihan yang sama. ID yang sudah tidak aktif atau berbeda jenis pesanan ditolak. | [sales.tsx](../apps/web/app/sales.tsx), [offline.ts](../packages/contracts/src/offline.ts), [tes sinkronisasi PostgreSQL](../apps/api/src/offline.test.ts) |
| Periksa & bayar tagihan bawa pulang | Item tambahan disimpan pada tagihan yang dipilih, lalu layar pembayaran memakai total terbaru tagihan tersebut. Saat web offline, penambahan masuk antrean dan pembayaran menunggu koneksi. | [sales.tsx](../apps/web/app/sales.tsx) |
| Shift dan mutasi kas | Buka shift, tutup shift, dan catat kas memakai kunci permintaan yang disimpan per akun, outlet, dan tindakan. Jika respons putus, pengiriman ulang isian yang sama memakai kunci semula. | [shift-control.tsx](../apps/web/app/shift-control.tsx), [shift-attempt.ts](../apps/web/app/shift-attempt.ts), [tes pengiriman ulang](../apps/web/app/shift-attempt.test.ts) |
| Struk tablet dan server | Keduanya memakai perhitungan struk yang sama. Seluruh porsi pembayaran campuran ditampilkan, dan struk lama dapat memakai rincian tagihan tersimpan ketika snapshot pembayaran tidak lengkap. | [kontrak struk](../packages/contracts/src/payment-receipt.ts), [adapter API](../apps/api/src/payment-receipt.ts), [tes struk offline](../packages/contracts/src/offline.test.ts) |

### Verifikasi terakhir

- **PASS** · 515 tes otomatis, terdiri dari 239 web, 123 API dengan PostgreSQL lokal terpisah, 61 kontrak, dan 92 Android. Typecheck, lint, audit design system, serta build web, API, dan bundel Android lulus. Build bundel Android menghasilkan JavaScript dan aset.
- **PASS** · BrowserOS Neo dengan data uji lokal. Tagihan Budi naik dari Rp55.000 menjadi Rp73.000 setelah satu item ditambahkan. PostgreSQL menunjukkan satu tagihan lunas dengan tiga baris item dan pembayaran Rp73.000. Satu kas keluar Rp25.000 tercatat satu kali.
- **PASS** · Simulasi tambahan mencakup antrean web saat offline, Android offline, dan kegagalan memuat ulang tagihan setelah penambahan tersimpan.
- **NOT TESTED** · APK rilis bertanda tangan, tablet fisik, mesin EDC, dan printer fisik pada paket perbaikan ini.

### Saat melanjutkan setelah outlet tutup

1. Sebelum rilis, pastikan antrean transaksi di setiap tablet sudah tersinkron dan transaksi yang perlu ditinjau sudah diperiksa. Pertahankan catatan lokal dan kunci permintaan untuk setiap transaksi yang belum terkonfirmasi.
2. Tinjau perubahan lokal dan minta otorisasi rilis jika belum diberikan. Periksa konfigurasi Git karena `.git/objects/info/alternates` menunjuk direktori lokal yang hilang dan sebagian pembacaan diff dapat gagal. Jangan mencampur perubahan lain di working tree dengan paket perbaikan kasir.
3. Terbitkan web dan API dengan kontrak bersama yang sama. Siapkan APK rilis dengan kunci tanda tangan yang sah, lalu uji alur pembayaran, antrean offline, serta struk pada tablet. Target rilis adalah **HalmitPOS baru** di SumoPod setelah outlet selesai operasional.

## Lingkungan

Untuk status proyek sekarang, lihat [lingkungan proyek](ENVIRONMENTS.md). [Checkpoint 1 Desember](SESSION_CHECKPOINT_2026-12-01.md) mencatat dua instalasi operasional proyek sebelumnya yang memakai database terpisah. Demo berada di lingkungan lain.

## Penyalinan transaksi Halmit Signature

Pemilik meminta salinan transaksi Halmit Signature tanggal 1–3 Desember 2026 dan mengizinkan tiga shift historis ikut disalin. Rentang seleksi memakai `orders.created_at` mulai 1 Desember pukul 00.00 WIB hingga sebelum 4 Desember pukul 00.00 WIB.

| Tanggal WIB | Pesanan lunas | Void | Nominal lunas |
| --- | ---: | ---: | ---: |
| 1 Desember | 21 | 2 | Rp3.069.000 |
| 2 Desember | 15 | 1 | Rp1.970.200 |
| 3 Desember | 16 | 0 | Rp1.644.300 |
| **Total** | **52** | **3** | **Rp6.683.500** |

- **Selesai dan terverifikasi.** Satu transaksi database di tujuan menambahkan 55 pesanan, 238 baris item, 53 catatan pembayaran, dan 3 shift tertutup. Nominal lunas di tabel dihitung dari `grand_total` pesanan berstatus `paid`.
- UUID, waktu, status, nominal, dan hubungan pesanan ke shift dipertahankan. Ketiga shift tertutup hanya terkait pesanan dalam cakupan ini. Tidak ada catatan mutasi kas atau baris reversal yang terkait untuk ikut disalin. Tiga pesanan void tetap tercatat melalui status pesanan.
- Sumber dibaca dalam transaksi read-only. Prapemeriksaan di tujuan mencocokkan outlet, data sumber, dan referensi katalog, perangkat, serta pengguna. Sebelum commit, data tujuan dibandingkan per kolom dengan sumber. Sesudah commit, jumlah dan nominal per tanggal serta ketiga status shift diperiksa ulang melalui koneksi baca saja.
- Cakupan tulis hanya empat tabel di `halmitpos_fresh` untuk outlet Halmit Signature. Tidak ada penyalinan transaksi Halmit Nagrak ataupun perubahan stok, antrean cetak, konfigurasi printer, atau deployment. Cutover tidak dilakukan pada sesi ini. Koneksi dan isi database produksi setelah pengecekan terakhir perlu diverifikasi ulang jika dijadikan dasar pekerjaan berikutnya.

## Materi cetak lokal

Folder [HalmitPOS-Siap-Print](../output/desain/HalmitPOS-Banner-Workshop/HalmitPOS-Siap-Print) berisi banner 60 × 160 cm dan brosur A4 tiga lipat versi selaras, sisi luar dan dalam. Ketiganya PNG 300 dpi. Kedua sisi brosur memiliki bleed 3 mm.
