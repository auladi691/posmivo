# Status implementasi

Tanggal pemeriksaan: 25 Oktober 2026 (Asia/Jakarta).

## Siap digunakan

| Area                  | Status                                                                                                                                                                                                                                      |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Auth dan akses        | Email/kata sandi serta PIN enam digit, RBAC, outlet/tenant isolation, sesi dan audit tersedia.                                                                                                                                              |
| Kasir tablet          | Menu, keranjang scroll mandiri, meja/tamu/pelanggan, catatan item/order, diskon nominal/persen/preset/otomatis per kategori, split bill (per item, bagi rata, per nominal), pembayaran Tunai/QRIS/EDC/campuran, tagihan dan struk tersedia. |
| Pesanan               | Nama pelanggan eksplisit, detail meja/tipe pesanan, rincian pembayaran split bill, serta alur Antrean–Disiapkan–Siap diambil–Diserahkan dengan pembatasan peran tersedia.                                                                   |
| Menu dan persediaan   | CRUD produk/kategori, resep/modifier, SKU otomatis, ledger stok, stok sebelum/sesudah, penerimaan/pemakaian/penyesuaian tersedia.                                                                                                           |
| Shift dan kas         | Satu shift aktif bersama per outlet, kas masuk/keluar, rekonsiliasi, histori detail, produk, tender dan sumber dana tersedia.                                                                                                               |
| Ringkasan dan laporan | KPI/grafik, custom date, pembanding periode, laporan bertab, serta CSV/XLSX tersedia.                                                                                                                                                       |
| Aset                  | Logo, produk dan QRIS memakai unggah berkas dengan validasi, resize proporsional dan kompresi WebP.                                                                                                                                         |
| Printer               | Antrean dan pemetaan dua tujuan sudah tersedia pada source; validasi fisik menunggu APK native serta perangkat printer.                                                                                                                     |

## Belum diklaim selesai

1. QRIS dinamis sesuai nominal melalui provider resmi.
2. Uji akhir APK native dan dua printer fisik.
3. Full offline-first multi-device dan kebijakan conflict resolution.

Detail audit terbaru: [audit operasional 10 poin](ten-point-operations-audit-2026-10-25.md).
