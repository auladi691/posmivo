# Coffee Shop Operating System

## Panduan desain dan kelanjutan sesi

- [Panduan desain utama](docs/design-direction.md) menyimpan gaya referensi, token visual, komposisi, dan ketentuan konsistensi.
- [Catatan sesi](SESSION.md) menyimpan konteks pekerjaan terakhir, hasil uji, batasan, dan langkah berikutnya.
- [Verifikasi visual](docs/ui-reference-review.md) mencatat pengujian revisi UI terakhir.

Monorepo POS untuk operasional coffee shop: kasir Android, backoffice web, katalog dan resep, inventory ledger, shift kas, pembayaran, laporan, audit, dan akses multi-outlet.

Implementasi ini adalah **online-first** dan memiliki fondasi offline-ready (UUID client, idempotency, device/outlet scope, antrean pembayaran lokal). Fase offline penuh tetap membutuhkan kebijakan rekonsiliasi dan conflict resolution bisnis.

## Yang sudah tersedia

- API Fastify + PostgreSQL/Drizzle dengan tenant dan outlet isolation.
- First-run setup, login, session revocation, role/permission, feature flags, dan audit log.
- Menu, kategori, modifier, recipe versioning, receiving/waste/adjustment/count/transfer.
- Kasir web dan Android: cart, modifier, quote harga authoritative, tunai, static QRIS manual, order type, catatan, fulfillment.
- Shift: buka, kas masuk/keluar, tutup, expected cash dan variance.
- Receipt web/PDF/print system; Android print/share PDF ketika perangkat mendukung.
- Laporan date range (maks. 366 hari), filter metode/kasir, CSV formula-safe, XLSX, dashboard polling.
- Idempotency transaction dan recovery pending payment tanpa menggandakan order.
- Security boundary: Argon2id, HttpOnly web session cookie, encrypted Android token, current-session permission/flag lookup.

## Struktur

- \`apps/api\` — API Fastify dan integration test.
- \`apps/web\` — backoffice Next.js.
- \`apps/pos\` — Android Expo/React Native.
- \`packages/contracts\` — permission, feature key, kontrak bersama.
- \`packages/database\` — schema, migration, DB client.
- \`docs\` — PRD rekonstruksi dan keputusan arsitektur.

## Prasyarat lokal

- Node.js 24+, pnpm 11+.
- PostgreSQL 14+ aktif di \`localhost:5432\`.
- Database kosong yang dapat dibuat oleh user PostgreSQL. Docker Compose tersedia sebagai opsi.

Buat database \`coffee_pos\`, lalu salin \`.env.example\` ke \`.env\` dan isi \`DATABASE_URL\` serta \`JWT_SECRET\`. Jangan gunakan secret contoh untuk production.

## Menjalankan

\`\`\`sh
pnpm install
pnpm db:migrate
pnpm dev
\`\`\`

Buka [http://localhost:3000](http://localhost:3000). Pada first run, buat organisasi, outlet, dan akun owner melalui layar setup. API berjalan di [http://localhost:4000](http://localhost:4000).

Untuk Android Expo/Metro:

\`\`\`sh
pnpm dev:android
\`\`\`

\`apps/pos/dist\` berisi export bundle Android yang telah dibuat pada quality gate ini. Itu bukan APK signed; pembuatan APK/AAB final memerlukan Android SDK/build profile dan device/emulator.

## Quality gate

\`\`\`sh
pnpm typecheck
TEST_DATABASE_URL=postgresql://<user>@localhost:5432/postgres pnpm --filter @pos/api test
pnpm build
\`\`\`

Integration test membuat database sementara sendiri dengan prefix \`pos_test_\` lalu menghapusnya. Ia tidak menyentuh database operasional \`coffee_pos\`.

## Deployment GitHub + Vercel

Monorepo ini dipasang sebagai dua project Vercel yang terhubung ke repository yang sama:

- \`apps/web\` — dashboard dan kasir Next.js.
- \`apps/api\` — API Fastify yang diekspor sebagai aplikasi serverless.

Gunakan PostgreSQL cloud untuk deployment; alamat database lokal tidak dapat dijangkau dari Vercel. Untuk beban serverless, gunakan transaction pooler dan simpan \`DATABASE_URL\`, \`JWT_SECRET\`, \`WEB_ORIGIN\`, serta \`API_URL\` sebagai environment variables Vercel. Nilai rahasia tidak boleh ditulis ke repository.

Environment produksi minimum:

- Project API: \`NODE_ENV=production\`, \`DATABASE_URL\`, \`JWT_SECRET\`, dan \`WEB_ORIGIN\`.
- Project web: \`API_URL\` yang menunjuk ke URL HTTPS project API.

Jalankan migration terhadap database produksi sebelum aplikasi digunakan. Data lokal dan akun uji tidak otomatis dipindahkan ke produksi.

## Data uji UI (opsional)

Untuk database terpisah \`coffee_pos_test\`:

\`\`\`sh
pnpm db:migrate
TEST_DATABASE_URL=postgresql://<user>@localhost:5432/coffee_pos_test pnpm exec tsx apps/api/src/qa-seed.ts
\`\`\`

Seed ini menolak database yang sudah terisi. Akun uji hanya untuk QA lokal: \`qa@example.test\` / \`qa-local-only-2026\`. Jangan seed atau memakai kredensial ini di lingkungan produksi.

## Kontrak operasional yang masih memerlukan integrasi eksternal

- QRIS yang tersedia sekarang adalah static QRIS + konfirmasi manual. Dynamic QRIS membutuhkan credential/provider merchant.
- Cetak fisik membutuhkan printer yang kompatibel dengan OS/tablet dan konfigurasi deployment. Aplikasi tetap menyediakan print dialog/PDF.
- Refund lintas shift, partial/split payment, dan full offline conflict resolution belum diaktifkan karena membutuhkan kebijakan bisnis tambahan.
- HTTPS, secret manager, backup/restore PostgreSQL, observability, dan deployment hardening wajib disiapkan sebelum production.

Dokumen status dan keputusan arsitektur ada di [docs/STATUS.md](docs/STATUS.md), [docs/PRD.md](docs/PRD.md), dan [docs/architecture.md](docs/architecture.md).
