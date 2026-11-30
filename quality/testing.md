# Standar Pengujian Teknis — HalmitPOS

Setiap perubahan UI, token, tema, atau komponen bersama wajib melewati rangkaian pemeriksaan teknis berikut sebelum verifikasi visual dinyatakan final.

## 1. Rangkaian Perintah Wajib

| Pemeriksaan | Perintah | Cakupan |
| :--- | :--- | :--- |
| TypeScript check | `pnpm --filter @pos/web typecheck` | Validasi tipe seluruh komponen, hook tema, halaman, dan tes |
| Lint check | `pnpm --filter @pos/web lint` | Pemeriksaan lint kode frontend |
| Unit & component tests | `pnpm --filter @pos/web test` | Vitest (`happy-dom`) mencakup `ThemeProvider`, kontras token, `Settings`, `Orders`, `Inventory`, `Cashier`, `V8` komponen |
| Contracts tests | `pnpm --filter @pos/contracts test` | Validasi skema dan kontrak bersama bila disentuh |
| Design system audit | `node scripts/audit-design-system.mjs` | Validasi tautan Markdown, kelengkapan token Light/Dark, rasio kontras WCAG AA |
| Production build | `NEXT_DIST_DIR=.next-verify-build pnpm --filter @pos/web build && rm -rf apps/web/.next-verify-build` | Validasi kompilasi penuh Next.js 16 Turbopack tanpa error SSR/client boundary |

## 2. Kontrak Tes Tema & Komponen

Suite `apps/web/lib/design-system/foundation.test.tsx` dan `apps/web/app/settings.test.tsx` memverifikasi:

- Default tema `'system'` saat belum ada preferensi tersimpan.
- Transisi `'light'`, `'dark'`, `'system'`, persistensi `localStorage` + cookie, serta reaksi otomatis terhadap event `matchMedia('(prefers-color-scheme: dark)')` tanpa menimpa preferensi `'system'`.
- Kontras WCAG AA untuk token Velodrome Light dan Dark.
- Pengaturan tampilan (`Terang | Gelap | Sistem` / `Light | Dark | System`) tampil di Pengaturan dan langsung aktif tanpa tombol Simpan, sementara `accentColor` kustom tetap terkunci (`[name="accentColor"]` tidak dirender).

## 3. Batas Keamanan Pengujian

- Jangan pernah menjalankan migrasi, seed, atau tes destruktif terhadap database produksi.
- Laporkan jumlah tes lulus, gagal, dan dilewati (`skipped`) apa adanya tanpa pembulatan atau penyembunyian.
