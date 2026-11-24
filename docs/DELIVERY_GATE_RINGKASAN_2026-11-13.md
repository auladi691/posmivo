# Delivery Gate — Tahap 4 Halaman Ringkasan (POS)

**Tanggal:** 13 November 2026
**Status:** PASS
**Rencana induk:** [Rencana & Progres Modernisasi UI](UI_MODERNIZATION_PLAN_2026-11.md)
**Referensi visual:** `docs/references/posmivo-primary-ui/06Ringkasan.webp`

---

## 1. Lingkup yang Dikerjakan

Hanya lapisan presentasi halaman Ringkasan (`Ringkasan kedai`). Data, perhitungan periode, filter metrik, panel Kondisi Kedai, panel Aktivitas, dialog detail pesanan, dan tabel rincian tetap memakai logika yang sama. Tidak ada perubahan API, state, atau struktur data.

| Area | Berkas | Perubahan |
| --- | --- | --- |
| Grafik tren | `apps/web/app/dashboard-chart.tsx` | SVG tulisan tangan diganti pembungkus Recharts; `input[type="range"]` + `output` dipertahankan persis untuk tes dan aksesibilitas |
| Kanvas grafik | `apps/web/app/dashboard-area-chart.tsx` (baru) | `AreaChart` + `ResponsiveContainer` + `CartesianGrid` + `ReferenceLine`; garis & area memakai `--primary`, grid `--color-border-subtle` |
| Pemuatan grafik | `apps/web/app/dashboard-chart.tsx` | `next/dynamic` dengan `ssr: false` dan skeleton `aria-hidden`; Recharts tidak masuk bundel awal halaman lain |
| Kartu KPI | `apps/web/app/summary-card.module.css` | Permukaan `--radius-card` 16px tanpa bayangan; ikon dalam well bulat `--primary-soft`; angka `--weight-medium` + `tabular-nums` |
| Kartu KPI (markup) | `apps/web/app/summary-card.tsx` | Kelas warna metrik yang sudah tidak dipakai dihapus dari `className` |
| Palet metrik | `apps/web/app/dashboard.module.css` | Empat warna metrik (`#007ab8`, `#6551b5`, `#a35313`, `#126652`) diganti satu aksen `--primary-deep` |
| Panel | `apps/web/app/dashboard.module.css` | `.chartPanel` / `.productsPanel` / `.activityPanel` / `.operationsPanel` memakai `--radius-panel` 24px, border subtil, tanpa bayangan |
| Judul panel | `apps/web/app/dashboard.module.css` | Titik hijau `::before` 8px pada keempat judul panel sebagai motif identitas |
| Segmen periode & metrik | `apps/web/app/dashboard.module.css` | Well `--color-background-well`, pil aktif putih tanpa bayangan, bobot 400/500, tinggi 44px |
| Baris aktivitas | `apps/web/app/dashboard.module.css` | `--radius-card` 16px, latar well, tanpa bayangan, transisi `--motion-fast` |
| Ikon panel | `apps/web/app/dashboard-operations.tsx`, `dashboard-activity.tsx` | SVG inline diganti Lucide `Clock`, `Boxes`, `ClipboardList`, `UtensilsCrossed`, `ShoppingBag` (`strokeWidth 1.75`) |
| Tabel rincian | `apps/web/app/dashboard.module.css` | Kolom angka memakai `tabular-nums`; `summary` tetap 44px |
| Sisa CSS mati | `apps/web/app/dashboard.module.css` | Aturan SVG grafik lama, `.chartStats`, `.chartSummary` yang tak terpakai dihapus |
| Wordmark | `apps/web/app/styles.css` | `font-weight: 700` → `var(--weight-medium)` agar seluruh halaman hanya memakai 400/500 |

## 2. Token yang Dipakai

Semua nilai berasal dari `apps/web/app/design-tokens.css`:

- Aksen tunggal `--primary` / `--primary-deep` (#294B38), `--primary-soft` (#EDF3EF), `--primary-border` (#B3C2B7).
- Permukaan: `--color-background-surface`, `--color-background-well`, `--color-background-hover`, `--color-border-subtle`.
- Status: `--color-warning-foreground` / `--color-warning-background`, `--color-success-*`, `--color-critical-*`.
- Bentuk: `--radius-card` 16px, `--radius-panel` 24px, `--radius-thumb` 12px, `--radius-full`.
- Tipografi: `--text-badge` 12px, `--text-caption` 13px, `--text-small` 14px, `--text-body` 16px, `--text-title` 20px, `--weight-regular`, `--weight-medium`.
- Ukuran sentuh: `--touch-target` 44px, `--control-height` 48px, `--icon-size`, `--icon-stroke`, `--motion-fast`.

Tidak ada lagi warna hardcoded maupun `font-size: <angka>px` di `dashboard.module.css` dan `summary-card.module.css`.

## 3. Bukti Verifikasi

| Pemeriksaan | Hasil |
| --- | --- |
| `pnpm --filter @pos/web typecheck` | Lulus, tanpa keluaran error |
| `pnpm --filter @pos/web test` | 33 berkas / 163 tes lulus (tanpa berkas tes diubah) |
| Konsol browser | 0 error; hanya peringatan `[Fast Refresh]` dari edit berkas dev |
| Bobot font di `main` | Hanya `400` dan `500` |
| Bayangan di halaman Ringkasan | Tidak ada (`box-shadow: none`) di semua kartu & panel |
| Target sentuh | 0 elemen di bawah 44px |
| Overflow horizontal @390/600/768/1024/1384 | Tidak ada |
| Grid KPI @1384px | 4 kolom, kartu 317px |
| Grid KPI @1024px | 4 kolom, kartu 235px |
| Grid KPI @768px | 2 kolom, kartu 358px |
| Grid KPI @600px | 2 kolom, kartu 278px |
| Grid KPI @390px | 2 kolom, kartu 175px |

Nilai terukur langsung di DOM:

| Elemen | Nilai terukur |
| --- | --- |
| `.kpiCard` | radius 16px, `box-shadow: none` |
| Ikon KPI | 40px, latar `rgb(238,243,237)`, garis `rgb(41,75,56)` |
| Angka KPI | 32px, bobot 500, `tabular-nums` |
| `.chartPanel` / `.operationsPanel` / `.activityPanel` | radius 24px, `box-shadow: none` |
| Judul panel `::before` | 8px, `rgb(41,75,56)` |
| Kurva Recharts | `stroke: rgb(41,75,56)` (atribut `var(--primary)`) |
| Grid grafik | `rgb(233,236,232)` |
| Label sumbu | `fill: rgb(97,104,98)` |
| Tinggi kanvas grafik | 280px pada semua lebar |
| `.segmented` | latar well `rgb(242,244,241)`, radius 999px |
| Pil segmen aktif | latar putih, bobot 500, tanpa bayangan |
| `.activityRow` | radius 16px, latar `rgb(242,244,241)`, `min-height: 76px` |
| Ikon aktivitas | `stroke-width: 1.75` |
| Badge status aktivitas | radius 999px, 12px, bobot 500 |

## 4. Alur yang Diuji di Browser

| Alur | Hasil |
| --- | --- |
| Muat halaman Ringkasan | Grafik Recharts muncul, skeleton hilang setelah modul dimuat |
| Klik/titik pada grafik | `output` terisi tanggal + nilai (mis. `10 Nov — Rp 27.000`) |
| Fokus slider `input[type="range"]` | `output` terisi, `aria-valuetext` benar |
| Ubah slider ke indeks 0 | `output` berubah ke hari pertama (`7 Nov — Rp 0`) |
| Ganti metrik ke `Tagihan` | Judul jadi "Tren tagihan lunas", `aria-pressed` berpindah |
| Ganti metrik ke `Penjualan` | Judul dan `aria-pressed` kembali benar |
| Buka rincian grafik per hari | `<details>` terbuka, tabel 4 kolom, header kapsul, `summary` 44px |
| Klik baris Aktivitas | Dialog "Detail pesanan" terbuka (radius 24px), 0 target <44px |
| Tutup dialog | Dialog tertutup, tidak ada transaksi berubah |
| Data kosong (tanpa penjualan) | Kartu KPI tetap tampil; pesan "Belum ada penjualan pada periode ini" muncul, bukan grafik fiktif |

## 5. Penyimpangan yang Disengaja

1. **Grafik tetap memakai `next/dynamic` alih-alih impor langsung.** Rencana menetapkan Recharts dimuat dinamis hanya untuk Ringkasan (dan nanti Laporan), jadi modul grafik dipisah ke `dashboard-area-chart.tsx` dan dimuat lewat `dynamic(..., { ssr: false })`. Ini menjaga bundel halaman Kasir/Pesanan tetap ringan.
2. **Klik grafik dibaca lewat `activeTooltipIndex`.** Recharts 3 tidak mengekspos `activePayload` pada tipe handler klik, jadi indeks titik aktif dibaca dari state yang tersedia. Perilaku pemilihan hari sama seperti versi SVG sebelumnya.
3. **`output` diposisikan di kanan atas grafik, bukan mengikuti titik.** Posisi absolut mengikuti kurva berisiko terpotong di layar sempit; nilai tetap terbaca dan `aria-live` tetap bekerja.
4. **Empat warna metrik dihapus, bukan diredupkan.** Mockup memakai beberapa warna, tetapi aturan proyek menetapkan satu aksen. Semua ikon KPI kini memakai `--primary-soft` / `--primary-deep`.
5. **`.chartStats` dan `.chartSummary` dihapus.** Keduanya sudah tidak dirender sejak grafik lama diganti; menyisakan CSS mati akan menjadi sumber kebenaran kedua.
6. **Wordmark 700 → 500.** Ini di luar `dashboard.module.css`, tetapi muncul sebagai satu-satunya bobot 700 yang terlihat di halaman Ringkasan. Perubahan hanya ketebalan huruf.

## 6. Kontrak yang Tetap Utuh

- `input[type="range"]` dan `output` pada grafik Ringkasan tetap ada, tetap bisa difokus, dan tetap mengisi nilai — `dashboard-interaction.test.tsx` lulus tanpa diubah.
- `section[aria-label="Penjualan lunas"]` dan `[aria-label^="Urutan"]` tidak berubah.
- `role="group"` + `aria-label="Metrik grafik"` / `"Periode"` dan `aria-pressed` tetap.
- `dialog[open]` untuk Detail pesanan tetap dikendalikan DOM native.
- `aria-label` tanggal, `time[dateTime]`, dan teks kosong (`Belum ada penjualan…`) tidak berubah.
- `.badge`, `.accountControl`, `[data-print-target]`, `.printerBridgeHeading` tidak disentuh.

## 7. Kesimpulan

Seluruh butir checklist Tahap 4 terpenuhi, tidak ada perubahan perilaku, tidak ada berkas tes yang diedit, dan tidak ada warna/radius/bobot di luar token. **Delivery Gate Tahap 4: PASS.**
