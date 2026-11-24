# Checkpoint Posmivo POS (17 November 2026)

Checkpoint sesi lokal atas permintaan pengguna (`save session`). Seluruh perubahan pada sesi 16 hingga 17 November 2026 berada di working tree lokal (`HEAD` saat ini `a5ec611`), belum di-commit, belum di-push, dan belum di-deploy ke server.

## Rangkuman Perubahan Utama

1. **Penyelarasan tata letak, header action, dan ruang scroll lintas halaman**:
   - Penyelerasan posisi kontrol toolbar kiri/kanan pada halaman utama (`Ringkasan`, `Menu & resep`, `Persediaan`, `Pesanan`, `Laporan`, `Shift & kas`, `Tim & akses`, `Jejak aktivitas`), penghapusan sort tambahan di dalam tabel yang tidak diminta, dan penyesuaian area scroll agar tidak menyisakan ruang kosong berlebih di bagian bawah viewport.
   - Halaman **Kasir** dan **Pengaturan** serta API/database/auth/perutean/bridge Android/printer tetap dipertahankan tanpa perubahan fitur.
2. **Hapus pencarian di kartu Menu terlaris (`Ringkasan`)**:
   - Menghapus state pencarian, fungsi penyaringan lokal, serta kotak pencarian pada kartu `Menu terlaris` di `apps/web/app/dashboard-analytics.tsx`, gaya terkait di `apps/web/app/dashboard.module.css`, dan memperbarui pengujian di `apps/web/app/dashboard-analytics.test.tsx`.
3. **Hapus seluruh titik dekoratif di sebelah kiri judul kartu dan seksi**:
   - Menghapus pseudo-elemen bulat `8px` (`::before`) pada `.panelHeading h2`, `.operationHeading h2` (`apps/web/app/dashboard.module.css`), `.sectionTitle h2`, `.shiftDetailSection h2`, `.reportSection > h2`, dan `.teamSectionHeading` (`apps/web/app/styles.css`).
   - Indikator status fungsional (`ShiftStatusPill`, indikator koneksi topbar, dan dot pada lencana `Perlu perhatian`) tetap dipertahankan. `docs/design-system.md` turut diperbarui.
4. **Seimbangkan bentuk kapsul pembanding `vs` di atas `Ringkasan`**:
   - Menyelaraskan `.periodMeta` dan `.comparisonBadge` (`apps/web/app/dashboard.module.css`) ke tinggi `44px` (`--touch-target`), radius kapsul penuh, padding horizontal, latar `--color-background-well`, border `--color-border-strong`, skala teks `--text-small`, serta `tabular-nums` agar seimbang dengan pemicu `DateRangePicker` pada desktop, tablet, dan ponsel.
5. **Motion terfokus pada kemunculan grafik saat klik menu dan kontrol interaksi**:
   - Halaman non-kasir (`apps/web/app/page.tsx`), kartu KPI dan panel di `dashboard-analytics.tsx`, kartu kondisi/riwayat di `inventory.tsx`, antrean/shift di `sales.tsx`, serta kartu KPI/tab di `settings.tsx` dan `.reportChartSection` di `report-trend-chart.tsx` tampil langsung tanpa efek fade/slide saat membuka halaman atau berpindah tab.
   - `apps/web/app/dashboard-analytics.tsx` melepaskan `initial={false}` dari `<AnimatePresence>` (diganti state `animateGraphPanel` khusus kolom grafik ketika switch `Tampilkan grafik` ditekan) agar `DashboardChart` di `apps/web/app/dashboard-chart.tsx` selalu menjalankan sapuan klip kiri ke kanan (`520ms`, jeda `60ms`, `MOTION_EASE` dari `apps/web/app/motion-presets.ts`) saat menu `Ringkasan` dibuka maupun saat metrik/periode diganti.
   - `apps/web/app/report-trend-chart.tsx` memakai pola sapuan klip kiri ke kanan (`520ms`, jeda `60ms`) yang selaras bersama animasi kurva Recharts di `apps/web/app/report-area-chart.tsx`, menghormati `MotionConfig reducedMotion="user"` dan `prefers-reduced-motion`.
   - `apps/web/app/dashboard-area-chart.tsx` dan `apps/web/.next` (`root:staff`) tidak diubah.
6. **Pelindung test environment WAAPI**:
   - `apps/web/vitest.setup.ts` (terdaftar di `apps/web/vitest.config.mts`) menangani promise `Animation.finished` milik `happy-dom` ketika animasi `Motion` dibatalkan secara sinkron saat komponen di-unmount di pengujian unit.

## Status Verifikasi Terakhir (Setelah Edit Kode Akhir)

- `pnpm --filter @pos/web typecheck` dan `pnpm --filter @pos/web lint` (`tsc -p tsconfig.json --noEmit`): lulus tanpa galat.
- `pnpm --filter @pos/web test`: `37` berkas tes, `198` tes lulus, `0` gagal, `0` dilewati.
- `NEXT_DIST_DIR=.next-audit-fix-build pnpm --filter @pos/web build && rm -rf apps/web/.next-audit-fix-build`: lulus kompilasi Turbopack Next.js `16.3.8` (`Compiled successfully in 4.6s`).
- Pemeriksaan langsung di BrowserOS neo (`http://localhost:3001/`):
  - Penelusuran menu `Ringkasan` (`30 hari`) langsung dari menu `Pesanan` memastikan sapuan `clipPath` grafik berjalan bertahap dari `inset(0px 100% 0px 0px)` (`opacity: 0.00`) menuju `inset(0px 8.34482% 0px 0px)` (`opacity: 0.92`) hingga `inset(0px 0% 0px 0px)` (`opacity: 1.00`), dengan `.pageContent` tetap statis (`opacity: 1`, `transform: none`).
  - Memunculkan grafik `Laporan` (`30 hari`) memastikan sapuan `clipPath` berjalan bertahap dari `inset(0px 100% 0px 0px)` (`opacity: 0.00`) menuju `inset(0px 5.67849% 0px 0px)` (`opacity: 0.94`) hingga `inset(0px 0% 0px 0px)` (`opacity: 1.00`).
  - Pemeriksaan elemen pada putaran sebelumnya juga mengonfirmasi `0` pencarian di `Menu terlaris`, `0` titik dekoratif `::before` pada judul, tinggi kapsul `vs` `44px`, dan `ovX: 0`.
- Batas yang belum diuji ulang setelah pembaruan sapuan grafik terakhir: toggle `prefers-reduced-motion: reduce` langsung di BrowserOS, screenshot tablet/ponsel sesudah pembaruan sapuan grafik terakhir, serta perangkat fisik Android/printer.

## Working Tree dan Panduan Melanjutkan

- Status git lokal (`HEAD` `a5ec611`) memuat perubahan UI pada `apps/web/app/` (termasuk `motion-presets.ts`, `report-area-chart.tsx`, `report-trend-chart.tsx`, `vitest.setup.ts`, `vitest.config.mts`), dokumentasi (`SESSION.md`, `docs/design-system.md`, `docs/UI_UX_AUDIT_2026-11-16.md`, `docs/SESSION_CHECKPOINT_2026-11-17.md`), serta arsip `docs/ui-screenshots-2026-11-16/` dan `output/`. Jangan menjalankan `git reset`, `git clean`, atau `git checkout` tanpa izin eksplisit.
- Server dev lokal `@pos/web` (`task-403`: `NEXT_DIST_DIR=.next-dev pnpm --filter @pos/web exec next dev -p 3001`) tercatat masih berjalan pada waktu penyimpanan sesi ini; tetap periksa proses jika melanjutkan di sesi baru.
- Saat menjalankan `next build` lokal, gunakan `NEXT_DIST_DIR` tersendiri agar tidak menyentuh `apps/web/.next` (`root:staff`).
- Acuan wajib sebelum perubahan UI berikutnya: `AGENTS.md`, `docs/design-system.md`, `docs/design-direction.md`, `docs/references/posmivo-primary-ui/`, serta skill `.agents/skills/` dan aturan Anti Slop `during`.
