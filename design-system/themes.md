# Arsitektur Tema (Light, Dark, dan System) — HalmitPOS

HalmitPOS mendukung tiga mode tampilan resmi: **Terang (`light`)**, **Gelap (`dark`)**, dan **Sistem (`system`)**, dengan **Terang (`light`)** sebagai default bagi pengguna tanpa preferensi tersimpan.

## 1. Perilaku & Persistensi

- **Penyedia tunggal**: `ThemeProvider` dan `useTheme` / `useOptionalTheme` di [apps/web/lib/design-system/theme.tsx](../apps/web/lib/design-system/theme.tsx).
- **Kunci persistensi**: `localStorage` (`pos:theme`) dan cookie (`pos_theme`) untuk sinkronisasi SSR + lintas tab (`storage` event).
- **Tanpa flash tema (Zero FOUC)**: Skrip pre-paint sinkron di `<head>` [apps/web/app/layout.tsx](../apps/web/app/layout.tsx) membaca `pos:theme` dan `matchMedia('(prefers-color-scheme: dark)')` sebelum cat pertama, lalu menetapkan `data-theme-mode`, `data-theme`, kelas `light`/`dark`, dan `<meta name="color-scheme">`.
- **Perilaku mode Sistem**:
  - Mengikuti `prefers-color-scheme` OS saat boot dan bereaksi langsung terhadap perubahan OS (`matchMedia.addEventListener('change', ...)`).
  - Tetap menyimpan preferensi `'system'` (tidak menimpanya dengan `'light'` atau `'dark'`).
- **Tanpa reload & menjaga state**: Mengganti tema hanya memperbarui atribut root DOM dan state context tanpa reload halaman, sehingga keranjang Kasir, filter aktif, dialog terbuka, dan posisi gulir tetap utuh.

## 2. Pengaturan Tampilan di UI

- Tersedia di **Pengaturan > Profil & identitas** (`apps/web/app/settings.tsx`) serta akses cepat pada `MobileMoreMenuSheet` dan `TabletMorePopover` melalui komponen kanonik `ThemeSwitcher` (`apps/web/components/design-system/navigation.tsx`).
- Label resmi:
  - Indonesia: **Tampilan** — **Terang**, **Gelap**, **Sistem**
  - English: **Appearance** — **Light**, **Dark**, **System**
- Penerapan langsung saat diklik dengan persistensi lokal otomatis tanpa memerlukan tombol Simpan.
- Kustomisasi warna aksen per outlet (`accentColor`) tetap dikunci ke palet Velodrome resmi (`BRAND_ACCENT_CUSTOMIZATION_ENABLED = false`) agar konsistensi merek dan kontras terjaga.

## 3. Arah Visual Mode Gelap

- Menggunakan hierarki permukaan abu arang netral bertingkat (`#111215` kanvas -> `#191B20` kartu -> `#20232A` popover -> `#22252C` well/input), bukan hitam pekat datar atau inversi otomatis.
- Identitas Velodrome tetap utuh: aksi primer kontras tinggi (`#F3F4F6` teks `#111111`), lime (`#B2D444` / `#C5D94A` teks `#111111`), lavender (`#A78BFA`) untuk fokus/link/grafik.
- Tidak ada efek glow, gradien neon dekoratif, atau teks abu berkontras rendah.
- Grafik (`dashboard-area-chart.tsx`, `report-area-chart.tsx`) membaca token CSS `--chart-*`, `--vd-track`, `--vd-ink-3`, dan `--vd-surface` sehingga otomatis adaptif.

## 4. Pengecualian Terproteksi

- **Foto produk & ilustrasi disetujui**: Tidak diinversi, tidak diwarnai ulang, tidak dipotong ulang.
- **Cetak struk & kertas pratinjau struk**: Kertas `.receipt` pada `/receipt/[id]` dan `@media print` selalu mempertahankan tampilan tinta gelap di atas kertas putih secara independen dari tema aplikasi.
- **Matriks verifikasi tema wajib**: [quality/theme-verification.md](../quality/theme-verification.md).
