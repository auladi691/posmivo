# Posmivo — Aturan Pengerjaan

Posmivo (*Modern, Innovative, Versatile, Optimized*) adalah platform Point of Sale yang dibangun di atas fondasi monorepo Web (Next.js), API (Fastify), PostgreSQL (Drizzle), dan Android APK Shell (`com.posmivo.pos`).

## Standar Design System (Velodrome)

- **Acuan desain tunggal**: Seluruh UI Posmivo mengikuti sistem **Velodrome** (keputusan redesign total 2026-11-26, menggantikan Passport/TDS × Zenith). Gaya: soft-minimal SaaS — kanvas abu terang, kartu putih radius besar tanpa border, hero foto fluted-glass hijau, aksen lime + lavender, kontrol pill. Aturan lengkap di [DESIGN.md](DESIGN.md).
- **Referensi terkunci**: Gambar acuan, urutan kartu Ringkasan, dan status migrasi ada di [checkpoint Velodrome](docs/references/velodrome/README.md). Identitas aktif adalah **Titik Transaksi** (opsi 1), siluet P dengan potongan diagonal. Gunakan [paket aset Posmivo](apps/web/public/images/brand/README.md).
- Baca [DESIGN.md](DESIGN.md), [BRAND_GUIDELINES.md](BRAND_GUIDELINES.md), dan [design-system/](design-system/) sebelum mengubah UI. Jangan kembalikan warna biru TDS, radius 4–12px, atau Plus Jakarta Sans/Inter.
- Token di `apps/web/app/v8-tokens.css` (nama `--tds-*` lama tetap ada sebagai alias yang sudah di-remap ke palet Velodrome) dan skin global di `apps/web/app/velodrome.css`. Komponen reusable dari `@/components/v8`; showcase di `/dev/design-system`.
- **Warna**: aksi primer `--primary` hitam `#111111` (teks putih); CTA positif/progress `--brand-accent` lime (`#9DBF3A`, teks **hitam**, jangan putih); data sekunder/link/focus ring lavender `--violet` (`#7A5CD6`). Label abu minimal `#6B6E75` di atas putih (WCAG AA).
- **Tipografi**: satu keluarga **Geist** (`next/font/google`), angka besar weight 500 dengan `tabular-nums`.
- **Navigasi**: desktop (`>= 1200px`) memakai sidebar putih `.vdSidebar` (ikon bulat, aktif = lingkaran hitam) di semua halaman; hero foto full-bleed hanya di Beranda, halaman lain pakai topbar polos `.vdTopbar`; tablet & phone memakai navbar **floating liquid glass** (Apple style).
- **Aset**: hero `apps/web/public/images/velodrome/hero-pos.webp` (orisinal, boleh diganti). Ikon layanan `ZenithServiceIcon` dan `StateIllustration` masih dipakai sampai diganti set Velodrome. Foto produk milik pengguna tidak diubah.
- **Copywriting**: ikuti [design-system/TONE_OF_VOICE.md](design-system/TONE_OF_VOICE.md) (diturunkan dari gaya Gojek): sapaan "kamu", sentence case, baku-santai tanpa slang/emoji, error selalu memberi langkah berikutnya, konfirmasi destruktif "[Aksi] [objek]?" + "Ya, [aksi]" / "Tidak jadi".
- **Penamaan brand**: Selalu gunakan **Posmivo** (jangan pernah gunakan nama brand lama/legacy).

## Skill Dinonaktifkan di Workspace Ini

- `myim3-figma-translate` (global) tidak dipakai di project ini; jangan memuat atau menjalankannya di Posmivo. Skill global lain tetap berlaku.

## Proteksi Sistem dan UI

- Pertahankan seluruh fitur, route, izin, kalkulasi, API/database, auth, pembayaran, printer, offline behavior, dan state transaksi. Tampilan, layout, dan copy boleh dirombak bebas, tapi setiap aksi harus tetap bisa dijangkau (menu, sheet, atau detail).
- Prioritaskan tablet dan smartphone sekaligus pastikan desktop tetap rapi: uji matriks `320px`, `360/390px`, `768×1024` / `834×1194`, `1024×768` / `1194×834`, dan `1440×900`, termasuk zoom `200%`, fokus keyboard, target sentuh nyaman (`>= 44px`), safe area, dan nol overflow horizontal.

## Browser dan Audit

- Gunakan BrowserOS neo (`browseros-neo`) untuk mengakses akun yang sudah login, memakai tab milik sesi sendiri dan menjaga tab/draft pengguna tetap utuh.
- Jangan membuat transaksi, mengubah pengaturan produksi, menutup shift, atau mencetak fisik hanya untuk keperluan audit. Jangan mengambil atau mencetak credential/data operasional ke laporan.

## Batas Pekerjaan & Git

- Pertahankan skema/alur inti backend, kalkulasi, workflow, bridge Android, dan sistem printer kecuali perubahan disetujui.
- Perubahan bersifat lokal terlebih dahulu. Tanpa izin eksplisit, jangan `git add`/`commit`/`push`, membuat PR, merge, deploy, atau mengubah remote.
- Setelah perubahan yang disetujui: jalankan typecheck, lint, test, dan build yang relevan, lalu laporkan hasil secara jujur termasuk bila ada tes yang gagal atau skipped.
- Baca juga instruksi Next.js di `apps/web/AGENTS.md` sebelum mengubah kode frontend.
