> **Diganti Velodrome (2026-11-26).** Isi di bawah adalah arsip Passport/TDS dan tidak berlaku lagi. Acuan aktif: [../DESIGN.md](../DESIGN.md).

# Aksesibilitas & Matriks Uji — Posmivo (Passport × Zenith)

> **Status: Acuan Resmi & Aktif.** Setiap komponen dan halaman Posmivo wajib memenuhi standar **WCAG 2.1 Level AA** untuk kontras, navigasi keyboard, pembaca layar, target sentuh, zoom, dan pengurangan gerak.

---

## 1. Kontras Warna (WCAG AA)

- **Tombol & tautan primer**: `--primary` (`#0064D2` / `TDS_B500`) dengan teks putih `#FFFFFF` memiliki rasio kontras **`5.6:1`** (lulus AA `>= 4.5:1`).
- **Teks pada permukaan tint biru**: `--primary-deep` (`#004FA7` / `TDS_B600`) di atas `#E7F2FF` (`TDS_B100`) melampaui ambang `4.5:1`.
- **Teks utama & sekunder**: `#303135` (`N800`) dan `#4D4F56` (`N700`) / `#71747D` (`N600`) di atas `#FFFFFF` (`N0`) dan `#F4F7FE` (`N100`).
- **Status tidak hanya mengandalkan warna**: Setiap badge, banner, validasi form, dan indikator status menggabungkan warna + ikon/teks jelas.

---

## 2. Target Sentuh, Keyboard & Fokus

- **Target sentuh minimum**: Seluruh tombol, ikon interaktif, tab, chip, dan kontrol form memiliki ukuran sentuh minimal **`44×44px`** (terutama di ponsel dan tablet).
- **Focus Ring (`:focus-visible`)**: Seluruh elemen interaktif menampilkan outline `2px solid var(--ring)` (`#007CFF`) dengan `outline-offset: 2px`. Jangan pernah menghapus focus ring tanpa pengganti yang setara kontrasnya.
- **Navigasi Keyboard**:
  - `Tab` / `Shift+Tab` mengikuti urutan visual logis.
  - `V8Dialog`, `V8ConfirmDialog`, `V8BottomSheet`, dan `V8SideSheet` menggunakan native `<dialog>` dengan focus trap (`keepDialogFocus`), menutup dengan `Escape` (kecuali `locked`), dan mengembalikan fokus ke tombol pemicu saat ditutup.
  - `V8RadioGroup` dan `SegmentedTabs` mendukung navigasi tombol panah sesuai pola WAI-ARIA.

---

## 3. Semantik HTML & ARIA

- Gunakan elemen semantik asli (`<button>`, `<a>`, `<dialog>`, `<nav>`, `<main>`, `<table>`, `<label>`).
- `V8FormField` secara otomatis menghubungkan `<label htmlFor>`, pesan bantuan/error via `aria-describedby`, dan meneruskan `aria-invalid="true"` saat state error aktif.
- `V8ToastViewport` dan `V8Banner` menggunakan `role="status"` (info/sukses) atau `role="alert"` (error/kritis) serta berhenti sementara (`pause`) saat di-hover atau difokuskan keyboard.
- Ilustrasi dekoratif memakai `alt=""` dan ikon dalam tombol memakai `aria-hidden="true"`.

---

## 4. Matriks Uji Wajib Sebelum Rilis

Setiap perubahan UI wajib diuji tanpa horizontal overflow (`scrollWidth <= clientWidth`) pada:

1. **Smartphone kecil**: `320×640`
2. **Smartphone standar**: `360×800` / `390×844`
3. **Tablet portrait**: `768×1024` / `834×1194`
4. **Tablet landscape**: `1024×768` / `1194×834`
5. **Desktop**: `1440×900`
6. **Zoom browser `200%`**: Reflow bersih tanpa potong teks atau scroll horizontal
7. **Safe Area**: Hormati `env(safe-area-inset-top)` dan `env(safe-area-inset-bottom)`
8. **Reduced Motion**: Uji dengan `prefers-reduced-motion: reduce`
