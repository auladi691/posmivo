# Warna Posmivo

Palet web aktif mengacu ke [tiket.design Solid Color](https://tiket.design/system/foundation/color-solid). Tema terang dan aksen biru berlaku sejak pemuatan pertama. Preferensi tema lokal dan warna identitas outlet yang tersimpan tetap tersedia sebagai data.

| Peran | Nilai |
| --- | --- |
| Aksen dekoratif dan fokus (B400) | `#007CFF` |
| Tombol utama dengan label putih | `#005FCC` |
| Label biru dan aksi sekunder | `#0054B3` |
| Latar pilihan aktif (B100), border aksen (B200) | `#E7F2FF`, `#A3CFFF` |
| Kanvas (N100), kartu (N0) | `#F4F7FE`, `#FFFFFF` |
| Teks utama (N800), teks sekunder (N700) | `#303135`, `#4D4F56` |
| Garis pemisah (N200) dan border tombol, border input | `#D8DCE8`, `#78839B` |
| Sukses | Label `#08723D` di `#E2FBED` |
| Peringatan | Label `#7A5300` di `#FEF8D0` |
| Error | Label `#A2222B` di `#FFDFDF` |

Putih pada `#005FCC` punya rasio 5,98:1. Label `#0054B3` pada `#E7F2FF` punya rasio 6,35:1. Biru B400 dipakai untuk ikon, fokus, dan elemen grafik.

Token semantik, grafik, dan tag kategori ada di `apps/web/app/v8-tokens.css`. Alias lama ada di `apps/web/app/design-tokens.css`. `APPEARANCE_CUSTOMIZATION_ENABLED` di `apps/web/app/brand-theme.ts` mengendalikan penyesuaian tema dan aksen di web.

## Palet arah lama — Concept C "Uber-inspired Minimalist" (SUPERSEDED — 21 Nov 2026)

> **Digantikan 21–22 Nov 2026 oleh "Bakehouse Crisp POS × Vivid Orange"** (`DESIGN.md` §Warna). Palet netral/ink di bawah tidak lagi menjadi arah aktif: primary action sekarang memakai oranye AA `#C84B04`, aksen brand `#FA5F05`, dan kanvas Paper White `#F6F6F6`. Nilai token aktual selalu ada di `apps/web/app/v8-tokens.css` dan `design-tokens.css`. Bagian ini dipertahankan sebagai riwayat.

Token di bawah sudah live di `apps/web/app/v8-tokens.css` (light, dark `[data-theme]`, dan duplikat `prefers-color-scheme`), `design-tokens.css`, dan `globals.css`; generator runtime `brand-theme.ts` kini sadar-monokrom. Pembersihan yang dilakukan pada putaran ini: backdrop dialog/drawer/navDrawer hijau → `--color-overlay`/netral; statusDot & border danger raw → token; biru hardcoded nav drawer (`#7eb7ff…`) → token; `rgb(0 114 255 / …)` di mobile-v4 → token; hover ink memakai mix ke `--primary-foreground` (bukan black-mix); `#a3adbd`, `#a23131`, `#956326`, `#71809a` → token teks. Palet cetak struk dan plate QR (putih) sengaja tetap hardcoded — fungsional.

Sesuai spesifikasi pemilik (21 Nov): **neutral-first** — hitam/putih/abu sebagai fondasi; semantic terbatas. Primary action = **ink** (bukan warna brand).

### Light mode

| Token | Nilai | Fungsi |
| --- | --- | --- |
| ink (primary) | `#000000` | Primary action, teks dominan, selected segmented |
| charcoal | `#1A1A1A` | Strong text / dark surface |
| text-secondary | `#555555` | Teks sekunder (9,7:1 di putih) |
| text-muted | `#8E8E93` | Placeholder/disabled teks |
| border | `#D1D1D6` | Border/divider |
| surface-alt | `#F3F4F6` | Surface pendukung, secondary button |
| bg/surface | `#FFFFFF` | Latar dan kartu |

### Dark mode (dirancang sendiri, bukan inversi)

| Token | Nilai | Fungsi |
| --- | --- | --- |
| bg | `#0A0A0A` | Latar utama (near-black tanpa nuansa biru) |
| surface | `#161616` | Kartu/dock |
| surface-2 | `#262626` | Surface pendukung |
| border | `#3A3A3A` | Border/divider |
| text-muted | `#686868` | Disabled/muted |
| text-low | `#E5E5E5` | Teks prioritas rendah |
| ink (primary) | `#F5F5F5` | Teks utama & primary action (teks hitam di atasnya) |

### Semantic — nilai mockup + koreksi AA (wajib)

Nilai mockup (`#16A34A`/`#22C55E`, `#EF4444`, `#F59E0B`, `#3B82F6`) hanya lolos kontras untuk **elemen grafis besar**, bukan teks kecil — spesifikasi meminta penetapan token yang memenuhi standar kontras. Maka dipisah dua lapis: **teks/badge** (AA) dan **grafis/dot** (3:1, boleh memakai nilai mockup).

| Semantik | Light: teks (AA di putih) | Light: badge bg | Dark: teks (AA di #161616) | Dark: badge bg | Grafis ≥3:1 |
| --- | --- | --- | --- | --- | --- |
| Success | `#15803D` (5,0:1) | `#DCFCE7` + ink `#166534` | `#4ADE80` | `#052E16` | `#22C55E` |
| Danger/Alert | `#DC2626` (4,8:1) | `#FEE2E2` + ink `#B91C1C` | `#F87171` | `#450A0A` | `#EF4444` |
| Warning/Caution | `#B45309` (5,0:1) | `#FEF3C7` + ink `#92400E` | `#FBBF24` | `#451A03` | `#F59E0B` |
| Info | `#2563EB` (5,2:1) | `#DBEAFE` + ink `#1D4ED8` | `#60A5FA` | `#172554` | `#3B82F6` |

Aturan (riwayat Concept C): merah/orange **tidak pernah** primary action; warna tidak menjadi satu-satunya pembeda status (label tetap tampil). Aturan ini **tidak berlaku** pada arah aktif Bakehouse Crisp POS: oranye adalah aksen utama, dengan pasangan teks AA `#C84B04` + putih (4,70:1) untuk label/teks di atas aksen.

## Kandidat palet per arah lama (diarsipkan — DRAFT — 20 Nov 2026)

Tiga kandidat di [brand-exploration/](brand-exploration/index.html); arsitektur tiga lapis di atas tetap berlaku untuk semua kandidat. Kontras teks pada pasangan aksi utama sudah dihitung AA.

### A · Ledger — tinta + cobalt

| Peran | Light | Dark |
| --- | --- | --- |
| bg / surface / surface-2 | `#F7F8FA` / `#FFFFFF` / `#EFF1F4` | `#0A0C0F` / `#0F1216` / `#171B21` |
| ink / ink-2 / ink-3 | `#171B21` / `#5A6472` / `#8A919D` | `#E3E6EB` / `#B4BAC4` / `#8A919D` |
| line / line-strong | `#E3E6EB` / `#D2D6DD` | `#262C35` / `#3D4550` |
| brand (aksi) | `#2A5BD7` + teks putih (5,9:1) | `#6E96F2` + teks `#0F1420` |
| positive / warning / negative / info | `#0E7C4A` / `#9A6A08` / `#C03A44` / `#1E63B8` (+ bg 100 masing-masing) | `#5BC48E` / `#D9A63F` / `#E2676F` / `#6BB2E8` (+ bg gelap) |
| Neutral primitif | n0 `#FFFFFF` … n950 `#0A0C0F` (11 langkah, hue dingin) | sama (simetris) |

### B · Craft — krem + terracotta

| Peran | Light | Dark |
| --- | --- | --- |
| bg / surface | `#FAF5EC` / `#FFFDF8` | `#1C140D` / `#241A11` |
| ink / ink-2 | `#26190F` / `#6B5B49` | `#F3EADF` / `#C4B4A0` |
| line | `#E8DFCE` (strong `#D8CCB6`) | `#3A2C1E` (strong `#4C3A28`) |
| brand (aksi) | `#B4512E` + teks `#FFFDF8` (5,1:1) | `#E08A5A` + teks `#1C140D` (6,6:1) |
| positive / warning / negative / info | matcha `#5F7038` / butter `#8F5F14` / clay `#8C3A52` / sea `#2F6A77` | `#A9C283` / `#E3B75F` / `#E28AA0` / `#7FB6C4` |
| Neutral primitif | krem→espresso 9 langkah, hue cokelat hangat (bukan abu klinis) | sama (simetris) |

### C · Volt — void + coral signal

| Peran | Dark (default) | Light |
| --- | --- | --- |
| bg / surface / elev | `#0B0D12` / `#151823` / `#1C202D` | `#F4F5F7` / `#FFFFFF` / `#F0F1F4` |
| ink / ink-2 / ink-3 | `#F2F4F8` / `#9AA3B8` / `#646E86` | `#14161C` / `#565E70` / `#8A92A4` |
| line / line-strong | `#262B3A` / `#39405A` | `#E1E4EA` / `#C9CFDA` |
| brand | **ink-button**: bg `#F2F4F8` + teks `#0B0D12` (kontras maks) | ink-button: bg `#14161C` + teks putih |
| coral (sinyal, bukan teks) | `#FF5B3D` — fokus/aktif/highlight, selalu ditemani teks gelap `#140B07` (5,9:1) | `#E8461F` |
| positive / warning / negative / info | `#3DDC84` / `#FFC53D` / `#FF4D5E` / `#37D0DE` (+ bg gelap) | `#0C7A44` / `#8F6206` / `#C43340` / `#0E7A8C` |
| Neutral primitif | void→snow 9 langkah, hue dingin biru | sama (inversi penuh, bertingkat) |

Aturan kandidat C: coral tidak pernah menjadi warna teks di atas gelap; preview struk/PDF tetap light. Semua kandidat mengikuti aturan lapisan: komponen hanya memakai lapis semantik/mirror.
