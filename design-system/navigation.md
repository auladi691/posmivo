# Navigasi & Application Shell — HalmitPOS

Seluruh navigasi aplikasi dikelola terpusat oleh shell di [apps/web/app/page.tsx](../apps/web/app/page.tsx), [apps/web/components/design-system/floating-dock.tsx](../apps/web/components/design-system/floating-dock.tsx), [apps/web/components/design-system/app-menus.tsx](../apps/web/components/design-system/app-menus.tsx), dan [apps/web/app/velodrome.css](../apps/web/app/velodrome.css). Halaman individual tidak membuat navigasi terpisah.

## 1. Pola Navigasi per Kelas Layar

| Kelas Layar | Rentang Lebar | Navigasi Utama | Menu Sekunder & Outlet |
| :--- | :--- | :--- | :--- |
| **Desktop** | `>= 1200px` | Sidebar mengambang `.vdSidebar` (`264px`, dapat diciutkan `80px`) dengan grup Utama, Operasional, Laporan & Sistem | Pemilih outlet di bagian atas sidebar; akun di footer sidebar |
| **Tablet** | `768px–1199px` | Dock bawah (`FloatingLiquidDock`) secara bawaan atau sidebar kiri ringkas dengan ikon dan label | Dock membuka `TabletMorePopover`. Sidebar menampilkan semua tujuan yang diizinkan. Pemilih outlet tetap tersedia di header tablet. |
| **Ponsel** | `< 768px` | Floating liquid glass dock ringkas di bawah (perilaku scroll normal tanpa animasi mengecil yang patah-patah) | `MobileMoreMenuSheet` (bottom sheet native `<dialog>`) berisi outlet aktif, grid ikon menu tanpa kotak & tanpa indikator ceklis, `ThemeSwitcher`, dan keluar |

## 2. Status Aktif & Konsistensi

**Pengaturan → Profil & identitas → Navigasi tablet** tersedia pada semua ukuran layar dan menyimpan pilihan **Menu bawah** atau **Menu samping** di browser atau WebView perangkat. Perubahan tata letak berlaku langsung pada lebar tablet, termasuk setelah rotasi selama lebar masih dalam rentang tablet.

Saat layar pendek, seluruh panel sidebar desktop dan tablet dapat digulir. Merek, daftar menu, dan akun berbagi satu area gulir agar gestur yang dimulai di bagian mana pun bekerja.

- Item aktif pada desktop sidebar menggunakan lingkaran ikon berwarna `--primary` dengan ikon `--primary-foreground`.
- Item aktif pada mobile/tablet dock menggunakan pil solid `--mobile-nav-active-bg` (`--primary`) dengan ikon dan label `--mobile-nav-active-fg` (`--primary-foreground`) agar kontras tinggi di Light dan Dark.
- Item aktif di dalam `MobileMoreMenuSheet` dan `TabletMorePopover` memakai lingkaran ikon solid primer tanpa indikator ceklis tambahan.

## 3. Navigasi Sekunder & Overlay

- **Tab halaman**: `SegmentedTabs` berbentuk kapsul pill dengan indikator aktif jelas dan navigasi panah keyboard.
- **Popover topbar**: Koneksi/printer membuka dialog terpusat pada `>= 768px` dan panel adaptif di ponsel; Notifikasi membuka popover mengambang dari ikon lonceng dengan tab Semua/Belum dibaca/Perangkat.
- **Filter peran**: Seluruh tujuan navigasi disaring berdasarkan izin peran (`can()`), feature flag (`has()`), dan status offline.
