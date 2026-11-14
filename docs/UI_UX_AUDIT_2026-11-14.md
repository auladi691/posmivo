# Halmit POS — audit UI/UX, 14 November 2026

Audit lokal terhadap kondisi working directory saat ini, bukan klaim validasi production. Prioritas tablet dan ponsel; desktop tetap diperiksa. Tidak ada perbaikan UI atau perubahan business logic dalam audit ini. Aturan penerapan foundation dan skill telah dicatat permanen di `../AGENTS.md` atas permintaan pemilik.

## Lingkup dan foundation

Halaman yang ditemukan dan diperiksa: Ringkasan, Kasir, Pesanan, Shift & kas, Menu & resep, Bahan baku/inventory, Laporan, Tim, Pengaturan, dan Audit. Tidak mengusulkan modul tambahan. Stack aktual Next.js 16.3.8, React 19.2.3, TypeScript; styling CSS global, CSS Modules dan semantic tokens. Lucide, Recharts dan Motion tersedia. Paket Astryx tidak terpasang: implementasi adalah komponen Halmit dengan acuan Astryx, bukan penggunaan komponen library Astryx yang dapat diklaim sudah lengkap.

Sumber proyek: `design-system.md`, `design-direction.md`, `SESSION_CHECKPOINT_2026-11-14.md`, serta keenam gambar asli di `references/halmit-primary-ui/`. Screenshot menjadi acuan visual; keputusan proyek terbaru seperti shell memenuhi viewport dan permukaan datar tetap dihormati. Tidak menggunakan eBay Evo. Ini audit usability dan konsistensi, bukan sertifikasi pixel parity.

Skill: better-interface beserta better-accessibility, better-layout, better-writing, better-typography, better-colors dan better-ui; Apple Design/HIG; Anti Slop core dan UI/human/layoutmobile/copywriting. Browser menggunakan BrowserOS neo, tab audit sendiri dan login oleh pemilik.

| Domain | Bukti diperiksa | Hasil |
| --- | --- | --- |
| Accessibility | Nama kontrol di accessibility tree, keyboard navigasi, dropdown, kalender, dialog, target sentuh, motion | Temuan batas input, fokus kalender dan composite widgets; audit assistive technology penuh belum dilakukan |
| Layout | Sepuluh halaman, lima viewport, tabel, navigasi, pengaturan dan checkout | Tidak ada overflow horizontal dokumen; summary checkout mempunyai scroll internal yang kurang jelas |
| Writing | Label, filter, empty states katalog/laporan, dialog pembayaran | Umumnya ringkas; instruksi kalender masih memakai “Klik” pada layar sentuh |
| Typography | Render tablet/ponsel/desktop, computed input sizes | Input pencarian dashboard 14px pada tablet; ponsel sudah 16px |
| Colors | Semantic tokens dan sampel computed foreground/background | Teks sampel lolos ambang terkait; batas input putih terlalu samar |
| UI | Surface, radius, ikon, focus/selected states, transisi dan referensi | Bahasa visual cukup konsisten; masih ada masalah komponen bersama di bawah |

## Temuan berurutan

Semua lokasi relatif terhadap root proyek. “Sesudah” adalah rekomendasi, belum diimplementasikan. Risiko menyebut potensi saat perbaikan dilakukan.

| Prioritas | Domain | Lokasi | Sebelum / bukti | Sesudah yang disarankan | Alasan dan risiko |
| --- | --- | --- | --- | --- | --- |
| HIGH | Colors / accessibility | `apps/web/app/design-tokens.css:24`; `apps/web/app/styles.css:103` | `--color-border-control: #e2e5ea`; input putih pada panel putih, termasuk field Pengaturan. Kontras batas 1.26:1. | Pisahkan border dekoratif dari batas kontrol; gunakan batas kontrol minimal 3:1 terhadap permukaan aktual, validasi seluruh state. | Bidang isian sulit dikenali. Ini bukan tuntutan agar semua border dekoratif gelap. Risiko rendah pada CSS, tetapi semua pemakai token harus diperiksa kembali. |
| MEDIUM | Accessibility | `apps/web/app/date-range-picker.tsx:278`, `:334` | Kalender ponsel 390px dibuka lewat keyboard; Escape menutup sheet tetapi fokus berakhir di BODY. Pada popover tablet 768px, fokus kembali ke trigger. | Kembalikan fokus secara eksplisit ke pembuka ketika sheet ditutup. | Pengguna keyboard kehilangan posisi. Risiko sedang: jangan mengganggu fokus dialog lain, pilihan tanggal atau handler filter. |
| MEDIUM | Accessibility | `apps/web/app/date-range-picker.tsx:534`; `apps/web/app/settings.tsx:2265`; `apps/web/app/sales.tsx:3041` | Kalender menggunakan `role=grid` dengan tombol langsung tanpa struktur row/gridcell; ArrowRight tidak memindahkan hari terfokus. Tab UI menggunakan role tab/tablist tanpa pola roving focus dan hubungan panel lengkap. Tab/Enter masih dapat digunakan; kalender sudah mempunyai aria-pressed. | Lengkapi pola keyboard/semantik composite atau gunakan semantik grup native yang sesuai. | Ekspektasi keyboard dan pembaca layar tidak konsisten. Bukan klaim bahwa seluruh kontrol tidak bisa digunakan. Risiko sedang karena fokus/event keyboard perlu dijaga tanpa mengubah nilai atau workflow. |
| MEDIUM | Layout / UI | `apps/web/app/styles.css:4694`; `.checkoutSummary` | Pada pembayaran 390px, summary setinggi sekitar 160px memuat konten sekitar 287px. Tombol ubah diskon tampak sebagian dan rincian memerlukan scroll internal. Total bayar tetap tersedia; konten tidak hilang permanen. Bukti `payment-390.jpg`. | Perjelas affordance scroll atau pertahankan total dan penjelasan diskon pada area yang mudah terlihat. | Penjelasan total mudah terlewat di ponsel. Risiko rendah–sedang: pertahankan DOM/event pembayaran dan semua kalkulasi. |
| LOW | Typography | `apps/web/app/dashboard.module.css:732`, `:764` | Input pencarian menu terlaris terukur 14px pada tablet 768/1194px; override 16px hanya berlaku sampai 767px. | Pertimbangkan input minimal 16px juga pada tablet sentuh. | Keterbacaan dan potensi autozoom Safari; autozoom adalah risiko, belum direproduksi pada iPad fisik. Risiko rendah, periksa ruang toolbar. |
| LOW | Accessibility / layout | `apps/web/app/components.tsx:826`; `apps/web/app/styles.css:10628`; `apps/web/app/dashboard.module.css:744` | Wrapper pencarian 44px tetapi input aktual 36px; clear 32px, clear dashboard 28px. Wrapper bukan label yang memperluas target. | Perbesar area interaktif nyata menuju 44px untuk perangkat sentuh, tanpa overlap. | Peluang salah sentuh; ukuran ini masih di atas minimum AA 24px, jadi bukan otomatis pelanggaran AA. Risiko rendah. |
| LOW | Writing | `apps/web/app/date-range-picker.tsx:582` | Instruksi kalender memakai “Klik” meskipun sheet juga digunakan di ponsel. | Gunakan “Pilih” agar sesuai mouse, sentuhan dan keyboard. | Konsistensi bahasa lintas perangkat. Risiko sangat rendah, teks saja. |

Standar yang mendasari: batas visual yang diperlukan untuk mengenali kontrol memerlukan kontras 3:1 menurut [WCAG Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html). Minimum target AA adalah 24px dengan pengecualian, berbeda dari sasaran kenyamanan sentuh Halmit 44px: [Target Size Minimum](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html). Hilangnya outline pada input tidak sendiri membuktikan kegagalan fokus karena caret dapat menjadi indikator: [Focus Visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible). Karena itu diagnosis forced-colors tidak ditandai sebagai kegagalan AA otomatis.

## Verifikasi responsive dan interaksi

| Viewport CSS | Cakupan | Hasil |
| --- | --- | --- |
| 320×740 | 10 halaman, stress ponsel | Tidak ada overflow horizontal dokumen |
| 390×844 | 10 halaman, ponsel | Tidak ada overflow horizontal dokumen; screenshot setiap halaman |
| 768×1024 | 10 halaman, tablet portrait | Tidak ada overflow horizontal dokumen; screenshot setiap halaman |
| 1194×834 | 10 halaman, tablet landscape | Tidak ada overflow horizontal dokumen; pengukuran DOM |
| 1440×900 | 10 halaman, desktop | Tidak ada overflow horizontal dokumen; screenshot setiap halaman |

Total 50 pemeriksaan halaman/viewport. Ini tidak berarti seluruh konten atau semua state telah diperiksa pada seluruh ukuran. Tabel dapat mempunyai scroll internal yang disengaja; berbeda dari overflow dokumen. Pada ponsel, tabel utama berubah menjadi baris/kartu berlabel. Tiga contact sheet dan 30 screenshot halaman tersedia di `../output/ui-audit-2026-11-14/`.

Interaksi nyata yang diperiksa:

- Navigasi utama dan menu Lainnya dengan keyboard; konten tujuan tampil.
- Kalender ponsel dan tablet: buka/tutup, Escape, fokus dan percobaan panah; masalah dicatat di tabel.
- Dropdown metode pembayaran dibuka lewat keyboard dan ditutup Escape.
- Detail tagihan dan dialog pembayaran dibuka; mode penuh, per item, bagi rata dan per nominal ditinjau. Tidak menekan Catat pembayaran, menambah pesanan, atau mengubah diskon.
- Pengaturan: empat kelompok tab dibuka pada 390px, tanpa menyimpan, upload, toggle operasional atau mencetak.
- Riwayat inventory dan shift dibuka; tab laporan Menu terjual/Bahan baku/Transaksi menampilkan empty state sesuai data lokal tanpa overflow 390px.
- Pencarian katalog dengan teks yang tidak cocok menampilkan “Menu tidak ditemukan”; pencarian kemudian dikosongkan.
- Reduced motion diemulasikan: sampel kontrol menunjukkan durasi animasi nol dan transisi nyaris nol. Emulasi media/viewport dipulihkan; tab audit ditutup, tab pemilik dipertahankan.

## Pengujian otomatis

| Pemeriksaan | Perintah | Hasil |
| --- | --- | --- |
| Web TypeScript | `pnpm --filter @pos/web typecheck` | PASS |
| API TypeScript | `pnpm --filter @pos/api typecheck` | PASS |
| Web lint script | `pnpm --filter @pos/web lint` | PASS; script saat ini memakai TypeScript, bukan pemeriksaan ESLint independen |
| Web tests | `pnpm --filter @pos/web test -- --maxWorkers=1` | 175 PASS |
| API tests lengkap | `TEST_DATABASE_URL=postgresql://definiteuxd@127.0.0.1:5432/postgres pnpm --filter @pos/api exec vitest run --exclude 'dist/**' --maxWorkers=1` | 110 PASS, 0 skipped; database temporer milik test suite |
| Contracts tests | `pnpm --filter @pos/contracts test -- --maxWorkers=1` | 55 PASS |
| Mobile tests | `pnpm --filter @pos/mobile test -- --maxWorkers=1` | 81 PASS |
| Web production build lokal | `NEXT_DIST_DIR=.next-ui-audit-20261114 pnpm --filter @pos/web build` | PASS; tidak deploy |

Total 421 tes PASS. Run API awal tanpa test database menghasilkan 53 PASS dan 57 skipped; run lengkap di atas menggantikannya untuk kesimpulan cakupan. Log masing-masing tersedia pada folder bukti. `next-env.d.ts` yang dihasilkan build dikembalikan ke byte sebelum audit. SHA256 seluruh 195 file sumber dalam baseline sama sebelum/sesudah audit; lihat `source-preservation.json`. Tidak ada dependency yang dipasang.

## Anti Slop dan preservation

- PASS terbatas: komponen mengikuti konteks POS, konten Bahasa Indonesia, ikon konsisten dan hierarki berbasis tugas; tidak menambah fitur/dekorasi untuk mengejar screenshot. Tidak menganggap desain datar/pill yang disepakati sebagai kesalahan selera.
- FAIL / perlu perbaikan: kejelasan batas kontrol; pola fokus dan keyboard composite masih belum konsisten.
- Responsive PASS untuk pemeriksaan overflow di matriks; bukan sertifikasi accessibility lengkap atau pixel parity.
- Regression otomatis PASS pada suite yang dijalankan. Audit tidak mengubah source aplikasi, sehingga tidak memperkenalkan perubahan workflow/API/database/auth/printer. Ini tidak membuktikan semua perubahan lokal yang sudah ada sebelumnya bebas regresi.
- Catatan lingkup terpisah: working directory sudah mempunyai perubahan durasi sesi auth 12 menjadi 14 jam dan proxy terkait sebelum audit. Itu bukan presentation layer dan tidak diubah atau disahkan sebagai bagian audit UI ini.
- Dokumentasi rencana lama masih menyebut beberapa fase belum dimulai, sedangkan checkpoint terbaru mencatat implementasinya. Gunakan checkpoint terkini; status dokumentasi perlu diselaraskan pada pekerjaan dokumentasi berikutnya.

## Belum terverifikasi

BrowserOS memakai Chromium dengan emulasi viewport, bukan perangkat fisik. Zoom browser 200% dicoba tetapi metrik tetap 1; tidak dihitung PASS. Safari/iPad, keyboard sistem ponsel, safe area perangkat asli, VoiceOver/TalkBack, seluruh role pengguna, semua error jaringan/toast success, setiap modifier, printer fisik dan transaksi end-to-end tidak diuji penuh. Layar PIN diamati sebelum login, tetapi tidak diuji ulang di seluruh viewport agar sesi pemilik tidak terganggu. Data laporan lokal kosong pada periode aktif membatasi inspeksi grafik/tabel dengan data padat. Pengukuran kontras merupakan sampel, bukan seluruh pasangan warna pada semua state.

## Verdict

**Block untuk sign-off kualitas UI/accessibility:** temuan HIGH batas input masih ada. Build dan 421 tes lulus, tetapi tidak menggantikan perbaikan visual atau pengujian perangkat nyata. Tidak ada perubahan UI, commit, push, PR, merge atau deployment dilakukan dalam audit ini. Perbaikan menunggu instruksi pemilik.
