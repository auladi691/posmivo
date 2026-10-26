# Status implementasi

Tanggal pemeriksaan: 26 Oktober 2026 (Asia/Jakarta).

## Siap digunakan

| Area                  | Status                                                                                                                                                                                                                                                                                                                           |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Auth dan akses        | Email/kata sandi serta PIN enam digit, RBAC, outlet/tenant isolation, sesi dan audit tersedia. Role Pelayan aktif untuk membuat pesanan serta menyerahkan pesanan siap diambil.                                                                                                                                                  |
| Kasir tablet          | Menu, keranjang scroll mandiri, meja/tamu/pelanggan, catatan item/order, diskon nominal/persen/preset/otomatis per kategori, split bill (per item, bagi rata, per nominal), pembayaran Tunai/QRIS/EDC/campuran, tagihan dan struk tersedia. Pesanan belum dibayar dapat diantrikan lokal saat offline; pembayaran tetap ditahan. |
| Pesanan               | Nama pelanggan eksplisit, detail meja/tipe pesanan, rincian pembayaran split bill, serta alur Antrean–Disiapkan–Siap diambil–Diserahkan dengan pembatasan peran tersedia.                                                                                                                                                        |
| Menu dan persediaan   | CRUD produk/kategori, resep/modifier, SKU otomatis, ledger stok, stok sebelum/sesudah, penerimaan/pemakaian/penyesuaian tersedia.                                                                                                                                                                                                |
| Shift dan kas         | Satu shift aktif bersama per outlet, kas masuk/keluar, rekonsiliasi, histori detail, produk, tender dan sumber dana tersedia.                                                                                                                                                                                                    |
| Ringkasan dan laporan | KPI/grafik, custom date, pembanding periode, laporan bertab, serta CSV/XLSX tersedia.                                                                                                                                                                                                                                            |
| Aset                  | Logo, produk dan QRIS memakai unggah berkas dengan validasi, resize proporsional dan kompresi WebP.                                                                                                                                                                                                                              |
| Notifikasi            | Pusat notifikasi berbasis peran, badge, panel, suara/perangkat opsional, dan tautan ke halaman terkait aktif.                                                                                                                                                                                                                    |
| Printer               | Antrean dan pemetaan dua tujuan (pelanggan/staf) telah aktif pada database production; validasi fisik menunggu APK native serta perangkat printer.                                                                                                                                                                               |

## Belum diklaim selesai

1. QRIS dinamis sesuai nominal melalui provider resmi.
2. Uji akhir APK native dan dua printer fisik.
3. Peninjauan konflik dan rekonsiliasi penuh untuk beberapa tablet; antrean lokal aman untuk pesanan belum dibayar sudah tersedia, tetapi belum menggantikan UAT jaringan nyata.

Detail audit terbaru: [audit operasional 10 poin](ten-point-operations-audit-2026-10-25.md).

## Aktivasi database production — 26 Oktober 2026

Audit schema production menemukan tabel PIN dan sebagian kolom pembayaran sudah ada, sementara antrean cetak, notifikasi, dan role Pelayan belum tersedia. Migrasi idempoten telah diterapkan tanpa menghapus transaksi atau data konfigurasi. Verifikasi pasca-migrasi mengonfirmasi: catatan item, split bill, terminal PIN permanen, `print_agents`, `print_jobs`, `notifications`, role `waiter`, dan tiga izin Pelayan tersedia.
