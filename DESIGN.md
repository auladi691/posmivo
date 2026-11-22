# DESIGN.md

> Arah aktif web menggunakan struktur Posmivo dengan palet terang yang mengacu ke tiket.design. Pemilihan tema dan aksen outlet dinonaktifkan sementara.

## Titik referensi

Kasir memakai dua panel pada layar lebar, kartu produk dengan foto, dan carousel Tagihan aktif di atas pencarian. Navigasi mengambang di tablet dan ponsel. Pesanan memakai daftar atau tabel dengan filter dan aksi di area konten.

## Radius dua tingkat (keputusan inti)

- **Pill 999px (`--radius-pill`)**: tombol CTA, icon button lingkaran, filter chip, tab, search field, select trigger, header kolom tabel (`.thPill`), badge status, stepper bulat ±.
- **Radius kartu/panel (`--radius-card`/`--radius-panel`, 16/20/24px)**: kartu produk, kartu kategori persegi (`16px`), panel, tabel, dialog, sheet, input multiline, thumbnail.

## Warna

Aksen biru `#007CFF`, latar `#F4F7FE`, kartu `#FFFFFF`, teks utama `#303135`, teks sekunder `#4D4F56`, divider `#D8DCE8`, dan tint biru `#E7F2FF`. Untuk keterbacaan, tombol dengan teks putih memakai `#005FCC` dan label pada tint biru memakai `#0054B3`. Lihat [token warna](design-system/COLORS.md) dan [referensi tiket.design](https://tiket.design/system/foundation/color-solid).

Gradasi biru dipakai di kartu insight. Teks pada foto login memakai lapisan gelap agar terbaca. Tombol, chip, dan tab memakai warna solid. Tag kategori mempertahankan lima warna pastel agar mudah dipindai.

## Tipografi & ikon

Plus Jakarta Sans (judul & angka keuangan), Inter (teks operasional); skala semantik `--v8-type-*`. Ikon satu stroke 1.75; chip ikon KPI berbentuk lingkaran.

## Shell dan login

- Desktop mulai 1200 px memakai sidebar bergrup dengan sela 4 px antar-item dan 12 px setelah pemisah grup.
- Tablet dan ponsel memakai dock kapsul mengambang dengan material putih semi-transparan, ikon outline Pulso, label, dan tint biru untuk tujuan aktif.
- Login memakai foto penuh dan teks di atas foto. Form PIN dan email berada di kanan pada layar lebar dan di bawah foto kompak pada ponsel.
- Gunakan [navigasi](design-system/NAVIGATION.md), [komponen](design-system/COMPONENT_SYSTEM.md), [warna](design-system/COLORS.md), [tipografi](design-system/TYPOGRAPHY.md), dan [aksesibilitas](design-system/ACCESSIBILITY.md) sebagai acuan penambahan layar.

## Motion

Spring `linear()` (`--v8-ease-spring`) dengan fallback `cubic-bezier(0.34, 1.56, 0.64, 1)`; mikro 120-180ms, panel 300ms, sheet 340ms. Ganti tab = View Transition cross-fade 200ms via `document.startViewTransition` (fallback instan; focus tetap dikelola React). `prefers-reduced-motion` memotong semuanya (token 0ms + `::view-transition` off). Animasi hanya `transform`/`opacity`.

## Komponen (katalog V8)

`V8Button` pill tanpa shadow; `V8IconButton` lingkaran; `V8QuantityControl` stepper lingkaran ink; `StatusBadge`/`FilterChip` kapsule (terpilih = ink fill); `SegmentedTabs` track pill + thumb ink; `V8Select`/`V8SearchField` trigger pill; `KpiSummaryCard` chip ikon lingkaran + varian aksen default/hero/insight/success/info/amber; `V8DataTable` container radius dokumen + kapsule di sel status; navigasi adaptif item pill. Showcase live: `/dev/design-system`.

## Batasan yang berlaku pada desain apa pun

- Business logic, API, database, payment, cart, inventory, printer, offline behavior: tidak diubah oleh pekerjaan desain.
- Ilustrasi dan foto produk Kasir dibekukan (`.media`, `.image`, `product-image.tsx`, `ui-illustration.tsx`, blok cetak struk).
- Konten operasional (pembayaran, tabel, form, dialog, sheet) tetap solid dan mudah dibaca.
- Matriks uji: 320px, 360/390px, 768×1024 / 834×1194, 1024×768 / 1194×834, 1440×900, zoom 200%, fokus keyboard, target sentuh 44px, safe area, tanpa overflow.

## Peta dokumen

| Dokumen | Isi |
| --- | --- |
| [BRAND_GUIDELINES.md](BRAND_GUIDELINES.md) | Identitas brand dan keputusan brand terbuka |
| [design-system/COLORS.md](design-system/COLORS.md) | Arsitektur token warna + inventaris token aktif |
| [design-system/TYPOGRAPHY.md](design-system/TYPOGRAPHY.md) | Tipografi: prinsip, inventaris aktif, keputusan terbuka |
| [design-system/COMPONENT_SYSTEM.md](design-system/COMPONENT_SYSTEM.md) | Arsitektur komponen, audit, rekomendasi konsolidasi |
| [design-system/NAVIGATION.md](design-system/NAVIGATION.md) | Navigasi per perangkat |
| [design-system/MOTION.md](design-system/MOTION.md) | Motion dan reduced motion |
| [design-system/THEMES.md](design-system/THEMES.md) | Light/Dark/System |
| [design-system/ACCESSIBILITY.md](design-system/ACCESSIBILITY.md) | Aksesibilitas: HIG, kontras, keyboard, motion |

## Log keputusan

| Tanggal | Keputusan |
| --- | --- |
| 20 Nov 2026 | Tiga arah brand baru (A Ledger / B Craft / C Volt) dieksplorasi, tidak dikunci; pratinjau di `brand-exploration/`. |
| 21 Nov 2026 | Pemilik memilih **Concept C — Uber-inspired Minimalist POS**; implementasi Concept C masuk checkpoint `8364396`. |
| 21 Nov 2026 | Reskin "Notion" (49 file) diarsipkan ke `archive/notion-reskin-2026-11-21` tanpa di-commit ke main; dicatat sebagai lapisan warna yang diwarisi. |
| 21 Nov 2026 | **Arah final "Warm Document × Pill" disetujui pemilik** (5 referensi + instruksi pill/gradient); revamp struktural dijalankan di `feat/revamp-pill-2026-11` dengan warna Notion dipertahankan. |
| 21 Nov 2026 | **Dynamic Type diaktifkan** (`meta text-scale=scale` + 324 deklarasi font px→rem): teks mengikuti preferensi OS per HIG; default 16px terverifikasi identik piksel-demi-piksel, teks 125%/150% tanpa clipping. |
| 21 Nov 2026 | **Arah visual final "Bakehouse Crisp POS × Vivid Orange"** (8 referensi, Vivid Orange `#FA5F05`); menggantikan "Warm Document × Pill" dan palet netral Concept C. |
| 22 Nov 2026 | Audit UI read-only (F-01–F-11) dan perbaikan: nav aktif jadi `#C84B04` + putih (AA 4,70:1), durasi JS disamakan dengan token (press 150/panel 300/sheet 340 ms), default izin kasir tanpa `sales.void` sesuai SPEC, target sentuh keranjang 44 px, overflow 320 px dan showcase diperbaiki, dokumen disinkronkan. |
