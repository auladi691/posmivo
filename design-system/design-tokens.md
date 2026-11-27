# Design Tokens — Sumber Kebenaran Executable

Seluruh nilai design token aktif berada pada satu berkas sumber kebenaran tunggal: [apps/web/app/tokens.css](../apps/web/app/tokens.css) (diimpor di `@layer base` pada `globals.css`), yang mendefinisikan primitif serta token semantik Light (`:root`), Dark (`:root[data-theme="dark"]`, `:root.dark`), dan System (`@media (prefers-color-scheme: dark)` saat mode `system`).

Runtime helper di [apps/web/app/brand-theme.ts](../apps/web/app/brand-theme.ts) dan [apps/web/lib/design-system/theme.tsx](../apps/web/lib/design-system/theme.tsx) wajib sinkron 100% dengan token CSS di bawah ini.

## 1. Primitif Velodrome

| Token | Light | Dark | Fungsi |
| :--- | :--- | :--- | :--- |
| `--vd-canvas` | `#ECECEE` | `#111215` | Latar kanvas utama |
| `--vd-canvas-2` | `#F3F3F5` | `#15171C` | Kanvas sekunder / transisi hero |
| `--vd-surface` | `#FFFFFF` | `#191B20` | Kartu, panel, sidebar, dialog |
| `--vd-subtle` | `#F5F5F7` | `#22252C` | Well, header tabel, field input, track segmen |
| `--vd-track` | `#E6E7EA` | `#2D313B` | Border halus, pemisah, track progress |
| `--vd-hatch` | `#D5D8DD` | `#3B404D` | Pola arsiran track target & dashed border |
| `--vd-ink` | `#111111` | `#F3F4F6` | Teks primer & ikon penekanan tinggi |
| `--vd-ink-2` | `#55585F` | `#B8BCC6` | Teks sekunder |
| `--vd-ink-3` | `#60636A` | `#989DA9` | Teks metadata / label tersier (WCAG AA >= 4.5:1) |
| `--lime-300` | `#C5D94A` | `#C5D94A` | Sorotan lime terang |
| `--lime-500` | `#9DBF3A` | `#B2D444` | Aksen lime utama (teks di atasnya selalu `#111111`) |
| `--lime-ink` | `#3F5216` | `#C9E66B` | Teks status sukses di atas permukaan `--lime-50` |
| `--violet-500` | `#7A5CD6` | `#A78BFA` | Focus ring, tautan aktif, garis grafik primer |

## 2. Token Semantik Lintas Tema

| Kategori | Token Semantik | Light | Dark |
| :--- | :--- | :--- | :--- |
| Permukaan | `--color-background-page` / `--background` | `#ECECEE` | `#111215` |
| Permukaan | `--color-background-surface` / `--card` | `#FFFFFF` | `#191B20` |
| Permukaan | `--color-background-elevated` / `--popover` | `#FFFFFF` | `#20232A` |
| Permukaan | `--color-background-subtle` / `--secondary` | `#F5F5F7` | `#22252C` |
| Permukaan | `--color-background-well` | `#EFEFF1` | `#1D2027` |
| Permukaan | `--color-background-hover` | `#F2F2F4` | `#292D36` |
| Teks | `--color-text-primary` / `--foreground` | `#111111` | `#F3F4F6` |
| Teks | `--color-text-secondary` | `#55585F` | `#B8BCC6` |
| Teks | `--color-text-tertiary` / `--muted-foreground` | `#60636A` | `#989DA9` |
| Border | `--color-border-subtle` / `--border` | `#E6E7EA` | `#2D313B` |
| Border | `--color-border-control` / `--input` | `#8A8D96` | `#686E7C` |
| Border | `--color-border-strong` | `#6F737C` | `#7C8394` |
| Aksi Primer | `--primary` / `--primary-foreground` | `#111111` / `#FFFFFF` | `#F3F4F6` / `#111111` |
| Aksi Hover | `--primary-deep` | `#2A2A2A` | `#DCE0E6` |
| Fokus | `--ring` / `--focus-ring` | `#7A5CD6` | `#A78BFA` |
| Sukses | `--color-success-foreground` / `-background` | `#3F5216` / `#F3F7E3` | `#C9E66B` / `#1F2A14` |
| Peringatan | `--color-warning-foreground` / `-background` | `#8A5A00` / `#FBF1D9` | `#FCD34D` / `#2E2310` |
| Kritis | `--color-critical-foreground` / `-background` | `#A12B25` / `#FCE9E7` | `#FCA5A5` / `#331819` |
| Informasi | `--color-info-foreground` / `-background` | `#5F43B8` / `#EFEAFC` | `#C4B5FD` / `#231E36` |
| Grafik | `--chart-1` .. `--chart-5` | `#7A5CD6`, `#9CA0AA`, `#9DBF3A`, `#5A7420`, `#B49CF0` | `#A78BFA`, `#686E7C`, `#B2D444`, `#C5D94A`, `#C4B5FD` |
| Liquid Glass | `--nav-glass-fill` / `--nav-glass-border` | `rgb(255 255 255 / 72%)` / `rgb(255 255 255 / 65%)` | `rgb(25 27 32 / 80%)` / `rgb(255 255 255 / 12%)` |

### Peran warna brand (status 2026-11-28)

Pengguna mengonfirmasi pembersihan aksen lama (`#FA5F05`, `#007CFF`). Pemisahan dual-lime (Light `#9DBF3A` / Dark `#B2D444`) dan aksi primer monokrom adalah perilaku yang berjalan saat ini dan belum dikonfirmasi ulang secara eksplisit.

| Peran | Nilai | Catatan |
| :--- | :--- | :--- |
| Brand | `#9DBF3A` (Light) / `#B2D444` (Dark), highlight `#C5D94A` | Titik logo, progress, sorotan positif. Teks di atasnya `#111111`. |
| Aksi primer | `#111111` / `#F3F4F6` | Monokrom, bukan lime. |
| Fokus & tautan | `#7A5CD6` / `#A78BFA` | `--ring`, tidak dipakai untuk status. |
| Semantik | `--color-success/warning/critical/info-*` | Selalu dengan ikon atau teks. |
| Grafik | `--chart-1..5` | Lavender, netral, lime. |
| Dekoratif | `StateIllustration`, `MobileServiceIcon` | Palet ilustrasi lama dibekukan sebagai aset (lihat `ASSETS.md`), bukan token UI. |

Default `posmivoBrand.accentColor` dan `DEFAULT_ACCENT` sekarang `#9DBF3A`. Nilai lama `#FA5F05` (oranye) dan `#007CFF` (biru Passport) dari data organisasi dipetakan ke lime oleh `resolveShellBrandAccent`; data DB tidak diubah. Preset biru dihapus dari `accentPresets`.

## 3. Kompatibilitas Alias Legacy

Nama token `--tds-*` dan alias lama dipertahankan di `tokens.css` hanya untuk kompatibilitas mundur dan dipetakan langsung ke palet Velodrome Light dan Dark. Komponen kanonik wajib memakai token semantik (`--color-*`, `--vd-*`, `--primary`, `--ring`, `--chart-*`) dan tidak boleh menulis hex literal untuk warna permukaan, teks, atau border.

## 4. Validasi Otomatis

Kontras seluruh pasangan token utama Light & Dark diverifikasi secara otomatis oleh `scripts/audit-design-system.mjs` dan unit test `apps/web/lib/design-system/foundation.test.tsx`.
