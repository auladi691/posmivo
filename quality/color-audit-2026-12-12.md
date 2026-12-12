# Audit warna dan pembersihan dark mode · 12 Desember 2026

Posmivo POS (Kasir dan Admin Toko) kini hanya memakai mode terang. Kebijakan lengkap ada di [design-system/themes.md](../design-system/themes.md), peran warna tombol ada di [DESIGN.md](../DESIGN.md#buttons). Semua perubahan masih lokal dan belum di-commit.

## Sisa dark mode yang dihapus

| Lokasi | Yang dihapus |
| :--- | :--- |
| `apps/web/app/tokens.css` | Blok token Dark (`:root[data-theme='dark']`, `:root.dark`), blok `@media (prefers-color-scheme: dark)`, override Light eksplisit. `:root` tetap `color-scheme: light`. |
| `apps/web/app/velodrome-hig.css` | 9 aturan `html.dark` / `[data-theme='dark']` (dock kaca, item dock aktif, dialog, logo, detail pesanan, chip statistik, brand mark hero). |
| `apps/web/lib/design-system/theme.tsx`, `theme-mode.ts` | Dihapus: `ThemeProvider`, `useTheme`, `useOptionalTheme`, kunci `pos:theme` / `pos_theme`. |
| `components/design-system/navigation.tsx` | Komponen `ThemeSwitcher` dihapus. Pemakaian di Pengaturan, menu Lainnya, popover tablet, Kasir, struk, `/offline`, `/pesan`, `/platform`, undangan pemilik, dan galeri ikut dihapus. |
| `apps/web/app/brand-theme.ts` | `THEME_MODE_ENABLED`, `brandThemeForMode`, tema `VELODROME_DARK_THEME` dan `INK_DARK_THEME`, parameter mode di `brandTheme` / `applyBrandTheme`. |
| `apps/web/app/layout.tsx` | Skrip pra-paint tema dan pembacaan cookie tema. `<html class="light" data-theme="light">` dengan `<meta name="color-scheme" content="only light">` agar auto-dark Chrome/WebView tidak aktif. |
| `components/design-system/providers.tsx` | Menghapus `localStorage['pos:theme']` dan cookie `pos_theme` lama saat aplikasi dimuat. |
| Komponen | Kelas `dark:` dan pertukaran logo inverse di `/pesan`, `/platform`, undangan pemilik, sidebar, login, dan menu Lainnya. |
| i18n | Kunci `theme.*`, `shell.settingsThemeHint`, `shell.appearanceTheme`. |
| `scripts/audit-design-system.mjs` | Kini gagal bila ada aturan dark atau rujukan pemilih tema. Memverifikasi 29 pasangan kontras Light. |

Dipertahankan: `@custom-variant dark (&:is(.dark *))` di `globals.css` hanya untuk menahan varian `dark:` milik shadcn ke kelas yang tidak pernah dipasang. Warna gelap fungsional tetap ada: tinta teks, scrim overlay, kartu hero Shift, latar foto login, dan kertas struk tinta gelap. Aset `posmivo-symbol-inverse.svg` tetap ada tetapi tidak dipakai aplikasi. APK (`apps/pos`) sudah `userInterfaceStyle: light` dan `forceDarkAllowed=false`.

## Inventaris tombol

| Varian | Peran | Token (default → hover/pressed) | Pemakaian |
| :--- | :--- | :--- | :--- |
| `primary` | Satu aksi utama | `--primary` → `--primary-deep`, label `--primary-foreground` | Simpan, Masuk, Catat pembayaran, pilihan nilai aktif |
| `secondary` | Aksi pendamping | `--primary-soft` → `--tds-b200`, label `--primary-deep`, tanpa border | 58 + 39 eks-`outline`, tombol legacy `.button` / `<button>` tanpa kelas |
| `tertiary` | Penekanan rendah | transparan → `--color-background-hover`, label ink | Lewati, Lupa kata sandi, Tutup, nama klien |
| `destructive` | Hapus, batalkan, tolak, cabut | `--color-critical-background` + `--color-critical-foreground` | Hapus menu/akses/PIN, Batalkan tagihan, Tolak, Tangguhkan, Cabut sesi |
| `danger-solid` | Konfirmasi destruktif | `--color-critical-action`, label `--vd-ink-inverse` | Tombol konfirmasi `ConfirmDialog` |
| `invert` | Di atas hero foto | `--vd-surface` | Galeri |
| `link` | Navigasi inline | label `--primary-deep`, underline saat hover | Tautan aksi |

Semua status: fokus `outline 2px var(--ring)` offset 2px; disabled `--vd-track` + `--vd-ink-3`; loading kini mempertahankan warna peran, menampilkan spinner, `aria-busy` + `aria-disabled`, dan fokus tidak hilang. Status terpilih: pilihan nilai = isi primary; tab tampilan = chip putih atau garis primary; `FilterChip` = `--tds-b100` + border `--tds-b400` + `aria-pressed`.

## Penggunaan warna yang salah dan perbaikannya

- **Varian `outline` dan `glass-floating` dihapus.** `outline` bergaris dan berlatar putih, sedangkan aturan Velodrome meminta tombol sekunder tanpa border. 41 pemakaian dipindah ke `secondary`.
- **Peran tombol salah:**
  - `Hapus` antrean offline, `Tolak` pesanan mandiri, `Hapus` bukti bayar, `Batalkan tagihan`, `Tolak` bukti bayar, `Hapus QRIS`, `Tangguhkan` (2), `Tolak`, `Cabut sesi akun`, dan `Cabut akses perangkat` dipindah ke `destructive`.
  - `Keluar` di Profil toko dipindah dari `destructive` ke `secondary`, menyamai `Keluar` di menu akun. Keluar akun tidak menghapus data.
- **Tombol legacy:** `<button>` dan `.button` tanpa gaya kini berperan Secondary. Sebelumnya putih bergaris, misalnya `Konsultasi paket Custom`. `.danger` dan `.qrisDeleteBtn` (`Hapus foto`) kini memakai peran Destructive. Sebelumnya abu-abu dan baru merah saat hover.
- **Kontras:**
  - Label `Unggah` di `FileUpload` memakai `#1d65f3` di atas `#e8f1ff` (4.39:1). Diganti `--primary-deep` (≥ 6:1).
  - Teks primary di atas latar tint diganti `--primary-deep` di FilterChip terpilih, Avatar, dan tautan reset filter.
  - Placeholder `TextInput`/`Textarea` diganti `--color-text-tertiary` (sebelumnya `#80838b` di atas field, sekitar 3.3:1).
  - Border checkbox dan radio diganti `--color-border-control` (sebelumnya `#9da0a8`, 2.6:1, gagal 3:1).
  - Eyebrow hero Shift memakai Calypso di atas kartu gelap (sekitar 3.5:1). Diganti `--vd-ink-inverse`.
- **Status terpilih:** checkbox dan radio terpilih kini memakai `--primary`, sama dengan switch. Sebelumnya `#5088ee`.
- **Badge:** `StatusBadge` solid `neutral` sebelumnya biru primary, kini `--vd-ink-2`. Putih hardcoded diganti `--vd-ink-inverse`.
- **Status dot:** titik koneksi, printer, notifikasi, dan aktivitas memakai hijau, lime, merah, dan amber di luar palet (`#7bc043`, `#b9e15a`, `#10b981`, `#ff5a4f`, `#ef4444`, `#f2b33d`, `#94a3b8`). Kini memakai skala `StatusIndicator`: `--tds-g500`, `--tds-o500`, `--tds-r500`, `--tds-n400`.
- **Bug tersembunyi:** `--color-success-action` tidak pernah didefinisikan. Fallback-nya `#10b981` (emerald) selalu terpakai di pill aktivitas. Kini memakai `--color-success-foreground`.
- **Sisa palet lama:** glow lime/violet Velodrome lama di hero Shift, halo PIN login, dan pill dashboard diganti Blue Ribbon/Lavender atau `--primary`.
- **Notice:** `notice-warning` belum punya gaya, sekarang ada. `notice-info` kini memakai token info.
- **Nilai warna langsung:**
  - 844 fallback warna lama di `var(--token, #hex)` dihapus. Nilainya sudah usang, misalnya `#111111` padahal ink saat ini `#112444`. Semua token terdefinisi (audit: 0 undefined).
  - Pemisah `#f0f1f3` / `#d1d5db`, catatan pesanan `#8a4f00` / `#6b3c00`, dan gradien hero dashboard dipetakan ke token semantik.
- **Target sentuh:** `FilterChip` (40/32px) dan tombol tutup dialog (40px) dinaikkan ke 44px.

## Pengecualian yang dipertahankan

- Chip ikon topbar (koneksi, notifikasi, status shift) tetap punya garis tipis `--vd-track`. Permukaan putihnya nyaris sama dengan kanvas `#f3f7fc`, jadi garis membantu membedakan kontrol.
- Kotak unggah `FileUpload` tetap bergaris putus-putus sebagai penanda area unggah.
- Kertas struk dan cetak laporan tetap tinta gelap di atas putih dengan warna literal.
- Warna metode pembayaran di grafik Shift (`#2f333a`, `#15803d`) termasuk palet grafik dan berada di luar lingkup.
- Status sukses memakai keluarga Calypso, bukan hijau, karena palet pemilik tidak punya hijau. Ikon centang selalu menyertainya.
- `FilterChip` tak terpilih tetap bergaris tipis karena chip filter memerlukan batas.

## Verifikasi

- **OS gelap (CDP `prefers-color-scheme: dark`) + `pos:theme=dark` + cookie `pos_theme=dark`:**
  - Rute `/`, `/offline`, `/pesan/...`, 404, dan `/dev/design-system` tetap terang: `data-theme=light`, `color-scheme: light`, meta `only light`, kanvas `#f3f7fc`.
  - Preferensi lama terhapus setelah dimuat.
- **Audit tombol dan kontras teks runtime:**
  - 1440 dan 820: 12 layar Admin Toko dan Kasir.
  - 390: 8 layar, ditambah dialog edit menu, sheet aksi baris, konfirmasi hapus, keranjang, dan pembayaran.
  - Hasil: tidak ada teks di bawah 4.5:1. Sisa temuan adalah positif palsu: label di atas lensa aktif, dan label grup sidebar yang sengaja transparan saat diciutkan.
- **Fokus keyboard di dialog konfirmasi:** outline `2px #1d65f3` offset 2px pada `danger-solid` dan `secondary`. Fokus tetap terkunci di dialog.
- **Hover dan tekan (PASS, Chrome headless dengan input mouse otomatis):** pada galeri, primary berubah dari `#1d65f3` ke `#154fc4`, secondary dari `#e8f1ff` ke `#cee2ff`. Tertiary dan invert memiliki isi hover dan tekan berbeda. Destructive dan danger-solid memakai `brightness(0.95)` saat hover dan `0.9` saat ditekan. `ActionLink` tetap bergaris bawah. BrowserOS Neo tidak mempertahankan `:hover` saat pengukuran, sehingga hasil hover diambil dari Chrome terisolasi, bukan mouse fisik.
- **Super Admin (BrowserOS Neo, fixture lokal dengan TOTP):** panel, detail klien, Tambah klien, dan Tiket bantuan dibuka tanpa menjalankan aksi admin. `Hapus QRIS`, `Tangguhkan`, dan `Cabut sesi akun` tampil destruktif. `Tutup atas permintaan pemilik` sebelumnya tampil sebagai aksi pendamping; kini memakai `destructive` karena menutup organisasi.
- **Toast (PASS, BrowserOS Neo):** target aksi contoh terukur setinggi 44px dengan teks `#154fc4` pada putih. Memilih `Lihat detail outlet` menutup toast dan membuka dialog `Detail Outlet`.
- **NOT TESTED:** APK di perangkat fisik.
