# Posmivo POS

**Posmivo** — **Modern · Innovative · Versatile · Optimized**

Posmivo adalah platform Point of Sale (POS) modern untuk berbagai jenis usaha, dengan kasir, manajemen pesanan, shift, katalog produk/resep, persediaan, laporan, serta cetak struk & tiket thermal dalam satu sistem multi-peran dan multi-outlet.

## Identitas Project & Infrastruktur

| Bagian | Konfigurasi |
| :--- | :--- |
| GitHub | [`auladi691/posmivo`](https://github.com/auladi691/posmivo.git) |
| Server VPS | Freestyle (`posmivo-vm` pada `https://dash.freestyle.sh/`) |
| Android App | `com.posmivo.pos` (Versi `0.3.6`, versionCode `14`, scheme `posmivopos`) |
| Design System | **Passport (`tiket.design` / TDS) × Zenith (ikon & ilustrasi)** — lihat [DESIGN.md](DESIGN.md) |
| Aset & Logo | Inventaris lengkap di [design-system/ASSETS.md](design-system/ASSETS.md) |
| Database | PostgreSQL (`@pos/database` + Drizzle migrations) |

## Arsitektur Monorepo

| Workspace | Lokasi | Peran |
| :--- | :--- | :--- |
| `@pos/contracts` | [packages/contracts](packages/contracts) | Schema Zod, peran & izin, saluran order, target printer, konfigurasi brand `posmivoBrand` |
| `@pos/database` | [packages/database](packages/database) | Koneksi PostgreSQL, schema Drizzle, serta file migrasi SQL |
| `@pos/api` | [apps/api](apps/api) | Fastify API (`/v1/*`), autentikasi, kasir, persediaan, shift, laporan, antrean cetak |
| `@pos/web` | [apps/web](apps/web) | Next.js App Router, UI utama POS (Passport × Zenith), service worker `posmivo-*`, proxy `/api/*` |
| `@pos/mobile` | [apps/pos](apps/pos) | Expo / React Native WebView Shell + modul native Kotlin `com.posmivo.posprinter` |

## Perintah Pengembangan

```bash
pnpm install
pnpm dev            # Menjalankan API (:4000) dan Web (:3000)
pnpm typecheck      # Pemeriksaan TypeScript seluruh workspace
pnpm lint           # Pemeriksaan lint & formatting check
pnpm test           # Unit & integrasi test (@pos/contracts, @pos/api, @pos/web, @pos/mobile)
pnpm build          # Build produksi seluruh workspace
```

Katalog interaktif Design System tersedia saat mode pengembangan di `http://localhost:3000/dev/design-system`.

## Environment Variables Penting

| Variabel | Fungsi |
| :--- | :--- |
| `DATABASE_URL` | Connection string PostgreSQL |
| `JWT_SECRET` | Secret token autentikasi (minimal 48 karakter acak di produksi) |
| `WEB_ORIGIN` | Origin URL publik web (wajib HTTPS di produksi) |
| `API_URL` | URL internal API untuk proxy Next.js (default `http://127.0.0.1:4000`) |
| `POSMIVO_OFFLINE_OPERATIONS` | `1` untuk mengaktifkan mode transaksi offline tablet |
| `EXPO_PUBLIC_WEB_URL` | URL tujuan WebView pada aplikasi Android `@pos/mobile` |

## Dokumentasi Utama

- **Aturan & Desain**: [AGENTS.md](AGENTS.md), [DESIGN.md](DESIGN.md), [BRAND_GUIDELINES.md](BRAND_GUIDELINES.md), dan [design-system/](design-system/)
- **Spesifikasi & Teknis**: [docs/SPEC_APLIKASI.md](docs/SPEC_APLIKASI.md), [docs/architecture.md](docs/architecture.md), [docs/ROLE_ACCESS_AND_NOTIFICATIONS.md](docs/ROLE_ACCESS_AND_NOTIFICATIONS.md), [docs/THREE_PRINTERS.md](docs/THREE_PRINTERS.md), dan [docs/APK_SOURCE_CODE_DOCUMENTATION.md](docs/APK_SOURCE_CODE_DOCUMENTATION.md)
