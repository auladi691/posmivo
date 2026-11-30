# Checkpoint Sesi Lokal Posmivo (28 November 2026)

Dokumen ini menyimpan status lengkap pekerjaan lokal agar agen AI berikutnya bisa langsung melanjutkan tanpa mengulang audit atau kehilangan konteks.

- **Workspace:** `/Users/definiteuxd/Documents/PosMivo`
- **Branch & HEAD saat dilanjutkan:** `main` pada `0166672`, sama dengan referensi lokal `origin/main`. Commit ini mencakup hardening akhir dan 152 baseline visual terautentikasi yang telah disetujui.
- **Status Git:** Koreksi runner dan determinisme fixture serta pembaruan checkpoint dikerjakan di workspace lokal.
- **Status Server Lokal saat disimpan (hardening pass):**
  - API: `http://127.0.0.1:4000` (`GET /v1/ready` -> `200`)
  - Web: `http://localhost:3001` (port 3000 dipakai OpenChamber): `NEXT_DIST_DIR=.next-local-dev pnpm --filter @pos/web exec next dev -p 3001`
- **Status BrowserOS Neo saat disimpan:** Tab milik agen (page 20, `http://localhost:3001/`, login owner via cookie localhost bersama) masih terbuka, emulasi viewport sudah dibersihkan. Tema tab terakhir: Dark (`pos:theme`).

> **Agen penerus: mulai dari bagian 8 untuk status audit visual dan bagian 9 untuk koreksi foto serta divider pada tema Gelap.** Bagian 7 menyimpan riwayat sebelum perubahan audit ini.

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

## 7. Hardening Pass: Design System & Final Visual Acceptance (lanjutan)

Status git saat dilanjutkan: pekerjaan hardening di bawah dan 152 baseline visual ada di `0166672`, yang cocok dengan referensi lokal `origin/main`.

Tugas induk: prompt pengguna "POSMIVO — DESIGN SYSTEM HARDENING & FINAL VISUAL ACCEPTANCE" (bagian 01-20). Aturan inti: jangan redesign, jangan pustaka baru, jangan laporan Markdown baru (perbarui dokumen otoritatif), jangan naikkan ambang, jangan auto-accept baseline, tidak ada transaksi/printer/tutup shift nyata, tidak ada `git add/commit/push`. Laporan akhir memakai format bagian 18 prompt dengan status `PASS/FAIL/BLOCKED/NOT TESTED/NOT APPLICABLE`.

### 7.1 Keputusan pengguna

| Pertanyaan | Jawaban | Status |
| :--- | :--- | :--- |
| Sisa aksen lama `#fa5f05`, `#007cff` | "Bersihkan sisa lama" | Dikonfirmasi, selesai di kode |
| Dual-lime (Light `#9DBF3A` / Dark `#B2D444`) | Tidak dijawab | Perilaku saat ini dipertahankan, **belum dikonfirmasi** |
| Aksi primer monokrom (`#111111` / `#F3F4F6`) | Tidak dijawab | Perilaku saat ini dipertahankan, **belum dikonfirmasi** |
| Biru Passport di ilustrasi dekoratif (`ui-illustration.tsx`, `mobile-home-icons.tsx`, beku per `ASSETS.md:27`) | Belum ditanyakan | **Tidak diubah** (aset beku). Audit diberi pengecualian sempit hanya untuk dua file itu dan hanya aturan biru Passport; aturan hijau lama tetap berlaku. |

Nilai DB `organizations.settings.accentColor = #fa5f05` sengaja tidak diubah; dipetakan ke lime saat runtime.

### 7.2 Selesai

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

### 7.2a Fixture dan runner

6. **Fixture deterministik terautentikasi** (`scripts/visual-fixture-server.ts`, `pnpm visual:fixture`):
   - Membuat database sekali pakai `pos_visual_fixture_<uuid>` dari koneksi admin `.env`, migrasi Drizzle, seed lewat API publik (`app.inject`): bisnis "Kedai Contoh", 4 kategori, 6 bahan (satu di bawah reorder point), 12 menu memakai foto produk lokal yang sudah ada + resep, 1 kasir, 7 hari riwayat penjualan + 7 shift tertutup, shift hari ini terbuka, 3 tagihan meja terbuka, notifikasi, auto-print dimatikan. Database operasional tidak dibaca/diubah; SIGINT/SIGTERM menghapus database fixture dan file kredensial.
   - **Jam database dibekukan** di `2026-11-28T10:30:00+07:00` dengan `alter database ... set search_path = public, pg_catalog` + tabel `visual_clock` + `create function public.now()` yang membaca tabel itu. Terbukti menutupi `now()`, `DEFAULT now()`, dan `now() - interval`. Batas jujur: `current_date` (keyword SQL) dan `new Date()` di dalam API tetap jam nyata, jadi seed menghindari jalur yang membacanya (tanpa batch kedaluwarsa, tanpa diskon berjendela tanggal).
   - Kredensial acak per run, hanya di `/tmp/posmivo-visual-fixture.json` mode 0600, dihapus saat fixture berhenti. Tidak ada kredensial di source/log/baseline, tidak ada bypass auth, tidak ada kode khusus test di build produksi.
   - ID deterministik: UUID seed berurutan di depan (nomor pesanan diturunkan dari 12 hex pertama, jadi versi pertama bentrok), SKU eksplisit, `order_number` tagihan terbuka dipatok, dan id tagihan terbuka + semua FK-nya (`order_items`, `payments`, `print_jobs`, `reversals`, `audit_logs.entity_id`, `inventory_movements.reference_id`) dipatok dalam satu transaksi dengan `session_replication_role = replica`. Sesi seed diberi `expires_at = 'infinity'` karena jam melompat 7 hari (DB sekali pakai).
   - Web fixture berjalan sebagai `next dev` terpisah di `:3002` (`API_URL` ke `:4102`, `NEXT_DIST_DIR=.next-visual-fixture`). Jebakan: SIGINT ke proses `pnpm` tidak diteruskan ke `tsx`; matikan dengan `kill -TERM <pid tsx>`.
7. **Runner** (`scripts/visual-regression.mjs`, tanpa dependensi baru):
   - `--fixture`: target `:3002`, kredensial dari file tmp, jam browser dipatok ke instan fixture, timezone `Asia/Jakarta`, locale `id-ID`.
   - Mode baseline: `--capture-only <dir>`, `--candidate <dir>` (menulis `manifest.json` berisi sha256 tiap layar + isu), `--approve <dir>` (satu-satunya jalan ke `tests/visual-baselines/auth/`; menolak kandidat tanpa `--fixture`, berisu, atau berubah sejak manifest). `--update --auth` ditolak. Ambang tetap `0,40%`.
   - `--self-test`: membuktikan tanpa browser bahwa baseline hilang, dimensi salah, diff melebihi ambang, PNG rusak, overflow, hydration error, console error, dan tema salah semuanya FAIL.
   - `--contact-sheets <dir>`: contact sheet per kelas perangkat x orientasi x tema dari tangkapan auth, di-downscale 4x; sumber full-resolution tidak diubah.
   - Asersi baru: console error/exception halaman ikut menggagalkan tangkapan. Readiness: menunggu skeleton/`aria-busy` hilang lalu membatalkan animasi infinite. Flag raster `--disable-lcd-text --force-color-profile=srgb --font-render-hinting=none`.
   - Viewport auth jadi 6: tambah `desktop-portrait` 1080x1920 sesuai `quality/device-matrix.md`.
8. **Cacat aplikasi nyata ditemukan lewat fixture (diperbaiki):** `apps/web/app/layout.tsx` (server component) mengimpor `THEME_STORAGE_KEY`, `THEME_COOKIE_NAME`, `normalizeThemeMode`, `LOCALE_COOKIE_NAME`, dan `normalizeLocale` dari modul `'use client'` (`theme.tsx`, `i18n/context.tsx`). Akibatnya skrip pra-paint tema/locale diserialisasi sebagai referensi fungsi, bukan nilai, dan **setiap halaman mengirim `<script>` yang SyntaxError** sehingga tema tidak pernah diterapkan sebelum paint. Perbaikan: modul server-safe baru `lib/design-system/theme-mode.ts` dan `lib/design-system/i18n/locale.ts`, di-re-export oleh modul lama agar konsumen lain tidak berubah; `layout.tsx` mengimpor dari modul baru. Verifikasi: SyntaxError hilang dari semua halaman, test design-system 21/21 lulus.
9. **Audit drift diperluas:** cek `#007cff`/`#0064d2`/`#294b38` kini mencakup seluruh `apps/web/**/*.{ts,tsx,css}` (kecuali file test), bukan hanya 18 file. Pengecualian: dua file ilustrasi beku, hanya aturan biru Passport. Verifikasi negatif: file probe berisi `#007cff` menggagalkan audit. Temuan terpisah: `apps/pos/lib/ui.tsx` dan `apps/pos/lib/printer-settings.tsx` (shell Android, di luar audit web) masih memakai `#294b38`; belum diubah.
10. **Dokumen:** `quality/visual-regression.md` diperbarui (pengecualian audit, `VISUAL_BASE_URL` wajib, bagian 2a fixture + tabel mode baseline + self-test).
11. **Determinisme terukur:** dua run penuh berurutan (132 tangkapan, 5 viewport saat itu) berbeda di 3 file; semuanya 21-83 piksel (<= 0,006%), berupa bayangan lembut di rail kiri karena skeleton loader masih berdenyut saat tangkapan. Setelah perbaikan readiness + flag raster, dua run `orders-detail` identik byte.

### 7.2b Penyelesaian Hardening Pass (sesi lanjutan 28 Nov 2026)

12. **Pembersihan `!important` (234 -> 160 -> 77/77) & selector mati:**
    - Menghapus 83 deklarasi `!important` tambahan lewat perbaikan cascade/specificity bersih dan komponen kanonik: `app-shell.css` (`4 -> 0`), `dashboard.module.css` (`2 -> 0`), `velodrome.css` (`13 -> 1` komentar saja, `0` deklarasi), `date-range-picker.module.css` (`11 -> 7`), `velodrome-hig.css` (`109 -> 48`).
    - Menambahkan prop `variant?: 'default' | 'pill'` pada `Pagination` (`apps/web/components/design-system/navigation-extras.tsx`) dan memakainya di `DataTable` serta `inventory.tsx` sehingga 6 `!important` `.vdTablePagination` hilang di akar komponen tanpa mengubah baseline `/dev/design-system`.
    - Menambahkan komentar alasan pada pengecualian `!important` yang sah (print/receipt, reduced-motion, `[hidden]`, sr-only native input, coarse-pointer touch floor, CSS module unlayered, dan Tailwind `@layer utilities`), lalu menurunkan plafon `IMPORTANT_ALLOWLIST` di `scripts/audit-design-system.mjs` menjadi `77/77`.
    - Menghapus selector mati `.activityCircleBtn` (`velodrome-hig.css`, `app-pages.css`, `shared-components.css`) dan `.moreMenuSquareGrid` / `.moreMenuSquareTile` (`velodrome-hig.css`). `.vdShell .appSidebar` tetap dipertahankan tanpa `!important`.
13. **Penutupan warning arsip terakhir:** `docs/references/velodrome/README.md:30` diperbarui (`tokens.css` & `apps/web/components/design-system/`) dan pengecualian warning dihapus dari `scripts/audit-design-system.mjs` -> `174` file Markdown, `0` tautan rusak, **`0` warning**.
14. **4 cacat visual/kontras ditemukan saat inspeksi 12 contact sheet & state full-res, diperbaiki di `apps/web/app/velodrome-hig.css` dan diverifikasi ulang:**
    - `.mobileStatChip.isActive strong` di mobile Dark (`Total 103`, `Semua 6`, `Total 12`, `Tim 2`): angka lime di atas `#F3F4F6` (`1.5:1`) -> `var(--primary-foreground)` (`#111111`, `18.2:1`).
    - `.mobileOrderDetailIconBadge` di `Detail M-0002` mobile Dark: ikon lime di atas lingkaran terang (`1.5:1`) -> latar `var(--vd-canvas)` (`#111215`) + ikon `#C5D94A` (`11.8:1`).
    - `.orderDetail .detailList`: tambah `padding: 4px 16px` dan divider dark `var(--color-border-subtle)` agar item & harga tidak menempel tepi kartu.
    - `.notificationPanel.isSheet .notificationTools`: tambah `flex-wrap: wrap; row-gap: 8px` agar tab "Belum dibaca" tidak terpotong di lebar `390px`.
15. **Kandidat baseline auth segar + 12 contact sheet & review penuh BrowserOS Neo:**
    - Kandidat deterministik mencakup `152` screenshot, satu pemeriksaan tema eksplisit, dan `12` contact sheet. Bukti lokal tersimpan di `artifacts/ui-verification/baseline-candidate/`. Screenshot yang disetujui masuk ke `tests/visual-baselines/auth/` di `0166672`.
    - Review penuh BrowserOS Neo pada fixture `:3002`: `48` viewport (`35` ukuran matriks perangkat + `12` batas breakpoint `±1px` + zoom `200%` `720×450`) + teks besar `125%`, `0px` overflow, keranjang & pencarian Kasir terjaga lintas rotasi/resize, 4 mode tema + persistensi reload + `.receiptPaperMock` ink-on-white, serta audit computed style 10 layar & `/dev/design-system` seluruhnya `PASS`.

### 7.3 Status verifikasi terakhir (setelah edit terakhir)

| Gerbang | Status | Catatan |
| :--- | :--- | :--- |
| `pnpm audit:design-system` | **PASS** | `34` file otoritatif, `174` MD (`0` rusak, **`0` warning**), `28` pasangan kontras AA, `0` undefined CSS var, `!important` **`77/77`** |
| `node scripts/visual-regression.mjs --self-test` | **PASS** | `10/10` mode kegagalan terbukti gagal |
| `VISUAL_BASE_URL=http://localhost:3001 pnpm test:visual` | **PASS** | `11/11` skenario publik lulus terhadap `tests/visual-baselines/` |
| `--auth --fixture --candidate` + `--contact-sheets` | **PASS** | `153` tangkapan + `12` contact sheet di `artifacts/ui-verification/baseline-candidate/` (`0` isu) |
| Persetujuan baseline auth | **PASS** | `152` baseline PNG deterministik disetujui dan tersimpan di `tests/visual-baselines/auth/`. Ini mencatat persetujuan, bukan hasil perbandingan visual. |
| Web `typecheck` & `lint` | **PASS** | `0` error |
| Web `test` penuh | **PASS** | `41/41` file, `218/218` tes lulus |
| Contracts `test` | **PASS** | `6/6` file, `55/55` tes lulus |
| Production `build` (`NEXT_DIST_DIR=.next-verify-build`) | **PASS** | Lulus bersih; artefak sementara dihapus & `next-env.d.ts` dipulihkan |
| BrowserOS Neo matriks penuh (48 viewport + 4 tema + kontrak komponen) | **PASS** | `0px` overflow, state terjaga, 4 cacat visual diperbaiki & diverifikasi ulang |
| Perangkat fisik & printer termal | **NOT TESTED** | Baru diuji lewat emulasi viewport; cetak fisik dilarang saat QA visual |

### 7.4 Keputusan & tindak lanjut yang menunggu pengguna

1. **Baseline auth:** persetujuan awal sudah selesai. Perubahan baseline berikutnya memerlukan tinjauan dan persetujuan eksplisit.
2. **Konfirmasi peran warna brand (opsional, dari 7.1):** dual-lime (`#9DBF3A` Light / `#B2D444` Dark) dan aksi primer monokrom (`#111111` / `#F3F4F6`) masih mengikuti standar `DESIGN.md` saat ini.
3. **Commit / push / deploy:** jalankan hanya setelah pengguna memberi instruksi eksplisit.

### 7.5 Alat & jebakan untuk melanjutkan

- **Alat sweep `!important`** (disalin dari `/private/tmp/opencode`, diabaikan Git): `artifacts/ui-verification/hardening-tools/`
  - `imp-src.json`: setiap `!important` asli (file, baris, selector, properti, status runtime effective/inert/unmatched). Nomor baris merujuk file **asli**.
  - `velodrome-hig.orig.css`, `velodrome.orig.css`: CSS sebelum sweep. Versi asli `cashier.css`/`responsive-mobile.css`: `git show HEAD:apps/web/app/<file>`.
  - `sweep.js`, `mk.js`, `cap2.json`: generator skrip Neo (`node mk.js <base|cmp> <light|dark> <reload:true|false> <1|2>` -> tempel isi ke `execute`). Baseline computed style tersimpan di localStorage tab Neo dengan kunci `qa:<theme>-<label>-<width>`; baseline itu merepresentasikan CSS **asli**.
- **Fixture visual:** `pnpm visual:fixture` (DB sekali pakai + API `:4102` + web `:3002`, jam beku `2026-11-28T10:30:00+07:00`). Kredensial `/tmp/posmivo-visual-fixture.json` (0600). Hentikan dengan `kill -TERM <pid tsx>`, bukan SIGINT ke `pnpm`. Seed berjalan ~1 menit; `pnpm visual:fixture` menulis log ke stdout (redirect ke `/private/tmp/opencode/fixture.log`). Dev server fixture menulis ulang `apps/web/next-env.d.ts`; pulihkan dengan `git checkout -- apps/web/next-env.d.ts` sebelum melaporkan status.
- **Runner visual:** `VISUAL_BASE_URL` wajib (default 3000 = OpenChamber). `--self-test` untuk membuktikan mode kegagalan; `--contact-sheets <dir>` untuk sheet review; `VISUAL_ONLY=<prefix>` hanya debugging (bukan verdict). Diff ditulis ke `artifacts/ui-verification/visual-regression/`.
- **Neo:** `run` timeout maksimal 60000; `p.evaluateInPage` tidak meneruskan argumen (pakai string `"... return x"`); `page.navigate` tidak ada di handle `run` (pakai tool `navigate`); klik `button.navItem` kadang diabaikan, jadi ulangi sampai `button.navItem[aria-current=page]` cocok (di <1024px nav ini tersembunyi: pilih layar di 1440 lalu ubah viewport); ganti tema = `localStorage 'pos:theme'` + cookie `pos_theme` lalu reload; viewport = `p.cdp('Emulation.setDeviceMetricsOverride', JSON)`, bersihkan dengan `Emulation.clearDeviceMetricsOverride`. **Jangan tutup dialog lewat `dialog.close()`**: state React tetap "terbuka" dan klik berikutnya tampak gagal. Pakai tombol Kembali/Tutup aplikasi atau reload.
- **Validasi bisnis kasir:** "Periksa & bayar" menolak tanpa jenis pesanan ("Pilih jenis pesanan terlebih dahulu"); pilih "Bawa pulang" agar tidak perlu meja. Jangan pernah klik "Catat pembayaran".
- Label nav: Ringkasan, Kasir, Pesanan, Shift & kas, Menu & resep, Persediaan, Laporan, Tim & akses, Pengaturan, Jejak aktivitas.
- `APPEARANCE_CUSTOMIZATION_ENABLED=false` sehingga `resolveShellBrandAccent` selalu mengembalikan `DEFAULT_ACCENT`. Var runtime Dark: `--brand-accent #b2d444`, `--primary #f3f4f6`, `--ring #a78bfa`.
- DB lokal `coffee_pos` punya user `owner@`/`manager@`/`kasir@halmit.com`; kata sandi tidak diketahui agen, jadi jangan pernah hardcode.
- Chromium headless runner: `~/Library/Caches/ms-playwright/chromium_headless_shell-1255/...`. File di `artifacts/ui-verification/visual-regression/` bisa milik root bila runner dijalankan via kartu secret; hapus manual bila perlu.

### 7.6 Verifikasi lanjutan pada `0166672`

- Suite publik berjalan di `http://localhost:3001` (**PASS**, 11/11). Suite auth memakai fixture PostgreSQL terpisah di `:3002`. Runner sebelumnya mencocokkan layar login email fixture dengan baseline PIN aplikasi lokal. Mode `--auth --fixture` sekarang menjalankan skenario terautentikasi saja.
- Pada perbandingan auth awal, empat screenshot daftar dan detail Pesanan di ponsel berbeda karena item diurutkan dengan UUID acak. Fixture kini menetapkan ID item sesuai urutan seed. Pengujian khusus Pesanan (**PASS**, 16/16, diff 0,000%) memakai ambang dan gambar baseline yang sama.
- Perbandingan auth penuh setelah fixture diperbaiki (**PASS**, 152/152 screenshot dengan diff 0,000%). Asersi tema eksplisit Terang saat OS Gelap juga lulus.
- Audit design system, self-test runner, typecheck, lint, build, 218 tes web, dan 55 tes kontrak (**PASS**). Pemeriksaan ulang singkat BrowserOS Neo mencakup login lokal tema Gelap di empat viewport serta halaman showcase fixture. Bukti matriks lengkap BrowserOS Neo tetap ada pada laporan verifikasi sesi sebelumnya.
- Log lokal ada di `artifacts/ui-verification/checkpoint-public-verify.log`, `artifacts/ui-verification/checkpoint-auth-orders.log`, dan `artifacts/ui-verification/checkpoint-auth-final.log`. Perangkat fisik dan printer termal **NOT TESTED**.

## 8. Checkpoint audit penerimaan visual

28 November 2026 · Audit dijeda atas permintaan pengguna. Perubahan tersimpan di workspace pada `main`, HEAD `0166672`. Baseline yang disetujui pada sesi sebelumnya tetap menjadi acuan. Scope audit ini mengikuti brief *Posmivo — Final Visual Acceptance, UI/UX Review & Continuous Refinement*. Lanjutkan dengan Velodrome dan fixture lokal. Ketentuan proteksi alur bisnis, aset, data produksi, dan printer ada di [AGENTS.md](../AGENTS.md).

### Sudah dikerjakan

| ID | Koreksi lokal | Bukti verifikasi |
| --- | --- | --- |
| VA-01 | Label Keranjang di tema Gelap memakai tinta gelap di atas lime. | Kontras 1,42:1 menjadi 12,05:1 pada ponsel 390×844. |
| VA-02 | Tombol Semua menu aktif di tema Gelap memakai fill aktif, sehingga ikon tetap terbaca saat membuka tujuan sekunder. | Kontras ikon terhadap fill aktif 17,16:1. |
| VA-03 | Nominal kartu KPI mengikuti lebar kartu melalui komponen bersama. | Pada 390×844, jarak angka ke tepi naik dari 1 px menjadi 27 px. |
| VA-04 | Avatar inisial Tim & akses memakai latar gelap saat memakai aksen lime. | Kontras akhir 12,05:1. |
| VA-05 | Beranda memakai jumlah kolom Aktivitas terbaru sesuai lebar tabel ketika sidebar muncul. | Overflow halaman dan tabel menjadi 0 px di 1200×834 dan 1201×834 dalam kedua tema. |
| VA-06 | Escape menutup dialog pembayaran di depan keranjang. | Escape pertama menutup checkout, kedua menutup keranjang. Uji memakai draf sintetis. |
| VA-07 | Aksi utama Shift dan aksi kartu Pesanan di ponsel memakai token target sentuh 44 px. | Tinggi layout 40→44 px. Dialog Shift dan Detail Pesanan dapat dibuka setelah digulir pada landscape 568×320 dan 667×375, lalu ditutup dengan Escape. |

- Perubahan kode audit ada di `apps/web/app/dashboard.module.css`, `apps/web/app/sales.tsx`, `apps/web/app/shared-components.css`, `apps/web/app/velodrome-hig.css`, dan `apps/web/components/design-system/card-kpi.tsx`. Perubahan runner, fixture, dan dokumen kualitas dari sesi sebelumnya tetap ada di workspace.
- Sumber historis `artifacts/posmivo-visual-review/` memuat 1.008 PNG dan 70 contact sheet. Sudah dibuka 36 PNG pada ukuran asli, 14 lembar per halaman, dan 432 thumbnail pada 12 lembar tambahan. Daftar file individual ada di `artifacts/visual-acceptance/review-checkpoint.json`.
- BrowserOS Neo mengukur 920 sampel di 10 halaman setelah login dan 46 ukuran CSS unik. Enam sampel yang melaporkan ukuran berbeda diperiksa ulang dan berhasil. Empat kasus overflow Beranda awal lulus pemeriksaan ulang setelah VA-05. Pemeriksaan tambahan mencakup 12 sampel showcase Velodrome dan fallback Struk offline.
- Interaksi yang lulus mencakup Semua menu dan kembalinya fokus, filter Laporan, persistensi nominal keranjang saat rotasi, urutan Escape checkout, dialog Shift dan Detail Pesanan pada landscape, serta keyboard untuk menggeser tabel izin. Terang manual bertahan setelah reload. Mode Gelap dan Sistem yang mengikuti Terang/Gelap juga teruji.
- **PASS** pada typecheck, lint, 218 tes web, 55 tes kontrak, audit design system, self-test audit, dan build produksi web. Regresi publik **PASS 11/11**.
- Regresi visual setelah login terakhir **135 PASS / 17 FAIL** terhadap baseline pada ambang 0,40%. Sebanyak 13 perbedaan mencakup KPI, avatar, dan navigasi Gelap. Empat tambahan mencakup tombol 44 px pada Shift dan Pesanan di tema Terang dan Gelap. Peta perbedaan Shift dan Pesanan menunjukkan perubahan mulai dari baris tombol dan posisi konten di bawahnya. Log yang berlaku adalah `artifacts/visual-acceptance/regression-auth-final.log`.

### Belum selesai

1. **NOT TESTED untuk penerimaan visual menyeluruh.** Sebanyak 972 PNG historis masih perlu dibuka satu per satu pada ukuran asli. Cakupan seluruh overlay, variasi peran, dan keadaan kosong/error pada semua kombinasi ukuran dan tema masih parsial. Perangkat fisik, printer, pembaca layar, dan zoom browser aktual 200% belum diuji menyeluruh.
2. **PENDING USER VISUAL APPROVAL** untuk 17 kandidat gambar versi terakhir. Folder `artifacts/visual-acceptance/comparisons/regression/` masih berisi 13 kandidat dari pengujian sebelum VA-07. Ambil 17 kasus dari log terakhir, lalu salin gambar `.expected.png`, `.actual.png`, dan `.diff.png` yang sesuai dari `artifacts/ui-verification/visual-regression/auth/`. Baseline aktif hanya diperbarui dengan persetujuan eksplisit pengguna.
3. Perbarui hitungan akhir 135/17 di `acceptance-report.md`, `comparisons/regression/README.md`, `review-checkpoint.json`, dan baris regresi pada `verification-matrix.csv`. Laporan sementara masih memuat angka 139/13 dari putaran sebelumnya. Bukti tujuh perbaikan, indeks screenshot, dan matriks sudah tersedia di `artifacts/visual-acceptance/`.
4. Buat dan validasi `/Users/definiteuxd/Documents/PosMivo/artifacts/posmivo-visual-acceptance.zip` setelah paket bukti sinkron. ZIP belum dibuat saat sesi dijeda.
5. Tab QA BrowserOS Neo milik sesi ini sudah ditutup. Saat checkpoint ditulis, web lokal `:3001`, fixture `:3002/4102`, dan layanan autentikasi fixture sementara loopback `:4319` masih aktif. Setelah QA selesai, periksa proses fixture dan layanan sementara, lalu hentikan keduanya tanpa menghentikan web lokal. `apps/web/next-env.d.ts` masih menunjuk direktori build sementara. Pulihkan dari HEAD setelah build/fixture berhenti, lalu hapus `apps/web/.next-verify-build` yang dibuat untuk audit.

## 9. Koreksi foto menu dan divider pada tema Gelap

- Thumbnail item keranjang Kasir dan Menu terlaris di Beranda sekarang menampilkan warna foto asli di tema Gelap. Sebelumnya `mix-blend-mode: multiply` menggelapkan piksel foto saat dibaurkan dengan permukaan kartu. Mode Terang tetap memakai perlakuan sebelumnya.
- Kartu Kasir membulatkan tepi bagian atas foto dan memakai gradasi halus di area nama serta harga. Foto tetap rata tengah dan memakai `object-fit: contain`. URL, berkas gambar, dan `ProductImage` tetap seperti sebelumnya.
- Beranda memakai warna pemisah sesuai tema pada baris Menu terlaris dan ringkasan Pola transaksi. Pada Menu terlaris, divider Gelap berubah dari sekitar `#F0F1F3` menjadi `#252830`.
- BrowserOS Neo mencatat 28 pemeriksaan Kasir dan Beranda di tujuh viewport dalam Terang dan Gelap melalui mode Sistem. Keduanya tidak menunjukkan overflow horizontal. Thumbnail keranjang ponsel tema Gelap terbuka dan foto termuat. Tampilan foto persegi dari katalog lokal juga diperiksa di mode Gelap eksplisit.
- **PASS** pada typecheck, lint, 218 tes web, audit design system dan build produksi web. Regresi visual terarah Kasir/Beranda menghasilkan **32 PASS / 12 FAIL** terhadap baseline. Semua selisih di atas ambang berada pada skenario Kasir tema Gelap. Simpan selisih untuk tinjauan sebelum memperbarui baseline. Angka 135/17 di bagian 8 berasal dari versi workspace sebelum koreksi ini.
- Screenshot, matriks render, dan log regresi ada di `artifacts/ui-verification/dark-product-media/`. Regresi visual menyeluruh dan pembuatan ZIP pada bagian 8 masih tertunda.

## 10. Lanjutan penerimaan visual (VA-08, VA-09) dan rangkaian akhir

- **VA-08 (P2)** Shift hero ponsel: grid 2 kolom memotong "Kas masuk / keluar" di 320 px. `.shiftHeroBtns` (≤767px, `velodrome-hig.css`) kini `repeat(auto-fit, minmax(9rem, 1fr))`; menumpuk ≤359 px, satu baris ≥375 px. Neo: overflow 0 pada 320–767.
- **VA-09 (P2)** Strip tab `mtaBelowBar`: margin bleed −20 px tanpa padding (kalah dari utilitas Tailwind) dihapus; `.statusFilter.mtaSubTabs` mendapat `scroll-padding-inline: 20px` agar snap-start tidak menggeser pill pertama ke x=0. Neo: tab pertama x=20–24 di Shift/Laporan/Pengaturan/Pesanan/Persediaan.
- Hasil akhir: audit:design-system PASS (`!important` 77/77), typecheck PASS, lint PASS, web 218/218, contracts 55/55, build PASS (artefak dihapus), visual publik 11/11 PASS (perlu API :4000 hidup), visual auth 122 PASS / 30 FAIL. Semua 30 diff ditinjau visual = perubahan disengaja (foto Gelap bagian 9, VA-01..VA-09). Status: PENDING USER VISUAL APPROVAL; acuan aktif tidak diubah.
- Paket: `artifacts/visual-acceptance/` disinkronkan; ZIP `artifacts/posmivo-visual-acceptance.zip`.
- Belum: 960+ PNG historis belum dibuka penuh (tambahan 14 pasangan 320 + 6 pasangan 568×320 ditinjau sesi ini), perangkat fisik, printer, screen reader, browser lain: NOT TESTED. Tidak ada commit.
- Menyetujui acuan: `node scripts/visual-regression.mjs --auth --fixture --approve` hanya setelah persetujuan pengguna.

## 11. Rebrand tampilan ke HalmitPOS (belum commit)

- Keputusan pengguna: nama tampilan HalmitPOS, kode/path/ID tetap `posmivo`, simbol H untuk ikon, `applicationId` tetap `com.coffeeshop.pos`.
- Simbol H dijiplak dari `apps/web/public/images/halmit-logo.png` (garis tengah, tanpa gambar ulang bentuk), ganti pita P + titik lime di 21 SVG `brand/` + `posmivo-symbol-*.svg` + `app/icon.svg`; semua PNG brand, `posmivo-logo.png`, ikon launcher & splash Android dirender ulang (sharp). Wordmark SVG: teks "HalmitPOS" Geist 600 sebagai path.
- Teks: `posmivoBrand.name`, metadata, manifest, splash web/Android, label APK, pesan API/printer, nama file ekspor, judul struk tes `HALMITPOS`. `AGENTS.md` diperbarui.
- `?v=h1` pada src simbol/ikon karena `/images/*` di-cache 7 hari.
- `packages/contracts/dist` perlu `pnpm --filter @pos/contracts build` (ignored) agar web membaca nama baru.
- Neo: splash, login, beranda (Terang/Gelap, 390 & 1440), sheet Lainnya diperiksa. Acuan visual auth/publik akan berubah: PENDING USER VISUAL APPROVAL.
- Belum: `BRAND_GUIDELINES.md`, `DESIGN.md`, `design-system/ASSETS.md`, `brand/README.md` masih menjelaskan simbol P; tes `apps/pos` tidak jalan (expo/tsconfig.base tidak terpasang, lingkungan).

## 12. Logo bulat sesuai tema (lanjutan 29 Nov 2026, belum commit)

- Simbol H diganti logo bulat dari `logo/` (`logo light mode.png` pelat hitam, `logo dark mode.png` pelat putih) sebagai PNG ter-embed di `posmivo-symbol.svg` / `posmivo-symbol-inverse.svg` / `app/icon.svg`. Sidebar, PIN login, Ringkasan, splash memilih varian per `resolvedTheme`; cache-bust `?v=h2`. Ikon PWA/Android dirender ulang.
- Dokumen disinkronkan: `AGENTS.md`, `DESIGN.md`, `BRAND_GUIDELINES.md`, `design-system/ASSETS.md`, `brand/README.md` (tidak ada lagi rujukan "simbol H").
- Gerbang: audit:design-system PASS (77/77), typecheck PASS, lint PASS, web 218/218 PASS, contracts 55/55 PASS, build PASS (artefak dihapus, `next-env.d.ts` dipulihkan).
- NOT TESTED: BrowserOS Neo untuk logo bulat (server lokal :3001/:3002 tidak berjalan saat sesi ini), regresi visual (acuan akan berubah, PENDING USER VISUAL APPROVAL), tes `apps/pos`.
- Sisa: `components.tsx:449` masih `?v=h1` untuk logo outlet bawaan (`posmivo-logo.png`, tidak diubah sesi ini).

## 13. Lanjutan 30 Nov 2026 (HEAD `07bbee7`)

- Bagian 11–12 sudah ter-commit (`22e9bd2`, `7882ce8`, `cb10a5a`, `07bbee7`); workspace bersih kecuali file untracked lama.
- Gerbang ulang pada HEAD: audit:design-system PASS (77/77), typecheck PASS, lint PASS, test PASS (7/7 task), build PASS (`.next-verify-build` dihapus, `next-env.d.ts` utuh).
- `components.tsx:449` `?v=h1` dibiarkan: `posmivo-logo.png` tidak berubah sejak `eabb12a`, cache-bust masih valid.
- BLOCKED: BrowserOS Neo tidak tersedia di sesi ini; verifikasi logo bulat dan regresi visual tetap NOT TESTED. Acuan visual tetap PENDING USER VISUAL APPROVAL.
- Sisa lokal: 15 direktori `.next-*` lama di `apps/web` (artefak build), belum dihapus tanpa izin.

## 14. QA fungsional dan kesiapan UAT (30 Nov 2026, belum commit)

- Bukti: `artifacts/qa-uat/` dan `artifacts/posmivo-qa-uat.zip`. Mulai dari `final-qa-report.md`. Rekomendasi: READY FOR UAT WITH DOCUMENTED LIMITATIONS.
- Perbaikan QA-D01 (P1): filter tanggal di `reports.ts` dan `inventory-history.ts` kini memakai `::date::timestamp at time zone tz`, sehingga tidak lagi bergantung pada zona sesi PostgreSQL. Tes regresi ada di `operations.test.ts`.
- Perbaikan QA-D02: `scripts/visual-regression.mjs` menyetel `pos:theme=system` sebelum navigasi (bawaan aplikasi kini Terang).
- Tes baru `apps/api/src/qa-uat.test.ts`. Tes integrasi butuh `TEST_DATABASE_URL=postgresql://definiteuxd@localhost:5432/postgres`: 118/118 PASS.
- Menunggu keputusan pengguna: QA-AMB-01 (rentang meja di server), QA-GAP-01 (tes DB terlewati di `pnpm test`), acuan visual (auth 56/96, publik 3/8), cek `show timezone` di VPS.
- `AGENTS.md` mendapat blok `turborepo-agent-rules` otomatis dari turbo.

## 15. QA putaran 2 (30 Nov 2026, belum commit)

- Keputusan pengguna: nomor meja tetap `1..tableCount` (server tidak diubah); DB produksi Asia/Jakarta; acuan visual disetujui dan diperbarui (152 auth + 11 publik, PASS di fixture bersih).
- Cacat baru diperbaiki: QA-D03 (dua dialog sukses saat simpan PIN), QA-D04 (`maxLength` 160 untuk nama), QA-D05 (cache sessionStorage menampilkan data lama setelah simpan + reload), QA-D06 (alasan diskon nominal > subtotal tidak tampil), QA-D07 (fokus hilang setelah dialog ditutup). Masing-masing punya tes regresi yang gagal sebelum perbaikan.
- Gerbang: audit, typecheck, lint, web 235/235, contracts 58/58, API dengan DB 118/118, build PASS. Performa sesuai anggaran (`artifacts/performance/qa-uat-after/`).
- Tersisa: QA-GAP-01, Safari (`safaridriver --enable` butuh admin), Firefox/Edge, pembaca layar, perangkat fisik/printer.
- `git stash@{0}` (Oktober, `next-env.d.ts`) milik pengguna masih utuh; konflik `next-env.d.ts` dipulihkan ke HEAD.

## 16. Fitur baru 30 Nov 2026 (belum commit)

- Tagihan bawa pulang bisa ditambah menu: API `POST /table-orders` menerima `orderId` opsional; UI "Tambah menu" untuk bawa pulang, label "Tambahkan ke tagihan". Tes `QA-TAKEAWAY-APPEND`.
- Laporan: tab dan sheet XLSX "Menu tidak terjual" (`unsold` di API), label KPI dan rekonsiliasi lebih jelas (pajak dan layanan dipisah, total tagihan lunas), cetak A4 lengkap hitam di atas putih (`report-print.tsx`, CSS di layer velodrome). Tes `QA-REPORT-UNSOLD`.
- Kartu menu Kasir: foto penuh (`cover`) dengan scrim; dokumen pembekuan aset diperbarui sesuai keputusan pemilik.
- Skill antislop 4.0.1 dipasang di `.agents/skills/antislop*` (markdown saja). Audit `anti-slop/audit-001-2026-11-30.md`: 8 temuan, semua diperbaiki di login dan splash.
- Gerbang: audit, typecheck, lint, web 235/235, API dengan DB 120/120 PASS. Visual: perbedaan disengaja di login, kasir, laporan; acuan belum diperbarui, menunggu persetujuan.
