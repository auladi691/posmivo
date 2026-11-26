> **Diganti Velodrome (2026-11-26).** Isi di bawah adalah arsip Passport/TDS dan tidak berlaku lagi. Acuan aktif: [../DESIGN.md](../DESIGN.md).

# Warna & Design Tokens — Passport (`tiket.design` / TDS)

> **Status: Acuan Resmi & Aktif.** Sumber kebenaran token berada di [v8-tokens.css](../apps/web/app/v8-tokens.css) dengan keselarasan runtime di [brand-theme.ts](../apps/web/app/brand-theme.ts) dan fallback primitif di [design-tokens.css](../apps/web/app/design-tokens.css).

---

## 1. Aturan Kepemilikan Token

- **Jangan hardcode hex di komponen.** Gunakan token CSS `--tds-*` atau alias semantik `--color-*`, `--primary`, `--primary-deep`, `--brand-accent`, `--ring`.
- **Kontras Aksi Primer (WCAG AA)**:
  - `--primary` (`TDS_B500` = `#0064D2`) dipakai untuk latar tombol primer & tautan aksi dengan teks putih `#FFFFFF` (rasio kontras **`5.6:1`**, lulus AA).
  - `--primary-deep` (`TDS_B600` = `#004FA7`) dipakai untuk state hover/pressed tombol primer dan teks label pada permukaan tint biru `#E7F2FF`.
  - `--brand-accent` (`TDS_B400` = `#007CFF`) dipakai untuk identitas merek, indikator tab underline aktif (`3px`), focus ring, dan elemen grafis.

---

## 2. Skala Netral (Light & Dark)

| Token Light | Hex | Peran Utama | Token Dark (`TDS_ND*`) | Hex Dark |
| :--- | :--- | :--- | :--- | :--- |
| `--tds-n0` | `#FFFFFF` | Permukaan kartu, modal, input normal | `--tds-nd0` | `#0B0C0D` |
| `--tds-n50` | `#F8F9FD` | Permukaan field read-only, subtle tint | `--tds-nd50` | `#101215` |
| `--tds-n100` | `#F4F7FE` | Kanvas halaman, latar disabled field | `--tds-nd100` | `#14171A` |
| `--tds-n200` | `#D8DCE8` | Border input/kartu, divider | `--tds-nd200` | `#1B2026` |
| `--tds-n300` | `#C3C8D6` | Border kuat, slider track | `--tds-nd300` | `#242B33` |
| `--tds-n400` | `#AEB2BE` | Teks & ikon disabled, placeholder | `--tds-nd400` | `#333F48` |
| `--tds-n500` | `#8F93A0` | Ikon rendah penekanan | `--tds-nd500` | `#525C68` |
| `--tds-n600` | `#71747D` | Teks sekunder (low emphasis) | `--tds-nd600` | `#7D8793` |
| `--tds-n700` | `#4D4F56` | Ikon utama (high emphasis) & label | `--tds-nd700` | `#B0B8C2` |
| `--tds-n800` | `#303135` | Teks utama (high emphasis), Tooltip bg | `--tds-nd800` | `#DCE1E7` |
| `--tds-n900` | `#1A1B1E` | Penekanan tertinggi | `--tds-nd900` | `#F6F6F6` |

---

## 3. Skala Brand & Semantik Passport

| Keluarga | Soft (`100`) | Border/Tint (`200–300`) | Utama (`400–500`) | Deep (`600–700`) | Fungsi |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Brand Blue (`B`)** | `#E7F2FF` (`B100`) | `#88BEFF` (`B200`) / `#449DFF` (`B300`) | `#007CFF` (`B400`) / `#0064D2` (`B500`) | `#004FA7` (`B600`) | Brand, aksi primer, seleksi, fokus |
| **Green (`G`)** | `#E2FBED` (`G100`) | `#8CE6B4` (`G200`) | `#0BAE54` (`G500`) | `#088A42` (`G600`) | Lunas, shift aktif, sukses |
| **Red (`R`)** | `#FFDFDF` (`R100`) | `#FCA5A5` (`R200`) | `#F15C59` (`R400`) / `#E52424` (`R500`) | `#C01818` (`R600`) | Error, habis, bahaya/hapus, badge kritis |
| **Yellow (`Y`)** | `#FEF8D0` (`Y100`) | `#FDE68A` (`Y200`) | `#FAAD14` (`Y500`) | `#A16207` (`Y700`) | Peringatan, stok menipis, perhatian |
| **Orange (`O`)** | `#FFF1E5` (`O100`) | `#FDCBA4` (`O200`) | `#FF7200` (`O500`) | `#C84B04` (`O600`) | Analitik, peringatan batas input |
| **Tosca (`T`)** | `#E0F7F9` (`T100`) | `#99E4EA` (`T200`) | `#10A4AF` (`T500`) | `#0B7A82` (`T600`) | USP, promo member, sorotan khusus |
| **Purple (`P`)** | `#EFEAFE` (`P100`) | `#C7B6FA` (`P200`) | `#6B46E3` (`P500`) | `#5131B8` (`P600`) | Kategori khusus, aksen sekunder |

---

## 4. Alias Teks, Ikon & Gradien

- **Teks**: `--tds-text-high` (`N800`), `--tds-text-low` (`N600`), `--tds-text-disabled` (`N400`), `--tds-text-inverse` (`N0`), `--tds-text-link` (`B500`).
- **Ikon**: `--tds-icon-high` (`N700`), `--tds-icon-low` (`N500`), `--tds-icon-disabled` (`N400`), `--tds-icon-inverse` (`N0`).
- **Gradien Passport**: `--tds-gradient-blue`, `--tds-gradient-green`, `--tds-gradient-violet`, `--tds-gradient-orange`, `--tds-gradient-red`, `--tds-gradient-tosca` untuk banner promosi/insight khusus (bukan dekorasi bebas pada kartu operasional).
