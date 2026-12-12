# Kebijakan tampilan: Terang saja (Posmivo)

Sejak 12 Desember 2026, Posmivo (Kasir dan Admin Toko di `apps/web`) hanya memakai mode **Terang**. Tidak ada mode Gelap, mode Sistem, atau pemilih tema.

## 1. Yang ditegakkan

- [apps/web/app/tokens.css](../apps/web/app/tokens.css) hanya berisi token Light. `:root` mendeklarasikan `color-scheme: light`.
- [apps/web/app/layout.tsx](../apps/web/app/layout.tsx) merender `<html class="light" data-theme="light">` dan `<meta name="color-scheme" content="only light">`, tanpa skrip pre-paint tema dan tanpa membaca cookie tema.
- `globals.css` menyimpan `@custom-variant dark (&:is(.dark *));` hanya untuk mengunci utilitas `dark:` pihak ketiga (shadcn) ke kelas yang tidak pernah dipasang.
- `scripts/audit-design-system.mjs` gagal bila menemukan selector gelap atau `prefers-color-scheme: dark` di CSS aplikasi, atau rujukan `ThemeSwitcher`, `useOptionalTheme`, `ThemeProvider`. Audit juga memeriksa 29 pasangan kontras Light.

## 2. Preferensi lama

[apps/web/components/design-system/providers.tsx](../apps/web/components/design-system/providers.tsx) menghapus `localStorage['pos:theme']` dan mengakhiri cookie `pos_theme` saat aplikasi dimuat. Pilihan Gelap atau Sistem dari versi lama tidak bisa mengaktifkan tampilan gelap lagi.

## 3. OS gelap dan Android

- OS dengan `prefers-color-scheme: dark` tetap melihat tampilan Terang. `only light` juga mencegah auto-darkening Chrome dan WebView.
- Shell Android `apps/pos`: `app.json` memakai `userInterfaceStyle: "light"` dan `styles.xml` memakai `android:forceDarkAllowed=false`.

## 4. Pengecualian terproteksi

- Cetak struk (`@media print`) dan kertas `.receipt` di `/receipt/[id]` tetap tinta gelap di atas kertas putih.
- Foto produk dan aset brand tidak diinversi atau diwarnai ulang. Berkas `posmivo-symbol-inverse.svg` tetap ada sebagai aset, tetapi tidak dipakai aplikasi.

## 5. Jangan dikembalikan

- Token Dark, selector `[data-theme='dark']` atau `.dark`, blok `@media (prefers-color-scheme: dark)`, dan kelas `dark:`.
- `ThemeProvider`, `useTheme`, `ThemeSwitcher`, kunci i18n `theme.*`, atau pengaturan Tampilan.
- Pertukaran logo inverse berdasarkan tema.

Matriks verifikasi: [quality/theme-verification.md](../quality/theme-verification.md).
