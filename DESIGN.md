# DESIGN.md — Posmivo Design System (Velodrome)

> **Status: Velodrome dikunci.** Gunakan sistem ini untuk seluruh halaman Posmivo. Ringkasan desktop dan tablet menjadi acuan implementasi. Lihat [referensi visual dan checkpoint migrasi](docs/references/velodrome/README.md), [identitas brand](BRAND_GUIDELINES.md), dan [panduan copy](design-system/TONE_OF_VOICE.md).

## 1. Prinsip
1. **Satu hero, sisanya diam.** Foto hero hanya di Beranda (full-bleed, tanpa gap kiri-kanan, kartu menumpang di dasar hero). Halaman lain tanpa hero.
2. **Dua aksen + netral.** Lime = positif/progress/CTA, lavender = data sekunder/link/fokus. Sisanya putih, abu, hitam (~85% netral).
3. **Hierarki ekstrem.** Angka KPI besar (40px, weight 500) vs label kecil (12px abu).
4. **Kontrol berbentuk pill**, kartu Ringkasan radius 28px, tanpa border; shadow tipis hanya untuk memisahkan kartu dari kanvas.
5. **Detail mikro**: bar hatch, tooltip pill, batang gradasi, sub-panel abu di dalam kartu.
6. **Kontras titik**: kartu hitam & tombol hitam memecah dominasi putih.

## 2. Token (`apps/web/app/v8-tokens.css`)
| Peran | Token | Nilai |
|---|---|---|
| Kanvas | `--color-background-page` | `#ECECEE` |
| Kartu | `--color-background-surface` | `#FFFFFF` |
| Sub-panel / header tabel | `--color-background-subtle` | `#F5F5F7` |
| Track / divider | `--color-border-subtle` | `#E6E7EA` |
| Teks utama | `--color-text-primary` | `#111111` |
| Teks sekunder | `--color-text-secondary` | `#55585F` |
| Label (min. AA) | `--color-text-tertiary` | `#6B6E75` |
| Aksi primer | `--primary` / `--primary-deep` | `#111111` / `#2A2A2A`, teks putih |
| Lime (CTA, progress, delta +) | `--brand-accent`, `--lime-*` | `#C5D94A` · `#9DBF3A` · `#7A9A2A` · `#5A7420`, teks di atasnya hitam |
| Lavender (link, chart, fokus) | `--violet`, `--violet-*` | `#EFEAFC` · `#B49CF0` · `#8C6FE0` (grafis saja) · `#7A5CD6` (teks/link, 4.9:1) · `#6B4FC8` |
| Kritis | `--color-critical-*` | `#C2362F` / `#FCE9E7` |
| Peringatan | `--color-warning-*` | `#8A5A00` / `#FBF1D9` |
| Radius | `--radius-card` / `--radius-control` | `24px` / `999px` |
| Shadow kartu | `--shadow-card` | `0 8px 30px rgb(17 17 17 / 6%)` |
| Kartu Ringkasan | `--home-card-radius`, `--home-inner-radius`, `--home-card-shadow` | `28px`, `18px`, `0 1px 2px rgb(17 17 17 / 3%), 0 8px 24px -20px rgb(17 17 17 / 10%)` |

Nama lama (`--tds-*`, `--azure-*`, `--primary-soft`, dst.) dipertahankan sebagai alias yang sudah menunjuk ke palet Velodrome. Kode baru memakai nama semantik di atas.

## 3. Tipografi
- **Geist** satu-satunya keluarga (`--font-sans`, `--font-heading`). Fallback `system-ui`.
- Skala: Display 40/44 (hero sapaan, angka KPI), H1 28/34, H2 20/26, Body 14/20, Label 12/16. Angka selalu `.v8-tabular`.
- Sapaan hero: baris 1 weight 300, baris 2 *italic* weight 600.

## 4. Komponen kunci
- **Hero** (`.vdHero`): foto `velodrome/hero-pos.webp` + gradasi bawah, tanggal, sapaan dua baris, ringkasan metrik, pilihan rentang tanggal dan aksi Buka kasir. Tinggi minimum 520px mulai 768px agar foto dan sapaan punya ruang sebelum kartu.
- **Kartu KPI**: ikon + label + "Avg x%" di header, angka besar + badge delta pill, satu kalimat konteks, visual, 3 metrik mini di footer.
- **Tabel**: header dan isi sejajar dalam grid yang sama, header abu `#F5F5F7`, tanpa garis antarsel. Ringkasan tidak punya ekspor CSV; pertahankan ekspor pada halaman yang mendukungnya. Di ponsel, susun Aktivitas sebagai daftar dua baris dengan detail tetap bisa dibuka.
- **Status perangkat**: ikon koneksi/notifikasi memakai indikator titik tanpa angka. Hijau menandakan koneksi aktif, merah menandakan offline. Nama aksesibel dan detail status tetap tersedia.
- **Tombol**: primer hitam pill, sekunder outline pill, CTA lime pill (teks hitam), ghost.
- **Navigasi tablet/phone**: pill floating **liquid glass** (`backdrop-filter: blur(20px) saturate(180%)`, fill putih 55%, highlight specular atas, shadow lebar). `prefers-reduced-transparency` → putih solid.

## 5. Responsif
- `< 768px`: satu kolom, dock glass di bawah dengan safe area. Ponsel mengikuti urutan prioritas Ringkasan; status migrasi ada di [checkpoint](docs/references/velodrome/README.md).
- `768–1199px`: Ringkasan memakai grid enam jalur yang membentuk dua kolom kartu; dock glass tetap di bawah.
- `>= 1200px`: sidebar putih `.vdSidebar` di semua halaman (`264px` terbuka, `80px` ringkas). Ringkasan memakai 12 jalur, tiga kartu sebaris dan tabel selebar konten.
- Matriks uji: `320`, `360/390`, `768×1024`, `834×1194`, `1024×768`, `1194×834`, `1440×900`, zoom 200%, target sentuh ≥ 44px, nol overflow horizontal.

## 6. Batasan sistem
Logika bisnis, API, kalkulasi, pembayaran, printer, offline, auth, dan izin tidak diubah oleh pekerjaan visual.
