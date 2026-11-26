> **Diganti Velodrome (2026-11-26).** Isi di bawah adalah arsip Passport/TDS dan tidak berlaku lagi. Acuan aktif: [../DESIGN.md](../DESIGN.md).

# Navigasi & Layout Responsif — Mobile, Tablet & Desktop

> **Status: Acuan Resmi & Aktif.** Posmivo mengadaptasi shell navigasi dan overlay secara otomatis untuk tiga kelas layar utama: **Mobile (`< 768px`)**, **Tablet (`768px–1199px`)**, dan **Desktop (`>= 1200px`)**.

---

## 1. Breakpoint Utama

| Kelas Layar | Rentang Lebar | Pola Navigasi Utama | Pola Overlay |
| :--- | :--- | :--- | :--- |
| **Mobile** | `< 768px` (uji `320px`, `360px`, `390px`) | Docked Bottom Bar + tombol tengah **Kasir** terangkat + `MobileMoreMenuSheet` | `V8BottomSheet` (`16px` top radius) |
| **Tablet** | `768px–1199px` (uji `768×1024`, `834×1194`, `1024×768`, `1194×834`) | Floating Bottom Dock (`GlassTabletDock`) + `TabletMorePopover` | `V8Dialog` / `V8SideSheet` |
| **Desktop** | `>= 1200px` (uji `1440×900`) | Sidebar Kiri Bergrup (`GlassDesktopSidebar`) | `V8Dialog` / `V8SideSheet` |

---

## 2. Aturan Beranda & Navigasi Mobile (`< 768px`)

1. **Top Bar Beranda (Non-Sticky & Transparan)**:
   - Pada tab Beranda mobile, `MobileTopAppBar` (`variant="home"`, `sticky={false}`) bersifat transparan dan ikut bergulir mulus bersama hero Zenith (`mobile-home-hero.png` full-bleed dari `y = 0` tanpa pemotongan vertikal).
   - Isi hero ringkas dan ramah tanpa avatar berlebih: sapaan waktu → nama pengguna → status outlet aktif (misalnya `● Cila Store siap melayani`).
2. **Pemisahan Menu Tanpa Duplikasi**:
   - **Akses cepat (4 item)**: `Kasir`, `Pesanan`, `Shift`, `Ekspor`.
   - **Grid layanan 4×2 (8 item)**: `Menu`, `Stok`, `Laporan`, `Tim`, `Aturan`, `Aktivitas`, `Perangkat`, `Semua`.
   - Seluruh ikon layanan pada Akses cepat, Grid 4×2, dan bottom sheet **Semua menu** menggunakan `ZenithServiceIcon` (`38×38px` di dalam sheet) agar seragam.
3. **Ganti Outlet di Dalam `Semua menu`**:
   - Pemilih outlet tidak ditempatkan di hero Beranda agar area atas tetap lega; ganti outlet ditempatkan di bagian atas bottom sheet **Semua menu** (`MobileMoreMenuSheet`).
4. **Bottom Navigation Docked**:
   - Menempel rata di bawah dengan menghormati `env(safe-area-inset-bottom)`, target sentuh nyaman `>= 44px`, dan tombol **Kasir** terangkat di posisi tengah.

---

## 3. Aturan Tablet (`768px–1199px`) & Desktop (`>= 1200px`)

- **Tablet**: Memakai `GlassTabletDock` mengambang di bagian bawah layar dan `TabletMorePopover` untuk tujuan tambahan. Halaman **Kasir** masuk ke layout split dua panel mulai `960px` dengan ruang aman terhadap dock.
- **Desktop**: Memakai `GlassDesktopSidebar` di kiri dengan pengelompokan logis (Operasional, Katalog & Stok, Analitik & Sistem), pemilih outlet di area kerja/sidebar, dan topbar kontekstual ringkas.
- **Peran & Izin**: Menu yang tampil selalu difilter oleh permission, feature flag, dan status offline; default tab awal mengikuti peran (`Kasir` → Kasir, `Staf/Pelayan` → Pesanan, `Pemilik/Manajer` → Beranda).

---

## 4. Navigasi Sekunder (Passport)

- **Tabs**: `SegmentedTabs` mendukung gaya segmented dan underline Passport (`3px` garis bawah `--tds-b400`, dukungan badge hitungan).
- **Breadcrumb, Pagination & Stepper**: Gunakan `V8Breadcrumb`, `V8Pagination`, dan `V8Stepper` dari `@/components/v8` untuk alur bertingkat dan daftar panjang.
