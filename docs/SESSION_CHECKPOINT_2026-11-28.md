# Checkpoint Sesi Lokal Posmivo (28 November 2026)

Dokumen ini menyimpan status lengkap pekerjaan lokal agar agen AI berikutnya bisa langsung melanjutkan tanpa mengulang audit atau kehilangan konteks.

- **Workspace:** `/Users/definiteuxd/Documents/PosMivo`
- **Branch & HEAD baseline:** `main` (`3bc9eb8`, `2026-11-27` - `feat(ui): revamp login, navigation, and all operational pages under Velodrome`)
- **Status Git:** Seluruh perubahan masih **lokal dan belum di-stage/commit/push/deploy** (sesuai batas aturan kerja lokal).
- **Status Server Lokal saat disimpan:**
  - API: `http://127.0.0.1:4000` (`GET /v1/ready` -> `200`)
  - Web: `http://localhost:3000` (`NEXT_DIST_DIR=.next-local-dev`, `GET /dev/design-system` -> `200`)
- **Status BrowserOS Neo saat disimpan:** Semua tab milik sesi agen sudah ditutup bersih; sesi login pengguna tidak disentuh.

## 1. Wajib Dibaca Agen Penerus Sebelum Mengubah Apa Pun

1. [AGENTS.md](../AGENTS.md) dan [apps/web/AGENTS.md](../apps/web/AGENTS.md)
2. [DESIGN.md](../DESIGN.md) dan [BRAND_GUIDELINES.md](../BRAND_GUIDELINES.md)
3. Skill penjaga proyek: [design-system-guardian](../.agents/skills/design-system-guardian/SKILL.md)
4. Standar QA & verifikasi: [quality/acceptance-criteria.md](../quality/acceptance-criteria.md)
5. Laporan bukti visual & matriks cakupan sesi ini (lokal, diabaikan Git): `artifacts/ui-verification/verification-report.md`

## 2. Ringkasan Pekerjaan yang Sudah Selesai (Lokal)

### A. Sumber Kebenaran Tunggal & Dokumentasi

- Merestrukturisasi dan menyelaraskan dokumen otoritatif: [AGENTS.md](../AGENTS.md), [DESIGN.md](../DESIGN.md), [BRAND_GUIDELINES.md](../BRAND_GUIDELINES.md), [README.md](../README.md), [docs/architecture.md](./architecture.md), [docs/business-rules.md](./business-rules.md), [docs/development.md](./development.md), [docs/SPEC_APLIKASI.md](./SPEC_APLIKASI.md), [design-references/README.md](../design-references/README.md), dan banner arsip pada [SESSION_REDESIGN.md](../SESSION_REDESIGN.md).
- Mengonsolidasikan kontrak `design-system/`: [foundations.md](../design-system/foundations.md), [design-tokens.md](../design-system/design-tokens.md), [components.md](../design-system/components.md), [layout.md](../design-system/layout.md), [navigation.md](../design-system/navigation.md), [responsive.md](../design-system/responsive.md), [interactions.md](../design-system/interactions.md), [accessibility.md](../design-system/accessibility.md), [themes.md](../design-system/themes.md), [content-guidelines.md](../design-system/content-guidelines.md), [TONE_OF_VOICE.md](../design-system/TONE_OF_VOICE.md), dan [ASSETS.md](../design-system/ASSETS.md) (7 file arsip Passport lama dihapus; nilai hex Light/Dark diselaraskan persis dengan token WCAG di `apps/web/app/tokens.css`).
- Membuat paket standar QA di `quality/`: [ui-audit.md](../quality/ui-audit.md), [browser-verification.md](../quality/browser-verification.md), [device-matrix.md](../quality/device-matrix.md), [theme-verification.md](../quality/theme-verification.md), [visual-regression.md](../quality/visual-regression.md), [testing.md](../quality/testing.md), dan [acceptance-criteria.md](../quality/acceptance-criteria.md).
- Membuat skill lokal proyek [design-system-guardian](../.agents/skills/design-system-guardian/SKILL.md) dan menambahkan `/artifacts/` ke [.gitignore](../.gitignore).

### B. Pembersihan Penamaan Legacy & Konsolidasi CSS/Token

- Menggabungkan `apps/web/app/v8-tokens.css` dan `apps/web/app/design-tokens.css` ke satu otoritas `:root` tunggal di [apps/web/app/tokens.css](../apps/web/app/tokens.css) (menghilangkan 52 deklarasi token ganda).
- Merename stylesheet aktif dan memperbarui urutan impor di [apps/web/app/globals.css](../apps/web/app/globals.css):
  - `v8-components.css` -> [apps/web/app/shared-components.css](../apps/web/app/shared-components.css)
  - `mobile-v4.css` -> [apps/web/app/responsive-mobile.css](../apps/web/app/responsive-mobile.css)
  - `cashier-pilot.css` -> [apps/web/app/cashier.css](../apps/web/app/cashier.css)
- Memindahkan direktori & test ke penamaan berbasis tujuan:
  - `apps/web/components/v8/` -> `apps/web/components/design-system/`
  - `apps/web/lib/v8/` -> `apps/web/lib/design-system/`
  - `v8-foundation.test.tsx` -> [apps/web/lib/design-system/foundation.test.tsx](../apps/web/lib/design-system/foundation.test.tsx)
  - `passport-components.test.tsx` -> [apps/web/lib/design-system/components.test.tsx](../apps/web/lib/design-system/components.test.tsx)
- Memigrasikan seluruh ekspor/impor TypeScript lintas 45 file:
  - `V8RootProviders` -> `DesignSystemProviders`, `V8Button` -> `Button`, `V8IconButton` -> `IconButton`, `V8DataTable` -> `DataTable`, `V8EmptyBlock` -> `EmptyBlock`, `V8Pagination` -> `Pagination`, `V8ToastViewport` -> `ToastViewport`, semua simbol `V8*` lain ke nama bersih.
  - `ZenithServiceIcon` -> `MobileServiceIcon`.
  - `v8Transitions`/`v8Variants`/`V8_DURATION`/`V8_EASE` -> `dsTransitions`/`dsVariants`/`DS_DURATION`/`DS_EASE`.
  - `BRAND_BLUE_LIGHT_THEME`/`BRAND_BLUE_DARK_THEME` -> `VELODROME_LIGHT_THEME`/`VELODROME_DARK_THEME`.
- Menyelesaikan 11 CSS custom property yang sebelumnya undefined lintas komponen & stylesheet (0 undefined CSS vars dari 36 file yang diaudit).

### C. Mode Tampilan Terang, Gelap, dan Sistem + Perbaikan Visual, A11y & Anti-Slop

- Mengaktifkan `THEME_MODE_ENABLED = true` (terpisah dari `APPEARANCE_CUSTOMIZATION_ENABLED = false`) di [apps/web/app/brand-theme.ts](../apps/web/app/brand-theme.ts).
- Menerapkan default `system`, skrip pre-paint tanpa FOUC di [apps/web/app/layout.tsx](../apps/web/app/layout.tsx), sinkronisasi live `prefers-color-scheme`, persistensi `localStorage` (`pos:theme`) + cookie (`pos_theme`) di [apps/web/lib/design-system/theme.tsx](../apps/web/lib/design-system/theme.tsx), kontrol instan `Terang | Gelap | Sistem` di [apps/web/app/settings.tsx](../apps/web/app/settings.tsx) dan [apps/web/components/design-system/app-menus.tsx](../apps/web/components/design-system/app-menus.tsx), logo inverse dark, serta adaptasi dark Recharts di [apps/web/app/dashboard-area-chart.tsx](../apps/web/app/dashboard-area-chart.tsx) dan [apps/web/app/report-area-chart.tsx](../apps/web/app/report-area-chart.tsx).
- Memperbaiki seluruh temuan nyata dari audit BrowserOS Neo, Chromium terisolasi, dan Anti-Slop (`after + during`):
  - React hydration mismatch pada `<main>` saat `System -> Dark` reload (`theme.tsx`, `pin-login.tsx`, `page.tsx`, `pin-login.test.tsx`).
  - React 19 + `motion/react` hydration mismatch pada `prefers-reduced-motion: reduce` di [apps/web/components/design-system/button.tsx](../apps/web/components/design-system/button.tsx) (mendelegasikan ke `<MotionConfig reducedMotion="user">`).
  - Kontras mode Gelap pada Kasir `.categoryCardBtn.selected`, Shift `.shiftAgeBanner` / `dd.isPositive` / `.shiftVariancePill.isMatch`, Tim `.vdMemberAvatar`, Pesanan mobile `.mobileUnpaidBanner` & `strong`, serta `Badge`/`StatusBadge`/`Banner`.
  - Target sentuh mobile (`44px`) untuk `.mobileZenithPeriodBtn`, `.mobileOrdersStagePill`, `.favBtn`, dan `Button size="sm"` (`min-h-11 xl:min-h-10`).
  - Overflow mobile `17px` -> `0px` pada `/dev/design-system` (`PageHeader` `min-w-0 max-w-full`, wrapper `overflow-x-auto`), penggantian ikon generik `Sparkles` -> `Info`, penyesuaian copy `"kamu"` + Velodrome, dimensi `width`/`height` eksplisit pada `Avatar` & `FileUpload`, serta penghapusan em-dash (`sales.tsx`).

### D. Otomatisasi Penegakan & Regresi Visual Permanen

- [scripts/audit-design-system.mjs](../scripts/audit-design-system.mjs) (`pnpm audit:design-system`): memvalidasi 34 file otoritatif, tautan relatif di seluruh file Markdown, `:root` tunggal, blok tema Light/Dark/System, 28 pasangan kontras WCAG AA, 0 undefined CSS vars, 0 file/impor legacy versioned, 0 hex drift Passport/lama, 0 em-dash di UI TSX/locales, `THEME_MODE_ENABLED = true`, dan anggaran `!important` (`234/240`).
- [scripts/visual-regression.mjs](../scripts/visual-regression.mjs) (`pnpm test:visual` dan `pnpm test:visual:update`): runner pixel-diff PNG berbasis Node + CDP tanpa dependensi baru memakai binary lokal headless Chromium (`~/Library/Caches/ms-playwright/chromium_headless_shell-1255/...`) dengan 11 baseline PNG di `tests/visual-baselines/` (Login Desktop/Tablet/Mobile Light & Dark, `/dev/design-system` Desktop/Mobile, `/offline` Desktop/Mobile) plus mode `--login-audit` untuk verifikasi toggle PIN/Email dan validasi form dalam profil terisolasi.

## 3. Status Verifikasi Terakhir (Setelah Edit Terakhir)

| Gerbang | Perintah | Status | Ringkasan Hasil |
| :--- | :--- | :--- | :--- |
| Audit Design System | `pnpm audit:design-system` | **PASS** | 34 file otoritatif, 28 pasangan kontras AA, 0 undefined CSS var, 0 legacy, 0 em-dash, 1 warning terdokumentasi (`docs/references/velodrome/README.md`) |
| Regresi Visual + Login Terisolasi | `pnpm test:visual` | **PASS** | 11/11 skenario lulus (`diff 0.000%` sampai `0.276%`, `overflowX=0`, 0 hydration error) |
| Typecheck Web | `pnpm --filter @pos/web typecheck` | **PASS** | 0 error |
| Lint Web | `pnpm --filter @pos/web lint` | **PASS** | 0 error |
| Unit & Component Test Web | `pnpm --filter @pos/web test` | **PASS** | 41/41 file, 218/218 tes lulus |
| Unit Test Contracts | `pnpm --filter @pos/contracts test` | **PASS** | 6/6 file, 55/55 tes lulus |
| Production Build Web | `NEXT_DIST_DIR=.next-verify-build pnpm --filter @pos/web build` | **PASS** | 6/6 halaman statis selesai; `.next-verify-build` dibersihkan & `next-env.d.ts` dikembalikan |
| BrowserOS Neo (10 rute auth + 40 viewport) | Verifikasi langsung via `browseros-neo` | **PASS** | Semua 10 rute terautentikasi, Light/Dark/System, zoom 200%, Escape dialog, focus ring, dan 26 tangkapan layar tersimpan di `artifacts/ui-verification/` |
| Arsip `docs/references/velodrome/README.md:30` | Edit tautan arsip `v8-tokens.css` | **BLOCKED** | Direktori dimiliki `root:staff` (`drwxr-xr-x`); tidak membypass izin OS |
| Perangkat Fisik & Printer Termal Fisik | Pengujian hardware nyata | **NOT TESTED** | Baru diuji lewat emulasi viewport; cetak fisik dilarang selama verifikasi visual |

## 4. Catatan Penting & Jebakan Lokal

1. **Jangan jalankan perintah Git mutatif tanpa izin eksplisit pengguna** (`git add`, `git commit`, `git push`, `git mv`, PR, merge, deploy).
2. **Saat pengguna nanti meminta commit (penting untuk macOS case-insensitive APFS):**
   - Di disk, `design-system/accessibility.md`, `design-system/navigation.md`, dan `design-system/themes.md` sudah huruf kecil, tetapi indeks Git masih mencatat nama huruf besar lama (`ACCESSIBILITY.md`, `NAVIGATION.md`, `THEMES.md`).
   - Sebelum commit, sinkronkan casing indeks Git agar Linux/CI tidak putus:
     ```bash
     git mv design-system/ACCESSIBILITY.md design-system/accessibility.md.tmp && git mv design-system/accessibility.md.tmp design-system/accessibility.md
     git mv design-system/NAVIGATION.md design-system/navigation.md.tmp && git mv design-system/navigation.md.tmp design-system/navigation.md
     git mv design-system/THEMES.md design-system/themes.md.tmp && git mv design-system/themes.md.tmp design-system/themes.md
     ```
   - **Jangan ikutkan** file untracked lama yang sudah ada sebelum sesi ini: `AUDIT_REPORT.md`, `gojek.apk`, `tiket.com.apks`, `screenshots/`, `v9-1-results/`, `.playwright-mcp/`, `.agents/skills-disabled-2026-11-20/`, `apps/web/public/images/illustrations.zip`.
3. **Izin `.next` lokal:** Selalu jalankan server dev memakai `NEXT_DIST_DIR=.next-local-dev` dan build verifikasi memakai `NEXT_DIST_DIR=.next-verify-build` lalu hapus direktori sementara dan pulihkan `apps/web/next-env.d.ts` jika berubah.
4. **Direktori arsip milik root:** Jika pengguna ingin menutup 1 warning tersisa di `pnpm audit:design-system`, pengguna dapat menjalankan `sudo chown -R $(whoami) docs/references/velodrome`, lalu agen mengganti `v8-tokens.css` -> `tokens.css` di `docs/references/velodrome/README.md:30` dan menghapus pengecualian warning di [scripts/audit-design-system.mjs](../scripts/audit-design-system.mjs).
5. **Aset & aturan terproteksi:** Foto produk Kasir (`apps/web/public/images/products/`, `apps/web/public/images/menu-book/`, `product-image.tsx`), aset brand ([design-system/ASSETS.md](../design-system/ASSETS.md)), cetak struk tinta-gelap-di-kertas-putih (`@media print`, `.receiptPaperMock`), bridge Android, serta seluruh kontrak API/DB tetap tidak boleh diubah diam-diam.

## 5. Perintah Cepat untuk Melanjutkan Sesi

Menyalakan ulang server lokal (jika terminal sesi sebelumnya sudah berhenti):

```bash
pnpm --filter @pos/api dev
NEXT_DIST_DIR=.next-local-dev pnpm --filter @pos/web dev
```

Menjalankan paket verifikasi lengkap:

```bash
pnpm audit:design-system
pnpm --filter @pos/web typecheck && pnpm --filter @pos/web lint
pnpm --filter @pos/web test && pnpm --filter @pos/contracts test
pnpm test:visual
NEXT_DIST_DIR=.next-verify-build pnpm --filter @pos/web build && rm -rf apps/web/.next-verify-build
```

## 6. Pilihan Langkah Lanjutan untuk Agen Berikutnya

1. **Review & Commit (bila pengguna sudah setuju):** Tangani `git mv` casing untuk 3 file `design-system/*.md`, stage hanya perubahan sesi ini (kecualikan file untracked lama), lalu commit/push sesuai instruksi pengguna.
2. **Tutup 1 warning arsip (opsional):** Setelah pengguna menjalankan `sudo chown -R $(whoami) docs/references/velodrome`, perbarui tautan di `docs/references/velodrome/README.md:30` dan hapus pengecualian di `scripts/audit-design-system.mjs`.
3. **Perluas regresi visual rute terautentikasi (opsional):** Tambahkan skenario rute terautentikasi memakai akun uji lokal khusus di `scripts/visual-regression.mjs` bila diinginkan.
4. **Uji perangkat fisik & printer termal (opsional):** Jalankan checklist [quality/device-matrix.md](../quality/device-matrix.md) dan cetak uji pada hardware nyata saat tersedia.
