# 04: Kelola Custom lintas Outlet

**What to build:** Pemilik Paket Custom melihat dasbor gabungan dan rincian cabang. Manajer melihat cabang yang ditugaskan.

**Blocked by:** 03

**Status:** Kriteria fungsi lulus lokal

- [x] Custom tersedia mulai dua Outlet sesuai kontrak.
- [x] Dasbor menampilkan penjualan dan laba gabungan serta rincian cabang dari Organisasi yang sama.
- [x] Manajer tidak dapat membaca laporan cabang yang tidak ditugaskan, termasuk lewat API.

- **PASS:** API/PostgreSQL memverifikasi pembayaran sesuai kontrak, batas dua Outlet, agregasi transaksi dua Outlet, serta penolakan akses Manajer ke Outlet lain dalam Organisasi yang sama maupun berbeda.
- **PASS, cakupan BrowserOS Neo:** pencatatan Custom Rp625.000, ringkasan Owner, fokus keyboard pada nominal, reflow pada enam viewport (320–1440 px), Terang/Gelap/Sistem, dan persistensi tema setelah reload.
- **PASS — QA lanjutan dengan data sintetis:** formulir pembayaran Admin Platform setelah login dan Ringkasan lintas outlet Custom tidak meluap horizontal pada 47 viewport/batas breakpoint. Form menolak satu outlet. Pembayaran Custom Rp550.000 untuk dua outlet tersimpan di PostgreSQL lokal. Bukti: `artifacts/ui-verification/halmitpos-saas/admin-custom-390-gelap.jpg`.
