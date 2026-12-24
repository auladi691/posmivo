# Posmivo — Smart POS for Every Business

## Untuk UMKM Indonesia

Saya Aldi Auladi, pengelola utama Posmivo. Saya membangun aplikasi kasir ini agar pemilik warung, kedai kopi, dan toko kecil bisa mencatat penjualan dan memeriksa kas harian tanpa terbebani biaya langganan. **Target saya adalah membagikan aplikasi kasir Posmivo sepenuhnya gratis untuk UMKM.**

Misalnya, saat kedai tutup, pemilik perlu tahu berapa uang tunai yang seharusnya ada di laci dan berapa bahan yang tersisa. Posmivo sudah menyediakan pencatatan transaksi, pengelolaan resep dan stok, pencatatan kas per sif, serta laporan penjualan. Kasir juga dapat mencetak struk dari tablet Android melalui printer termal Bluetooth atau LAN.

## A point of sale for Indonesia’s small businesses

I’m [Aldi Auladi](https://github.com/auladi691), Posmivo’s primary maintainer. My goal is to make the full point-of-sale app available free of charge to Indonesia’s micro, small, and medium enterprises (UMKM), with no subscription required.

At closing time, a café owner needs to know how much cash should be in the drawer and how much stock is left. Posmivo brings checkout, recipes, inventory, shift cash records, and sales reports into one system. It also supports receipt printing from Android tablets over Bluetooth or LAN.

### Maintenance priorities / Prioritas pemeliharaan

I plan to use Codex to help write regression tests and review changes across the checkout, API, and inventory code. These are the first scenarios I want to verify.

- **Payment retries / Pembayaran ulang** — Retrying a sale after a connection drops must record one payment and deduct stock only once.
- **Shift closing / Tutup sif** — Cash totals must exclude non-cash payments and account for refunds.
- **Outlet access / Akses gerai** — Staff assigned to one outlet must only see records they are authorized to access.

For local setup and test commands, see the [development guide](docs/development.md). Untuk panduan penggunaan, lihat [buku panduan operasional](#peta-dokumentasi-resmi).

**Posmivo** adalah platform Point of Sale (POS) dan manajemen operasional bisnis untuk F&B, kafe, restoran, dan ritel multi-outlet.

[Lanjutkan sesi desain POS · 11 Desember 2026](docs/SESSION_CHECKPOINT_2026-12-11.md) untuk status warna, ilustrasi, splash, dan verifikasi MuMu.

## Ringkasan Platform

| Komponen | Teknologi | Keterangan |
| :--- | :--- | :--- |
| Web App (`apps/web`) | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Motion, Recharts, Lucide | UI operasional POS, manajemen katalog/resep/stok, shift & kas, laporan, pengaturan |
| API Server (`apps/api`) | Fastify, TypeScript, Zod | REST API `/v1/*`, auth email & PIN, izin peran, idempotency, audit trail |
| Database (`packages/database`) | PostgreSQL, Drizzle ORM | Skema multi-tenant (`organization_id`, `outlet_id`), ledger stok immutable, 24 migrasi |
| Kontrak Bersama (`packages/contracts`) | TypeScript, Zod | Skema validasi, izin peran, saluran pesanan, rute cetak tiga tujuan |
| Android APK Shell (`apps/pos`) | Expo, React Native WebView, Native Kotlin | Shell tablet kasir (`com.posmivo.pos`), agen cetak thermal ESC/POS Bluetooth & LAN |
| Design System | **Velodrome** ([DESIGN.md](DESIGN.md)) | Soft-minimal SaaS, font **Public Sans**, hanya mode **Terang** |
| Aset & Brand | [Panduan brand Posmivo](BRAND_GUIDELINES.md) | Inventaris aset web & Android di [design-system/ASSETS.md](design-system/ASSETS.md) |

## Mulai Cepat Lokal

```bash
# 1. Install dependensi monorepo
pnpm install

# 2. Jalankan API lokal (port 4000) dan Web dev server (port 3000)
pnpm --filter @pos/api dev
NEXT_DIST_DIR=.next-local-dev API_URL=http://127.0.0.1:4000 pnpm --filter @pos/web exec next dev --port 3000
```

Panduan setup lengkap, environment, dan perintah verifikasi ada di [docs/development.md](docs/development.md).

## Verifikasi Kualitas

```bash
# Typecheck, lint, test, dan audit design system
pnpm --filter @pos/web typecheck
pnpm --filter @pos/web lint
pnpm --filter @pos/web test
pnpm --filter @pos/contracts test

# Build produksi lokal aman tanpa mengganggu .next dev
NEXT_DIST_DIR=.next-verify-build pnpm --filter @pos/web build
```

Pratinjau interaktif komponen dan token Light tersedia pada `/dev/design-system`.

## Peta Dokumentasi Resmi

- **Buku panduan operasional** · [Posmivo untuk tim outlet](docs/BUKU_PANDUAN_POSMIVO.md)
- **Aturan Kerja Agen & Proteksi Proyek**: [AGENTS.md](AGENTS.md)
- **Identitas Visual & Brand**: [DESIGN.md](DESIGN.md), [BRAND_GUIDELINES.md](BRAND_GUIDELINES.md)
- **Sistem Desain**: [design-system/foundations.md](design-system/foundations.md), [design-system/design-tokens.md](design-system/design-tokens.md), [design-system/components.md](design-system/components.md), [design-system/themes.md](design-system/themes.md), [design-system/TONE_OF_VOICE.md](design-system/TONE_OF_VOICE.md)
- **Arsitektur & Aturan Bisnis**: [docs/architecture.md](docs/architecture.md), [docs/business-rules.md](docs/business-rules.md), [docs/development.md](docs/development.md), [docs/SPEC_APLIKASI.md](docs/SPEC_APLIKASI.md)
- **Kualitas & Verifikasi BrowserOS Neo**: [quality/acceptance-criteria.md](quality/acceptance-criteria.md), [quality/browser-verification.md](quality/browser-verification.md), [quality/device-matrix.md](quality/device-matrix.md), [quality/theme-verification.md](quality/theme-verification.md)
- **Skill Penjaga Design System**: [.agents/skills/design-system-guardian/SKILL.md](.agents/skills/design-system-guardian/SKILL.md)
