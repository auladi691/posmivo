# Design Tokens — Sumber Kebenaran Executable

Seluruh nilai design token aktif berada pada satu berkas sumber kebenaran tunggal: [apps/web/app/tokens.css](../apps/web/app/tokens.css) (diimpor di `@layer base` pada `globals.css`), yang mendefinisikan primitif serta token semantik Light di `:root`. Posmivo hanya memakai mode Terang ([themes.md](themes.md)), jadi tidak ada token Dark.

Runtime helper di [apps/web/app/brand-theme.ts](../apps/web/app/brand-theme.ts) wajib sinkron 100% dengan token CSS di bawah ini.

## 1. Primitif Velodrome

| Token | Light | Fungsi |
| :--- | :--- | :--- |
| `--vd-canvas` | `#F3F7FC` | Latar kanvas utama |
| `--vd-canvas-2` | `#F7FAFF` | Kanvas sekunder / transisi hero |
| `--vd-surface` | `#FFFFFF` | Kartu, panel, sidebar, dialog |
| `--vd-subtle` | `#F2F6FC` | Well, header tabel, track segmen |
| `--vd-well` | `#EDF3FB` | Inset ringkasan di dalam kartu |
| `--vd-field` | `#E8EFF9` | Latar field input terisi |
| `--vd-track` | `#DFE8F5` | Border halus, pemisah, track progress, tombol nonaktif |
| `--vd-hatch` | `#CDD9EC` | Pola arsiran track target & dashed border |
| `--vd-ink` | `#112444` | Teks primer & ikon penekanan tinggi |
| `--vd-ink-2` | `#445772` | Teks sekunder |
| `--vd-ink-3` | `#526480` | Teks metadata / label tersier (WCAG AA >= 4.5:1) |
| `--lime-300` | `#287192` | Alias lama, kini keluarga Calypso |
| `--lime-500` | `#246887` | Alias lama, kini keluarga Calypso |
| `--lime-ink` | `#174E68` | Teks status sukses di atas `--lime-50` (`#E5F5FA`) |
| `--violet-500` | `#1D65F3` | Alias lama untuk Blue Ribbon: focus ring, tautan, garis grafik primer |

## 2. Token semantik

| Kategori | Token Semantik | Light |
| :--- | :--- | :--- |
| Permukaan | `--color-background-page` / `--background` | `#F3F7FC` |
| Permukaan | `--color-background-surface` / `--card` | `#FFFFFF` |
| Permukaan | `--color-background-elevated` / `--popover` | `#FFFFFF` |
| Permukaan | `--color-background-subtle` / `--secondary` | `#F2F6FC` |
| Permukaan | `--color-background-well` | `#EDF3FB` |
| Permukaan | `--color-background-hover` | `#E9F1FC` |
| Teks | `--color-text-primary` / `--foreground` | `#112444` |
| Teks | `--color-text-secondary` | `#445772` |
| Teks | `--color-text-tertiary` / `--muted-foreground` | `#526480` |
| Border | `--color-border-subtle` / `--border` | `#DFE8F5` |
| Border | `--color-border-control` | `#7989A2` |
| Border | `--color-border-strong` | `#C9CBD0` |
| Aksi Primer | `--primary` / `--primary-foreground` | `#1D65F3` / `#FFFFFF` |
| Aksi Hover | `--primary-deep` | `#154FC4` |
| Aksi Sekunder | `--primary-soft` / hover `--tds-b200` | `#E8F1FF` / `#CEE2FF` |
| Fokus | `--ring` | `#1D65F3` |
| Sukses | `--color-success-foreground` / `-background` | `#174E68` / `#E5F5FA` |
| Peringatan | `--color-warning-foreground` / `-background` | `#8A5A00` / `#FBF1D9` |
| Kritis | `--color-critical-foreground` / `-background` | `#A12B25` / `#FCE9E7` |
| Kritis (aksi solid) | `--color-critical-action` | `#C2362F` |
| Informasi | `--color-info-foreground` / `-background` | `#154FC4` / `#E8F1FF` |
| Grafik | `--chart-1` .. `--chart-5` | `#1D65F3`, `#F05C06`, `#287192`, `#C78BFF`, `#154FC4` |
| Liquid Glass | `--nav-glass-fill` / `--nav-glass-border` | `rgb(255 255 255 / 72%)` / `rgb(255 255 255 / 60%)` |

### Peran warna brand (status 2026-12-12)

Pengguna mengonfirmasi pembersihan aksen lama (`#FA5F05`, `#007CFF`). Identitas kafe yang disetujui pada 11 Desember 2026 memakai Blue Ribbon untuk logo dan aksi primer.

| Peran | Nilai | Catatan |
| :--- | :--- | :--- |
| Aksi primer | `#1D65F3` | Teks putih. Hover/pressed `#154FC4`. |
| Teks di permukaan berwarna | `--primary-deep` `#154FC4` | Jangan pakai `--primary` di atas `#E8F1FF` (hanya 4.39:1). |
| Fokus & tautan | `--ring` `#1D65F3` | Tidak dipakai untuk status. |
| Semantik | `--color-success/warning/critical/info-*` | Selalu dengan ikon atau teks. Palet pemilik tidak punya hijau, jadi sukses selalu dipasangkan ikon centang. |
| Grafik | `--chart-1..5` | Blue Ribbon, Orange, Calypso, Lavender, Blue Ribbon deep. |
| Dekoratif | `StateIllustration`, `MobileServiceIcon` | Palet ilustrasi lama dibekukan sebagai aset (lihat `ASSETS.md`), bukan token UI. |

Nilai lama `#FA5F05` (oranye) dan `#007CFF` (biru Passport) dari data organisasi dipetakan ulang oleh `resolveShellBrandAccent`; data DB tidak diubah. Preset biru Passport dihapus dari `accentPresets`.

## 3. Kompatibilitas Alias Legacy

Nama token `--tds-*`, `--lime-*`, `--violet-*`, dan alias lama dipertahankan di `tokens.css` hanya untuk kompatibilitas mundur dan dipetakan langsung ke palet Light saat ini. Komponen kanonik wajib memakai token semantik (`--color-*`, `--vd-*`, `--primary`, `--ring`, `--chart-*`) dan tidak boleh menulis hex literal untuk warna permukaan, teks, atau border.

## 4. Validasi Otomatis

`scripts/audit-design-system.mjs` memverifikasi 29 pasangan kontras Light (teks, peran tombol default dan hover, focus ring, input terisi, status) dan gagal bila ada selector gelap di CSS aplikasi. Unit test `apps/web/lib/design-system/foundation.test.tsx` ikut memeriksa token utama.
