# Checkpoint sesi lokal — 25 November 2026

Baseline: commit `3641f05` (`main`). Semua perubahan lokal, **belum di-commit, belum di-push, belum di-deploy**. Patch lengkap working tree: `output/checkpoints/2026-11-25-ui-polish.patch` (diabaikan Git; pulihkan dengan `git apply`).

## Tujuan

Polish UI/UX Posmivo per halaman memakai skill antislop + better-* (mode antislop: DURING). Halaman pertama: **Ringkasan/Beranda** (ponsel, tablet, desktop).

## Selesai sebelum sesi ini (lokal)

- Migrasi ke komponen v8: `KpiSummaryCard`, `V8DataTable`, `SegmentedTabs variant="outline"` (+`panelId`), `V8Button`.
- Hapus dead code: `summary-card.tsx`, `summary-card.module.css`, CSS tak terpakai; dependensi `class-variance-authority` dilepas.
- Ditunda: migrasi `Modal`→`V8Dialog` dan `Field`→`V8FormField` (v8 belum punya swipe-dismiss, fullscreen mobile, varian header, tombol kembali, validasi).

## Polish Ringkasan (sesi ini)

- `dashboard-analytics.tsx`: kartu KPI tanpa periode pembanding menampilkan "Belum ada pembanding" (tidak lagi "Belum terukur" + "vs periode lalu"); placeholder `—` pertumbuhan grafik menjadi "Belum terukur"; empty state "Menu terlaris" memakai ilustrasi Zenith (`Illustration kind="orders" compact`).
- `dashboard-activity.tsx`: status pesanan memakai `StatusBadge` (lunas=success, belum lunas=warning, dibatalkan=critical, lainnya=neutral); CSS `.activityStatus` dihapus.
- `components/v8/card-kpi.tsx`: `unit` sebaris dengan angka.
- `dashboard.module.css`: tracking heading memakai `--v8-type-section-title-tracking`; `h3` kondisi tracking 0; `.empty` grid terpusat, `max-width: 36ch`.
- Backup sebelum polish: `/private/tmp/opencode/pre-home/`.

## Verifikasi

- `pnpm lint` (tsc) lulus; vitest 40 berkas / 209 tes lulus; `next build` lulus.
- Overflow horizontal 0 di 320/360/834/1440; fokus keyboard outline 3px, target 44–51px.
- Belum: grafik dengan data (akun lokal tanpa penjualan), klik "Lihat 30 hari terakhir"/baris pesanan/Lihat shift-stok-menu, zoom 200%, 1024px, screenshot ulang ponsel 390.

## Lanjut

1. Selesaikan click-through + zoom 200% + 1024px Ringkasan.
2. Pindah ke halaman berikutnya (urutan nav: Kasir, Pesanan, Shift & kas, Menu & resep, Persediaan, Laporan, Tim & akses, Pengaturan, Jejak).

## Konteks

- Dev server: `NEXT_DIST_DIR=.next-dev API_URL=http://127.0.0.1:4000 pnpm --filter @pos/web exec next dev --port 3100` (sudah berjalan di :3100; API :4000). Jangan pakai port 3000.
- BrowserOS neo: page `633`, session `7ad05f52-b5d8-4992-97f9-62dafc1e5368`.
- Jangan sentuh: `apps/web/next-env.d.ts`, `AUDIT_REPORT.md`, `screenshots/`, `tiket.com.apks`, foto produk Kasir beku, ilustrasi hero Beranda mobile.
