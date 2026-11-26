> **Diganti Velodrome (2026-11-26).** Isi di bawah adalah arsip Passport/TDS dan tidak berlaku lagi. Acuan aktif: [../DESIGN.md](../DESIGN.md).

# Tema (Light & Dark) — Passport TDS

> **Status: Acuan Resmi & Aktif.** Posmivo saat ini mengunci antarmuka publik dan operasional ke **Light Mode** sebagai standar seragam (`APPEARANCE_CUSTOMIZATION_ENABLED = false`), sementara seluruh token **Dark Mode** tetap disinkronkan penuh dengan skala resmi **Passport `TDS_ND0..ND900`** agar siap diaktifkan kapan saja.

---

## 1. Perilaku Aktif Saat Ini

- Konstanta `APPEARANCE_CUSTOMIZATION_ENABLED = false` di [brand-theme.ts](../apps/web/app/brand-theme.ts) mengunci aplikasi ke palet terang Posmivo × Passport:
  - Kanvas `#F4F7FE` (`--tds-n100`), permukaan kartu `#FFFFFF` (`--tds-n0`), teks utama `#303135` (`--tds-n800`).
  - Aksi primer `#0064D2` (`--tds-b500`), hover `#004FA7` (`--tds-b600`), brand accent `#007CFF` (`--tds-b400`).
- Pemilih tema (`ThemeSwitcher`) dan kustomisasi warna aksen per outlet disembunyikan dari UI sementara, namun preferensi lama yang tersimpan di cookie/storage/database **tetap dipertahankan tanpa ditimpa**.
- Halaman Login selalu ditampilkan dalam mode terang agar kontras foto dan form PIN/email konsisten.

---

## 2. Kesiapan Dark Mode (`TDS_ND0..ND900`)

Blok `[data-theme="dark"]` dan `@media (prefers-color-scheme: dark)` di [v8-tokens.css](../apps/web/app/v8-tokens.css) serta `BRAND_BLUE_DARK_THEME` di [brand-theme.ts](../apps/web/app/brand-theme.ts) sudah memetakan:

- Kanvas & permukaan: `--tds-nd0 (#0B0C0D)` → `--tds-nd100 (#14171A)` → `--tds-nd200 (#1B2026)`
- Border & pemisah: `--tds-nd300 (#242B33)` / `--tds-nd400 (#333F48)`
- Teks & ikon: `--tds-nd900 (#F6F6F6)` / `--tds-nd800 (#DCE1E7)` / `--tds-nd600 (#7D8793)`
- Aksi primer: `--primary: var(--tds-b500)` (`#0064D2`) dengan `--primary-deep: var(--tds-b300)` (`#449DFF`) dan `--primary-soft: #112741`.

## 3. Aturan Menambah Komponen

- Jangan menulis warna literal (`#FFFFFF`, `#000000`, `bg-white`, `text-gray-900`) secara langsung bila tersedia token CSS semantik (`bg-[var(--color-background-surface)]`, `text-[var(--color-text-primary)]`, `border-[var(--color-border-subtle)]`). Dengan begitu seluruh komponen otomatis kompatibel pada Light maupun Dark Mode.
