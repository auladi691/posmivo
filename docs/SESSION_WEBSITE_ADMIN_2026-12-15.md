# Posmivo · Serah terima website dan Super Admin · 15 Desember 2026

Mulai di sini setelah membaca [AGENTS.md](../AGENTS.md). Checkpoint ini menyimpan pekerjaan untuk dilanjutkan, tanpa deploy atau migrasi produksi. Basis GitHub sebelum checkpoint adalah `4178c28` di main. Jangan menyimpulkan isi InstaBox dari HEAD Git. Tidak ada pemeriksaan server pada sesi ini.

## Mulai di mesin berikutnya

1. Gunakan checkout bersih dari main terbaru. Checkout lama pemilik berbasis `7065b55`, memiliki banyak perubahan lokal dan sebagian referensi Git milik root. Checkpoint disusun di clone terpisah untuk mempertahankan enam commit baru di GitHub. Bandingkan perubahan yang tersisa sebelum menyinkronkan checkout lama. Jangan reset atau membersihkan pekerjaan lokal.
2. Baca [glosarium](../GLOSSARY.md), [aturan bisnis](business-rules.md), [paket](PAKET_POSMIVO.md), [lingkungan](ENVIRONMENTS.md) dan [kriteria QA](../quality/acceptance-criteria.md). Gunakan design-system-guardian dan panduan Next lokal sebelum perubahan UI. Semua pengujian admin dan transaksi hanya dengan data sintetis di lingkungan lokal terisolasi.
3. Gunakan Node 24 dan pnpm sesuai package.json. Perintah dari root pada clone baru.

```sh
pnpm install --frozen-lockfile
pnpm --filter @pos/contracts build
pnpm --filter @pos/database build
pnpm --filter @pos/marketing test
pnpm --filter @pos/marketing dev
```

Website di http://127.0.0.1:3193/. Ekspor dengan `pnpm --filter @pos/marketing build`. Untuk memeriksa build statis, hentikan dev dahulu lalu jalankan `python3 -I -m http.server 3193 --bind 127.0.0.1 --directory apps/marketing/out`. Jangan pakai ekspor lama di workstation tanpa rebuild. Jika izin folder menghalangi, gunakan clone bersih. Untuk dev, NEXT_DIST_DIR dapat diarahkan ke folder baru.

## A · Website marketing

**Acuan:** [prompt lengkap](../output/MASTER_PROMPT_POSMIVO_LENGKAP.md), [10 fase](MASTER_PROMPT_WEBSITE_POSMIVO.md), [naskah 24 halaman](DRAF_WEBSITE_POSMIVO.md), [inventaris rute dan cara uji](../apps/marketing/README.md), [asal dan batas aset](../apps/marketing/ILUSTRASI.md). Kode ada di apps/marketing. Folder website/ bukan target. Alias @ menunjuk ke apps/web. Ekspor Next statis dengan trailing slash.

**Keputusan pemilik.** Bahasa Indonesia dengan sapaan kamu dan pola [nada suara](../design-system/TONE_OF_VOICE.md) dari studi Gojek. Keluasan konten terinspirasi Moka tanpa hardware. Referensi Zenith untuk komposisi. Pertahankan ilustrasi Posmivo, Public Sans, tema Terang, karakter dan kedai fiktif Kopi Senja. Tablet lanskap adalah fokus utama di semua ukuran. Ponsel pemilik dan kartu pesanan tidak boleh menutup UI kasir. CTA utama Daftar Free, sekunder Coba satu shift. Lihat [desktop](preview-website/home-1440x900.jpg), [tablet](preview-website/home-1024x768.jpg), [HP](preview-website/home-390x844.jpg).

**Yang tersedia.** Beranda, Cara kerja, indeks fitur dan delapan detail, indeks solusi dan tiga industri, Harga, Demo, empat halaman bantuan/kontak, Tentang, Privasi dan Syarat. Dua halaman terakhir masih kerangka noindex. Tidak ada blog atau halaman hardware. Hero, story dan navigasi di app/hero*.tsx, site.css, home*.tsx, story.tsx dan site-header.tsx. Cerita 07.00–21.00 mengikuti scroll. HP dan reduced motion memakai susunan linear. Regresi posisi perangkat ditangani di site.css dan diuji hero-check.mjs. Denah lima peran ada di Cara kerja. Banyak ilustrasi masih turunan aset internal. Periksa kontinuitas karakter dan hak aset sebelum publikasi.

**Produk dan konversi.** Demo browser satu Americano Rp20.000, kas awal Rp100.000, akhir Rp120.000, selisih nol. Jangan mencampurnya dengan tagihan meja 4 Rp55.000. Aturan harga ada di app/pricing-model.ts dan @pos/contracts. Free Rp0 untuk satu outlet, pemilik + satu kasir dan 50 produk aktif. Pro Rp49.000 per outlet per bulan hingga tiga outlet dan 30 akun aktif per outlet termasuk pemilik. Custom untuk kebutuhan khusus atau di luar kuota. QRIS statis dikonfirmasi manual. WhatsApp membuka draf atas tindakan pengunjung. Event lokal di app/events.ts tidak mengirim data keluar.

**Lanjutkan berurutan**

1. Verifikasi tujuan Masuk, /?daftar=free dan /?daftar=pro lewat browser. Marketing memakai POSMIVO_CASHIER_ORIGIN, default http://localhost:3192. Formulir ada di apps/web/app/pin-login.tsx dan signup.module.css. Sesi berhenti saat menyiapkan aplikasi tujuan sehingga alur lintas aplikasi belum terbukti. Server marketing saja tidak menjalankan kasir. Gunakan [fixture](../scripts/visual-fixture-server.ts) hanya dengan PostgreSQL loopback terisolasi dan VISUAL_FIXTURE_WEB_PORT=3192. Pastikan fixture dan port lama sudah berhenti sebelum menjalankan lagi. Periksa data uji tersisa setelah sesi terputus tanpa menghapus DB yang belum dikenali. Jangan mengirim email atau mendaftarkan pengguna sungguhan.
2. Periksa ulang hero, enam waktu, mini demo dan navigasi di BrowserOS Neo. Lakukan walkthrough HP fisik, zoom 200%, jaringan lambat dan pengukuran lapangan jika tersedia. Audit gambar per halaman dan klaim produk dengan paket aktif.
3. Sebelum rilis, dapatkan naskah resmi Privasi/Syarat, tanggal berlaku, hak publikasi aset dan origin HTTPS tetap untuk POSMIVO_SITE_ORIGIN serta POSMIVO_CASHIER_ORIGIN. Uji canonical, Open Graph, robots dan sitemap pada build itu. Pertahankan tanpa transmisi analytics sampai persetujuan dan integrasi tersedia. Perlu izin tersendiri untuk deploy.

## B · Super Admin

**Acuan utama:** [master prompt Super Admin](agents/master-prompt-super-admin-posmivo.md), [matriks tiket](../.scratch/halmitpos-saas/spec-super-admin-posmivo.md), [tracker](agents/issue-tracker.md), [rencana transisi](RENCANA_SUPER_ADMIN.md). Matriks mencatat keadaan awal. Cocokkan kembali dengan kode sebelum menambah pekerjaan.

**Saat ini.** apps/web/app/platform/layout.tsx membungkus halaman dengan platform-shell.tsx. Login admin dan MFA terpisah dari shell toko. Menu aktif di kode adalah /platform, /platform/klien, /platform/masalah, /platform/upgrade, /platform/analytics dan /platform/pengaturan. Panel tunggal platform-clients.tsx sudah dipisah. Lihat beranda-content.tsx, platform-data.tsx, platform-types.ts, client-detail.tsx dan velodrome.css. Sumber klien, masalah dan daftar tunggu punya status terpisah. Tinjau kegagalan parsial dan coba lagi. Detail klien masih dialog. Upgrade meminta 25 baris per halaman. API daftar di apps/api/src/modules/platform-operations.ts masih memilih proof_image_url. Bedakan metadata yang dikirim dari berkas yang ditampilkan. Belum ada bukti audit jaringan untuk pemuatan bukti bayar.

**Tujuan yang sudah disetujui.** Sembilan menu Beranda, Klien, Langganan, Paket, Bantuan, Analitik, Komunikasi, Monitoring dan Audit. Pengaturan di bawah sidebar. Akun saya khusus identitas, autentikator dan sesi. Pertahankan rute lama sampai pengganti lulus uji. Jangan menambahkan menu kosong. Klien adalah organisasi, berbeda dari pelanggan toko. Jangan impersonasi pemilik, membaca PIN atau mengubah transaksi toko.

**Urutan berikut**

1. Siapkan fixture admin lokal dengan MFA uji dan database sintetis terpisah. Fixture toko belum cukup. Versi portabel [skrip QA](../scripts/qa-platform-setup.mts) menggunakan migrasi dan CLI admin resmi. Setelah build paket, siapkan basis data kosong posmivo_platform_qa di loopback. Isi QA_DATABASE_URL tanpa parameter, JWT_SECRET khusus QA yang sama dengan API uji, PLATFORM_ADMIN_EMAIL berdomain .test dan PLATFORM_ADMIN_PASSWORD_HASH Argon2id melalui lingkungan privat. Jalankan sekali dengan `node --import tsx scripts/qa-platform-setup.mts` di terminal privat. Skrip menjalankan migrasi dan membuat admin pertama. Belum diuji terhadap database dalam sesi sinkronisasi. Jangan mencatat rahasia, OTP atau bukti transfer asli dalam repo.
2. Lanjutkan [#28](../.scratch/halmitpos-saas/issues/28-tinjau-pro.md) sebelum memperluas UI. Uji Beranda → Klien → Upgrade → detail bukti sintetis → persetujuan atau penolakan → periode dan audit → muat ulang admin dan toko. Ulangi saat dua tab, klik ganda, respons terputus, transfer terlambat dan koreksi. Pastikan satu pembayaran, satu perpanjangan dan satu keputusan audit. Catatan tiket menyebut uji konkurensi sebelumnya, belum diuji ulang di sesi ini.
3. Periksa #29 dengan kegagalan per sumber, waitlist lebih dari 10 dan tagihan lebih dari 25. Lanjut #30 untuk detail penuh dengan posisi, filter dan fokus yang kembali. #31 katalog historis dan hak fitur, #32 audit dan keamanan, #33 monitoring dengan sumber nyata. Periksa pemetaan paket lama sebelum migrasi. Ikuti P1 dan P2 dari master prompt. #35, #37 dan #40 masih parsial. Jangan menganggap penerimaan tunai sebagai MRR atau simulasi promo sebagai kampanye aktif.
4. Jalankan tes platform-data dan platform-types, lalu pengujian API dengan DB uji sesuai panduan repo. Verifikasi visual dan persistensi lewat BrowserOS Neo sebelum menandai P0 selesai. Jangan menjalankan perubahan produksi.

## Bukti dan batas verifikasi 15 Desember

| Lingkup | Hasil sesi lokal |
|---|---|
| Typecheck, lint dan build | PASS. Build enam tugas di salinan lokal terisolasi. Lint marketing menggunakan tsc. |
| Tes | PASS. Marketing 29, web 335 termasuk 7 pengujian unit platform, kontrak 61, mobile 105, API 55 lulus dan 94 dilewati. |
| Website | PASS. 24 rute hasil ekspor, tautan dan aset internal. BrowserOS Neo 144 pengukuran pada enam ukuran tanpa overflow horizontal atau kesalahan konsol yang terdeteksi. |
| Interaksi | PASS. Hero, 8 mini demo, demo lengkap, rotasi, menu, fokus, harga, FAQ, denah dan pratinjau pesan tanpa pengiriman. |
| Lighthouse lokal beranda | Mobile 94, desktop 99 untuk performa. Aksesibilitas dan SEO 100 di keduanya. LCP 2,4 dtk dan 0,7 dtk, CLS 0. Data lab. |
| Audit desain awal | FAIL. Tautan lama di SESSION.md dan rencana .zcode lokal. Tautan SESSION.md diperbarui dalam checkpoint. .zcode tidak masuk Git. |
| Salinan berbasis main terbaru | PASS typecheck web dan marketing, 335 tes web dan 29 tes marketing. Audit desain FAIL pada 25 tautan historis ke bukti lokal di artifacts dan output yang tidak disimpan di Git. Semua tautan handoff ini diperiksa terpisah. |
| Belum dibuktikan | Admin dengan MFA dari awal sampai akhir, pendaftaran lintas aplikasi, perangkat fisik, INP lapangan dan kesiapan produksi. |

Bukti mentah lokal berada di `artifacts/ui-verification/marketing-dec15/`. Hanya tiga gambar contoh terpilih ikut checkpoint. Jangan mengandalkan server, port, sesi atau folder artefak mesin sebelumnya tetap tersedia. Jalankan ulang pengujian dari sumber.
