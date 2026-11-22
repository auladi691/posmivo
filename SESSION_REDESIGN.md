# Serah terima redesign Posmivo

Diperbarui 22 November 2026. Perubahan terbaru merapikan jarak sidebar, melembutkan border tombol, memakai ikon navigasi berisi, mengaktifkan blur dock, dan membuat foto login memenuhi panel. Palet biru dan mode terang tetap dikunci.

## Status lokal

- Branch aktif `feat/revamp-pill-2026-11`. Cabang rilis `codex/posmivo-web-redesign` memuat source web, aset yang dirujuk, dokumentasi, dan ekspor merek Posmivo untuk build web. Baseline API dan Android digunakan untuk kompatibilitas source. Cek riwayat branch dan status VPS sebelum rilis.
- Web lokal merespons di `http://localhost:3000/` saat serah terima. Bila perlu menjalankan ulang, `pnpm dev` dari root menyalakan web di 3000 dan API di 4000. Lihat `README.md` untuk setup.
- Baca `AGENTS.md` dan `apps/web/AGENTS.md` sebelum mengubah UI. Perubahan lokal saja sampai pemilik mengizinkan staging, commit, push, PR, atau deploy.
- Pertahankan konfigurasi printer, bridge Android, alur pesanan dan pembayaran, kalkulasi, izin, auth, state transaksi, API/database, dan perilaku offline. Foto produk Kasir, crop, mask, dan fallback dibekukan. Lihat `v9-1-results/01/FUNCTIONAL_IMAGE_FREEZE.md`.

## Publikasi dan deploy

- Remote GitHub `auladi691/posmivo`. Pakai cabang rilis web sebagai sumber build. Verifikasi instalasi lockfile, build kontrak, dan build web sebelum promosi.
- VPS Posmivo berada di Freestyle `posmivo-vm`. Pastikan proses web, API yang dipakai, aset publik, dan endpoint kesehatan sebelum mengalihkan trafik. Siapkan rollback ke build web sebelumnya dan pertahankan aset lama untuk klien yang masih membuka halaman.
- Build kandidat pada 22 November lulus: typecheck dan lint web, 210 tes web, 55 tes kontrak, serta build Next.js. Paket API dan Android tidak dibangun sebagai bagian dari build kandidat web.

## Keputusan UI yang berlaku

| Area | Kondisi saat dijeda | File utama |
| --- | --- | --- |
| Kasir pada tablet | Tata letak dua panel mulai 960 px. Pada 960–1199 px, lebar panel kanan mengikuti ruang di sisi kanan navigasi bawah yang tetap mengambang di tengah viewport. CTA checkout selebar panel. Daftar item terpilih punya ruang gulir dan kontrol catatan serta jumlah dibuat lebih kompak dengan target sentuh 44 px. | `apps/web/app/cashier-pilot.css`, `apps/web/app/app-shell.css`, `apps/web/app/sales.tsx` |
| Ringkasan keranjang | Pada split tablet 960–1199 px, Subtotal dan keterangan pajak 12 px, label Total 14 px, nominal akhir 16 px. Layout keranjang kosong dan berisi berbagi CSS. Pada 1440 px, nominal akhir tetap 18 px. | `apps/web/app/cashier-pilot.css` |
| Tagihan aktif | Section carousel di atas pencarian Kasir menggantikan dock Lacak pesanan. Tampilkan maksimal lima tagihan berdasarkan total terbesar, tampilkan jumlah tagihan penuh di header, dan sembunyikan section saat kosong. Kartu menampilkan nama, nominal, meja atau jenis pesanan, dan durasi. Klik kartu membuka detail. Lihat semua membuka daftar lengkap. | `apps/web/app/sales.tsx` (`CashierActiveBills`), `apps/web/app/open-bills.tsx`, `apps/web/app/open-bills.module.css` |
| Kontrol dan navigasi | Tombol, tab, dan CTA modal mengikuti pola pill. Perubahan juga mencakup jarak footer modal, ikon kalender periode, susunan pemilih outlet desktop, serta header dan grid Semua menu pada tablet dan ponsel. | `apps/web/app/v8-components.css`, `apps/web/app/app-shell.css`, `apps/web/app/workspace-header.tsx`, `apps/web/components/v8/app-menus.tsx` |
| Pesanan | Switch Daftar/Tabel tampil sebagai dua ikon di kanan Ekspor. Kedua tombol punya nama aksesibel dan status aktif. Tampilan ponsel tetap memakai kartu. | `apps/web/app/sales.tsx`, `apps/web/app/app-pages.css` |
| Login | Foto kopi memenuhi panel kiri. Teks ada di atas foto. Form PIN atau email di kanan pada layar lebar dan di bawah foto pada ponsel. Tombol keypad bulat. Login selalu memakai tema terang, sama seperti halaman aplikasi. | `apps/web/app/pin-login.tsx`, `apps/web/app/pin-login.module.css`, `packages/contracts/src/brand.ts` |

## Aset dan palet

- `apps/web/public/images/illustrations/` berisi 16 PNG ilustrasi status. Pemetaan nama status dan alias ada di `apps/web/app/ui-illustration.tsx`. Prefix URL publiknya `/images/illustrations/`.
- `apps/web/public/images/brand/` berisi 12 PNG identitas web dan versi SVG. `apps/web/public/images/` juga menyimpan `posmivo-logo.png` (fallback gambar produk), `qris.png`, dan `login-coffee.webp`. Katalog dan buku menu memakai WebP di `products/` dan `menu-book/`.
- Palet terang mengacu ke [tiket.design](https://tiket.design/system/foundation/color-solid). Aksen `#007CFF`, tombol `#005FCC`, label biru `#0054B3`, tint `#E7F2FF`, kanvas `#F4F7FE`, permukaan `#FFFFFF`, teks `#303135` / `#4D4F56`. Lihat `design-system/COLORS.md` untuk status, border, dan kontras.
- `APPEARANCE_CUSTOMIZATION_ENABLED` di `apps/web/app/brand-theme.ts` mengunci web ke satu palet. Pemilih tema dan warna aksen disembunyikan. Penyimpanan preferensi lama dan pengaturan outlet tetap utuh, termasuk saat menyimpan pengaturan kedai lain. Token semantik ada di `apps/web/app/v8-tokens.css`.

## Verifikasi terakhir

- Pada Ringkasan, matriks BrowserOS neo 320–1440 px memperlihatkan dock yang dapat menerima fokus, target sentuh 47–50 px, blur 16 px, border tombol ekspor `#D8DCE8`, dan sidebar dengan gap 4 px pada desktop.
- Login diperiksa di 320, 390, 834, dan 1440 px. Foto memenuhi panel, teks ada di atas gambar, form berada di kanan pada ukuran tablet/desktop yang diuji, dan lebar halaman tidak meluber.

- Palet terkunci diperiksa di BrowserOS neo pada matriks 320–1440 px, termasuk login dan Pengaturan. Pemeriksaan dengan cookie lama memastikan server memulai dengan tema terang. Pada Kasir ponsel, limpahan horizontal terukur saat katalog aktif, termasuk di 390 px. Simpan temuan ini untuk audit tata letak berikutnya.
- Switch Pesanan dicek di BrowserOS neo pada lebar 768, 834, 1024, 1194, dan 1440 px. Ikon 44×44 px tetap di sebelah Ekspor dan bisa menerima fokus. Pergantian ke tabel dan kembali ke daftar dicek pada 1024 px. Tampilan kartu di 320, 360, 390, dan 720 px muat tanpa gulir horizontal.
- Ringkasan Kasir dicek di BrowserOS neo pada lebar 960, 1024, 1194, dan 1440 px. Ukuran teks sesuai dan ringkasan muat secara horizontal. Pemeriksaan ini memakai keranjang kosong yang berbagi CSS dengan keranjang berisi.
- `pnpm --filter @pos/web typecheck`, `pnpm --filter @pos/web lint`, `pnpm --filter @pos/web test --maxWorkers=4` (211 lulus), `NEXT_DIST_DIR=.next-ui-audit-build pnpm --filter @pos/web build`, dan `git diff --check` lulus pada perubahan terakhir UI.
- Saat pekerjaan dilanjutkan, gunakan tab sendiri di BrowserOS neo. Cek perangkat fisik dan matriks viewport di `AGENTS.md` sesuai perubahan berikutnya. Verifikasi terakhir di atas tidak mencakup semua popup operasional. Hindari membuat transaksi, menutup shift, mencetak fisik, atau mengubah konfigurasi untuk audit.


## Freestyle 22 November 2026

- Target yang disetujui ialah `posmivo-vm`; situs di [posmivo.style.dev](https://posmivo.style.dev/). Rilis UI dibangun dari commit `13ee174` dan API memakai source Posmivo lokal yang kompatibel dengan snapshot basis data.
- Unit `posmivo-web.service` dan `posmivo-api.service` menjalankan aplikasi dari `/home/ubuntu/releases/posmivo-live-13ee174`. PostgreSQL dan API hanya didengarkan di loopback. Freestyle menghubungkan HTTPS ke port web.
- Basis data lokal dibaca dengan `pg_dump`, disalin melalui kanal Freestyle, dan dipulihkan secara atomik ke basis data Posmivo terpisah. Hash arsip dan isi tabel organisasi, outlet, pengguna, kategori, produk, serta pesanan cocok.
- Pemeriksaan build dan aplikasi mencakup TypeScript/lint, 210 tes web, 55 tes kontrak, serta 113 tes API termasuk PostgreSQL terisolasi. Gunakan GET kesehatan dan manifest offline untuk smoke test tanpa transaksi atau cetak.
- Untuk rilis web berikutnya, bangun di direktori kandidat, uji API dan berkas statis, lalu ubah target unit web. Pertahankan direktori web sebelumnya agar rollback cukup mengembalikan target unit. Reset basis data hanya jika memang diminta dan setelah memilih snapshot yang benar.
