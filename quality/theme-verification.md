# Matriks Verifikasi Tema (Light, Dark, System) — HalmitPOS

Setiap rute dan komponen bersama wajib diuji secara eksplisit pada empat kondisi tema berikut di BrowserOS Neo, bukan hanya Light dan Dark terpisah.

## 1. Kondisi Wajib

| Kondisi | Konfigurasi Uji | Kriteria Lulus |
| :--- | :--- | :--- |
| **Light** | Preferensi `Terang` (`light`) | `data-theme="light"`, kelas `.light`, kanvas `#ECECEE`, kartu `#FFFFFF`, teks `#111111`, kontras >= 4.5:1 |
| **Dark** | Preferensi `Gelap` (`dark`) | `data-theme="dark"`, kelas `.dark`, kanvas `#111215`, kartu `#191B20`, teks `#F3F4F6`, tidak ada blok putih tertinggal, kontras >= 4.5:1 |
| **System -> Light** | Preferensi `Sistem` (`system`) + OS `prefers-color-scheme: light` | `data-theme-mode="system"`, `data-theme="light"`, preferensi tetap `'system'` |
| **System -> Dark** | Preferensi `Sistem` (`system`) + OS `prefers-color-scheme: dark` | `data-theme-mode="system"`, `data-theme="dark"`, bereaksi langsung saat media scheme berubah tanpa mengubah preferensi menjadi `'dark'` |

## 2. Skenario Interaksi Tema Wajib

1. **Default pengguna baru**: Tanpa `pos:theme` tersimpan, aplikasi otomatis memakai `'system'` dan mengikuti `prefers-color-scheme` OS.
2. **Perpindahan langsung**: `Terang -> Gelap`, `Gelap -> Terang`, `Gelap -> Sistem`, dan perubahan OS `prefers-color-scheme` saat mode `Sistem` aktif.
3. **Persistensi reload**: Pilihan tersimpan di `localStorage` (`pos:theme`) dan cookie (`pos_theme`), bertahan setelah `page.reload()` tanpa flash tema yang salah.
4. **Preservasi state**: Mengganti tema saat keranjang Kasir berisi item, filter Pesanan aktif, atau dialog terbuka tidak menghapus state dan tidak memuat ulang halaman.
5. **Independensi cetak**: Permukaan kertas struk `.receipt` dan `@media print` tetap ink-on-white baik di mode Light maupun Dark.
6. **Cakupan lengkap**: Verifikasi navigasi (sidebar, topbar, floating liquid glass dock, `MobileMoreMenuSheet`, `TabletMorePopover`), formulir, tabel, badge, grafik (`Ringkasan`, `Laporan`), dialog/popover/toast, Login, `/offline`, dan `/dev/design-system`.
