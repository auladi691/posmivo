# Matriks verifikasi tampilan Terang (Posmivo)

Posmivo hanya memakai mode Terang ([design-system/themes.md](../design-system/themes.md)). Uji kondisi berikut di BrowserOS Neo pada setiap perubahan UI.

## 1. Kondisi wajib

| Kondisi | Konfigurasi uji | Kriteria lulus |
| :--- | :--- | :--- |
| **Default** | Tanpa preferensi tersimpan, OS terang | `data-theme="light"`, kelas `.light`, kanvas `#f3f7fc`, kartu `#ffffff`, teks `#112444`, kontras >= 4.5:1 |
| **OS gelap** | OS `prefers-color-scheme: dark` | Tetap Terang di semua rute, termasuk 404, `/offline`, `/pesan/[outletId]`, dan `/receipt/[id]`. Tidak ada blok gelap atau auto-darkening |
| **Preferensi lama di localStorage** | `pos:theme` bernilai `dark` atau `system` | Tetap Terang, lalu kunci `pos:theme` terhapus setelah dimuat |
| **Cookie lama** | Cookie `pos_theme=dark` | Tetap Terang sejak render pertama, lalu cookie kedaluwarsa |
| **Muat ulang** | `page.reload()` setelah kondisi di atas | Tetap Terang tanpa kilatan gelap |
| **Cetak** | `@media print` dan kertas `.receipt` | Tinta gelap di atas kertas putih |

## 2. Pemeriksaan tambahan

1. Tidak ada pemilih tema di mana pun: Pengaturan, `MobileMoreMenuSheet`, `TabletMorePopover`, dan `/dev/design-system`.
2. `<meta name="color-scheme" content="only light">` ada di `<head>`.
3. Cakupan: navigasi (sidebar, topbar, dock), formulir, tabel, badge, grafik (`Ringkasan`, `Laporan`), dialog, popover, toast, Login, dan `/offline`.
