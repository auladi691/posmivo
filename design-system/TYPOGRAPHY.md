> **Diganti Velodrome (2026-11-26).** Isi di bawah adalah arsip Passport/TDS dan tidak berlaku lagi. Acuan aktif: [../DESIGN.md](../DESIGN.md).

# Tipografi — Passport Scale (Plus Jakarta Sans & Inter)

> **Status: Acuan Resmi & Aktif.** Posmivo memetakan skala tipografi resmi **Passport (`tiket.design`)** ke dua font open-source Google Fonts: **Plus Jakarta Sans** dan **Inter**. Dilarang menyalin atau menggunakan font proprietary pihak ketiga.

---

## 1. Keluarga Font & Peran

| Token | Font | Bobot | Peran |
| :--- | :--- | :--- | :--- |
| `--font-display` | `Plus Jakarta Sans`, `system-ui`, `sans-serif` | `600`, `700` | Display, judul halaman, heading kartu, angka KPI & nominal uang |
| `--font-ui` | `Inter`, `system-ui`, `sans-serif` | `400`, `600`, `700` | Teks operasional, label form, isi tabel, chip, navigasi, toast |

Dimuat melalui `next/font/google` di [layout.tsx](../apps/web/app/layout.tsx) dengan `display: 'swap'`.

---

## 2. Skala Tipografi Responsif (`--tds-type-*`)

Skala berubah otomatis dari **Mobile (`< 840px`)** ke **Website (`>= 840px`)** melalui media query di [v8-tokens.css](../apps/web/app/v8-tokens.css) dan utilitas di [v8-components.css](../apps/web/app/v8-components.css):

| Utilitas | Token Ukuran / Line-Height | Mobile (`< 840px`) | Website (`>= 840px`) | Bobot | Penggunaan |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `.tds-display` | `--tds-type-display` | `32px / 38px` | `56px / 62px` | `700` | Hero atau angka ringkasan utama |
| `.tds-h1` | `--tds-type-h1` | `22px / 28px` | `38px / 44px` | `700` | Judul halaman & sapaan utama |
| `.tds-h2` | `--tds-type-h2` | `18px / 24px` | `28px / 34px` | `700` | Judul seksi & modal utama |
| `.tds-h3` | `--tds-type-h3` | `16px / 22px` | `18px / 24px` | `600` | Subjudul kartu, drawer, bottom sheet |
| `.tds-body1` | `--tds-type-body1` | `16px / 22px` | `16px / 22px` | `400 / 600` | Isi utama & nilai input |
| `.tds-body2` | `--tds-type-body2` | `14px / 20px` | `14px / 20px` | `400 / 600` | Teks tabel, label kontrol, deskripsi |
| `.tds-body3` | `--tds-type-body3` | `12px / 16px` | `12px / 16px` | `400 / 600` | Helper text, metadata, timestamp |
| `.tds-small` | `--tds-type-small` | `10px / 14px` | `10px / 14px` | `600 / 700` | Label badge mikro & nav caption |

---

## 3. Aturan Keterbacaan & Angka

- **Tabular Figures (`.v8-tabular`)**: Wajib diterapkan pada seluruh harga, omzet, jumlah stok, durasi antrean, dan nomor tagihan agar kolom angka rata lurus dan tidak melompat saat berubah.
- **Dynamic Type & Zoom `200%`**: Ukuran tipografi menggunakan unit `rem` relatif terhadap root sehingga tetap rapi dan dapat digulir tanpa terpotong pada zoom browser `200%`.
- **Hierarki Tanpa Hiasan**: Gunakan ukuran, ketebalan (`400 / 600 / 700`), dan warna teks (`--tds-text-high` vs `--tds-text-low`) untuk membentuk hierarki yang jelas.
