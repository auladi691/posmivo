> **Status: Arsip Sesi Historis (25 Nov 2026 — Passport × Zenith).** Standar aktif telah beralih ke **Velodrome** (Light, Dark, dan System). Ikuti [AGENTS.md](AGENTS.md), [DESIGN.md](DESIGN.md), [design-system/foundations.md](design-system/foundations.md), dan [quality/acceptance-criteria.md](quality/acceptance-criteria.md).

# Serah Terima Sesi & Pengembangan Posmivo (Arsip)

Diperbarui **25 November 2026**. Dokumen ini menyimpan status lengkap sesi lokal agar agen atau developer berikutnya dapat melanjutkan secara langsung tanpa kehilangan konteks.

---

## 1. Status Branch, Commit & Lingkungan

- **Branch kerja saat ini**: `feat/revamp-pill-2026-11` (disinkronkan dan di-push ke `origin` bersama `main`).
- **Web dev lokal**: `NEXT_DIST_DIR=.next-dev pnpm --filter @pos/web dev --port 3000` (API di `http://127.0.0.1:4000/`).
- **Showcase Design System**: `http://localhost:3000/dev/design-system` (mencakup 8 kategori komponen Passport × Zenith & 12 component states).
- **File lokal yang sengaja TIDAK masuk Git**: `tiket.com.apks` (referensi APK pihak ketiga), `apps/web/public/images/illustrations.zip`, `.playwright-mcp/`, `AUDIT_REPORT.md`, `screenshots/` (tangkapan layar audit lokal).
- **Aturan inti**: Baca [AGENTS.md](AGENTS.md), [apps/web/AGENTS.md](apps/web/AGENTS.md), [DESIGN.md](DESIGN.md), [BRAND_GUIDELINES.md](BRAND_GUIDELINES.md), seluruh folder [design-system/](design-system/), serta referensi visual di [design-references/](design-references/README.md) (`design-references/zenith/` & `design-references/responsive-layout/`) sebelum mengubah UI.
- **Proteksi sistem**: Pertahankan seluruh fitur, route, izin, kalkulasi, API/database, auth, pembayaran, printer, bridge Android, offline behavior, state transaksi, dan **pembekuan foto produk Kasir** (`apps/web/public/images/products/`, `menu-book/`, `product-image.tsx`).

---

## 2. Perubahan Utama yang Sudah Selesai

| Area | Detail Implementasi | File Utama |
| :--- | :--- | :--- |
| **Foundations & Tokens (Passport TDS)** | Palet Passport (`N0–N900`, `ND0–ND900`, `B/G/R/Y/O/T/P`), `--primary: #0064D2` (WCAG AA `5.6:1`), `--primary-deep: #004FA7`, `--brand-accent: #007CFF`, kanvas `#F7F9FC`, kartu minimalis putih `14px` radius + border `1px solid var(--color-border-subtle)`, tipografi Plus Jakarta Sans & Inter, serta motion `100–260ms`. | `apps/web/app/v8-tokens.css`, `apps/web/app/brand-theme.ts`, `apps/web/app/design-tokens.css`, `apps/web/lib/v8/motion.ts` |
| **Komponen V8 (8 Kategori × 12 States)** | Actions, Form & Input, Navigation, Data Display, Overlay, Feedback, Filter & Search, dan Layout. | `apps/web/components/v8/`, `apps/web/app/dev/design-system/showcase-client.tsx` |
| **Ikon, Ilustrasi & Logo Zenith** | 16 ikon layanan mobile flat-editorial 2.5D Zenith vektor tajam tanpa latar bulat, 16 ilustrasi status operasional Zenith 2.5D vektor, simbol lipatan pita-panah Posmivo baru (`icon.svg`, `posmivo-symbol-color.svg`, `posmivo-logo.png`, 23 ekspor `images/brand/*`), dan spinner biru Posmivo (web + Android `apps/pos/app/index.tsx`). | `apps/web/app/mobile-home-icons.tsx`, `apps/web/app/ui-illustration.tsx`, `apps/web/app/icon.svg`, `apps/web/public/images/posmivo-symbol-color.svg`, `apps/web/public/images/brand/*` |
| **Splash Screen Cold-Launch Only** | Splash Zenith penuh hanya muncul sekali saat buka aplikasi awal (`sessionStorage` + `navigationType !== 'reload'`). Saat reload biasa hanya tampil garis progress tipis `3px` di atas tanpa menampilkan gambar splash. | `apps/web/app/splash.tsx`, `apps/web/app/splash.module.css` |
| **Tanpa Background Bulat pada Ikon CTA** | Seluruh ikon di CTA tombol (`Tanggal`, `Ekspor`, `Ekspor CSV`, `Tutup shift`, `Rab, 25 Nov 2026`), KPI card (`SummaryCard`), `Kondisi kedai`, dan sidebar dirender langsung berwarna tanpa lingkaran background. | `apps/web/app/date-range-picker.module.css`, `apps/web/app/app-shell.css`, `apps/web/app/summary-card.module.css`, `apps/web/app/dashboard.module.css` |
| **Tata Letak Tablet (`768px–1199px`) & Minimalis** | Sidebar rail ikon ramping `72px` di kiri pada tablet (tanpa bottom dock yang menutupi konten), filter tersegmentasi minimalis (`Semua \| Aktif \| Selesai`), status dot bersih (`• Selesai` hijau emerald, bukan merah), tombol sekunder netral (`Detail`, `Kelola data`, `Unduh data`), toolbar Pesanan/Ringkasan/Laporan/Menu rapi tanpa promo box mubazir, kolom `Resep` dilipat pada portrait tablet `<= 960px` agar `Edit menu` muat 100% tanpa terpotong, grid 2×2 `.reportReconciliation` bersih, dan sticky footer modal `Detail Pesanan` tidak terpotong. | `apps/web/app/app-shell.css`, `apps/web/app/app-pages.css`, `apps/web/app/dashboard.module.css`, `apps/web/app/select-control.module.css` |
| **Dokumentasi Fresh (Zero Legacy)** | Seluruh dokumentasi inti (`AGENTS.md`, `DESIGN.md`, `BRAND_GUIDELINES.md`, `README.md`, `design-system/*.md`, `docs/SPEC_APLIKASI.md`, `design-references/README.md`) diseragamkan ke Posmivo Passport × Zenith tanpa referensi brand lama. | `AGENTS.md`, `DESIGN.md`, `BRAND_GUIDELINES.md`, `design-system/*.md` |

---

## 3. Verifikasi Terakhir (25 November 2026)

- `pnpm --filter @pos/web typecheck` → **Lulus (0 error)**
- `pnpm --filter @pos/web lint` → **Lulus (0 error)**
- `pnpm --filter @pos/web test` → **Lulus (`40/40` file tes, `214/214` tes)**
- `pnpm --filter @pos/contracts test` → **Lulus (`6/6` file tes, `55/55` tes)**
- `NEXT_DIST_DIR=.next-verify pnpm --filter @pos/web build` → **Lulus (Next.js 16.3.8 Turbopack)**
- **Audit Visual BrowserOS neo**:
  - `390×844` (Beranda mobile): `overflowX: false`, `splashShownOnReload: false`, seluruh 12 ikon Zenith vektor & logo baru tajam.
  - `768×1024` (Tablet Portrait — Ringkasan, Pesanan, Menu & Resep, Laporan): rail kiri `72px`, bottom nav tersembunyi, `brandCardVisible: false`, `editBtnFullyVisible: true` (`editRight: 755` dalam `768px`), `overflowX: false`.
  - `1440×900` (Desktop — Ringkasan & Modal Detail Pesanan): ilustrasi Zenith vektor, nol lingkaran ikon CTA, sticky footer modal tampil utuh.

---

## 4. Infrastruktur Live (riwayat, tidak berlaku)

> Bagian ini riwayat sebelum 1 Des 2026. `posmivo.style.dev` bukan lagi server proyek ini. Server aktif: lihat [docs/ENVIRONMENTS.md](docs/ENVIRONMENTS.md).

- **Live aktif sekarang**: `https://posmivo.style.dev/` (`posmivo-vm`) menjalankan rilis **`153a133`** dari `/home/ubuntu/releases/posmivo-live-153a133/apps/web/.next-release-153a133/standalone/apps/web` pada unit `posmivo-web.service` (`NEXT_DIST_DIR=.next-release-153a133`).
- **Verifikasi live (25 November 2026)**:
  - `https://posmivo.style.dev/`, `/icon.svg` (simbol Zenith `512×512`), `/offline`, `/api/offline-shell` (`46` aset statis), dan `/images/posmivo-symbol-color.svg` seluruhnya **HTTP 200**.
  - Smoke check BrowserOS neo read-only di `https://posmivo.style.dev/`: `hasNextError: false`, `overflowX: false`, `--primary: #0064d2`.
  - `posmivo-api.service` dan PostgreSQL tidak disentuh/restart (`active`).
- **Rollback cepat**: Rilis sebelumnya `/home/ubuntu/releases/posmivo-live-085da44` tetap utuh dan backup unit tersimpan di `/home/ubuntu/releases/.posmivo-web-rollbacks/posmivo-web.service.before-153a133`.
- **Tugas Opsional Berikutnya (untuk agen lanjut)**:
  1. Verifikasi live pada perangkat fisik Android APK (muat ulang WebView) & uji cetak printer thermal.
  2. Audit tambahan pada halaman `Persediaan` (`Stok`), `Shift & kas`, `Tim & akses`, dan `Kasir` split-view pada `834×1194` & `1024×768` bila diperlukan penyesuaian lanjutan.
