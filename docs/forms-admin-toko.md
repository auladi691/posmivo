# Form admin toko — inventaris dan verifikasi

Path relatif ke `apps/web/app/`. Status di bawah membedakan migrasi kode dari verifikasi visual. `page.tsx`, kasir, shift, pesanan, autentikasi dan implementasi kontrol bersama dikelola terpisah.

| Layar | Berkas | Status dan pengecualian |
|---|---|---|
| Produk, kategori, resep | `stock.tsx`, `temperature-editor.tsx` | Nama kategori dan takaran resep memakai `TextInput`; `type="number"`, batas, langkah desimal, dan nilai string saat mengetik dipertahankan. Sakelar Hot/Ice memakai `Checkbox`. Checkbox khusus bungkus masih native dengan nama per baris. Foto produk memakai `FileUpload`; kompresi, nilai `imageUrl`, hapus foto, dan pemulihan pratinjau rusak tetap. |
| Stok, bahan, penyesuaian | `inventory.tsx` | Form memakai komponen bersama; checkbox pemilihan massal dan per bahan masih native. Nilai tersembunyi untuk pengiriman bukan kontrol visual. |
| Impor/ekspor | `data-transfer.tsx` | Pemilih XLSX tersembunyi terhubung ke aksi impor; belum dimigrasikan. |
| Tim dan hak akses | `settings.tsx` (`Team`) | Form tambah/edit bergantung pada field dan select bersama. Checkbox izin memakai `Checkbox` dengan input hidden hanya untuk izin terpilih. Tes sebelum dan setelah migrasi memeriksa FormData serta payload PUT saat memberi dan mencabut izin. |
| Pengaturan promo | `settings.tsx` | Nama, nilai dan batas diskon memakai `TextInput` dengan validasi asli. Select jenis memakai `SelectControl`. |
| Profil toko dan pembayaran | `settings.tsx`, `payment-account-editor.tsx` | Field bersama; logo dan QRIS utama memakai `FileUpload`, dengan pratinjau dan aksi pemulihan lama. QRIS rekening tambahan masih native karena `FileUpload` belum mendukung `required={!account.imageUrl}`. |
| Printer dan templat struk | `settings.tsx`, `printer-issues.tsx`, `direct-print.tsx` | Judul, header, footer dan nomor kontak memakai `TextInput`; opsi cetak memakai `Checkbox`. Input hidden mempertahankan payload asli. Tidak mengubah bridge, tujuan cetak, atau tampilan kertas. |
| Laporan, audit, filter tanggal | `settings.tsx`, `report-trend-chart.tsx`, `dashboard-chart.tsx`, `date-range-picker.tsx` | Filter menggunakan picker/select bersama, termasuk dalam sheet. Range native adalah navigasi titik grafik; tanggal native menopang validasi picker. Tidak ada padanan slider pada ekspor DS yang diperiksa. |
| Bantuan | `support.tsx` | Form tiket memakai `FormField`, `TextInput`, `Textarea`, `FileUpload`. Penanggung jawab dan kode insiden di detail admin memakai `FormField` dan `TextInput`; petunjuk kode ditautkan lewat `aria-describedby`. Filter/status/prioritas memakai select bersama. |
| Langganan | `upgrade-panel.tsx` | Pemilih bukti bayar memakai `FileUpload`; kompresi, pratinjau penuh, hapus, dan POST bukti tetap. Gagal kirim dan percobaan ulang diuji tanpa transaksi nyata. |

**PASS — 18 tes, 4 berkas:** `pnpm --filter @pos/web exec vitest run app/upgrade-panel.test.tsx app/settings.test.tsx app/inventory.test.tsx app/product-temperature.test.tsx`. Mock POST bukti bayar menolak percobaan pertama. Tes memeriksa pesan kegagalan, catatan tetap terisi, tombol aktif kembali dan pengiriman berhasil tanpa memilih ulang gambar.

**PASS — pengujian lanjutan:** 26 tes dalam 6 berkas (`settings`, `inventory`, `upgrade-panel`, `product-temperature`, `image-upload`, `payment-options`), `vitest run --maxWorkers=1`. Pada percobaan paralel, satu tes `product-temperature` melewati batas 20 detik.

**NOT TESTED oleh sesi ini:** BrowserOS Neo, matriks tema/perangkat, fokus, reflow, cetak fisik, dan submit nyata. QA visual ditangani sesi khusus. Gerbang lint, typecheck, audit DS, build dan seluruh suite belum dinyatakan lulus di sini.
