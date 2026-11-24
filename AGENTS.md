# Posmivo — Aturan Pengerjaan

Posmivo (*Modern, Innovative, Versatile, Optimized*) adalah platform Point of Sale yang dibangun di atas fondasi monorepo Web (Next.js), API (Fastify), PostgreSQL (Drizzle), dan Android APK Shell (`com.posmivo.pos`).

## Standar Design System (Passport × Zenith)

- **Acuan desain tunggal**: Seluruh tampilan, token, komponen, state, dan interaksi UI Posmivo wajib mengikuti **Passport (`tiket.design` / TDS)**, **kecuali ikon layanan ekspresif dan ilustrasi** yang menggunakan gaya **Zenith**.
- Baca [DESIGN.md](DESIGN.md), [BRAND_GUIDELINES.md](BRAND_GUIDELINES.md), dan folder [design-system/](design-system/) sebelum menambah atau mengubah UI.
- Gunakan token resmi di `apps/web/app/v8-tokens.css` (jangan hardcode hex warna, radius, atau elevasi sembarangan) dan komponen reusable dari `apps/web/components/v8` (`@/components/v8`). Showcase interaktif tersedia di `/dev/design-system`.
- **Warna aksi & kontras**: Tombol primer memakai `--primary` (`#0064D2` / `TDS_B500`, WCAG AA `5.6:1`), hover/active `--primary-deep` (`#004FA7` / `TDS_B600`), dan identitas merek/indikator aktif/focus ring memakai `--brand-accent` (`#007CFF` / `TDS_B400`).
- **Tipografi**: Gunakan **Plus Jakarta Sans** (display/heading/angka keuangan `tabular-nums`) dan **Inter** (teks operasional) pada skala Passport Mobile/Website (`--tds-type-*`). Jangan pernah menyalin atau memakai aset/font proprietary dari APK pihak ketiga.
- **Ikon & Ilustrasi Zenith**: Gunakan `ZenithServiceIcon` (`MobileServiceIcon`) untuk ikon layanan/menu cepat bergaya Zenith dan `StateIllustration` untuk ilustrasi status, serta pertahankan ilustrasi hero Beranda mobile dan foto produk Kasir yang dibekukan.
- **Penamaan brand**: Selalu gunakan **Posmivo** (jangan pernah gunakan nama brand lama/legacy).

## Skill Dinonaktifkan di Workspace Ini

- `myim3-figma-translate` (global) tidak dipakai di project ini; jangan memuat atau menjalankannya di Posmivo. Skill global lain tetap berlaku.

## Proteksi Sistem dan UI

- Pertahankan seluruh fitur, route, izin, kalkulasi, API/database, auth, pembayaran, printer, offline behavior, dan state transaksi. Jangan ubah ilustrasi atau tampilan gambar produk Kasir yang dibekukan.
- Prioritaskan tablet dan smartphone sekaligus pastikan desktop tetap rapi: uji matriks `320px`, `360/390px`, `768×1024` / `834×1194`, `1024×768` / `1194×834`, dan `1440×900`, termasuk zoom `200%`, fokus keyboard, target sentuh nyaman (`>= 44px`), safe area, dan nol overflow horizontal.

## Browser dan Audit

- Gunakan BrowserOS neo (`browseros-neo`) untuk mengakses akun yang sudah login, memakai tab milik sesi sendiri dan menjaga tab/draft pengguna tetap utuh.
- Jangan membuat transaksi, mengubah pengaturan produksi, menutup shift, atau mencetak fisik hanya untuk keperluan audit. Jangan mengambil atau mencetak credential/data operasional ke laporan.

## Batas Pekerjaan & Git

- Pertahankan skema/alur inti backend, kalkulasi, workflow, bridge Android, dan sistem printer kecuali perubahan disetujui.
- Perubahan bersifat lokal terlebih dahulu. Tanpa izin eksplisit, jangan `git add`/`commit`/`push`, membuat PR, merge, deploy, atau mengubah remote.
- Setelah perubahan yang disetujui: jalankan typecheck, lint, test, dan build yang relevan, lalu laporkan hasil secara jujur termasuk bila ada tes yang gagal atau skipped.
- Baca juga instruksi Next.js di `apps/web/AGENTS.md` sebelum mengubah kode frontend.
