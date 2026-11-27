# Checkpoint Sesi Lokal Posmivo (28 November 2026)

Dokumen ini menyimpan status lengkap pekerjaan lokal agar agen AI berikutnya bisa langsung melanjutkan tanpa mengulang audit atau kehilangan konteks.

- **Workspace:** `/Users/definiteuxd/Documents/PosMivo`
- **Branch & HEAD baseline:** `main` (`bb4105d` - `feat(design-system): consolidate Velodrome tokens, Light/Dark/System themes, legacy cleanup & automated QA`). Bagian 1-6 di bawah sudah ter-commit di HEAD itu.
- **Status Git:** Pekerjaan **hardening pass** (bagian 7) masih **lokal, belum di-stage/commit/push/deploy**.
- **Status Server Lokal saat disimpan (hardening pass):**
  - API: `http://127.0.0.1:4000` (`GET /v1/ready` -> `200`)
  - Web: `http://localhost:3001` (port 3000 dipakai OpenChamber): `NEXT_DIST_DIR=.next-local-dev pnpm --filter @pos/web exec next dev -p 3001`
- **Status BrowserOS Neo saat disimpan:** Tab milik agen (page 20, `http://localhost:3001/`, login owner via cookie localhost bersama) masih terbuka, emulasi viewport sudah dibersihkan. Tema tab terakhir: Dark (`pos:theme`).

> **Agen penerus: mulai dari [bagian 7](#7-hardening-pass-design-system--final-visual-acceptance-lanjutan-belum-di-commit).**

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
2. **Saat pengguna nanti meminta commit:**
   - Casing `design-system/accessibility.md`, `navigation.md`, `themes.md` di indeks Git sudah huruf kecil (selesai di `bb4105d`); tidak perlu `git mv` lagi.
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

## 6. Pilihan Langkah Lanjutan (lama, digantikan bagian 7)

1. **Review & Commit (bila pengguna sudah setuju):** Tangani `git mv` casing untuk 3 file `design-system/*.md`, stage hanya perubahan sesi ini (kecualikan file untracked lama), lalu commit/push sesuai instruksi pengguna.
2. **Tutup 1 warning arsip (opsional):** Setelah pengguna menjalankan `sudo chown -R $(whoami) docs/references/velodrome`, perbarui tautan di `docs/references/velodrome/README.md:30` dan hapus pengecualian di `scripts/audit-design-system.mjs`.
3. **Perluas regresi visual rute terautentikasi (opsional):** Tambahkan skenario rute terautentikasi memakai akun uji lokal khusus di `scripts/visual-regression.mjs` bila diinginkan.
4. **Uji perangkat fisik & printer termal (opsional):** Jalankan checklist [quality/device-matrix.md](../quality/device-matrix.md) dan cetak uji pada hardware nyata saat tersedia.

## 7. Hardening Pass: Design System & Final Visual Acceptance (lanjutan, belum di-commit)

Tugas induk: prompt pengguna "POSMIVO — DESIGN SYSTEM HARDENING & FINAL VISUAL ACCEPTANCE" (bagian 01-20). Aturan inti: jangan redesign, jangan pustaka baru, jangan laporan Markdown baru (perbarui dokumen otoritatif), jangan naikkan ambang, jangan auto-accept baseline, tidak ada transaksi/printer/tutup shift nyata, tidak ada `git add/commit/push`. Laporan akhir memakai format bagian 18 prompt dengan status `PASS/FAIL/BLOCKED/NOT TESTED/NOT APPLICABLE`.

### 7.1 Keputusan pengguna

| Pertanyaan | Jawaban | Status |
| :--- | :--- | :--- |
| Sisa aksen lama `#fa5f05`, `#007cff` | "Bersihkan sisa lama" | Dikonfirmasi, selesai di kode |
| Dual-lime (Light `#9DBF3A` / Dark `#B2D444`) | Tidak dijawab | Perilaku saat ini dipertahankan, **belum dikonfirmasi** |
| Aksi primer monokrom (`#111111` / `#F3F4F6`) | Tidak dijawab | Perilaku saat ini dipertahankan, **belum dikonfirmasi** |
| Biru Passport di ilustrasi dekoratif (`ui-illustration.tsx`, `mobile-home-icons.tsx`, beku per `ASSETS.md:27`) | Belum ditanyakan | **Perlu keputusan pengguna** sebelum diubah |

Nilai DB `organizations.settings.accentColor = #fa5f05` sengaja tidak diubah; dipetakan ke lime saat runtime.

### 7.2 Selesai (lokal, belum di-commit)

1. **Pembersihan aksen lama:** `apps/web/app/brand-theme.ts` (`DEFAULT_ACCENT='#9dbf3a'`, peta `#007cff`/`#fa5f05` -> default, preset biru dihapus, preset `Lime Posmivo`), `packages/contracts/src/brand.ts` (`accentColor: '#9dbf3a'`, contracts sudah di-build ulang), `apps/web/app/app-pages.css` (fallback `#007cff` dihapus), test diperbarui (`brand-theme.test.ts`, `components/design-system/app-menus.test.tsx`). `design-system/design-tokens.md` dapat tabel peran warna brand + status konfirmasi yang jujur.
2. **`!important` 233 -> 160:** 74 deklarasi inert dihapus (`velodrome-hig.css` 180 -> 109, `cashier.css`, `responsive-mobile.css`). Metode: probe runtime di Neo menghapus tiap deklarasi lalu membandingkan computed style 10 layar x 5 viewport. Verifikasi akhir: **0 perbedaan computed style di Light dan Dark** (100 kombinasi) terhadap baseline yang direkam dari CSS asli.
3. **Kebijakan `!important`** di `scripts/audit-design-system.mjs`: `IMPORTANT_ALLOWLIST` per file = jumlah nyata saat ini (hanya boleh turun; file tak terdaftar = 0). Budget global 240 dihapus. `guardedFiles` drift ditambah `brand-theme.ts`, `app-pages.css`, `packages/contracts/src/brand.ts`. Baris dengan penanda `// audit:legacy-map` dikecualikan dari cek drift (dipakai 2 konstanta pemetaan data lama di `brand-theme.ts`).
4. **Regresi visual terautentikasi** di `scripts/visual-regression.mjs` (runner yang sama, tanpa dependensi baru):
   - Flag `--auth`; kredensial **hanya** dari env `VISUAL_AUTH_EMAIL` / `VISUAL_AUTH_PASSWORD` (minta lewat `openchamber_secret` `secret.run`, jangan pernah ditulis ke file). Login via `fetch('/api/auth/login')` di profil Chromium sekali pakai.
   - Cakupan: 10 layar x 5 viewport (390x844, 844x390, 768x1024, 1024x768, 1440x900) x Light/Dark lewat System + 8 state (`cashier-search`, `cashier-empty-search`, `cashier-category`, `cashier-cart`, `cashier-checkout` (pilih "Bawa pulang" lalu "Periksa & bayar", dialog hanya dibuka), `orders-detail`, `notifications-sheet`, `offline-error`) di mobile + desktop, plus cek tema eksplisit Terang mengalahkan OS gelap.
   - Asersi komponen per tangkapan: tema, overflow-x, kontrol tanpa nama aksesibel, target sentuh < 24px (mengabaikan `aria-hidden`/`tabindex=-1`), gambar gagal, font, badge hydration.
   - Gagal -> tulis `<id>.expected.png`, `.actual.png`, `.diff.png` (encoder PNG stdlib, piksel berubah merah) ke `artifacts/ui-verification/visual-regression/`. Baseline hilang -> FAIL + `.actual.png`. Baseline auth ada di `tests/visual-baselines/auth/` (**belum direkam**).
   - Run terakhir (`--auth --capture-only artifacts/ui-verification/auth-capture`): 132 tangkapan, semua asersi lulus. Tangkapan diambil **sebelum** perbaikan 7.2.5, jadi harus diambil ulang.
5. **Cacat visual dari review, diperbaiki & diverifikasi di Neo:**
   - `apps/web/app/responsive-mobile.css`: `.orderDetailModalActions .cancelOrderBtn { grid-column: 1 / -1; }`, karena label "Batalkan transaksi" pecah 2 baris di dalam pill pada 390px (sekarang 342x44, satu baris; 844 landscape tetap satu baris).
   - `apps/web/app/dashboard.module.css`: `.pkInset dd` boleh wrap, karena "Bawa pulang" terpotong jadi "Bawa pulan" tanpa elipsis di kartu Pola transaksi.

### 7.3 Status verifikasi terakhir (setelah edit terakhir)

| Gerbang | Status | Catatan |
| :--- | :--- | :--- |
| `pnpm audit:design-system` | PASS | `!important` 160/160, 18 guarded files, 1 warning arsip root-owned |
| `VISUAL_BASE_URL=http://localhost:3001 pnpm test:visual` | PASS | 11 skenario publik |
| `test:visual --auth` (asersi) | PASS | 132 tangkapan; baseline pixel auth belum ada |
| Web typecheck / lint | PASS | |
| Web test | PASS | 41 file, 218 tes |
| Contracts test | PASS | 6 file, 55 tes |
| Build (`NEXT_DIST_DIR=.next-verify-build`) | PASS | artefak dihapus, `next-env.d.ts` dipulihkan |
| Review penuh Neo seluruh matriks perangkat & tema | NOT TESTED | sisa pekerjaan |
| `docs/references/velodrome/README.md:30` | BLOCKED | direktori `root:staff`; perlu `sudo chown -R $(whoami) docs/references/velodrome` dari pengguna |
| Perangkat fisik & printer termal | NOT TESTED | |

### 7.4 Sisa pekerjaan (urut)

1. **Sisa `!important` efektif (~74 di runtime):** perbaiki lewat cascade/layer/specificity, bukan override: mtaBelowBar tabs, tableWrap scroll padding/radius, shiftCardRevamp, vdTablePagination, catalog/report/inventory SlimBar, settingsFormContainer radius, mobileConsumerCard, mtaSecondaryInlineBar, mobileZenithHero, pageContent padding, `dashboard.module.css` (2), `app-shell.css` (4), `cashier.css` (1), `responsive-mobile.css` (3). Pengecualian sah yang dipertahankan: print/receipt, reduced-motion, `[hidden]`, sr-only native input di `*.module.css`, hook pihak ketiga `data-slot`/`[class*=]`. Tambahkan komentar `/* important: alasan */` pada yang dipertahankan, lalu turunkan angka di `IMPORTANT_ALLOWLIST`. Jangan hapus 7 deklarasi selected-tab di `velodrome-hig.css` (sekitar baris 6295-6299 dan 6424-6427): tampak inert saat diuji sendiri tetapi efektif di mobile.
2. **Selector mati:** `moreMenuSquareGrid/Tile` (`velodrome-hig.css`), `activityCircleBtn` (`shared-components.css`). `velodrome.css` `.appSidebar`: grep bilang mati, tapi elemen ada saat runtime. Verifikasi dulu.
3. **Baseline auth:** data live (tagihan aktif, salam per jam) membuat pixel diff tidak stabil. Opsi: seed DB tetap, atau rekam `--update` setelah pengguna me-review tangkapan baru. Jangan auto-accept.
4. **Review penuh Neo** sesuai `quality/device-matrix.md` (semua lebar mobile, landscape, tablet, desktop, breakpoint, tinggi pendek, resize, zoom 200%, teks besar) x tema (Light, Dark, System->Light, System->Dark, perpindahan langsung, persistensi reload). Loop: tangkap, perbaiki akar masalah, verifikasi ulang. Simpan bukti + contact sheet di `artifacts/ui-verification/`.
5. **Audit kontrak komponen (bagian 06) & spacing/layout (bagian 07)** dengan computed style; pastikan `/dev/design-system` menampilkan komponen produksi asli dan tetap dev-only.
6. **Dokumen:** perbarui `artifacts/ui-verification/verification-report.md`, `quality/visual-regression.md` (flag `--auth`, env, output diff), `quality/*`, `design-system/*` bila ada perubahan kontrak, dan checkpoint ini.
7. **Paket akhir** (lihat bagian 5, gunakan `VISUAL_BASE_URL=http://localhost:3001`), lalu laporan format bagian 18.

### 7.5 Alat & jebakan untuk melanjutkan

- **Alat sweep `!important`** (disalin dari `/private/tmp/opencode`, diabaikan Git): `artifacts/ui-verification/hardening-tools/`
  - `imp-src.json`: setiap `!important` asli (file, baris, selector, properti, status runtime effective/inert/unmatched). Nomor baris merujuk file **asli**.
  - `velodrome-hig.orig.css`, `velodrome.orig.css`: CSS sebelum sweep. Versi asli `cashier.css`/`responsive-mobile.css`: `git show HEAD:apps/web/app/<file>`.
  - `sweep.js`, `mk.js`, `cap2.json`: generator skrip Neo (`node mk.js <base|cmp> <light|dark> <reload:true|false> <1|2>` -> tempel isi ke `execute`). Baseline computed style tersimpan di localStorage tab Neo dengan kunci `qa:<theme>-<label>-<width>`; baseline itu merepresentasikan CSS **asli**.
- **Neo:** `run` timeout maksimal 60000; `p.evaluateInPage` tidak meneruskan argumen (pakai string `"... return x"`); `page.navigate` tidak ada di handle `run` (pakai tool `navigate`); klik `button.navItem` kadang diabaikan, jadi ulangi sampai `button.navItem[aria-current=page]` cocok (di <1024px nav ini tersembunyi: pilih layar di 1440 lalu ubah viewport); ganti tema = `localStorage 'pos:theme'` + cookie `pos_theme` lalu reload; viewport = `p.cdp('Emulation.setDeviceMetricsOverride', JSON)`, bersihkan dengan `Emulation.clearDeviceMetricsOverride`. **Jangan tutup dialog lewat `dialog.close()`**: state React tetap "terbuka" dan klik berikutnya tampak gagal. Pakai tombol Kembali/Tutup aplikasi atau reload.
- **Validasi bisnis kasir:** "Periksa & bayar" menolak tanpa jenis pesanan ("Pilih jenis pesanan terlebih dahulu"); pilih "Bawa pulang" agar tidak perlu meja. Jangan pernah klik "Catat pembayaran".
- Label nav: Ringkasan, Kasir, Pesanan, Shift & kas, Menu & resep, Persediaan, Laporan, Tim & akses, Pengaturan, Jejak aktivitas.
- `APPEARANCE_CUSTOMIZATION_ENABLED=false` sehingga `resolveShellBrandAccent` selalu mengembalikan `DEFAULT_ACCENT`. Var runtime Dark: `--brand-accent #b2d444`, `--primary #f3f4f6`, `--ring #a78bfa`.
- DB lokal `coffee_pos` punya user `owner@`/`manager@`/`kasir@halmit.com`; kata sandi tidak diketahui agen, jadi jangan pernah hardcode.
- Chromium headless runner: `~/Library/Caches/ms-playwright/chromium_headless_shell-1255/...`. File di `artifacts/ui-verification/visual-regression/` bisa milik root bila runner dijalankan via kartu secret; hapus manual bila perlu.
