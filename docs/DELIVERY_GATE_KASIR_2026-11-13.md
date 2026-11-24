# Delivery Gate — Tahap 2 Halaman Kasir (POS)

**Tanggal:** 13 November 2026
**Status:** PASS
**Rencana induk:** [Rencana & Progres Modernisasi UI](UI_MODERNIZATION_PLAN_2026-11.md)
**Referensi visual:** `docs/references/posmivo-primary-ui/01Kasir.webp`, `docs/references/posmivo-primary-ui/02Kasir.webp`

---

## 1. Lingkup yang Dikerjakan

Hanya lapisan presentasi halaman Kasir. Markup, state, dan alur transaksi tidak berubah: penambahan item, opsi suhu, catatan item, diskon, pemilih meja, simpan tagihan, dan pembayaran tetap memakai handler yang sama.

| Area | Berkas | Perubahan |
| --- | --- | --- |
| Pencarian | `apps/web/app/sales.tsx` | Ikon `Search` Lucide di depan input, SVG inline lama dihapus |
| Panah kategori | `apps/web/app/sales.tsx` | Glyph `‹` `›` diganti `ChevronLeft` / `ChevronRight` |
| Tag kategori produk | `apps/web/app/sales.tsx` | `tagFor()` memetakan indeks kategori ke `tag-1`..`tag-5`, menggantikan `<small>` polos |
| Kartu produk | `apps/web/app/sales.tsx` | Harga memakai `.productPrice`, tombol tambah visual `.productAdd` (ikon `Plus`) |
| Header keranjang | `apps/web/app/sales.tsx` | Ikon `ReceiptText` Lucide, jumlah item jadi pill `.cartCount` |
| Item keranjang | `apps/web/app/sales.tsx` | `motion.div` dalam `AnimatePresence`, stepper memakai ikon `Minus` / `Plus` |
| Motion | `apps/web/app/sales.tsx` | `MotionConfig reducedMotion="user"` membungkus halaman Kasir |
| Gaya kasir | `apps/web/app/styles.css` | Blok "Tahap 2" di akhir berkas: pencarian, chip kategori, kartu produk, panel keranjang, breakpoint |
| Grid katalog | `apps/web/app/open-bills.module.css` | Grid kaku 4 kolom diganti `repeat(auto-fill, minmax(min(100%, 170px), 1fr))` |
| Pemilih jenis pesanan | `apps/web/app/order-type-picker.module.css` | Sudut kontrol jadi pill (`--radius-full`) |

## 2. Token yang Dipakai

Semua nilai berasal dari `apps/web/app/design-tokens.css`, tanpa warna atau radius baru di luar token:

- Warna aksen tunggal `--primary` / `--primary-deep` (#294B38) dan `--primary-soft`.
- Permukaan: `--color-background-surface`, `--color-background-well`, `--color-border-subtle`, `--color-border-dashed`.
- Tag kategori: pasangan `--tag-1-bg`/`--tag-1-ink` sampai `--tag-5-bg`/`--tag-5-ink`.
- Bentuk: `--radius-card` 16px, `--radius-panel` 24px, `--radius-thumb` 12px, `--radius-full`.
- Tipografi: `--text-badge` 12px, `--text-small` 14px, `--text-body` 16px, `--weight-regular` 400, `--weight-medium` 500.
- Gerak: `--motion-fast` 120ms.

Tidak ada `box-shadow` pada tombol, tidak ada gradien, dan tidak ada warna di luar token pada elemen baru.

## 3. Bukti Verifikasi

| Pemeriksaan | Hasil |
| --- | --- |
| `pnpm --filter @pos/web typecheck` | Lulus, tanpa keluaran error |
| `pnpm --filter @pos/web test` | 33 berkas / 163 tes lulus |
| Konsol browser (tab bersih) | Tidak ada error maupun peringatan |
| Kolom grid @1384px | 4 kolom, kartu 199px |
| Kolom grid @1024px | 3 kolom, kartu 195px |
| Kolom grid @768px | 2 kolom, kartu 190px, keranjang 340px |
| Kolom grid @600px | 3 kolom, kartu 183px, keranjang penuh 572px |
| Kolom grid @390px | 2 kolom, kartu 173px |
| Overflow horizontal @390/600/768/1024/1384 | Tidak ada (`scrollWidth` = lebar viewport) |
| Target sentuh elemen katalog & keranjang | 0 elemen di bawah 44px |
| `.mobileCartBar` @390px | `position: fixed`, `bottom: 0` |
| `@media (prefers-reduced-motion: reduce)` | 4 blok aktif, transisi dinetralkan |
| `MotionConfig reducedMotion="user"` | Terpasang di akar halaman Kasir |

Nilai radius/permukaan terukur langsung di DOM: panel keranjang 24px, kartu produk 16px, well foto 12px dengan `aspect-ratio: 4 / 3`, bar pencarian `999px` tinggi 52px, chip kategori `999px` tinggi 44px, CTA Bayar `999px` tinggi 52px dengan `border-top: dashed` pada baris subtotal.

## 4. Penyimpangan yang Disengaja

1. **Pemilih jenis pesanan tetap berupa dropdown pill, bukan deret segmen.** Mockup menampilkan segmen sejajar, tetapi kontrol saat ini memakai `SelectControl` dengan nilai awal kosong (`Pilih jenis pesanan`). Nilai kosong itu yang membentuk cabang alur bayar (`prepare()` vs `saveOpenOrder()` vs `Periksa pesanan online`). Mengubahnya menjadi segmen berarti mengubah perilaku, bukan tampilan. Yang diselaraskan hanya bentuknya: sudut pill, tinggi 48px, dan ikon per jenis pesanan.
2. **Tag kategori memakai indeks kategori, bukan warna tetap per kategori.** Skema tidak menyimpan warna kategori, jadi warna dipetakan deterministik dari urutan kategori agar tiap kategori selalu mendapat warna yang sama tanpa menambah kolom basis data.
3. **`motion` hanya menyasar item keranjang.** Sesuai keputusan Tahap 1, integrasi Motion dipindah ke tahap ini dengan item keranjang sebagai target pertama; dialog notifikasi tetap dikendalikan DOM asli.

## 5. Kontrak yang Tetap Utuh

- `aria-label` pencarian (`Cari produk kasir`), kategori (`Kategori sebelumnya`, `Kategori berikutnya`, grup `Kategori menu`), dan semua tombol tambah/kurang item tidak berubah.
- `role="combobox"`, `role="listbox"`, dan `select` pada `OrderTypePicker` tetap ada; tes `order-type-picker.test.tsx` lulus tanpa diubah.
- Struktur `.cartLine`, `.cartLines`, `.cartThumbnail`, dan `#cashier-cart` dipertahankan; `[data-print-target]` dan `dialog[open]` tidak disentuh.

## 6. Kesimpulan

Seluruh butir checklist Tahap 2 terpenuhi, tidak ada perubahan perilaku, dan tidak ada berkas tes yang diedit. **Delivery Gate Tahap 2: PASS.**
