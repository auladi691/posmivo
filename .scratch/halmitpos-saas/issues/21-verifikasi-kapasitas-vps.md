# 21: Verifikasi kapasitas VPS

**Yang dibangun:** Pengelola HalmitPOS mendapat hasil uji terukur untuk satu instalasi Web, API, dan PostgreSQL pada VPS 2 vCPU/RAM 2 GB.

**Diblokir oleh:** [20: Navigasi dashboard](20-navigasi-dashboard-admin.md), [09: Kuota Outlet](09-kuota-outlet.md), [14: Penangguhan](14-penangguhan-organisasi.md), [15: Koreksi pembayaran](15-koreksi-pembayaran.md), [16: Detail transaksi](16-detail-transaksi-dari-tiket.md).

**Status:** ready-for-agent

**Spesifikasi:** [Dashboard Admin dan VPS](../spec-dashboard-dan-vps.md).

- [ ] Build di mesin lain. Jalankan hasil build, PostgreSQL, dan data sintetis pada lingkungan terpisah. Jangan akses POS lama atau data klien produksi.
- [ ] Muat 45.000 transaksi historis selama 90 hari pada lima Outlet. Uji beban 30 menit setelah pemanasan: 10 sesi POS, satu penjualan per sesi per menit; satu Super Admin dengan pencarian/filter per 10 detik; lonjakan replay 100 transaksi dari lima tablet.
- [ ] Ukur dari mesin terpisah di jaringan yang sama. Target p95 pembayaran POS ≤1 detik, pencarian/filter Admin ≤800 ms, dan RAM tersedia ≥256 MB. Verifikasi tidak ada restart, kehabisan memori, HTTP 5xx, replay/pembayaran ganda, atau replay sah yang tertinggal. Laporkan CPU dan RAM.
- [ ] Jika gagal, ringankan kueri atau penyegaran dashboard lebih dulu dan ulangi dengan beban sama. Jika masih gagal, laporkan bottleneck dan kapasitas terendah yang terbukti lulus.
