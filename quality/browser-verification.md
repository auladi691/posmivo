# Prosedur Verifikasi Wajib BrowserOS Neo — HalmitPOS

**BrowserOS Neo** (`browseros-neo`) adalah lingkungan utama wajib untuk verifikasi visual dan interaksi nyata HalmitPOS. Kompilasi sukses, typecheck lulus, atau pembacaan source code tidak pernah menggantikan inspeksi hasil render langsung.

## 1. Aturan Keamanan Sesi Browser

- Selalu buka halaman di tab baru milik sesi agen (`browser.open(...)`) dan tutup tab agen setelah selesai.
- Jangan menyentuh, menutup, atau mengubah tab milik pengguna.
- Jangan membuat transaksi sungguhan, mengubah pengaturan produksi, menutup shift, atau mencetak fisik hanya demi verifikasi UI.
- Gunakan data lokal deterministik; jangan mengekspos kredensial atau data pelanggan ke laporan.

## 2. Alur Sebelum dan Sesudah Perubahan

### Sebelum Perubahan Visual
1. Pastikan API (`http://127.0.0.1:4000/v1/ready`) dan Web (`http://localhost:3000/`) mengembalikan HTTP `200`.
2. Buka rute yang akan diubah di BrowserOS Neo, tangkap screenshot baseline, dan catat viewport, orientasi, tema, serta cacat awal.

### Loop Verifikasi & Perbaikan Berkelanjutan
1. **Implement**: Terapkan perubahan paling koheren pada token/komponen/layout.
2. **Render**: Muat ulang atau buka ulang halaman di BrowserOS Neo dan pastikan kode terbaru terpasang.
3. **Inspect & Interact**: Uji navigasi, filter, dialog, sheet, switcher tema, fokus keyboard, dan perubahan orientasi/viewport.
4. **Critique**: Tinjau screenshot aktual terhadap [DESIGN.md](../DESIGN.md), [device-matrix.md](device-matrix.md), dan [theme-verification.md](theme-verification.md).
5. **Correct**: Perbaiki akar masalah pada token/komponen bersama.
6. **Reverify & Regression**: Verifikasi ulang halaman terkait beserta seluruh konsumen komponen bersama hingga tidak ada cacat in-scope yang tersisa.

## 3. Penyimpanan Bukti Visual

Simpan screenshot aktual di bawah `artifacts/ui-verification/` (diabaikan `.gitignore`) dengan penamaan deskriptif:

```text
artifacts/ui-verification/
├── baseline/
├── dashboard/
├── cashier/
├── orders/
├── shifts/
├── catalog/
├── inventory/
├── reports/
├── team/
├── settings/
├── audit/
├── login/
├── design-system/
└── verification-report.md
```

Contoh penamaan berkas: `cashier-mobile-390x844-portrait-dark.jpg`, `settings-desktop-1440x900-system-dark.jpg`.

## 4. Penanganan Blocker

Jika BrowserOS Neo tidak tersedia atau satu uji tertentu tidak didukung oleh lingkungan browser:
- Catat penyebab teknis persisnya.
- Tandai kasus terkait sebagai `BLOCKED` (jangan pernah `PASS`).
- Jangan menyebut emulasi viewport sebagai pengujian perangkat fisik.
