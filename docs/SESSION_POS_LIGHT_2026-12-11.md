# Posmivo · Serah terima redesign POS, 11 Desember 2026 pukul 23.02 WIB

## Checkpoint terakhir · 12 Desember 2026, WIB

Hero kini bertambah 24–32 px pada batas ukuran CSS. Ilustrasi memudar ke kanvas asli di belakang KPI; filter periode, ikon kalender, Penjualan, dan Transaksi tetap rata kanan tanpa latar. Header, parallax, dan overlap tidak diubah. Bukti lokal BrowserOS Neo pada port 3226: `artifacts/ui-verification/pos-hero-fade/`. Typecheck, lint, audit desain, dan 275 tes lulus. Build terblokir izin tulis `.next-verify-build/trace-build`; matriks tema dan zoom belum diuji ulang.

Implementasi dijeda pada kondisi ini. Perubahan tetap berada di working tree lokal. Gunakan [prompt lanjutan](PROMPT_LANJUT_POS_LIGHT.md) jika pemilik meminta pekerjaan dilanjutkan. Catatan lebih lama di bawah merekam kondisi pada saat uji masing-masing.

- **Pratinjau lokal** tersedia di [127.0.0.1:3226](http://127.0.0.1:3226/), dengan API data sintetis di port `4218`. Halaman dan aset hero merespons HTTP 200 saat pemeriksaan. Server web lama di port 3219, 3220, 3221, 3222, dan 3225 sudah dihentikan. Jangan hentikan API 4218 selama pratinjau dipakai. Fixture tersebut menghapus basis data uji ketika proses dihentikan.
- **Hero Beranda** tetap full width dengan parallax dan reduced motion. Perubahan visual terakhir hanya mengembalikan posisi ilustrasi desktop/tablet ke `center 48%` di `apps/web/app/velodrome.css`. Gunakan aset kafe yang sama. Tidak ada perubahan pada komposisi ponsel. Pratinjau lokal: `artifacts/ui-verification/pos-hero-controls/hero-full-width-kpi.jpg`.
- **Kontrol dan KPI**. Tanggal, koneksi, dan Buka shift berada di header. Ringkasan Penjualan/Transaksi, filter periode, dan Buka kasir tetap di hero sebelum kartu. Baris KPI menumpang 16 px di tablet/desktop dan kartu penjualan menumpang 24 px di ponsel. Jangan memindahkan kontrol, mengubah grafik, atau menggeser crop lagi tanpa arahan pemilik. Bukti lokal sebelum koreksi crop: `artifacts/ui-verification/pos-hero-controls/desktop.jpg`.
- **Status uji**. Sebelum koreksi crop terakhir, typecheck dan lint 6/6, 275 tes web, audit desain, serta build kompatibilitas lulus. Kontrol berada sebelum KPI di BrowserOS Neo pada lebar 820 dan 1440 px, dan filter tanggal bisa dibuka. Koreksi crop satu baris dicek lewat pratinjau desktop dan audit desain. Server dev kemudian disinkronkan dari sumber terbaru. APK di MuMu dan transaksi offline beserta sinkronisasi masih belum diuji pada versi terbaru.
- **Menyalakan ulang pratinjau**. Bila proses sudah berhenti, periksa lokasi salinan lewat `/tmp/posmivo-states-current` dan fixture `fixture-icons-4218.mts` di direktori tersebut. Sinkronkan web dari root dengan `sh /tmp/pos-sync.sh`. Jalankan dari `repo/apps/web` dalam direktori sementara dengan `API_URL=http://127.0.0.1:4218 NEXT_DIST_DIR=.next-local-preview node node_modules/next/dist/bin/next dev --webpack -H 127.0.0.1 -p 3226`. Jika direktori sementara hilang, buat ulang lewat panduan fixture di SESSION.md.

## Pembaruan 12 Desember 2026 · Hero full width dan parallax

Hero Beranda kembali menjadi banner selebar area kerja di desktop, tablet dan ponsel. Foto latar bergerak lebih lambat saat scroll dengan batas perpindahan 40 px. Handler mengikuti area scroll aplikasi dan scroll dokumen. Pengaturan reduced motion membuat latar tetap diam. Gunakan ilustrasi portrait di ponsel portrait dan ilustrasi landscape di layout lebar. Baris KPI pertama menumpang 16 px di tepi bawah ilustrasi pada desktop dan tablet. Kartu penjualan ponsel menumpang 24 px. Ringkasan Penjualan/Transaksi, filter tanggal, dan tombol Buka kasir ada di hero, sebelum KPI. Perubahan ini menggantikan tata letak dua kolom pada catatan sebelumnya.

Typecheck, lint, audit, 275 tes web dan build kompatibilitas lulus. BrowserOS Neo memeriksa lebar 390, 820 dan 1440 px tanpa overflow horizontal. Scroll 150 px pada ponsel menghasilkan gerak latar 30 px dan pengaturan reduced motion menghilangkan gerak. Bukti lokal: `artifacts/ui-verification/pos-hero-parallax/`.

## Pembaruan 12 Desember 2026 · Splash JSON dan posisi hero

- Splash web dan Android menggunakan timeline JSON 5 detik dan lembar 48 frame per orientasi dari animasi kafe yang disetujui. Runtime tidak memuat GIF atau MP4. JSON ini memakai format frame sendiri dan tidak membutuhkan Lottie. Poster JPG dipakai untuk pengurangan gerak atau bila animasi gagal. Sumber produksi video dan GIF sebelumnya tetap tersedia sebagai arsip.
- Hero Beranda menempatkan ilustrasi utuh pada area tersendiri dan kartu penjualan mulai sesudah area hero. Pakai hero-kasir-lengkap.webp yang menyisakan permukaan meja di bawah terminal dan printer. Pertahankan bentuk dan perilaku grafik.
- BrowserOS Neo memverifikasi hero lebar 390, 820, dan 1440 px serta splash portrait dan landscape. Build final desktop menempatkan kontrol tanggal setelah hero tanpa overlap. Bukti lokal: `artifacts/ui-verification/pos-splash-json/`.
- Typecheck, lint, audit, build web kompatibilitas, ekspor bundle Android, tes web 275/275 dan tes mobile 103/103 lulus. Suite root terhambat izin tulis log Turbo. APK hasil perubahan ini belum dijalankan di MuMu. Uji fallback dan transaksi offline pada perangkat sebelum menyatakan siap rilis. Catatan pengujian lama di bawah berlaku pada build yang disebutkan di masing-masing bagian.

> **Pembaruan 12 Des 2026, ±01.40 WIB:** 15 butir dikerjakan ulang dan diverifikasi.
> - **Gerbang:** typecheck 6/6, lint 6/6, web 272/272, contracts 61/61, mobile 103/103, audit design system, dan build web semuanya PASS. Build dijalankan di salinan `/tmp` karena `apps/web/next-env.d.ts` milik root. API 147/147 diambil dari baseline; API tidak diubah sesi ini.
> - **Verifikasi di BrowserOS Neo** (fixture 3197, data sintetis). Bukti ada di `artifacts/ui-verification/pos-light-final/`.
>   - Tema terang tetap terang saat OS gelap, termasuk halaman 404.
>   - Text field dan tombol Secondary tanpa border saat diam. Field memakai token isi `--vd-field`, fokus menampilkan outline biru 2px.
>   - Logo dan ikon sidebar sama-sama 40px.
>   - Grid Beranda rata per baris di ukuran 390 sampai 1440, tanpa slot kosong di Free.
>   - Gutter header dan isi ponsel 12px, termasuk Kasir.
>   - Dock aktif biru, perpindahan lens dan fade halaman halus.
>   - Onboarding 3 slide lalu 3 sorotan pas target, tidak muncul lagi setelah selesai.
>   - Kartu paket Pro dan Free tanpa border.
>   - Splash web: video tampil 5,5 dtk, app `inert`, fokus terblokir, reload tanpa splash.
> - **APK UAT ARM64: build PASS**, khusus fixture lokal 3197/4197. Berkas: `artifacts/ui-verification/pos-light-final/posmivo-offlineUat-arm64.apk`. Tidak diinstal atau dirilis. Splash GIF diganti nama menjadi `splash-*-motion.gif`. Sebelumnya GIF dan JPG bernama sama, sehingga Gradle gagal dengan `Duplicate resources`.
> - **Belum:**
>   - APK baru belum diuji di MuMu; isolasi profil belum terbukti.
>   - Hero tablet/desktop masih memakai ilustrasi landscape `contain`. Posisi mesin kasir belum dicek mata.
>   - Modul printer Kotlin berubah 11 Des 19.12, sebelum sesi ini, dan tidak disentuh.

**Dijeda atas permintaan pemilik. Belum siap rilis.** Lanjutkan dari working tree lokal branch `main` di `/Users/definiteuxd/Documents/posmivo.`. Ada banyak perubahan lama dan berkas untracked yang diperlukan. Jangan reset, stash, clean atau menimpa pekerjaan tersebut. Belum ada staging, commit, push, PR atau deploy untuk sesi ini. Urutan tetap aplikasi POS termasuk admin toko → Super Admin SaaS → website. Kerjakan POS dahulu.

Baca [AGENTS.md](../AGENTS.md), [aturan web](../apps/web/AGENTS.md), [panduan desain](../DESIGN.md), [aturan bisnis](business-rules.md) dan [checkpoint aset sebelumnya](SESSION_CHECKPOINT_2026-12-11.md). Instruksi pemilik terbaru secara eksplisit mengganti aturan lama tiga tema, Geist, lime dan splash singkat untuk aplikasi POS. Tetap gunakan Velodrome, token yang sama dan komponen bersama. Pertahankan data, izin, alur transaksi, produk, cetak, bridge dan sinkronisasi. Jangan mengubah bentuk, data atau interaksi grafik Beranda. Hanya warnanya yang boleh diubah.

## Referensi visual yang perlu dibuka

Kelima PNG asli dari pemilik sudah disalin dari folder sementara ke [referensi-pemilik](../design-system/brand-concepts/posmivo-kafe/referensi-pemilik/). Ini bahan arahan visual. Jangan kirim PNG referensi sebagai aset aplikasi.

1. [Palet dan tipografi](../design-system/brand-concepts/posmivo-kafe/referensi-pemilik/01-palet-public-sans.png) — gunakan nilai HEX. Blue Ribbon **#1D65F3** untuk aksi utama, seleksi, navigasi aktif dan identitas. Orange **#F05C06**, Calypso **#287192**, Lavender **#C78BFF** untuk aksen, grafik dan turunan warna yang terbaca. Public Sans 400, 500, 600, 700. Latar terang, permukaan putih, ruang dan hierarki jelas, garis tepi seperlunya. Pertahankan semantik bahaya, status, fokus dan kontras.
2. [Lettering](../design-system/brand-concepts/posmivo-kafe/referensi-pemilik/02-lettering.png) — acuan goresan bulat, tebal dan mengalir. Nama tetap **Posmivo**. Pakai [logo yang disetujui](../design-system/brand-concepts/posmivo-kafe/logo.svg) dan [simbol mesin kasir](../design-system/brand-concepts/posmivo-kafe/mesin-kasir.svg). Hindari monogram P atau lettering dari merek contoh.
3. [Kasir melayani pelanggan](../design-system/brand-concepts/posmivo-kafe/referensi-pemilik/03-kasir-kafe.png) — adegan inti kafe Indonesia, POS, kopi dan pertukaran struk. Ilustrasi editorial 2D dengan gouache bertekstur kertas, cahaya hangat, ekspresi natural dan tanaman. Hindari sawah, pegunungan, bandara dan maskot 3D.
4. [Komposisi portrait](../design-system/brand-concepts/posmivo-kafe/referensi-pemilik/04-komposisi-ponsel.png) — ikuti skala tokoh, kanopi dan ruang negatif untuk identitas. Pastikan wajah, tangan dan terminal terbaca di kedua orientasi. Splash menampilkan kasir menggunakan terminal, struk keluar, pelanggan menerima struk dan lettering muncul. Gunakan [master kafe](../design-system/brand-concepts/posmivo-kafe/) yang sudah tersedia dan [18 prompt ilustrasi](../design-system/PROMPT_ILUSTRASI.md) bila perlu membuat aset baru.
5. [Ikon layanan mobile](../design-system/brand-concepts/posmivo-kafe/referensi-pemilik/05-ikon-layanan-mobile.png) — ambil gaya ikon kecil berwarna dengan objek konkret, siluet sederhana, bidang pastel organik dan label pendek di bawah. Konteksnya layanan kasir. Pertahankan 17 ikon di `mobile-home-icons.tsx`, 16 ilustrasi state di `ui-illustration.tsx` serta pendekatan hemat aset lokal.

## Status 15 permintaan pemilik saat dijeda

Path web di bawah relatif terhadap `apps/web/`. Semua hasil masih lokal.

| No. | Perubahan terakhir | Pekerjaan berikutnya |
| --- | --- | --- |
| 1 | Mode terang dikunci lewat `app/brand-theme.ts`, metadata web dan provider. Pemilih tampilan Profil dihapus. Preferensi lama tidak dihapus. | Uji cookie dan storage lama serta OS gelap sesudah reload. Rapikan dokumentasi dan contoh yang masih menyebut tiga tema. Kode tema lama masih ada dalam kondisi nonaktif. |
| 2 | Sebagian besar token terang, tema runtime, identitas default, manifest dan font lokal Public Sans beserta OFL sudah diubah. Button secondary memakai warna biru muda dan border-0. | Selesaikan inventaris warna lama, nilai langsung, grafik, navigasi aktif, status, fallback, tombol lama dan state disabled, hover, fokus. Periksa CSS yang menimpa komponen. |
| 3 | Sidebar dan gambar logo diubah ke 40 × 40. BrowserOS mengukur logo dan ikon aktif sama-sama 40 × 40 di desktop. | Cek keseimbangan optis sidebar terbuka, diciutkan dan tablet. |
| 4 | `app/splash.tsx` menunggu 5.000 ms sebelum fade, video memakai laju durasi/5. `apps/pos/app/index.tsx` menunggu minimal 5 detik dan WebView siap, kecuali error. | Uji stopwatch cold start, akhir video/GIF, interaksi keyboard di balik splash, gerak dikurangi dan tidak muncul ganda. Reload biasa masih memakai progress singkat. |
| 5 | Button, form-controls dan fondasi berubah sebagian. | Lanjutkan select, pencarian, textarea, tabs, filter, badge, tabel, dialog, sheet, menu dan keadaan kosong/error di komponen kanonik. |
| 6 | `floating-dock.tsx` menerima moreAction opsional. `app/page.tsx` menyembunyikan tombol kanan di ponsel ketika Beranda tersedia di dock. | Sudah terlihat 4 tombol di akun uji. Rapikan lebar dock yang masih menyisakan ruang. Pastikan peran tanpa Beranda tetap bisa mengakses semua fitur dan Profil. |
| 7 | Header mobile belum selesai. | Perbaiki MobileTopAppBar, .mtaSurface, .mtaBarRow, judul, tombol, area aman, aksi panjang, filter sticky dan kontras saat scroll. |
| 8 | Grid belum diperbaiki. Di desktop tiga kartu pertama tingginya 335, 430 dan 444 px. | Cek `app/velodrome-hig.css` selector .vdHome .pageContent [data-vd-reveal] > section dengan align-self start serta `app/dashboard.module.css` grid-template-areas. Samakan tinggi per baris. Paket Starter menyembunyikan types dan bills sehingga perlu grid sesuai kartu yang tampil. Cek juga pintasan per peran. |
| 9 | Token gutter ponsel 12 px. | Masih ada padding 16/20 px, margin negatif hero dan tab di CSS akhir. Selaraskan header dan isi tiap halaman. Hindari double padding dan pertahankan layout split Kasir. |
| 10 | Hero mengarah ke ilustrasi kafe lokal di `app/dashboard-analytics.tsx` dan token hero. | Finishing scrim, kontras, posisi wajah, teks, chip outlet dan sambungan latar. Bersihkan nuansa hijau lama. |
| 11 | Profil, identitas toko, kartu paket, manfaat dan ringkasan telah diubah di `app/all-features.tsx` dan CSS modul. | Periksa paket Free/Pro, tanggal dan status aktual, izin upgrade, nama panjang, tombol keluar dan layout dua kolom. |
| 12 | Coach mark memakai dialog dan sorotan berbasis ukuran target yang terlihat. Anchor untuk penjualan, Semua fitur dan Kasir ditambahkan. | Uji posisi nyata setelah scroll, resize, rotasi, perubahan izin dan loading lambat. Jangan menutup target atau menyorot area kosong. |
| 13 | Sebagian border Profil dan Semua fitur dihapus. | Kurangi garis dekoratif pada kartu bersama, dashboard, table dan panel di shared-components.css, velodrome.css dan velodrome-hig.css. Pertahankan pemisah fungsional dan fokus. |
| 14 | Tiga slide berilustrasi dengan motion, Kembali, Lanjut, Lewati, Mulai dan reduced motion dibuat di HomeCoachMarks. Setelah Mulai, tur menyorot fitur yang tersedia. | Kunci lama posmivo:coach:home:v1 per pengguna dipakai kembali. Sesi aktif tidak memperlihatkan onboarding baru. Uji pengguna bersih, sekali tampil, Esc, fokus, urutan splash/login/notifikasi dan peran tanpa dashboard. Tambahkan tes khusus. |
| 15 | Baru ditinjau sebagian pada Beranda. | Selesaikan review POS dan admin toko di desktop, tablet dan ponsel, portrait/landscape. Grafik hanya boleh berganti warna. Jangan mengklaim selesai dari build saja. |

## Bukti dan langkah pertama

- **PASS** untuk `pnpm typecheck` dan `pnpm lint`, masing-masing 6/6. `pnpm audit:design-system` lulus saat fondasi diubah, sebelum edit onboarding terakhir. Audit sudah disesuaikan ke Public Sans dan flag tema false. Ulangi sesudah perubahan berikutnya.
- **FAIL** suite web terakhir 253/255. `app/pwa-lifecycle.test.ts` masih mengharapkan warna #ececee, manifest sekarang #f3f7fc. `components/design-system/app-menus.test.tsx` masih mengharapkan Appearance, Light, Dark dan System. Konfirmasi perilaku baru, perbarui dua ekspektasi secara spesifik, pertahankan pemeriksaan lain, tambah tes onboarding dan splash. Jalankan `pnpm --filter @pos/web exec vitest run --maxWorkers=2 --testTimeout=20000`, suite repo, audit dan build.
- **BrowserOS Neo, sebagian**. Bukti lokal di `artifacts/ui-verification/pos-light/` berupa `awal.jpg`, `awal-biru.jpg` (390 × 844) dan `desktop-review.jpg` (1440 × 980, simulasi OS gelap). Desktop menunjukkan grid belum rata. Gunakan akun fixture baru untuk onboarding. **NOT TESTED** untuk build terbaru, matriks visual lengkap, APK/MuMu terbaru, transaksi offline dan sinkronisasi. Hasil PASS sesi lama hanya berlaku pada build lama.
- Terakhir web fixture di 127.0.0.1:3218, API sintetis di 127.0.0.1:4218. Cek proses sebelum digunakan. Server dev membaca salinan di `$(cat /tmp/posmivo-states-current)/repo/apps/web` karena izin next-env.d.ts di checkout utama. Edit sumber utama. Tinjau lalu jalankan `sh /tmp/pos-sync.sh` dari root untuk menyinkronkan bila salinan masih ada. Log sementara light-types, light-lint, light-test ada di direktori yang ditunjuk file tersebut. Bila hilang buat ulang fixture lokal menggunakan petunjuk SESSION.md. Hindari produksi.
- MuMu Player Pro instans 1 terakhir berstatus stopped. Untuk WebView 95 gunakan build kompatibilitas `POSMIVO_LEGACY_WEBVIEW=1` dan NEXT_DIST_DIR terpisah. Jangan gunakan printer atau transaksi asli. Simpan bukti baru dan hasil PASS, FAIL, BLOCKED, NOT TESTED atau NOT APPLICABLE secara jujur.
- Setelah prioritas UI, lanjutkan pemetaan ilustrasi `payment-pending-review`, `print-receipt`, `printer-error` ke alur nyata sesuai checkpoint aset. Jangan mengasumsikan cetak berhasil hanya karena pengiriman diterima.

[Prompt siap salin untuk agen berikutnya](PROMPT_LANJUT_POS_LIGHT.md)

### 12 Desember — hero ringkas

Hero mempertahankan ilustrasi, crop, dan parallax. Sapaan dan tombol kasir tetap di hero; tanggal di header. Filter periode, Penjualan, dan Transaksi berada sebelum KPI. Sumber keempat berkas web diverifikasi identik dengan salinan pratinjau port 3226. Typecheck, lint, audit desain, dan 275 tes web lulus; setelah penyesuaian tanggal ponsel, 9 tes interaksi dashboard lulus ulang. Build lokal terblokir `EACCES` pada `.next-verify-build/trace-build`. BrowserOS Neo timeout saat memuat pratinjau; ukuran render, crop, dan zoom 200% belum terverifikasi. Bukti visual sebelumnya bukan bukti revisi ini.
