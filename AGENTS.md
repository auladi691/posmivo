# Posmivo: Aturan Pengerjaan dan Gerbang Kualitas

Posmivo adalah platform Point of Sale (POS) untuk bisnis F&B, kafe, restoran, dan ritel di atas monorepo Web (`apps/web`, Next.js), API (`apps/api`, Fastify), PostgreSQL (`packages/database`, Drizzle), kontrak bersama (`packages/contracts`), dan Android APK Shell (`apps/pos`, `com.posmivo.pos`).

Dokumen ini adalah titik masuk wajib untuk setiap sesi agen AI. Baca dokumen ini dan aktifkan skill [design-system-guardian](.agents/skills/design-system-guardian/SKILL.md) sebelum mengubah UI.

## Sumber Kebenaran Tunggal

| Otoritas | Lokasi | Peran |
| :--- | :--- | :--- |
| Identitas visual & prinsip | [DESIGN.md](DESIGN.md) | Standar visual Velodrome (Terang saja), Public Sans lokal, warna, anti-pattern |
| Identitas brand & logo | [BRAND_GUIDELINES.md](BRAND_GUIDELINES.md) | Logo bulat, wordmark, splash, batas penamaan Posmivo |
| Fondasi & token executable | [apps/web/app/tokens.css](apps/web/app/tokens.css) | Nilai token primer, semantik Light, radius, spacing, elevasi, motion, chart |
| Skin & layout global | [apps/web/app/velodrome.css](apps/web/app/velodrome.css), [apps/web/app/velodrome-hig.css](apps/web/app/velodrome-hig.css) | Shell responsif: sidebar mulai 768px, dock khusus ponsel di bawah 768px |
| Komponen UI kanonik | [apps/web/components/design-system/index.ts](apps/web/components/design-system/index.ts) | Implementasi komponen bersama (pratinjau interaktif di `/dev/design-system`) |
| Kontrak design system | [design-system/](design-system/foundations.md) | Foundations, token, komponen, layout, navigasi, responsif, interaksi, tema, a11y, copy |
| Aturan bisnis terproteksi | [docs/business-rules.md](docs/business-rules.md) | Alur transaksi, stok, pembayaran, printer, offline, dan aset yang dilindungi |
| Lingkungan server | [docs/ENVIRONMENTS.md](docs/ENVIRONMENTS.md) | GitHub, pengembangan lokal, dan status hosting Altare |
| Arsitektur & pengembangan | [docs/architecture.md](docs/architecture.md), [docs/development.md](docs/development.md) | Batas tenant/outlet, alur API, perintah build/test lokal |
| Standar verifikasi & QA | [quality/acceptance-criteria.md](quality/acceptance-criteria.md) | Matriks perangkat, verifikasi tampilan Terang, prosedur BrowserOS Neo, gerbang kualitas A sampai H |
| Alur & kualitas mobile/tablet | [docs/ux-flows.md](docs/ux-flows.md), [docs/frontend.md](docs/frontend.md), [docs/ui-quality.md](docs/ui-quality.md) | Semua fitur, Profil toko, popup mobile, coach mark, upgrade |
| Panduan copy Indonesia | [design-system/TONE_OF_VOICE.md](design-system/TONE_OF_VOICE.md) | Sapaan "kamu", sentence case, baku-santai, konfirmasi destruktif, format angka/waktu |
| Aturan Next.js lokal | [apps/web/AGENTS.md](apps/web/AGENTS.md) | Wajib dibaca sebelum mengubah kode frontend Next.js |

Dokumen historis di `docs/` (termasuk arsip Passport/TDS, Astryx, atau laporan tanggal lama) tidak boleh menggantikan standar aktif di atas. Panduan eksternal (Anti-Slop, Apple HIG, shadcn/ui) berlaku sebagai filter kualitas pendukung dan tidak boleh menimpa `DESIGN.md` atau aturan bisnis proyek.

## Proteksi Sistem dan Aset

Pertahankan seluruh perilaku berikut tanpa perubahan diam-diam:

- Logika bisnis, kontrak API, skema dan data PostgreSQL, autentikasi email/PIN, izin peran, routing, state transaksi, kalkulasi keranjang/pajak/diskon/laba, ledger persediaan immutable, alur shift dan kas, antrean offline idempoten, bridge Android, dan cetak tiga tujuan (pelanggan, bar, dapur).
- Foto produk kasir (`apps/web/public/images/products/`, `apps/web/public/images/menu-book/`, `product-image.tsx`) dan URL sumbernya dibekukan. Sejak 30 Nov 2026, atas permintaan pemilik, kartu menu Kasir menampilkan foto penuh (`object-fit: cover`) dengan scrim bawah agar nama dan harga terbaca; jangan kembalikan ke tampilan `contain`.
- Aset brand yang disetujui ([design-system/ASSETS.md](design-system/ASSETS.md)) tidak diganti atau diinversi secara otomatis.
- Cetak struk (`@media print` dan kertas struk di `/receipt/[id]`) tetap menggunakan tampilan cetak tinta gelap di atas kertas putih, terlepas dari tema tampilan aplikasi.
- Nama tampilan aplikasi **Posmivo** di UI, metadata, splash, dan label APK. Pertahankan aset simbol yang disetujui, path `posmivo-*`, dan kunci storage. ID aplikasi Android: `com.posmivo.pos`.

## Kepatuhan Design System & Tema

- Gunakan hanya sistem **Velodrome** ([DESIGN.md](DESIGN.md)). Jangan kembalikan palet biru Passport/TDS (`#007CFF`/`#0064D2`), hijau hutan lama (`#294B38`), font Plus Jakarta Sans/Inter, atau override warna hardcoded per halaman.
- Posmivo hanya memakai mode **Terang** ([design-system/themes.md](design-system/themes.md)). Semua halaman, komponen, overlay, dan grafik memakai token semantik Light di `apps/web/app/tokens.css`, dengan `color-scheme: only light`.
- Autentikasi memakai satu bingkai terang: ilustrasi kedai dan panel form inline. Tampilkan identitas Posmivo di panel form, tanpa pill informasi toko.
- Tidak ada pemilih tema atau pengaturan Tampilan. Jangan menambah token Dark, selector `[data-theme='dark']`/`.dark`, `@media (prefers-color-scheme: dark)`, atau kelas `dark:`.
- Perbaiki inkonsistensi pada token bersama atau komponen kanonik di `apps/web/components/design-system/`, bukan dengan menambal CSS lokal per halaman.
- Terapkan filter kualitas Anti-Slop (During Mode saat mengembangkan, After Mode saat mengaudit) dan prinsip ergonomi Apple HIG tanpa meniru gaya native iOS secara membabi buta.
- Target aksesibilitas: WCAG 2.2 Level AA (kontras teks minimal `4.5:1`, teks besar dan batas kontrol minimal `3:1`, target sentuh `>= 44px`, focus ring terlihat di tampilan Terang, reflow zoom `200%`, `prefers-reduced-motion`).

## Verifikasi Wajib di BrowserOS Neo

Kompilasi atau build sukses bukan bukti kesiapan UI. Setiap perubahan UI wajib diverifikasi di **BrowserOS Neo** (`browseros-neo`):

1. Buka aplikasi lokal di tab milik sesi agen sendiri tanpa mengganggu tab atau draft pengguna.
2. Periksa hasil render nyata lintas matriks perangkat ([quality/device-matrix.md](quality/device-matrix.md)), orientasi portrait dan landscape, serta tampilan Terang saat OS dalam mode gelap, preferensi tema lama, dan muat ulang ([quality/theme-verification.md](quality/theme-verification.md)).
3. Uji interaksi nyata (navigasi, filter, dialog, sheet, form, fokus keyboard, dan perubahan orientasi tanpa kehilangan state).
4. Jangan pernah membuat transaksi asli, mengubah pengaturan produksi, menutup shift produksi, atau memicu printer fisik hanya untuk verifikasi visual.
5. Jika ditemukan cacat visual atau konsistensi, perbaiki akar masalahnya dan verifikasi ulang di BrowserOS Neo sampai semua kriteria penerimaan terpenuhi.

## Batas Pekerjaan, Git, dan Skill

- Perubahan bersifat lokal terlebih dahulu. Tanpa izin eksplisit pengguna, jangan menjalankan `git add`, `git commit`, `git push`, membuat PR, merge, deploy, atau mengubah remote.
- Setelah perubahan kode: jalankan `typecheck`, `lint`, `test`, validasi design system, dan `build` (gunakan `NEXT_DIST_DIR=.next-verify-build` bila `.next` terkunci izin lokal, lalu bersihkan artefak sementara). Laporkan hasil secara jujur memakai status resmi (`PASS`, `FAIL`, `BLOCKED`, `NOT TESTED`, `NOT APPLICABLE`).
- Skill global `myim3-figma-translate` dinonaktifkan di workspace ini; jangan memuat atau menjalankannya di Posmivo.
- Prosedur lengkap gerbang kualitas A sampai H dan Definition of Done: [quality/acceptance-criteria.md](quality/acceptance-criteria.md).

## Agent skills

Untuk SaaS Posmivo, gunakan `grill-with-docs`, `to-spec`, `to-tickets`, lalu `tdd` dan `code-review` untuk implementasi. Aturan produksi, UI, dan Git tetap berlaku.

### Issue tracker

Saat membaca atau mencatat spesifikasi dan tiket, gunakan [tracker Markdown lokal](docs/agents/issue-tracker.md).

### Domain docs

Sebelum membahas istilah atau keputusan arsitektur, ikuti [panduan satu glosarium Posmivo](docs/agents/domain.md).

<!-- BEGIN:turborepo-agent-rules -->

# This is NOT the Turborepo you know

Turborepo configuration, task behavior, and CLI commands can vary between installed versions and may differ from your training data. Resolve the `turbo` package from this file's directory or relevant workspace; in monorepos, it may not be visible from the repository root. For example, run `node -p "require.resolve('turbo/package.json')"` from a workspace that depends on `turbo`.

Read `docs/README.md` inside that installed package first, then read the relevant pages from its `docs/` directory before changing Turborepo configuration or commands. Heed deprecation notices. These bundled docs match the installed package version and are available without network access.

This block is written and re-added by `turbo` before repository-scoped commands when an AI agent is detected. In the Turborepo source repository, its template is defined in `crates/turborepo-cli/src/cli/agent_guidance.rs`. Removing the managed block while updates are enabled means a later qualifying invocation will add it again. Set `"agentGuidance": false` in the root `turbo.json` or `turbo.jsonc` to opt out; this does not remove an existing block. Keep the block committed with your work to avoid an uncommitted change on the next agent invocation.
<!-- END:turborepo-agent-rules -->
