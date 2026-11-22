# design-system/TYPOGRAPHY.md

> STATUS: Berlaku bersama DESIGN.md (arah **"Bakehouse Crisp POS × Vivid Orange"**, 22 Nov 2026). Rincian di bawah adalah inventaris aktif kode; keputusan arah ada di DESIGN.md. Riwayat DRAFT lama dipindah ke log git. Keluarga font dan skala di bawah adalah kondisi aktif kode, bukan keputusan tipografi final.

## Inventaris aktif (fakta)

- Dimuat via `next/font/google` di `apps/web/app/layout.tsx`: Plus Jakarta Sans (display/judul/angka), Inter (UI), Instrument Serif (editorial).
- Token peran semantik di `v8-tokens.css`: display, page-title, section-title, card-title, table-head, body, supporting, label, input, caption, nav, amount, status (masing-masing dengan size/leading/tracking).
- Mirror Tailwind: `--font-heading`, `--font-sans`, `--font-editorial` di `@theme inline` (`globals.css`).
- Sumber inkonsistensi utama: `styles.css` (12.238 baris, layer legacy) dan module CSS per komponen menata banyak teks dengan nilai langsung, di luar token peran.

## Prinsip ke depan (mengacu Apple HIG)

- Teks mengikuti peran semantik, bukan nilai langsung; ukuran responsif via clamp.
- Hierarki maksimal 3 tingkat per layar; teks operasional tetap mudah dibaca.

## Keputusan terbuka (DRAFT)

| Slot | Status |
| --- | --- |
| Keluarga font final dan lisensi | DRAFT |
| Skala peran final (jumlah tingkat, clamp) | DRAFT |
| Kebutuhan font editorial pada UI operasional | DRAFT |

## Tipografi aktif (Plus Jakarta Sans × Inter) — **DIIMPLEMENTASIKAN**

**Plus Jakarta Sans** (keputusan pemilik) dimuat via `next/font/google` di `layout.tsx` (`--font-jakarta`, w400–800, display swap); Manrope dilepas. Redirect display: `globals.css --font-heading`, `design-tokens.css --font-display`, `v8-tokens.css --v8-font-display`. Inter tetap `--font-sans` (UI + angka tabular); Instrument Serif dipertahankan untuk aksen editorial dashboard.

Spesifikasi pemilik: **Uber Move atau grotesk modern setara**. Uber Move adalah font lisensi Uber — **belum tersedia untuk posmivo**; spesifikasi sendiri menyebutnya "referensi tipografi". Karakter yang dicari: sans modern geometris-natural, keterbacaan tinggi, angka jelas, tidak condensed, cocok untuk data transaksi/dashboard/navigasi.

**Keputusan terbuka (memblok implementasi):** pilih satu pengganti. Kandidat yang dinilai:

| Kandidat | Catatan |
| --- | --- |
| **Plus Jakarta Sans** | Paling dekat karakternya dengan Uber Move (geometris, ramah); perlu ditambah; dukungan `tnum` perlu diverifikasi untuk kolom uang |
| **Inter** (direkomendasikan pragmatis) | Sudah termuat di aplikasi; tabular-nums penuh; netral — paling rendah risiko untuk data |
| Geist | Grotesk modern; perlu ditambah |
| Manrope | Sudah termuat (dipakai display saat ini); karakter lebih bulat |

Hierarki per spesifikasi (semua kandidat mengikuti ini): Heading/page title besar Bold–Semibold kontras tinggi · Section heading Semibold (Menu, KPI Dashboard, Tren Penjualan) · Body Regular/Medium · Supporting kecil warna sekunder · **Financial values** Bold/Semibold dengan angka **tabular** — nilai lebih dominan dari labelnya (contoh pola: "Rp 4.286.500" > "Total Penjualan"). Light dan dark memakai hierarki identik; perbedaan hanya warna/kontras.

## Kandidat pairing per arah lama (diarsipkan — DRAFT — 20 Nov 2026)

Semua kandidat memuat font via Google Fonts (subset + `font-display: swap`); angka uang selalu `font-variant-numeric: tabular-nums`.

| Konsep | Display/Brand | UI/Body | Angka | Catatan |
| --- | --- | --- | --- | --- |
| A · Ledger | Inter 600–800 (tracking -1%) | Inter 400–500 (body 15/22) | **IBM Plex Mono** 500–600 khusus uang/waktu/ID | Mono tidak pernah untuk kalimat; KPI 34–48px |
| B · Craft | Fraunces 600 (opsz) — judul, brand, KPI besar | Public Sans 400–700 (tabel, form, badge) | Public Sans w600 tabular | Fraunces dilarang di bawah 14px dan di tabel padat |
| C · Volt | Space Grotesk 600–700 (tracking -2%) — display, KPI, brand | Manrope 500–800 (body 15/22 w500) | Space Grotesk / Manrope tabular di konteks data | KPI 34–44px; dua font non-sistem → subset wajib |

Skala dasar (ketiga kandidat, bisa di-tuning saat konsep dipilih): display 30/34 · H1 24/30 · H2 18–20/26–28 · body 15/22 · tabel 13,5/20 · caption 12,5/18 · label 12/16 — responsif via clamp, hierarki maksimal 3 tingkat per layar (prinsip HIG yang sudah disetujui).
