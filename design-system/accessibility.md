# Aksesibilitas (WCAG 2.2 AA) — HalmitPOS

Seluruh antarmuka HalmitPOS wajib memenuhi kriteria **WCAG 2.2 Level AA** yang relevan di mode **Terang**, **Gelap**, dan **Sistem**.

## 1. Kontras Warna Terukur

- **Teks normal (`< 18px`)**: Minimal **`4.5:1`** terhadap latar permukaannya.
- **Teks besar (`>= 18px` bold / `>= 24px`) dan komponen non-teks** (batas input, ikon fungsional, focus ring, seri grafik): Minimal **`3.0:1`**.
- **Aturan khusus Lime (`#9DBF3A` / `#C5D94A`)**: Teks di atas latar lime wajib berwarna gelap `#111111` (rasio > `8:1`), jangan pernah putih.
- **Teks di atas foto hero**: Wajib dilindungi scrim gelap terukur sehingga teks putih lulus `>= 4.5:1` di titik terterang foto.
- **Tanpa informasi berbasis warna saja**: Status sukses, peringatan, kritis, dan terpilih selalu disertai teks label atau ikon.

## 2. Keyboard, Fokus, dan Overlay

- Setiap elemen interaktif dapat dijangkau melalui `Tab` / `Shift+Tab` mengikuti urutan visual, dan diaktifkan dengan `Enter` atau `Space`.
- **Focus ring (`:focus-visible`)**: Terlihat tegas (`outline: 2px solid var(--ring)` dengan `outline-offset: 2px`) di mode Light (`#7A5CD6`) maupun Dark (`#A78BFA`). Jangan pernah menghapus `outline` tanpa pengganti kontras >= `3:1`.
- **Dialog & Sheet**: Menggunakan native `<dialog>` atau focus trap lengkap (`V8Dialog`, `V8ConfirmDialog`, `V8BottomSheet`, `V8SideSheet`, `MobileMoreMenuSheet`, `TabletMorePopover`), menutup dengan `Escape`, mengunci gulir latar, dan mengembalikan fokus ke tombol pemicu saat ditutup.

## 3. Semantik, Formulir, dan Zoom

- Gunakan elemen semantik native (`<main>`, `<nav>`, `<header>`, `<button>`, `<a href>`, `<label for>`, `<table>`, `<dialog>`).
- Semua tombol ikon saja wajib memiliki `aria-label` jelas dan ikon bertanda `aria-hidden="true"`.
- Error formulir terhubung lewat `aria-invalid="true"` dan `aria-describedby`; notifikasi memakai `role="status"` atau `role="alert"`.
- **Target sentuh**: Minimum `44×44px` dengan jarak aman antar target untuk kecepatan meja kasir.
- **Zoom `200%` & Dynamic Type**: Tipografi berbasis `rem` + `<meta name="text-scale" content="scale">`; tidak ada kontainer yang memotong teks atau memicu scroll horizontal pada zoom `200%`.
- **Preferensi OS**: Patuh terhadap `prefers-color-scheme`, `prefers-reduced-motion`, `prefers-reduced-transparency`, dan `prefers-contrast: more`.
