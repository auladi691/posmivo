# Arsitektur Posmivo

Dokumen ini merangkum arsitektur teknis monorepo Posmivo dan batas sistem yang wajib dipertahankan saat pengembangan UI maupun backend.

## 1. Struktur Monorepo

| Paket | Lokasi | Tanggung Jawab |
| :--- | :--- | :--- |
| `@pos/marketing` | `apps/marketing/` | Website publik statis dan demo sintetis tanpa akun, API, atau database. CTA membuka pendaftaran di aplikasi kasir. `website/` bukan entry point pemasaran. |
| `@pos/web` | `apps/web/` | Aplikasi web Next.js 16 (App Router) dengan shell responsif Desktop/Tablet/Ponsel, service worker offline, dan proxy `/api/*` ke API |
| `@pos/api` | `apps/api/` | Layanan backend Fastify (`/v1/*`) untuk auth, katalog, penjualan, persediaan, shift, laporan, notifikasi, cetak, dan sinkronisasi offline |
| `@pos/database` | `packages/database/` | Skema PostgreSQL (32 tabel) dan 24 migrasi Drizzle ORM |
| `@pos/contracts` | `packages/contracts/` | Skema Zod bersama, matriks izin, tipe saluran order, rute cetak tiga tujuan, dan kontrak brand |
| `@pos/mobile` | `apps/pos/` | Shell Android Expo/React Native (`com.posmivo.pos`) + modul Kotlin ESC/POS (Bluetooth SPP & LAN TCP 9100) |

## 2. Batas Tenant, Outlet, dan Keamanan

- `organization_id` adalah batas isolasi tenant. Setiap entitas operasional selalu terikat `outlet_id`.
- Hak akses user terhadap organisasi/outlet ditentukan melalui `memberships` dan `rolePermissions`, bukan ditanam langsung pada tabel `users`.
- Autentikasi mendukung email + password (Argon2id) serta PIN 6 digit per terminal (`pinCredentials`, `pinTerminals`). Token sesi di-hash dan dapat dicabut per perangkat.
- Setiap mutasi sensitif mencatat `auditLogs` (actor, outlet, target, metadata, IP, user agent) dalam transaksi database yang sama.

## 3. Aliran Request & Konsistensi Data

- Client mengirimkan token sesi dan header `Idempotency-Key` pada mutasi yang dapat diulang (pembayaran, penyimpanan pesanan, sinkronisasi offline).
- API memvalidasi sesi, membership outlet aktif, permission, dan feature flag sebelum menjalankan logika domain.
- **Ledger persediaan**: `inventoryMovements` bersifat immutable. Saldo dihitung atau direkonsiliasi dari movement ledger; penjualan mencatat consumption movement berdasarkan versi resep (`recipeVersion`) yang terekam pada order.

## 4. Kesiapan Offline & Cetak

- Saat mode offline aktif (`POSMIVO_OFFLINE_OPERATIONS=1`), client membuat UUID lokal, memisahkan waktu client dan waktu server, serta menandai `sync_status` (`pending`, `synced`, `failed`, `conflict`).
- Cetak tiga tujuan (**Pelanggan**, **Bar**, **Dapur**) dikelola melalui `printJobs` dan agen cetak Android APK (`printAgents`) dengan pemetaan kategori outlet yang eksplisit.

## 5. Arsitektur Lapisan Presentasi Web (`apps/web`)

Urutan cascade CSS diatur eksplisit di [apps/web/app/globals.css](../apps/web/app/globals.css):

```css
@layer theme, base, legacy, components, velodrome, utilities;
```

1. **Token (`base`)**: `tokens.css` (pemilik tunggal seluruh primitif dan token semantik Velodrome Light, Dark, dan System).
2. **Legacy & komponen (`legacy`, `components`)**: `styles.css`, `app-pages.css`, `app-shell.css`, `cashier.css`, `responsive-mobile.css`, `shared-components.css`.
3. **Skin Velodrome (`velodrome`)**: `velodrome.css` dan `velodrome-hig.css`.
4. **Utilitas Tailwind (`utilities`)**: Kelas utilitas Tailwind v4.
5. **Penyedia global (`apps/web/components/design-system/providers.tsx`)**: `MotionConfig` (`reducedMotion="user"`), `ThemeProvider` (`system | light | dark`), `I18nProvider` (`id | en`), `TooltipProvider`, dan `FeedbackProvider`.

### Rute Web Aktif

- `/` (`apps/web/app/page.tsx`): Aplikasi utama terautentikasi (Login PIN/Email + workspace Ringkasan, Kasir, Pesanan, Shift & kas, Menu & resep, Persediaan, Laporan, Tim & akses, Pengaturan, Jejak aktivitas).
- `/receipt/[id]` (`apps/web/app/receipt/[id]/page.tsx`): Pratinjau dan cetak struk pelanggan / tiket produksi (tampilan cetak selalu ink-on-white).
- `/offline` (`apps/web/app/offline/page.tsx`): Fallback struk offline perangkat.
- `/dev/design-system` (`apps/web/app/dev/design-system/page.tsx`): Showcase interaktif token, tema Light/Dark, dan seluruh komponen bersama.
