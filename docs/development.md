# Panduan Pengembangan Lokal — Posmivo

Dokumen ini merangkum cara menjalankan, menguji, dan memverifikasi Posmivo di lingkungan pengembangan lokal.

## 1. Prasyarat & Menjalankan Server Lokal

- Node.js + `pnpm` terpasang di root monorepo.
- PostgreSQL lokal berjalan sesuai variabel di `.env` (jangan pernah menyalin atau menyertakan file `.env` ke dokumentasi atau Git).

Menjalankan API (`http://127.0.0.1:4000`) dan Web (`http://localhost:3000`):

```bash
# Terminal 1: API Fastify
set -a; [ -f .env ] && source .env; set +a
cd apps/api && ../../node_modules/.bin/tsx src/server.ts

# Terminal 2: Web Next.js (gunakan NEXT_DIST_DIR terpisah bila .next terkunci izin)
NEXT_DIST_DIR=.next-local-dev API_URL=http://127.0.0.1:4000 pnpm --filter @pos/web exec next dev --port 3000
```

Pemeriksaan kesiapan cepat:

- Web: `http://localhost:3000/` (harus mengembalikan HTTP `200`)
- Showcase Design System: `http://localhost:3000/dev/design-system`
- API ready probe: `http://127.0.0.1:4000/v1/ready`

## 2. Perintah Pemeriksaan Teknis

```bash
# TypeScript & Lint Web
pnpm --filter @pos/web typecheck
pnpm --filter @pos/web lint

# Unit & Component Tests Web (Vitest + happy-dom)
pnpm --filter @pos/web test

# Kontrak bersama
pnpm --filter @pos/contracts test

# Audit Design System otomatis (tautan Markdown, token Light/Dark, rasio kontras WCAG AA, nama legacy, Anti-Slop)
pnpm audit:design-system

# Visual Regression otomatis (Chromium terisolasi + pixel diff terhadap baseline di tests/visual-baselines/)
pnpm test:visual
# Perbarui baseline hanya setelah hasil visual ditinjau dan disetujui:
# pnpm test:visual:update

# Build produksi lokal (aman terhadap .next yang terkunci izin)
NEXT_DIST_DIR=.next-verify-build pnpm --filter @pos/web build && rm -rf apps/web/.next-verify-build
```

Catatan: setelah menjalankan build dengan `NEXT_DIST_DIR` kustom, kembalikan `apps/web/next-env.d.ts` bila Next.js mengubah path tipe build sementara (`git checkout -- apps/web/next-env.d.ts`).

## 3. Verifikasi Visual & Tema di BrowserOS Neo

Setiap perubahan UI wajib diperiksa di BrowserOS Neo sebelum dinyatakan selesai:

- Prosedur langkah demi langkah: [quality/browser-verification.md](../quality/browser-verification.md)
- Matriks perangkat & breakpoint: [quality/device-matrix.md](../quality/device-matrix.md)
- Matriks tema Light, Dark, dan System: [quality/theme-verification.md](../quality/theme-verification.md)
- Bukti screenshot disimpan secara lokal di `artifacts/ui-verification/` (diabaikan oleh `.gitignore` agar file biner besar tidak masuk Git).

## 4. Shell Android (`apps/pos`)

Pengembangan dan uji shell Android tersedia di [apps/pos/README.md](../apps/pos/README.md) serta dokumentasi arsitektur APK di [APK_SOURCE_CODE_DOCUMENTATION.md](APK_SOURCE_CODE_DOCUMENTATION.md). Perubahan web UI tidak memerlukan build APK baru kecuali menyentuh modul native, bridge, atau aset launcher Android.

## 5. Akun Super Admin

Jalankan migrasi DB dan build API sebelum menyiapkan akun. Dari terminal privat di server, gunakan `DATABASE_URL` dan `JWT_SECRET` yang sama dengan API. Siapkan `PLATFORM_ADMIN_EMAIL` serta `PLATFORM_ADMIN_PASSWORD_HASH` (Argon2id) di environment terminal. Konfigurasi lama tersebut tidak lagi memberi akses login langsung.

```bash
node apps/api/dist/platform-admin.js bootstrap 'Penyiapan akun Super Admin pertama'
```

Masukkan kunci yang muncul ke aplikasi autentikator sebagai akun berbasis waktu, lalu simpan kode cadangan di tempat terpisah. Masuk lewat `/platform` dengan email, kata sandi, dan kode enam digit. Setelah login pertama, kode cadangan dapat dipakai sekali untuk masuk. Tindakan sensitif tetap meminta kode autentikator yang belum dipakai.

Gunakan `add` dengan email dan hash kata sandi operator lain untuk menambah akun pribadi. Jika autentikator hilang, gunakan `recover`, hash kata sandi baru, dan alasan pemulihan. Proses mengganti kunci dan kode cadangan serta mencabut sesi lama. Gunakan `disable` untuk menonaktifkan akun dan mencabut sesi; hash kata sandi tidak diperlukan. Tindakan ini tercatat di `platform_admin_events`. Jika `JWT_SECRET` berubah, lakukan `recover` agar kunci autentikator terdaftar kembali dengan rahasia baru.
