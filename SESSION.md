# SESSION — catatan pekerjaan Posmivo

## 15 Desember 2026 · Mulai dari sini

Untuk kerja paralel, gunakan dua checkout terpisah dari SHA yang sama di main. Pilih satu prompt sesuai tugas.

- [Agent 1 · Website marketing](docs/agents/PROMPT-WEBSITE.md) · [ZIP dengan lima gambar referensi](output/agent-website.zip)
- [Agent 2 · Super Admin](docs/agents/PROMPT-SUPER-ADMIN.md) · [ZIP Super Admin](output/agent-super-admin.zip)

[Prompt awal agent dan lima gambar referensi](output/posmivo-agent/PROMPT-AWAL.md) · [Unduh paket ZIP](output/posmivo-agent.zip)

[Handoff website dan Super Admin](docs/SESSION_WEBSITE_ADMIN_2026-12-15.md) memuat keputusan, status kode, bukti QA, cara menjalankan dan urutan pekerjaan berikutnya. Website 24 rute tersedia secara lokal. Admin masih dalam transisi dari enam menu ke sembilan. Belum deploy.

## Checkpoint (14 Desember 2026): Beranda dan rilis demo

- Rilis publik terkonfirmasi terakhir: `32a91f3`, [demo InstaBox](https://3314-agrgfauwa6wennm43aua3ilcu4.instabox.tech/). Database dummy terisolasi dan hanya-baca; pertahankan akun, sesi, data, dan rollback. Kata sandi tidak dicatat di repo.
- Cakupan checkpoint berikutnya: Buka shift biru/Tutup shift merah di hero untuk tablet dan desktop, di Penjualan lunas dengan status di kiri untuk ponsel. Tes shift/Beranda 18/18 lulus sebelum integrasi dock terakhir. Commit, push, dan deploy checkpoint belum terkonfirmasi pada saat catatan ini dibuat.
- Pekerjaan tersisa: verifikasi dock Beranda dan kelancaran navigasi di tiga ukuran. Status Paket Beli putus tampil sama di lokal dan demo; belum ada bukti selisih pada paket atau layar lain. Jangan ubah status paket untuk menyesuaikan tampilan.
- Bukti rilis sebelumnya: [perbandingan lokal dan InstaBox](artifacts/ui-verification/audit-2026-12-14/instabox-parity/README.md). Lanjutkan dari SHA publik terverifikasi, jangan timpa perubahan lokal lain atau deploy ke produksi/Prized.

## Serah terima (13 Desember 2026): audit HIG, feedback, dan responsivitas POS

**Status rilis dev:** atas permintaan pemilik, perubahan POS dan tiga dokumen audit masuk commit `7065b55`, sudah di GitHub `main` dan VM development InstaBox `posmivo`. Fast-forward dari `ebf6e0d`; Web `/`, `/offline`, `/api/auth/setup`, `/api/auth/terminal`, serta API `/v1/ready` terverifikasi HTTP 200 dari VM. Tidak ada migrasi, restart API, perubahan produksi, atau deploy ke Prized. Catatan sesi dan artefak lokal tidak ikut commit. Jangan reset, clean, atau menimpa perubahan yang sudah ada.

**Cakupan:** POS dan Admin Toko. Super Admin SaaS, website pemasaran, dan benchmark ditunda. Apple HIG satu-satunya acuan UX eksternal; pertahankan Velodrome Terang, Public Sans, Blue Ribbon, foto Kasir, hero dan grafik Beranda, aset splash aktif, serta kontrak bisnis.

| Putaran | Perubahan dan bukti |
| :--- | :--- |
| [Audit HIG](quality/hig-pos-audit.md) | Panduan awal pindah ke `AuthFrame` tanpa popup; coach mark sesudah masuk tetap ada. Subtitle dialog tampil dan dibaca oleh teknologi bantu. Aksi kosong Pesanan dan Shift minimum 44 px. |
| [Feedback dan ilustrasi](quality/hig-feedback-audit.md) | Pembayaran belum terkonfirmasi tampil hanya saat Kasir aktif; request berjalan dibedakan dari hasil tak pasti. Simulasi 503 membuktikan satu retry memakai kunci semula. Cetak antrean dibedakan dari kertas keluar; ilustrasi gangguan printer, respons inline, dan pemulihan koneksi diuji. |
| [Responsivitas](quality/hig-responsive-audit.md) | Header ponsel boleh membungkus, input 16 px, label dan pesan 14 px. Filter, chip, dan riwayat tagihan minimum 44 px. BrowserOS Neo membuka 11 tujuan di 7 viewport (77 kombinasi, nol overflow halaman). Keranjang dan total bertahan saat rotasi; review pembayaran dibuka tanpa mencatat transaksi. |

**Gerbang terakhir:** typecheck, lint, audit design system, build monorepo, dan 282/282 tes Web PASS. Dua tes sempat timeout, lalu lulus pada pengulangan. Bukti lokal di `artifacts/ui-verification/hig-pos/`, `hig-feedback/`, dan `hig-responsive/`. Preview `http://127.0.0.1:3237/` (API sintetis port `4197`) HTTP 200 saat checkpoint ditulis. `apps/web/next-env.d.ts` mengarah ke tipe hasil Next dev untuk preview itu; jangan ikutkan sebagai perubahan sumber aplikasi.

**Lanjutan:** Persediaan Pro, peran terbatas, zoom browser 200% aktual, dan rute pendukung belum diverifikasi penuh. Pemilik menunda uji MuMu, keyboard Android, scanner, transaksi sintetis sampai tercatat, dan replay offline sampai APK terbaru siap. Printer fisik dan rekaman gerak belum diuji. Tidak ada tindakan pada produksi.

**Lingkungan terpisah:** InstaBox `posmivo` untuk development dan GitHub `auladi691/posmivo` sebagai remote. Prized `boysenberry` kini menjalankan Web build `7065b55` di port 3000 atas izin pemilik. Build lama `ebf6e0d` dipertahankan untuk rollback. [URL pratinjau workspace](https://boysenberry-3000-53t3g0.p.prized.dev/) terverifikasi membuka layar masuk, endpoint terminal HTTP 200. API dan database tidak diubah. Fixture `posmivo_bench_15` berisi 5 klien Pro, 15 outlet, dan 17.160 pesanan; login dan transaksi belum diuji. Benchmark menunggu website selesai; tidak dijalankan. Skrip `scripts/seed-small-vps.ts` belum dilacak Git. SumoPod bukan target.

## Checkpoint sebelumnya (12 Desember 2026): koreksi grid Beranda

**Status:** pekerjaan dijeda atas permintaan pemilik. Checkout utama `/Users/definiteuxd/Documents/posmivo.`, branch `main`, HEAD `0d6f424`. Perubahan masih lokal, termasuk berkas baru yang belum dilacak. Belum di-stage, di-commit, di-push, atau di-deploy. Jangan reset/clean atau menyalin versi worktree lama ke checkout utama.

**Keputusan terakhir pemilik:** di desktop (≥1200 px), baris KPI teratas harus **Penjualan lunas | Tren penjualan | Tingkat lunas**, termasuk pada paket Free. Sebelumnya grid `basic` menaruh Tingkat lunas di baris kedua. `Ringkasan outlet` tidak boleh mendahului ketiga KPI. Kartu `Pesanan aktif` harus tepat sebelum footer “Penjualan lunas termasuk pajak dan layanan · Laba kotor belum dikurangi biaya operasional”. Tablet dan ponsel mempertahankan susunan responsifnya. Sumber: `apps/web/app/dashboard.module.css`, `dashboard-analytics.tsx`, dan `page.tsx`.

| Area | Yang diteruskan |
| :--- | :--- |
| Beranda dan Kasir | Carousel hanya untuk eksplorasi outlet berizin; antrean pesanan dan tagihan tetap vertikal. Alasan layout per section: [audit Beranda](quality/layout-beranda.md). |
| Pesanan, shift, persediaan, laporan, profil | Pesanan QR memakai carousel dengan **Lihat semua**; tab status terpisah dari filter tahap. Beranda dan Shift & kas memakai pola `shiftSummary` yang sama. Tabel stok mempertahankan seleksi massal. Banner laporan kosong dihapus. Profil membedakan paket; hover baris fitur tidak membulat. Sidebar tetap bisa digulir tanpa indikator panjang. |
| Komponen bersama | Form dan validasi inline, dropdown, chip, divider, daftar, tabel responsif, dan peran warna mengikuti Velodrome terang. Lihat [audit form](quality/form-audit-2026-12-12.md) dan [audit warna](quality/color-audit-2026-12-12.md); catatan bertanggal lebih lama menggambarkan kondisi saat audit itu, bukan status akhir. |
| Autentikasi dan splash | Akun, PIN, Daftar Free, dan pemulihan berganti inline. Ponsel memakai header ilustrasi kafe di atas form; desktop memakai panel di atas ilustrasi. Splash web memakai MP4 lokal 30 fps; Android memakai WebP sekitar 20 fps dengan `contain`, poster untuk reduced motion/gagal muat. Emulator fixture teruji; kelancaran pada perangkat fisik belum terverifikasi. |

**Bukti dan batas pengujian:** enam halaman operasional diuji pada 46 viewport emulasi sebelum koreksi KPI terakhir ([hasil matriks](artifacts/ui-verification/operasional-final/matrix.json)). Setelah koreksi, BrowserOS Neo mengonfirmasi ketiga KPI sejajar pada 1200, 1280, dan 1440 px; tidak ada overflow halaman dan `Pesanan aktif` tepat sebelum footer pada keenam lebar uji (390, 820, 1024, 1200, 1280, 1440). Gerbang terakhir: typecheck, lint, **282/282 tes web**, audit design system, dan build web **PASS**. Tidak ada perubahan kode aplikasi setelah pemeriksaan itu pada saat checkpoint ini ditulis.

**Mulai sesi berikutnya:** baca `AGENTS.md` dan `apps/web/AGENTS.md`, lalu cek `git status --short --branch` dari checkout utama. Pratinjau fixture terakhir: `http://127.0.0.1:3197/` (API sintetis 4197); cek apakah masih aktif sebelum menyalakan server baru. Jangan hentikan proses milik pengguna. Belum ada tugas baru yang disetujui: tunggu arahan pemilik, jangan otomatis commit atau deploy.

## Handoff untuk agen berikutnya (11 Des 2026, master prompt mobile/tablet)

- **Status kerja:** semua perubahan masih lokal, belum ada `git add`/commit/push. Jangan reset, stash, atau menghapus perubahan maupun file untracked milik pengguna.
- **Fixture lokal** (DB sementara, data sintetis; DB dihapus saat proses menerima SIGTERM):
  - API: `cd apps/api && pnpm exec tsx /tmp/posmivo-admin-fixture/fixture.mts` (port 4197).
  - Web: dari `apps/web` jalankan `API_URL=http://127.0.0.1:4197 WEB_ORIGIN=http://127.0.0.1:3197 NEXT_DIST_DIR=.next-admin-fixture pnpm exec next dev -H 127.0.0.1 -p 3197`.
  - Buka `http://127.0.0.1:3197/`. Password semua akun: `audit-admin-password-2026`.
  - Akun: Rina `081234567801` (Pro), Dimas `081234567804` (Free), pelayan `pelayan@audit.test`.
  - Server sedang menyala agar pengguna bisa mengecek.
- **Bersihkan setelah selesai:**
  - Hentikan proses: `pkill -f "next dev -H 127.0.0.1 -p 3197"` dan `pkill -TERM -f fixture.mts`.
  - Hapus artefak: `rm -rf apps/web/.next-admin-fixture`.
  - Pulihkan file: `git checkout -- apps/web/next-env.d.ts`.
- **BrowserOS Neo:** klien `/tmp/posmivo-admin-fixture/bo.py` (`runfile <script>.js KEY=VAL`, `screenshot`). Skrip yang tersedia: `loginp.js` (`PAGE`, `W`, `H`, `PHONE`), `click.js` (`PAGE`, `B`), `vp.js` (`PAGE`, `W`, `H`, `THEME`), `open.js`.
- **File utama sesi ini:**
  - `apps/web/app/all-features.tsx`, `all-features.module.css`, `all-features.test.tsx`.
  - `page.tsx`: tab `features`/`profile`, `useFeatureGroups`, `FeaturesPage`, `ProfilePage`, context `openUpgrade`/`signOut`.
  - `dashboard-analytics.tsx` (7 pintasan + "Lihat semua"), `velodrome-hig.css` (grid 4×2), `navigation-icon.tsx`, `tokens.css` (`--tier-*`).
- **Sisa master prompt (urut prioritas):**
  1. Migrasi `Modal` yang tampil sebagai bottom sheet di ponsel pada alur operasional (Hot/Ice, detail pesanan mandiri, shift, pilih outlet, menu Lainnya) ke halaman penuh; tablet memakai dialog tengah.
  2. Daftar mobile berupa kartu, daftar tablet berupa tabel: audit per layar (`DataTable` `mobileLayout="cards"` sudah ada).
  3. Splash adaptif APK (`apps/pos/app.json`, `app/index.tsx` `launchSymbol`) dan splash web `splash.tsx`; perlu build APK (BLOCKED).
  4. Matriks layar lengkap dan laporan akhir 9 bagian.
- **Butuh keputusan atau aksi pengguna:**
  - Distribusi lewat Play Store (wajib Play Billing) atau APK di luar Play (QRIS manual sudah cukup).
  - Gambar referensi `image(7).webp` dan `image(8).webp` belum ada di mesin.
  - Pengguna perlu menjalankan `! pnpm --filter @pos/web add uqr` untuk gambar QR per meja.
  - Keputusan keep/revert perubahan Tahap 2.
  - Blocker pilot: APK MuMu, QRIS asli, Resend, Ticket 27.
- **Gerbang terakhir:** typecheck/lint 6/6, web 254/254, API 147/147 (dari sesi sebelumnya), audit PASS, build PASS.

## Checkpoint lokal: 11 Desember 2026: Semua fitur, Profil toko, coach mark, popup upgrade

- **Beranda mobile:** 7 pintasan + `Lihat semua` (grid 4×2, ikon 2.5D terisi). `Lihat semua` membuka halaman `Semua fitur` (tab `features`), bukan sheet.
- **Semua fitur:** daftar sesuai izin peran. Fitur yang terkunci paket (Persediaan di Free) tampil dengan gembok + label Pro, lalu membuka popup upgrade. Pemilik diarahkan ke `Langganan Pro` (tagihan QRIS asli + verifikasi Super Admin).
- **Profil toko** (tab `profile`): header inverse, kartu paket Pro emas / Free netral (token `--tier-*`), strip manfaat, 2 kartu ringkasan, grup pengaturan, Tampilan, Keluar. Tablet dua kolom.
- **Coach mark:** Beranda 3 langkah, kunci `posmivo:coach:home:v1:<userId>`.
- **Menu Lainnya:** tambah `Profil toko` dan `Semua fitur`.
- **Docs:** baru `docs/ux-flows.md`, `docs/frontend.md`, `docs/ui-quality.md`; tambah bagian di `DESIGN.md` dan baris tabel di `AGENTS.md`.
- **Gerbang:** typecheck/lint 6/6 PASS, `@pos/web` 254/254 (tambahan `all-features.test.tsx`), audit PASS, build PASS.
- **BrowserOS Neo (fixture sintetis):** PASS. Free 390×844 Gelap/Terang, Pro 1024×768 Gelap, Pro 768×1024 Terang; `overflowX=0`; ganti tema langsung tanpa kehilangan state.
  - Dua cacat ditemukan lalu diperbaiki: deskripsi kartu tidak membungkus, dan label `Gelap` pada ThemeSwitcher tidak terlihat karena selector CSS terlalu luas.
  - Bukti: `artifacts/ui-verification/semua-fitur-profil/`.
- **Belum:**
  - Migrasi `Modal` sheet di ponsel ke halaman penuh: NOT TESTED / belum dikerjakan.
  - Splash APK adaptif dan Google Play Billing: BLOCKED (butuh build APK / keputusan distribusi).
  - Gambar referensi `image(7).webp` dan `image(8).webp` tidak ada di mesin: perbandingan visual BLOCKED.

## Checkpoint lokal: 11 Desember 2026: pelayan konfirmasi di meja, menu pesanan mandiri seperti Kasir, menu Habis

- **Keputusan pemilik:**
  - Pelayan boleh mengonfirmasi pesanan mandiri.
  - Menu pelanggan harus tampil sama seperti Kasir.
  - Menu habis harus terbaca.
- **Pelayan:**
  - Melihat antrean, popup, notifikasi, dan detail pesanan mandiri.
  - Setelah `Sudah dicek ke pelanggan`, aksinya hanya `Konfirmasi, bayar di kasir` (masuk tagihan meja, `pay_later`). Pesanan bawa pulang atau tanpa meja diarahkan ke kasir.
  - API: `GET /self-orders`, tolak, dan `pay_later` memakai `sales.create` atau `orders.create`; `pay_now` tetap `sales.create` (403 untuk pelayan). Notifikasi `self_order_new` ikut dikirim ke pelayan.
  - Cek shift untuk bayar nanti dilakukan server, karena pelayan tidak punya akses daftar shift.
- **Menu Habis:**
  - `menuAvailability` (`apps/api/src/product-stock.ts`) memakai aturan yang sama dengan transaksi: stok barang jadi, bahan resep aktif, dan resep varian Hot/Ice (bahan khusus bawa pulang diabaikan).
  - Dipakai oleh `GET /catalog?sellable=true` (`sold_out`, `sold_out_temperatures`) dan menu publik (`soldOut`, `soldOutTemperatures`).
  - Pesanan mandiri berisi menu habis ditolak (400).
  - Kasir menampilkan label `Habis` dan foto diredupkan. Menu tetap bisa diketuk bila pemilik mengizinkan stok negatif. Pilihan suhu yang habis diberi label.
  - Pelanggan tidak bisa memesan menu habis.
- **Tampilan menu pelanggan `/pesan`:**
  - Memakai kartu Kasir (`cashier-product-card.module.css`, `ProductImage`, ubin kategori, warna kategori) dan dialog pilih Hot/Ice.
  - Daftar `Pesanan kamu` dengan tombol −/+.
  - API menu publik menambah `categories`, `categoryId`, dan `imageUrl`.
- **Gerbang:**
  - typecheck/lint 6/6 PASS.
  - `@pos/api` 147/147 (tes baru: pelayan bayar nanti/403 bayar sekarang/staf 403, menu habis di Kasir dan publik).
  - `@pos/web` 252/252, audit design system PASS.
  - Build PASS. Percobaan pertama gagal karena unduhan font Google; percobaan ulang lulus.
- **BrowserOS Neo (fixture Pro sintetis):** PASS.
  - Grid pelanggan 390/1024 Terang/Gelap, `overflowX=0`, tanpa target `<44px`.
  - Matcha `Habis`, Teh Tarik Ice `Habis`.
  - Pesanan Meja 3 → pelayan (ponsel) konfirmasi → tagihan Dewi Meja 3 Rp 33.000 di Kasir; Kasir menampilkan `Habis` yang sama.
- **BLOCKED:** gambar QR per meja. Pemasangan `uqr` ditolak izin sesi dua kali; pemilik perlu menjalankan `pnpm --filter @pos/web add uqr`.

---

## Checkpoint lokal: 11 Desember 2026: alur pesanan mandiri QR meja, bayar sekarang atau nanti (menggantikan alur WhatsApp di bawah)

- **Keputusan pemilik:**
  - Pesanan mandiri tanpa WhatsApp.
  - Nomor meja otomatis dari QR per meja.
  - Alur: pelanggan scan QR → pilih menu → kirim → kasir mendapat notifikasi dan popup → detail pesanan → kasir mendatangi pelanggan untuk konfirmasi → pelanggan memilih bayar sekarang atau bayar nanti (masuk tagihan aktif / open bill).
- **API:**
  - `self-order.ts`:
    - `channel` hanya `qr`.
    - Nomor meja dibatasi `tableCount` outlet.
    - Konfirmasi menerima `mode: pay_now | pay_later`.
    - `pay_later` memakai `openTableOrder` (diekstrak dari `POST /table-orders` di `sales.ts`). Tiket dapur/bar tercetak dan stok dipotong saat tagihan dibayar, sama seperti tagihan meja manual.
    - Pesanan berikutnya dari meja yang sama ditambahkan ke tagihan aktif dengan nama pemesan pertama dipertahankan.
    - `pay_later` ditolak (403) di paket Free dan ditolak (400) untuk pesanan tanpa nomor meja.
  - Migrasi `0041_self_order_pay_later.sql` menghapus `UNIQUE` pada `self_orders.confirmed_order_id`, karena beberapa pesanan mandiri bisa menunjuk satu tagihan. Konfirmasi ganda tetap dicegah oleh status `pending_confirmation` + `FOR UPDATE`.
  - `selfOrderWhatsapp` dihapus dari `settingsSchema`. Nilai lama yang tersimpan diabaikan oleh zod.
- **Keterkaitan menu yang ikut diperbaiki:**
  - **Menu publik:** sekarang mengikuti aturan katalog Kasir. Di Pro, hanya menu dengan resep aktif, varian Hot/Ice, atau stok barang jadi yang tampil. Sebelumnya pelanggan bisa memesan menu yang lalu gagal dikonfirmasi kasir.
  - **Varian Hot/Ice:** bisa dipilih pelanggan dengan harga varian. Resep varian tidak dikirim ke publik.
- **Web:**
  - `/pesan/[outletId]?meja=N`:
    - Tanpa WhatsApp dan tanpa input nomor meja manual.
    - Pro tanpa `meja` (atau `meja` tidak valid): hanya bawa pulang, disertai petunjuk. Free: makan di sini tanpa nomor meja.
  - **Popup kasir:** tombol `Lihat detail` per pesanan.
  - **Pesanan:** modal detail dua langkah, `Sudah dicek ke pelanggan` lalu `Bayar sekarang` / `Bayar nanti`. Galat tampil di dalam modal (tidak lagi toast basi setelah modal ditutup).
  - **Pengaturan:** `Pesanan, meja & stok` menampilkan tautan QR umum dan tautan QR per meja. Kolom WhatsApp dihapus.
  - **WhatsApp struk dan rekap shift:** tetap ada, tanpa nomor tujuan.
- **Gerbang:**
  - `pnpm typecheck` & `pnpm lint` 6/6 PASS.
  - `@pos/api` 146/146 (tes baru: bayar nanti, gabung tagihan meja, batas nomor meja, tolak `whatsapp`, menu tanpa resep tersembunyi, Hot/Ice).
  - `@pos/web` 252/252, audit design system PASS, build PASS.
- **BrowserOS Neo (fixture Pro sintetis):** PASS.
  - Popup → detail → bayar nanti (masuk Tagihan aktif Meja 3) → pesanan kedua Meja 3 ditambahkan ke tagihan yang sama.
  - Bawa pulang hanya bayar sekarang; bayar tunai berhasil.
  - Status pelanggan `Diterima kasir`; QR umum dan QR meja tidak valid.
  - Pengaturan tautan QR; 1440/390 Terang/Gelap; `overflowX=0`.
- **BLOCKED:** gambar QR siap cetak per meja. Butuh dependensi `uqr`; pemasangan ditolak izin sesi, menunggu persetujuan pemilik.
- **NOT TESTED:** migrasi `0040`/`0041` di DB selain DB uji, printer fisik, APK.

---

## Checkpoint lokal: 11 Desember 2026: printer semua jenis, pesanan mandiri ke kasir, WhatsApp gratis, pengaturan toko

- **Printer (APK `apps/pos`):** printer bisa terhubung lewat LAN, Bluetooth, atau USB OTG (baru: `getUsbPrinters`/`printUsb` di `expo-pos-printer`, `uses-feature usb.host`). Lebar kertas 58/76/80 mm atau kustom (`paperSpecs` di `lib/escpos.ts`). API `printing.ts` menerima `connection: usb` dan `paperWidth: 76|custom`.
  - Batasan: hanya printer ESC/POS. Bila ada dua printer USB identik, yang dipakai adalah yang pertama. Izin USB diminta ulang setelah kabel dicabut. Belum diuji di printer fisik.
- **Pesanan mandiri masuk ke kasir:**
  - **Notifikasi:** `self_order_new` prioritas tinggi untuk Pemilik, Manajer, dan Kasir. Notifikasi otomatis selesai saat pesanan diproses.
  - **Popup global:** `apps/web/app/self-order-alert.tsx` memunculkan popup berisi daftar pesanan, bunyi yang bisa dimatikan, serta tombol `Nanti` dan `Buka pesanan masuk`. Pesanan yang sama tidak muncul ulang dalam tab yang sama setelah ditutup.
  - **Badge jumlah:** tampil pada menu Pesanan, baik sidebar maupun dock.
  - **Kartu `Pesanan mandiri masuk (n)` di Pesanan:**
    - `Terima & bayar` membuka `PaymentForm`; bila perangkat belum terhubung, dialog `Hubungkan perangkat` langsung dibuka.
    - `Tolak` wajib diisi alasan.
  - Toast notifikasi bawaan dilewati untuk `self_order_new` agar tidak muncul dialog ganda. Notifikasi sistem OS tetap dikirim saat tab tidak aktif.
- **Halaman pelanggan `/pesan/[outletId]`:**
  - Status pesanan diperbarui otomatis setiap 10 detik dan tetap terlacak setelah halaman dimuat ulang (`sessionStorage`). Status yang tampil: Menunggu, Ditolak (beserta alasannya), Diterima, Disiapkan, Siap, dan Disajikan.
  - Tombol WhatsApp `wa.me` tampil hanya selama pesanan menunggu konfirmasi.
  - Bila pesanan mandiri dinonaktifkan, halaman menampilkan kartu "tidak tersedia".
- **WhatsApp tanpa API (gratis, tautan `wa.me`):** pesanan pelanggan, struk (`Kirim via WhatsApp`, varian outline lewat helper kanonik baru `buttonClassName`), dan rekap shift. Helper: `apps/web/app/whatsapp-share.ts` (+ tes).
- **Pengaturan toko:** tab baru `Pesanan, meja & stok` berisi pesanan mandiri aktif/nonaktif, nomor WhatsApp outlet (opsional, divalidasi), tautan menu, jumlah meja, dan kebijakan stok. Field API: `selfOrderEnabled`, `selfOrderWhatsapp`.
- **Gerbang:**
  - `@pos/web`: typecheck/lint PASS, tes 252/252, audit design system PASS, build PASS.
  - `@pos/api`: 146/146.
  - `@pos/mobile`: 103/103.
- **BrowserOS Neo (fixture sintetis 3197/4197):** PASS.
  - Alur yang diuji: popup, badge, tolak dengan alasan, hubungkan perangkat, terima & bayar tunai (kembalian benar), status pelanggan ditolak/diterima, persistensi reload, WhatsApp struk/shift/pesanan, dan tab pengaturan.
  - Matriks: 1440/1024/768/390/844×390 dengan `overflowX=0`; Terang/Gelap/Sistem; reload.
  - Bukti: `artifacts/ui-verification/self-order-whatsapp/`.
- **NOT TESTED:** printer fisik (LAN/BT/USB), APK di perangkat, migrasi `0040` di DB selain DB uji.

---

## Checkpoint lokal: 11 Desember 2026 — keputusan paket, printer, void/refund kasir

- **Keputusan pemilik:** Free 1 printer (struk pelanggan), Pro 3 printer (pelanggan, Bar, Dapur). Ini sudah sesuai kode (`hasBasicSales` membatasi Free ke target `customer`); hanya dokumen yang diperjelas di [docs/PAKET_POSMIVO.md](docs/PAKET_POSMIVO.md) (tabel **Perbandingan paket** baru).
- **Kasir boleh void/refund dengan alasan:** `sales.void` & `sales.refund` ditambahkan ke peran Kasir di [packages/contracts/src/access.ts](packages/contracts/src/access.ts) dan migrasi [packages/database/drizzle/0040_cashier_reversal.sql](packages/database/drizzle/0040_cashier_reversal.sql) untuk peran Kasir sistem yang sudah ada. API sudah mewajibkan alasan (min. 3 karakter) dan mencatat audit; dialog web sudah mewajibkan kolom alasan. Dokumen: [docs/ROLE_ACCESS_AND_NOTIFICATIONS.md](docs/ROLE_ACCESS_AND_NOTIFICATIONS.md), [docs/BUKU_PANDUAN_POSMIVO.md](docs/BUKU_PANDUAN_POSMIVO.md).
- **Koreksi dokumen:** self-order ternyata aktif di semua paket (Free tanpa nomor meja, Pro dengan nomor meja). Tabel perbandingan sudah dibetulkan.
- **Gerbang:** `pnpm typecheck` & `pnpm lint` 6/6 PASS; `@pos/contracts` PASS; `@pos/api` 146/146 PASS di `coffee_pos_test` (tes peran di `operations.test.ts` & `qa-uat.test.ts` disesuaikan: kasir tanpa alasan 400, kasir dengan alasan 200, pelayan 403); `@pos/web` 249/249; `@pos/mobile` 96/96; audit design system PASS. Migrasi `0040` belum dijalankan ke DB selain DB uji sementara.

---

## Checkpoint lokal: 11 Desember 2026 — Tahap 2 (Admin `/platform`, audit & perapihan UI)

Status pilot: **NO-GO**. Perubahan Tahap 1 + Tahap 2 masih **lokal saja** (belum di-commit, di-push, atau di-deploy). Gambar QRIS asli pemilik belum diterima, jadi kartu QRIS diuji dengan gambar sintetis.

- **Perbaikan `/platform`** ([apps/web/app/platform/klien/page.tsx](apps/web/app/platform/klien/page.tsx)):
  - Kartu `Ringkasan prioritas` tidak lagi tampil sebagai pill bergaris di dalam kartu (sebelumnya `Button` `secondary` dibungkus `SurfaceCard`). Kini satu tombol berpermukaan `v8-surface-solid`, radius `--radius-card`, rata kiri, `2` kolom di ponsel (ikon di atas label) dan `4` kolom di desktop.
  - Klik kartu KPI kini menggulir ke bagian terkait: `Masalah terbuka` ke `Antrean masalah`, `Upgrade perlu cek` ke `Verifikasi upgrade Pro`, sisanya ke `Daftar klien` dengan filter aktif (gulir halus dimatikan saat `prefers-reduced-motion`). Sebelumnya dua kartu pertama tidak melakukan apa pun.
  - Kartu `Antrean masalah` tidak lagi meregang setinggi kolom kanan (`items-start`). `aria-labelledby="platform-issue-queue"` yang menunjuk id tak ada diganti `aria-label`.
  - Nama klien di tabel kini sejajar dengan subjudul outlet/nomor (padding tombol tersier dihapus).
- **Detail klien** ([apps/web/app/platform/client-detail.tsx](apps/web/app/platform/client-detail.tsx)): badge tagihan tidak lagi menampilkan status mentah `submitted`/`approved`. Label & tone diambil dari `invoiceLabels` yang sekarang diekspor dari [apps/web/app/upgrade-panel.tsx](apps/web/app/upgrade-panel.tsx) (misal `Menunggu verifikasi admin`). Regresi: [apps/web/app/upgrade-panel.test.tsx](apps/web/app/upgrade-panel.test.tsx).
- **Komponen kanonik** ([apps/web/components/design-system/filter-search.tsx](apps/web/components/design-system/filter-search.tsx)): tombol `Reset filter` di `SearchResultsBar` naik dari `32px` ke `min-h-11` (`44px`). Konsumen hanya `/platform` dan `/dev/design-system`.
- **Gerbang kualitas setelah edit akhir Tahap 2:**
  - `pnpm typecheck` & `pnpm lint` (`6/6` paket): **PASS**. `@pos/web` typecheck & lint langsung: **PASS**.
  - `node scripts/audit-design-system.mjs`: **PASS** (`28` pasangan kontras Light+Dark, `0` variabel CSS tak terdefinisi, `77/77` `!important`).
  - `@pos/web` test: **249/249 PASS**. Paket lain tidak diubah pada Tahap 2, jadi tidak dijalankan ulang (hasil Tahap 1: `551/551`).
  - Build: `NEXT_DIST_DIR=.next-verify-admin-build pnpm --filter @pos/web build` **PASS** (artefak dihapus, `apps/web/next-env.d.ts` dipulihkan).
  - **BrowserOS Neo** (MCP `127.0.0.1:9010`, tab agen sendiri) pada fixture sementara (`http://127.0.0.1:3197` + API `127.0.0.1:4197`, DB `pos_admin_audit_*` sudah dihapus, data sintetis: 1 klien beli putus + 4 pemilik WhatsApp, 1 bukti bayar QRIS menunggu): **PASS** untuk login Super Admin + TOTP; `1440×900`, `768×1024`, `390×844`, `720×450` (setara zoom 200%) dengan `overflowX = 0` dan tanpa target sentuh `< 44px`; Terang, Gelap, Sistem mengikuti OS terang/gelap, dan persistensi setelah reload; focus ring keyboard lavender `2px`; dialog `Lihat bukti bayar`, detail klien (muat di `390px`), `Tambah klien`, `Tiket bantuan`; filter KPI & `Reset filter`. Tidak menekan `Cocok & aktifkan`, `Tolak`, penangguhan, atau `Cabut sesi`. Bukti: `artifacts/ui-verification/admin-audit/`.
- **Catatan untuk pemilik (tidak diubah):** dialog `Tambah klien` masih meminta `Email pemilik` untuk undangan, sedangkan pendaftaran mandiri sudah memakai nomor WhatsApp. Mengubahnya menyentuh kontrak API undangan, jadi menunggu keputusan.
- **Langkah selanjutnya:** pasang QRIS asli begitu diterima, lalu **Tahap 3 (Website `apps/marketing`)**. Gerbang pilot APK MuMu (`127.0.0.1:26688`), Resend, dan Ticket 27 tetap **NO-GO**.

---

## Checkpoint lokal: 11 Desember 2026 — Tahap 1 (Aplikasi Web `apps/web` & sinkronisasi paket Free)

Status pilot: **NO-GO**. Perubahan Tahap 1 masih **lokal saja** (belum di-commit, di-push, atau di-deploy), siap masuk ke **Tahap 2: Admin (`/platform`)** lalu **Tahap 3: Website (`apps/marketing`)**.

- **Penyelarasan gating paket Free (`hasBasicSales`) & bebas `403`:**
  - Mengganti pemeriksaan `=== 'starter'` yang tertinggal menjadi `hasBasicSales(...)` di [apps/web/app/page.tsx](apps/web/app/page.tsx), [apps/web/app/settings.tsx](apps/web/app/settings.tsx), dan [apps/web/app/stock.tsx](apps/web/app/stock.tsx), serta 3 titik di API ([apps/api/src/modules/printing.ts](apps/api/src/modules/printing.ts), [apps/api/src/modules/data-transfer.ts](apps/api/src/modules/data-transfer.ts), [apps/api/src/modules/sales.ts](apps/api/src/modules/sales.ts)).
  - Menghilangkan polling/prefetch `/table-orders` yang memicu `403` pada paket Free di [apps/web/app/page.tsx](apps/web/app/page.tsx) dan [apps/web/app/sales.tsx](apps/web/app/sales.tsx).
  - Menyesuaikan [apps/web/app/dashboard-operations.tsx](apps/web/app/dashboard-operations.tsx) (`Kondisi kedai` tidak lagi memperingatkan `"menu belum siap — Lengkapi resep"` saat `inventory`/`recipes` tidak aktif), [apps/web/app/settings.tsx](apps/web/app/settings.tsx) (`Laporan` tidak lagi menampilkan `Laba kotor: Rp 0`; `Fitur operasional` mengunci sakelar `Persediaan` & `Resep & pemakaian bahan` dengan label `Tersedia mulai dari Paket Pro.`), dan `Beranda` (menyembunyikan kartu `Pesanan per tipe: 0 pesanan`).
- **Perbaikan alur Kasir, Onboarding SKU & Profil:**
  - [apps/web/app/payment-form.tsx](apps/web/app/payment-form.tsx): mencegah pemilihan ulang metode pembayaran yang sama mereset nominal `Uang tunai diterima (Rp)` (mengatasi kembalian tercatat `Rp 0`), serta menambah keterangan saat `QRIS statis` aktif tetapi gambar QRIS outlet belum diunggah.
  - [apps/api/src/modules/auth/email-code.ts](apps/api/src/modules/auth/email-code.ts): `POST /v1/auth/setup-outlet` langkah produk kini membuat SKU slug yang terbaca (mis. `KOPI-SUSU-AUDIT-XXXXXX`), bukan UUID mentah.
  - [apps/web/app/workspace-header.tsx](apps/web/app/workspace-header.tsx): menampilkan nama lengkap akun jika kata pertama identik dengan peran (menghindari tampilan duplikat `Pemilik / Pemilik`).
- **Perbaikan Visual, Tata Letak, A11y & Bahasa UI:**
  - [apps/web/app/cashier-product-card.module.css](apps/web/app/cashier-product-card.module.css): membatasi tinggi ikon placeholder menu kosong (`62%`) agar tidak menimpa nama menu dua baris di Kasir, sambil mempertahankan foto produk penuh `object-fit: cover` + scrim.
  - [apps/web/app/velodrome-hig.css](apps/web/app/velodrome-hig.css): mengubah `.settingsFormContainer .formFooter` menjadi blok statis bersih di bawah kartu Pengaturan (tidak lagi melayang menutupi `Navigasi tablet` & `Bahasa antarmuka`), melebarkan `.reportMethodField` (`min-width: 196px`) agar `"Semua pembayaran"` utuh, serta menaikkan target sentuh tombol periode ponsel dan aksi header seluler menjadi `>= 44×44 px`.
  - [apps/web/app/styles.css](apps/web/app/styles.css), [apps/web/components/design-system/button.tsx](apps/web/components/design-system/button.tsx), [apps/web/app/pin-login.module.css](apps/web/app/pin-login.module.css), [apps/web/app/dashboard.module.css](apps/web/app/dashboard.module.css), [apps/web/app/splash.tsx](apps/web/app/splash.tsx), [apps/web/components/design-system/form-controls.tsx](apps/web/components/design-system/form-controls.tsx): menstabilkan opacity masuk dialog agar teks/badge belakang tidak tembus pandang, memberi batas kontrol terlihat pada `Button` `secondary`, menaikkan `.passwordToggle` menjadi `44×44 px`, menambah elipsis sel `Aktivitas terbaru`, menyembunyikan splash memudar dari AT, menyembunyikan input file native `"Choose File"`, serta menambah label Indonesia untuk `auth.self_registered`, `self_order.confirmed`, dan `setup.progress` di `Jejak aktivitas`.
- **Terkendala lokal (`BLOCKED`):** [apps/web/app/pesan/\[outletId\]/page.tsx](apps/web/app/pesan/%5BoutletId%5D/page.tsx) berizin `root:staff` sehingga penyesuaian minor (`"Makan di tempat"` -> `"Makan di sini"` & tinggi kontrol `44px`) dibiarkan tidak tersentuh sampai kepemilikan berkas diubah.
- **Gerbang kualitas setelah edit akhir Tahap 1:**
  - `pnpm typecheck` (`6/6` paket) dan `pnpm lint` (`6/6` paket): **PASS**.
  - `node scripts/audit-design-system.mjs`: **PASS** (`34` berkas acuan, `228` tautan markdown, `28` pasangan kontras Light+Dark, `36` berkas CSS tanpa variabel tak terdefinisi, `77/77` `!important`).
  - Suite tes per workspace: `@pos/contracts` `61/61`, `@pos/database` `0` tes (exit `0`), `@pos/mobile` `96/96`, `@pos/web` `248/248` (termasuk tes baru di `payment-form.test.tsx`, `dashboard-analytics.test.tsx`, `settings.test.tsx`), `@pos/api` `146/146` pada `coffee_pos_test` (termasuk cek SKU `setup-outlet` di `phone-auth.test.ts`) — total **551/551 PASS**.
  - Build: `NEXT_DIST_DIR=.next-verify-app-build pnpm --filter @pos/web build` **PASS** (artefak sementara dibersihkan & `apps/web/next-env.d.ts` dikembalikan bersih).
  - **BrowserOS Neo** pada fixture terisolasi (`http://127.0.0.1:3196` + API `127.0.0.1:4196`, DB sementara `pos_app_audit_verify` sudah dihapus): audit awal (Bagian A & B) dan verifikasi ulang penuh **PASS** pada Desktop `1440×900`, Tablet `768×1024`, Phone `390×844`, Zoom `200%` (`720×450`), dan tema Terang/Gelap/Sistem dengan `0` error konsol, `0` error `/api/table-orders` `403`, dan `0 px` overflow horizontal. Bukti: `artifacts/ui-verification/app-audit/`.
- **Langkah selanjutnya:** selesaikan **Tahap 2 (Admin `/platform`)** dan **Tahap 3 (Website `apps/marketing`)** secara berurutan; gerbang pilot APK MuMu (`127.0.0.1:26688`), gambar QRIS asli pemilik, Resend, dan Ticket 27 tetap **NO-GO**.
- **Handoff untuk sesi berikutnya:**
  - `HEAD` berada di `a215a34` (`origin/main`), dengan `25` berkas terlacak hasil Tahap 1 masih **lokal (belum di-commit)** dan berkas tak terlacak milik pengguna dibiarkan utuh. Tidak ada server atau DB sementara yang masih berjalan.
  - Urutan kerja berikutnya sesuai arahan pemilik: lanjut ke **Tahap 2: Admin (`/platform`)** (pasang gambar QRIS asli bila sudah diserahkan pemilik, audit & rapikan tampilan/UX Admin di BrowserOS Neo, lalu uji seluruh gerbang), kemudian **Tahap 3: Website (`apps/marketing`)**.
  - Catatan teknis opsional: `apps/web/app/pesan/[outletId]/page.tsx` masih berizin `root:staff` (perlu `sudo chown -R definiteuxd:staff apps/web/app/pesan` bila ingin menerapkan penyesuaian `"Makan di tempat"` -> `"Makan di sini"` & `min-h-11`); uji APK Android di MuMu dilakukan ketika emulator sudah dinyalakan.

---

## Checkpoint lokal: 11 Desember 2026 (daftar WhatsApp, QRIS Pro + screenshot bukti bayar, & notif WA)

Status pilot: **NO-GO**. Perubahan lanjutan setelah `bc0501b` sudah dirapikan untuk commit & push ke `origin/main` (tanpa deploy).

- **Pendaftaran/Login/Profil berlabel WhatsApp:** label pada layar masuk (`apps/web/app/pin-login.tsx`), profil `Akun aktif` (`apps/web/app/workspace-header.tsx`), dan validasi (`apps/web/app/ui-copy.ts`) memakai **Nomor WhatsApp** (kolom `users.phone` dengan normalisasi `62…`, tanpa OTP, email tetap opsional).
- **Pembayaran Pro via QRIS & screenshot bukti bayar:**
  - Migrasi `packages/database/drizzle/0039_pro_qris_proof.sql` menambah `upgrade_invoices.proof_image_url` serta tabel `platform_billing_settings` (didaftarkan di `_journal.json`). `apps/api/src/config.ts` mendukung fallback default `PRO_QRIS_IMAGE_URL`.
  - API (`apps/api/src/modules/platform-operations.ts`, `platform.ts`): `GET/PUT /v1/platform/billing-settings` untuk memasang/mengganti QRIS Pro dari `/platform`; `GET /v1/billing/upgrade` menyertakan `proQrisImageUrl`, `proQrisLabel`, dan `proofImageUrl`; `POST /v1/billing/upgrade/invoices/:invoiceId/proof` menerima unggahan screenshot PNG/JPG/WebP + catatan opsional (tanpa kolom nomor referensi); `GET /v1/platform/upgrade-invoices` dan `POST /v1/platform/upgrade-invoices/:invoiceId/review` menyertakan `ownerName` dan `ownerPhone`.
  - UI pemilik (`apps/web/app/upgrade-panel.tsx`): menampilkan gambar QRIS Pro di bingkai putih, menghapus input `Nomor referensi transfer`, dan menyediakan pemilih + pratinjau screenshot bukti bayar serta catatan opsional.
  - UI Super Admin (`apps/web/app/platform/{platform-clients,client-detail,upgrade-wa}.ts(x)`): kartu **QRIS Pembayaran Pro**, pratinjau penuh screenshot bukti bayar, serta tombol satu klik **Kirim WA ke pemilik** (`https://wa.me/<nomor>?text=...`) setelah menyetujui/menolak atau pada riwayat tagihan klien.
- **Gerbang kualitas setelah edit akhir:**
  - Migrasi `0039_pro_qris_proof.sql` pada DB tes lokal `coffee_pos_test`: **PASS**.
  - `pnpm typecheck` (`6/6` paket) dan `pnpm lint` (`6/6` paket): **PASS**.
  - `node scripts/audit-design-system.mjs`: **PASS** (`34` berkas acuan, `228` tautan markdown, `28` pasangan kontras Light+Dark, `36` berkas CSS tanpa variabel tak terdefinisi, `77/77` `!important`).
  - Suite tes per workspace: `@pos/contracts` `61/61`, `@pos/database` `0` tes (exit `0`), `@pos/mobile` `96/96`, `@pos/web` `245/245` (termasuk `upgrade-panel.test.tsx`), `@pos/api` `146/146` dengan PostgreSQL `coffee_pos_test` (termasuk tes baru QRIS + upload screenshot + metadata WA di `saas-pilot-operations.test.ts`) — total **548/548 PASS**.
  - Build: `NEXT_DIST_DIR=.next-verify-qris pnpm --filter @pos/web build` **PASS** (direktori sementara sudah dibersihkan); `pnpm --filter @pos/marketing build` **PASS**.
  - **BrowserOS Neo** pada fixture terisolasi (`http://127.0.0.1:3195` + API `127.0.0.1:4195`, DB sementara `pos_qris_ui_verify` sudah dihapus): **PASS** untuk unggah & simpan QRIS di `/platform`, daftar WA `/?daftar=pro` tanpa OTP → tagihan QRIS (tanpa input nomor referensi) → unggah screenshot + catatan → pratinjau bukti bayar di `/platform` → `Cocok & aktifkan` → tautan `Kirim WA ke pemilik (6281277778888)`, serta cek responsif Desktop `1440×900`, Phone `390×844` (`overflowX = 0`), dan mode Gelap (`settings-pro-dark.png`). Bukti: `artifacts/ui-verification/pro-qris/` (diabaikan Git).
- **Yang belum selesai / tetap NO-GO:** gambar QRIS asli milik pemilik belum dipasang (menunggu gambar dari pemilik), ADB MuMu `127.0.0.1:26688` tidak tersambung, Resend belum dikonfigurasi, dan Ticket 27 tetap **NO-GO**.
- **Handoff untuk sesi berikutnya:**
  - Branch `main` bersih untuk seluruh berkas terlacak setelah push (berkas tak terlacak milik pengguna seperti `.agents/`, `.playwright-mcp/`, `.scratch/`, `AUDIT_REPORT.md`, dan `v9-1-results/` dibiarkan apa adanya).
  - Begitu pemilik mengirim gambar QRIS asli, pasang sebagai aset statis (mis. di `apps/web/public/images/billing/` + set `PRO_QRIS_IMAGE_URL`) atau unggah langsung lewat kartu **QRIS Pembayaran Pro** di `/platform`, lalu verifikasi ulang tampilan QRIS + alur `/?daftar=pro` di BrowserOS Neo.
  - Gerbang pilot tersisa sebelum GO: sambungkan MuMu ADB `127.0.0.1:26688` & rebuild APK terbaru (uji konflik kas dua kasir di UI), konfigurasi Resend jika email kode lama akan diaktifkan, dan selesaikan verifikasi Ticket 27.

---

## Checkpoint lokal: 11 Desember 2026 (pendaftaran & login nomor HP tanpa OTP — `bc0501b`)

Status pilot: **NO-GO**. Tidak ada deploy.

- **Pendaftaran & login nomor HP (tanpa kode verifikasi, email opsional):** selesai di Web UI (`apps/web/app/pin-login.tsx`, `pin-login.module.css`, `page.tsx`, `workspace-header.tsx`, `settings.tsx`, `ui-copy.ts`, `platform/platform-clients.tsx`, `platform/client-detail.tsx`), API (`apps/api/src/modules/auth/{phone,credentials,owner-registration,routes}.ts`, `admin.ts`, `platform.ts`, `platform-auth.ts`), dan sinkronisasi snapshot offline Android (`apps/pos/lib/offline-terminal.ts`).
  - `Daftar Free` dan `/?daftar=pro` (`Langganan Pro`) menerima nama pemilik, nomor HP, kata sandi, dan email opsional langsung ke `POST /auth/register` tanpa OTP; sesudah daftar `/?daftar=pro` mendarat di `UpgradePanel` lalu dapat melanjutkan ke `Siapkan outlet` atau kembali ke aplikasi.
  - Login `Masuk ke akun` menerima nomor HP (format lokal `08...` maupun `+62...`) atau email akun lama (`users.phone IS NULL`), serta mempertahankan alur kode email lama khusus pemulihan akun ber-email dan alur staf `/team`.
  - Profil `Akun aktif` (`AccountControl`) menampilkan `Nomor HP (login)` dan `Email (opsional)`, melarang menghapus satu-satunya identifier login (baik di klien maupun `PUT /v1/auth/me` + constraint DB `users_contact`), serta mengizinkan akun lama tanpa HP mengubah profil.
  - Perbaikan keamanan/konsistensi backend: memutus siklus impor ESM `credentials` antara `auth/routes.ts` dan `platform.ts`, memperbaiki deteksi duplikat email legacy saat `/register`, mengizinkan penghapusan email/HP opsional secara eksplisit pada `PUT /auth/me`, mengosongkan `phone=null` saat `retireUser`, dan menolak nomor HP invalid termasuk `620...`.
- **Tes & migrasi lokal:** migrasi `0038_phone_login.sql` lulus pada DB tes lokal `coffee_pos_test`. Tes baru `apps/api/src/phone-auth.test.ts` serta pembaruan `apps/web/app/pin-login.test.tsx` dan `apps/web/app/workspace-header.test.tsx` lulus.
- **Gerbang kualitas setelah edit akhir:**
  - `pnpm typecheck` (`6/6` paket) dan `pnpm lint` (`6/6` paket): **PASS**.
  - `node scripts/audit-design-system.mjs`: **PASS** (`34` berkas acuan, `228` tautan markdown, `28` pasangan kontras Light+Dark, `36` berkas CSS tanpa variabel tak terdefinisi, `77/77` `!important`).
  - Suite tes per workspace (dijalankan langsung per paket karena `pnpm test` via Turbo terhambat `Permission denied` pada berkas cache `.turbo/cache/` dan `packages/{contracts,database}/.turbo/turbo-build.log` milik `root:staff`): `@pos/contracts` `61/61`, `@pos/database` `0` tes (exit `0`), `@pos/mobile` `96/96`, `@pos/web` `244/244`, `@pos/api` (dengan `TEST_DATABASE_URL=.../coffee_pos_test`) `145/145` — total **546/546 PASS**.
  - Build web (`NEXT_DIST_DIR=.next-verify-phone pnpm --filter @pos/web build`): **PASS** (direktori sementara sudah dibersihkan).
  - Build marketing (`pnpm --filter @pos/marketing build`): **BLOCKED** secara lokal oleh `apps/marketing/.next/build/package.json` dan `apps/marketing/out/` milik `root:staff` (`apps/marketing/` tidak berubah sejak `b9b77b3`; `typecheck` & `lint` paket lulus).
  - **BrowserOS Neo** pada fixture terisolasi (`http://127.0.0.1:3194` + API `127.0.0.1:4194` tanpa Resend): **PASS** untuk Desktop `1440×900`, Tablet `768×1024`, Phone `390×844` (`overflowX = 0`), tema Terang/Gelap/Sistem, `Daftar Free` tanpa OTP → `Siapkan outlet`, login `+62`, `/?daftar=pro` → `Langganan Pro` → `Lanjut siapkan outlet`, `Akun aktif` email opsional & proteksi identifier tunggal, dan login/profil akun email lama tanpa HP. Bukti tangkapan layar: `artifacts/ui-verification/phone-login/` (diabaikan Git).
- **Yang tetap terbuka / NO-GO:** ADB MuMu `127.0.0.1:26688` tidak tersambung (APK terbaru & dua UI kasir konflik kas belum diuji ulang), Resend belum dikonfigurasi (tidak ada email sungguhan), dan Ticket 27 tetap **NO-GO**.

---

## Checkpoint lokal: 11 Desember 2026 (konflik kas, Langganan Pro, phone WIP — riwayat sebelum selesai)

Status pilot: **NO-GO**. Commit `b9b77b3` dan `de269fe` sudah di-push ke `origin/main`; mencakup pekerjaan SaaS, kas offline, tombol Langganan Pro, Resend untuk flow email lama, serta fondasi backend/migrasi `0038_phone_login.sql`. Tidak ada deploy.

Status pilot: **NO-GO**. Semua perubahan lokal di `main`; tidak ada deploy.

- **Konflik tunai ganda.** Hanya Pemilik outlet yang dapat mengonfirmasi bahwa uang kedua sudah dikembalikan, di Pengaturan → Outlet & perangkat → Penerimaan tunai ganda. API + PostgreSQL: replay `409` sampai jumlah cocok; dua retry sesudah konfirmasi tetap satu pembayaran, tanpa mutasi stok tambahan, satu catatan audit. Migrasi `packages/database/drizzle/0037_duplicate_cash_reviews.sql`, aturan di `docs/business-rules.md`, tes di `apps/api/src/offline.test.ts`. Verifikasi dua UI kasir langsung masih terbuka.
- **Langganan Pro dari website.** Tombol "Langganan Pro" di blok harga mengarah ke `/?daftar=pro`; sesudah daftar, Pemilik melihat tagihan Pro sebelum setup outlet. File: `apps/marketing/app/page.tsx`, `apps/web/app/pin-login.tsx`, `apps/web/app/page.tsx`.
- **Pengiriman kode email.** `RESEND_API_KEY` dan `EMAIL_FROM` (harus berpasangan) mengaktifkan pengirim Resend di API; tanpa konfigurasi endpoint tetap `503`. Diuji dengan `fetch` tiruan, belum ada pengiriman sungguhan.
- **Gerbang lulus:** typecheck, lint, 7/7 tugas tes, audit design system, build web `.next-verify-build`, build marketing, dan `assembleOfflineUat`.
- **Terbuka:** pendaftaran/login dengan nomor HP tanpa kode verifikasi, email opsional khusus profil. Belum ada perubahan implementasi nomor HP. Resend baru ditambahkan secara lokal untuk alur email lama, tanpa kredensial dan tanpa email nyata; jangan aktifkan atau deploy sebelum alur nomor HP diputuskan/diimplementasikan. Verifikasi BrowserOS Neo alur Pro/Pemilik dan APK terbaru belum dilakukan. ADB MuMu `127.0.0.1:26688` menolak koneksi.

MuMu, cold start tanpa jaringan: sesi terakhir mencapai Kasir, tetapi APK lama menyembunyikan produk Free tanpa resep. Perbaikan filter di `apps/pos/lib/offline-terminal.ts` lulus regresi Free/Starter. Login PIN baru tetap online; pembayaran yang belum mendapat konfirmasi server harus dipertahankan dengan kunci asal.

11 Desember 2026 — Konfirmasi QR memakai checkout Kasir; regresi resep, HPP dan pembayaran lulus di DB sintetis. Benchmark tiga outlet menghasilkan 96 pembayaran dari 192 permintaan jual/retry. Hasil viewport BrowserOS Neo, angka CPU/RAM dan batas uji: [checkpoint pilot lokal](quality/local-pilot-checkpoint.md). Keputusan Ticket 27: belum buka pilot.

> Proyek baru berjalan lokal. Bagian bertanggal di file ini merekam riwayat proyek sebelumnya. Lihat [lingkungan proyek](docs/ENVIRONMENTS.md).

## Checkpoint lokal: 10 Desember 2026

- Paket Free, Pro Rp49.000/outlet/bulan, dan Custom tersedia di API lokal, tanpa trial. Free: satu outlet, satu perangkat kasir, pemilik + satu kasir, 50 produk aktif. Pro: maksimal tiga outlet dan 30 akun aktif per outlet. Lihat [penawaran](docs/PAKET_POSMIVO.md), [spesifikasi API](.scratch/halmitpos-saas/spec-free-pro-custom.md), dan [tiket 22](.scratch/halmitpos-saas/issues/22-penawaran-free-pro-custom.md).
- Lulus: typecheck, lint, dan build API; 129 tes API dengan PostgreSQL lokal, 61 tes kontrak, audit design system. Tes mencakup transaksi dan replay Free saat kuota penuh, kuota akun serentak, serta harga Pro tiga outlet. Build monorepo terblokir dependensi Web; `git diff --check` terblokir objek Git yang hilang.
- Panel Admin, verifikasi BrowserOS Neo, uji APK/printer fisik, dan pembandingan langsung dengan Moka belum selesai. IDCloudHost kandidat pilot; VPS belum disewa. Repo private `auladi691/posmivo` sudah menjadi `origin`; perubahan sesi ini belum di-commit, di-push, atau di-deploy.
- Arah berikutnya: sepakati cakupan Super Admin dan alur pendaftaran mandiri sebelum mengubah kode. Pendaftaran Free saat checkpoint masih melalui undangan Admin Platform.
- Keputusan ronde pertama: Pemilik baru boleh mendaftar mandiri dan langsung mendapat Free setelah verifikasi identitas, tanpa persetujuan admin. Setup wajib selesai sebelum masuk Kasir; isinya belum disepakati. Super Admin memakai panel operasional SaaS, akun pribadi terpisah dengan MFA, dan jejak audit untuk tindakan sensitif. Operasional toko tetap di tangan Pemilik.
- Keputusan ronde kedua: sebelum masuk Kasir, konfirmasi outlet, zona waktu, pajak/biaya layanan, dan minimal satu produk berharga. Pembayaran tunai tersedia; QRIS, printer, akun staf, dan stok awal dapat dilewati. Layar awal Super Admin mengutamakan masalah yang menghambat toko. Rilis awal menggunakan satu peran Super Admin, tanpa peran Tim Bantuan terpisah.
- Keputusan ronde ketiga: kode email enam digit untuk pendaftaran dan pemulihan; login berikutnya memakai email/kata sandi. Progres setup tersimpan. Pilot memakai batas 40 outlet Free dengan daftar tunggu otomatis. Pemilik minta upgrade, Super Admin mengonfirmasi pembayaran manual. MFA Super Admin memakai aplikasi autentikator dan kode cadangan sekali pakai.
- Keputusan ronde keempat: alur daftar tersedia di browser dan APK; antrean berdasarkan email terverifikasi dengan waktu klaim 24 jam. Kode email berlaku 10 menit, maksimal lima percobaan dan tunggu 60 detik untuk kirim ulang. Reset mencabut sesi online tanpa menghapus antrean offline. Upgrade memakai satu tagihan aktif dan referensi transfer. Antrean Admin mengelompokkan masalah dan melacak penanganan. Tindakan sensitif menampilkan dampak serta meminta alasan dan MFA ulang.
- Keputusan ronde kelima: outlet Free terdaftar tetap memakai slot walau setup belum selesai; reservasi aktif juga dihitung. Kehilangan akses email ditangani lewat bantuan setelah bukti kepemilikan cukup. Tagihan Pro berlaku 24 jam; transfer terlambat atau berbeda ditinjau manual. Penangguhan biasa diberi transisi 24 jam; insiden keamanan bisa ditangguhkan langsung. MFA Admin dipulihkan lewat kode cadangan atau prosedur server pemilik platform. Pengembangan dan uji lokal wajib selesai sebelum pilot terbatas.
- Rancangan sudah dikonfirmasi. [Spesifikasi Super Admin dan pendaftaran](.scratch/halmitpos-saas/spec-super-admin-pendaftaran.md) serta tiket 23–27 tersimpan di tracker lokal. Belum ada implementasi fitur baru untuk rancangan ini.

## Checkpoint lokal: 11 Desember 2026

### Sesi 11 Desember 2026 (tersimpan) — Offline UAT, Kasir, dan Layout Beranda

- **Status pilot:** belum siap. Semua perubahan lokal di working tree `main`; belum di-stage, di-commit, di-push, di-PR, atau di-deploy. Seluruh server background lokal dihentikan oleh pengguna sebelum simpan sesi.
- **Lulus di MuMu (`offlineUat` 0.3.8 / code 16, WebView 95, Terang, landscape 1280×800):**
  - Pembayaran tunai offline Rp15.000 (`K-F51AB385FE92`) setelah koneksi pulih dan respons sukses `/v1/offline/replay` pertama sengaja dijatuhkan: PostgreSQL tetap mencatat 1 item, 1 pembayaran Rp15.000, dan 1 mutasi stok `-10 g`.
  - Konflik pembayaran antarperangkat (MuMu + klien API terpisah): sesi kedua melunasi tagihan Kopi Rp20.000 saat tablet offline; setelah tersambung tablet menandai **perlu ditinjau**, server tetap 1 pembayaran, dan pindah outlet diblokir saat antrean tertunda.
  - Draf keranjang (2 Snack UAT, Rp30.000) bertahan setelah `force-stop` dan cold start APK.
  - Pindah outlet dari layar Kasir (Pemilik via email) setelah perbaikan cookie proxy `apps/web/app/api/[...path]/route.ts` (401 permintaan kasir lama tidak menghapus sesi pengganti): Outlet B kosong + **Buka shift**, kembali ke `Tablet Test` memulihkan draf Rp30.000 + **Tutup shift**.
  - Kartu produk Kasir WebView 95: nama dan harga pindah ke permukaan solid di bawah gambar (`apps/web/app/cashier-product-card.module.css`, `apps/web/app/velodrome-hig.css`).
- **Website pemasaran (`apps/marketing/`):** ekspor statis dan alur demo sampai **Shift selesai** + CTA **Daftar Free** menuju dialog email kasir lulus di BrowserOS Neo desktop.
- **Perbaikan Beranda APK & aturan layout (kode & dokumen sudah diubah, verifikasi visual MuMu belum lulus):**
  - Aturan layout kartu utilitas dari `DESIGN-apple.md` (tetap memakai token warna, tema, dan font Geist Posmivo) diterapkan ke [DESIGN.md](DESIGN.md) dan [design-system/layout.md](design-system/layout.md#kontrak-beranda): padding dalam kartu `--space-5` (24 px, 16 px ponsel), jarak bawah header `--space-5`, label grafik dalam alur layout tanpa meluber (`pkFloatPill`), tinggi kartu mengikuti isi, dan grid 2 baris (`data-home-dock`) agar area gulir berakhir sebelum dock bawah.
  - File diubah: `apps/web/app/dashboard-analytics.tsx`, `apps/web/app/dashboard.module.css`, `apps/web/app/page.tsx`, `apps/web/app/velodrome-hig.css`, `DESIGN.md`, `design-system/layout.md`.
  - Gerbang web lulus setelah edit terakhir: `@pos/web` typecheck, lint, 240 tes, `audit-design-system.mjs` (77/77 `!important`, 28 pasangan kontras), dan build kompatibilitas `.next-uat-home`.
  - **Akar masalah tangkapan layar `home-after.png` masih memakai layout lama:** `OfflineShell.kt` menyajikan HTML/CSS dari cache manifest lokal `current.json` dan menyegarkannya lewat `/api/offline-shell`. Route `apps/web/app/api/offline-shell/route.ts` membaca `process.env.NEXT_DIST_DIR ?? '.next'`, sedangkan server standalone `.next-uat-home` dijalankan tanpa env `NEXT_DIST_DIR=.next-uat-home`, sehingga manifest offline tidak terbarui.
- **Langkah lanjut saat sesi dibuka kembali:**
  1. Bersihkan direktori build sementara `.next-uat-*` yang tidak lagi dipakai jika ruang disk sempit (tersisa ~4,8 GiB / 98% terpakai); jangan sentuh backup `.next-env.*` atau data pengguna.
  2. Jalankan ulang fixture offline UAT + server web `.next-uat-home` dengan `NEXT_DIST_DIR=.next-uat-home` (dan `API_URL`), pastikan `/api/offline-shell` mengembalikan 200 dengan generasi baru, lalu verifikasi visual Beranda APK (atas + saat digulir + akhir halaman) di MuMu dan BrowserOS Neo lintas tema (Terang/Gelap/Sistem) dan orientasi (portrait/landscape).
  3. Lanjutkan verifikasi sisa gerbang pilot: respons hilang `POST /v1/sales` langsung, penyelesaian konflik oleh Pemilik, cetak tepat sekali 3 tujuan, PIN offline, onboarding lintas perangkat, tiket 24–26, self-order, dan laporan tiket 27. Lihat rincian bukti di [quality/local-pilot-checkpoint.md](quality/local-pilot-checkpoint.md).

### Catatan awal 11 Desember 2026

- [Tiket 23](.scratch/halmitpos-saas/issues/23-super-admin-mfa.md): akun Super Admin, MFA, pemulihan lewat server, pencabutan sesi, dan MFA ulang untuk tindakan akses klien sudah tersedia lokal. [Prosedur akun](docs/development.md#5-akun-super-admin). Belum di-deploy.
- Typecheck, lint, test, audit design system, dan build monorepo lulus. Suite API dengan PostgreSQL: 132 tes lulus. BrowserOS Neo memverifikasi login, penolakan kode cadangan bekas, logout, dan pencabutan sesi klien lokal. Tinjauan diff penuh masih terblokir objek Git yang hilang.
- Lanjut [tiket 24](.scratch/halmitpos-saas/issues/24-panel-super-admin.md): panel paket dan antrean operasional. Pendaftaran mandiri dan upgrade manual masih di tiket 25–26.

- Target hosting pilot dipindah ke [Freestyle `posmivo-vm`](docs/ENVIRONMENTS.md). VM lama dihapus setelah konfirmasi. VM pengganti berjalan dari image Ubuntu bersih, tanpa aplikasi dan rute TLS. Kuota CPU/RAM paket Free sudah habis untuk periode berjalan.
- Penyimpanan objek Git ditemukan di checkout lama `~/Documents/POS`; referensi lokal dipulihkan dan `git diff --check` lulus.

- Target uji hosting beralih ke [InstaBox `posmivo`](docs/ENVIRONMENTS.md). VM Linux Free sudah berjalan; belum ada deploy. Batas runtime Free perlu diuji sebelum dipakai saat shift.

- VM InstaBox ditetapkan khusus development. `main` (`6d009e7`) tersedia di `/data/workspace/posmivo`; Node.js 24.18.0, pnpm 11.9.0, PostgreSQL 17, dan migrasi DB terpasang. PASS: API ready, Web HTTP 200, proxy `/api/ready`, delapan tes integrasi platform, dan layar `Siapkan kedai` melalui tunnel di BrowserOS Neo. Belum ada akun atau data toko di DB development.

## Sesi terbaru: 27 November 2026

- **Identitas:** opsi 1, Titik Transaksi, dipilih dan terpasang di kode lokal. [Paket aset](apps/web/public/images/brand/README.md) berisi varian logo SVG/PNG, ikon web dan Android, serta rujukan kode splash.
- **Verifikasi terakhir:** animasi dan ukuran splash web diperiksa pada tujuh lebar dari 320px sampai 1440px. Pembukaan pertama menampilkan splash; refresh menampilkan garis tipis. Lint/TypeScript, 210 tes web, 88 tes Android, build Next.js, dan ekspor Expo Android lulus. Splash Android belum diuji di perangkat.
- **Status:** perubahan masih lokal. Logo dipilih, tetapi pengerjaan UI dan splash belum final. Tinjau keduanya, lalu lanjutkan penyesuaian Ringkasan ponsel sebelum migrasi halaman lain.
- **APK:** build Gradle dihentikan atas arahan pemilik. Tidak ada APK baru yang dipasang atau dirilis. Tunggu permintaan pemilik setelah desain beres sebelum membangun APK.

[Checkpoint Velodrome](docs/references/velodrome/README.md) menyimpan referensi gambar, susunan Ringkasan, dan file sumber. [DESIGN.md](DESIGN.md) dan [BRAND_GUIDELINES.md](BRAND_GUIDELINES.md) menjadi acuan aktif.

# Sesi tersimpan — 25 November 2026

[Checkpoint 25 November](docs/SESSION_CHECKPOINT_2026-11-25.md): polish UI per halaman (antislop + better-*), mulai dari Ringkasan, di atas `3641f05`. Lokal saja, belum commit/push/deploy. Patch: `output/checkpoints/2026-11-25-ui-polish.patch`. tsc/lint, 209 tes, build lulus.

# Pemeliharaan kredensial dan riwayat Git — 17 November 2026

Atas izin pemilik, password database live sudah dirotasi, environment privat diperbarui, serta API/web dimuat ulang pada build yang sama. Credential baru berhasil dan password lama ditolak. Data, struktur database dan aset tetap identik; layanan HTTPS/API siap dan 44 hash aset offline cocok. Riwayat GitHub disanitasi melalui salinan terpisah dan main lokal diselaraskan tanpa membuang perubahan lokal. Commit referensi aplikasi setelah sanitasi `077df3b`; nama direktori release tetap menggunakan label historis. [Catatan pemeliharaan dan panduan clone lain](docs/SECURITY_MAINTENANCE_2026-11-17.md). Cadangan/log/hasil pemeriksaan berada di output privat yang diabaikan Git; tidak mencantumkan secret. Catatan hash dan proses sebelum bagian ini adalah riwayat. APK tidak diperbarui.

# Rilis live — 17 November 2026

Perubahan UI pada checkpoint 17 November sudah di-commit dan di-push sebagai `d3bc08f`, lalu di-deploy sebagai web saja ke live. [Laporan rilis dan rollback](docs/RELEASE_UI_2026-11-17.md) adalah status terbaru; keterangan “belum di-commit/deploy” di bawah merupakan riwayat sebelum rilis. API tetap pada proses/build sebelumnya. Tidak ada perubahan database atau APK. Seluruh hash menu, bahan, resep, item resep, stok masuk, dan struktur database identik sebelum/sesudah; 171 aset publik dipertahankan. TypeScript/lint/build lokal dan build VPS lulus, 198 tes web lulus pada pengujian ulang dengan dua worker (run awal dua timeout). HTTPS halaman/API/manifest 200 dan 44 hash aset offline cocok. Pemeriksaan live Ringkasan dan kalender pada ponsel/tablet/desktop lulus smoke check; transaksi, printer, dan Android fisik tidak diuji. Generated next-env, screenshot operasional, dan output privat tetap lokal.

# Sesi tersimpan (17 November 2026)

[Checkpoint terbaru](docs/SESSION_CHECKPOINT_2026-11-17.md) merangkum seluruh perubahan lokal di atas commit `a5ec611` (belum di-commit, belum di-push, dan belum di-deploy; halaman **Kasir** dan **Pengaturan** serta API/database/auth/bridge/printer dipertahankan). Perubahan utama setelah penyelarasan toolbar sebelumnya:

1. **Hapus pencarian di kartu Menu terlaris (`Ringkasan`)**: input pencarian (`Filter menu terlaris`) dan state filternya dihapus dari `apps/web/app/dashboard-analytics.tsx` beserta gaya terkait di `apps/web/app/dashboard.module.css` dan pembaruan uji terkait di `apps/web/app/dashboard-analytics.test.tsx`.
2. **Hapus seluruh titik dekoratif di depan judul kartu dan seksi**: aturan `::before` bulat `8px` pada `.panelHeading h2`, `.operationHeading h2` (`dashboard.module.css`), `.sectionTitle h2`, `.shiftDetailSection h2`, `.reportSection > h2`, dan `.teamSectionHeading` (`styles.css`) dihapus; indikator status fungsional (`ShiftStatusPill`, status koneksi topbar, dan label `Perlu perhatian`) tetap dipertahankan. `docs/design-system.md` turut diperbarui agar konsisten.
3. **Seimbangkan kapsul pembanding `vs` di atas `Ringkasan`**: `.periodMeta` (`dashboard.module.css`) kini memakai tinggi `44px`, radius kapsul penuh, padding horizontal, latar `--color-background-well`, border `--color-border-strong`, dan `tabular-nums` sehingga sejajar dengan pemicu `DateRangePicker` (`44px`) di desktop, tablet, maupun ponsel.
4. **Motion terfokus pada kemunculan grafik saat klik menu dan kontrol interaksi (pembukaan halaman serta kartu/panel tanpa motion)**: `apps/web/app/motion-presets.ts` hanya menyimpan `MOTION_EASE` untuk animasi kanvas grafik. Halaman non-kasir di `apps/web/app/page.tsx`, kartu KPI dan panel di `dashboard-analytics.tsx`, kartu kondisi/riwayat di `inventory.tsx`, daftar pesanan/shift di `sales.tsx`, serta kartu KPI/tab di `settings.tsx` dan `.reportChartSection` di `report-trend-chart.tsx` tampil langsung tanpa efek fade/slide saat membuka halaman atau berpindah tab. Di `dashboard-analytics.tsx`, `<AnimatePresence>` tidak lagi memakai `initial={false}` (diganti kontrol `animateGraphPanel` pada `initial` kolom grafik saja) agar `DashboardChart` (`dashboard-chart.tsx`) tetap menjalankan sapuan klip kiri ke kanan (`520ms`, jeda `60ms` menunggu SVG siap) setiap kali membuka menu `Ringkasan` atau mengganti metrik/periode; pola sapuan klip yang sama juga diterapkan pada `.reportChartCanvas` (`report-trend-chart.tsx`) bersama kurva `ReportAreaChart` (`report-area-chart.tsx`). Toggle `Tampilkan grafik`, efek tekan `:active`, serta animasi item keranjang **Kasir** tetap aktif dan menghormati `MotionConfig reducedMotion="user"` serta `prefers-reduced-motion`. Berkas `apps/web/app/dashboard-area-chart.tsx` dan `apps/web/.next` (`root:staff`) tetap tidak disentuh.
5. **Pelindung test environment WAAPI**: `apps/web/vitest.setup.ts` (didaftarkan di `apps/web/vitest.config.mts`) menangani promise `Animation.finished` milik `happy-dom` saat `Motion` membatalkan animasi grafik ketika komponen di-unmount sinkron di pengujian.

Verifikasi sesudah edit kode akhir: `pnpm --filter @pos/web typecheck` dan `pnpm --filter @pos/web lint` (`tsc -p tsconfig.json --noEmit`) lulus; `pnpm --filter @pos/web test` lulus `37` berkas tes (`198` tes, `0` gagal, `0` dilewati); `NEXT_DIST_DIR=.next-audit-fix-build pnpm --filter @pos/web build` (`Compiled successfully in 4.6s`) lulus; pemeriksaan langsung di BrowserOS neo (`http://localhost:3001/`) memverifikasi sapuan `clipPath` grafik `Ringkasan` (`inset(0px 100% 0px 0px)` ke `8.34%` lalu `0%` saat membuka dari menu `Pesanan`) dan grafik `Laporan` (`inset(0px 100% 0px 0px)` ke `5.68%` lalu `0%`) berjalan mulus sementara halaman dan kartu tampil langsung tanpa perpindahan `.pageContent`. Batas yang belum diperiksa di sesi ini: toggle `prefers-reduced-motion: reduce` langsung di BrowserOS, verifikasi ulang screenshot tablet/ponsel khusus setelah pembaruan sapuan grafik terakhir, serta perangkat fisik Android/printer. Server dev lokal `http://localhost:3001/` (`task-403`) masih berjalan untuk pratinjau lokal.

# Sesi tersimpan — 15 November 2026

[Checkpoint terbaru](docs/SESSION_CHECKPOINT_2026-11-15.md) menjadi acuan melanjutkan pekerjaan. GitHub HEAD `5fe8b1e`; API/web live `835598c`, APK signed **0.3.6 / code 14** siap di Downloads. Sidebar/navigation, orientasi, alur offline dan pengelolaan perangkat Owner sudah live. Pengelolaan Owner terakhir cukup API/web, tanpa APK baru setelah 0.3.6. Tidak ada reset/migration/seed; 101 menu tetap aktif. Baca batas konfirmasi manual perangkat lain dan status UAT fisik pada checkpoint. Checkpoint ini disimpan lokal atas permintaan pengguna, tanpa commit/push/deploy baru.

Catatan di bawah adalah riwayat, tidak menggantikan checkpoint 15 November.

# Rilis UI Live — 14 November 2026

Rilis terbaru `0d7ba7f` memperbaiki pesan akses PIN gagal dimuat, tanpa perubahan auth/API/database.180 tes web, TypeScript/lint/build serta build VPS lulus;26 hash aset offline cocok,101 menu tetap aktif dan semua hash menu/schema/foto identik. Cache lama lokal sudah dibersihkan; build rollback VPS dipertahankan. [Rincian rilis PIN dan rollback](docs/RELEASE_PIN_COPY_2026-11-14.md). Catatan di bawah mencatat rilis UI sebelumnya.

Commit aplikasi `d5e1ece` sudah di-push dan live. Termasuk seluruh modernisasi UI yang disetujui, perbaikan audit, login/logo/copy dan kartu foto menu fade/blur CSS tanpa zoom.101 menu tetap aktif, seluruh hash data produk dan struktur database identik sebelum/sesudah;95 foto menu-book dan aset publik lama dipertahankan. API dan APK tidak diganti, tanpa migration/seed/sinkronisasi database. Preflight423 tes serta TypeScript/lint/build lulus; web/API/manifest offline HTTPS200 dan26 hash aset cocok. Perubahan API durasi sesi12→14 jam tetap lokal, bukan bagian rilis. [Rincian, insiden pengalihan PM2 yang sudah dipulihkan, dan rollback](docs/RELEASE_UI_2026-11-14.md). Bagian berikut adalah riwayat sebelum rilis.

# Checkpoint Sesi Lokal — 14 November 2026 (Riwayat Sebelum Rilis)

[Checkpoint lengkap terbaru](docs/SESSION_CHECKPOINT_2026-11-14.md) merangkum seluruh implementasi lokal di atas commit baseline `c1fc872` (working tree `main` saat ini — **belum di-commit, belum di-push, dan tidak dikirim ke VPS/live**). Ringkasan perubahan utama: penyempurnaan menyeluruh UI lintas seluruh halaman (Tahap 5 Persediaan/Menu & Resep, Tahap 6 Laporan/Shift & Kas/Tim/Pengaturan/Audit/Login PIN, penghapusan shadow, penipisan border, konsistensi pill/chip, penghapusan deskripsi/titik dekoratif berulang, komponen kalender `DateRangePicker`, `SelectControl` responsif, `ShiftStatusPill`, perapian Pengaturan profil/struk, tata letak Laporan & Menu), seluruh kolom search langsung terbuka dengan lebar ringkas (`ExpandableSearch` & filter `Menu terlaris`), login full-bleed kiri tanpa background warna dengan logo diperbesar (`84px` / `60px`) tanpa teks nama kedai di bawahnya, nol _blue-to-green flash_ tema saat refresh halaman Login (`pos_brand_accent` cookie + SSR `<html>` style + pre-paint script), penghilangan kedipan menu **Kasir** via impor statis + warmup gambar + _keep-alive_ (`hidden` & `isActive` tanpa polling background), perpanjangan durasi sesi login `+2 jam` (`12 jam` → `14 jam` / `50400s` di API & proxy cookie), serta verifikasi lokasi `ConnectionStatus` di topbar. Verifikasi terakhir sesudah edit akhir: `tsc --noEmit` web & API lulus, `35/35` file tes web (`175/175`) lulus, `6` unit tes API (`53`) lulus (`4` integrasi/`57` _skipped_ tanpa DB uji), build produksi web (`NEXT_DIST_DIR=.next-verify`) lulus, dan pemeriksaan BrowserOS/Chrome desktop-tablet-mobile bersih. Jangan `commit`, `push`, atau deploy live sebelum mendapat persetujuan pengguna.

# Modernisasi UI Minimal-Premium POS (Sedang Berjalan) — 13 November 2026

Modernisasi lapisan presentasi `apps/web` berlangsung di lokal (`http://localhost:3001` dengan API `:4000`). **Tahap 0, 1, 2, 3, dan 4 selesai dan lulus Delivery Gate**; Tahap 5 (Persediaan, Menu & Resep) berikutnya. Fondasi token (`apps/web/app/design-tokens.css`), dokumentasi (`docs/design-system.md`, `docs/design-direction.md`), paket (`lucide-react`, `recharts`, `motion`), top bar baru (pill Tanggal, Jam, status koneksi, akun), drawer navigasi berikon Lucide, halaman **Kasir** yang sudah diselaraskan (pencarian pill berikon, chip kategori, kartu produk dengan well foto 4:3 dan tag kategori berwarna, panel keranjang radius 24px, item dalam well lembut, subtotal bergaris putus-putus, CTA bayar penuh menempel di bawah), serta halaman **Pesanan & Tagihan Terbuka** (filter status pill dalam well, kartu tagihan radius 16px tanpa bayangan, daftar item dalam well 12px, aksi pill 44px, grid tagihan cair `auto-fill` 240px, badge kosong dihapus, ikon Lucide `Clock3`/`Tag`/`Ellipsis`), serta halaman **Ringkasan** (grafik `AreaChart` Recharts dimuat `next/dynamic` dengan skeleton, kartu KPI radius 16px berikon well hijau dan angka `tabular-nums`, panel radius 24px berjudul bertitik hijau, segmen periode/metrik well-pil tanpa bayangan, satu aksen `#294B38` menggantikan empat warna metrik lama, ikon Lucide `Clock`/`Boxes`/`ClipboardList`/`UtensilsCrossed`/`ShoppingBag`, dan CSS grafik lama dihapus) diterapkan dan lulus `typecheck` + 33 file tes (163 tes). `MotionConfig reducedMotion="user"` aktif dengan item keranjang sebagai target animasi pertama. Rencana lengkap, keputusan desain, daftar batasan kontrak, dan checklist tahapan tersimpan di [Rencana & Progres Modernisasi UI](docs/UI_MODERNIZATION_PLAN_2026-11.md); bukti Tahap 2 di [Delivery Gate Kasir](docs/DELIVERY_GATE_KASIR_2026-11-13.md), Tahap 3 di [Delivery Gate Pesanan](docs/DELIVERY_GATE_PESANAN_2026-11-13.md), dan Tahap 4 di [Delivery Gate Ringkasan](docs/DELIVERY_GATE_RINGKASAN_2026-11-13.md). Belum di-commit atau dikirim ke VPS.

# Checkpoint sesi tersimpan — 2 November 2026

[Checkpoint lengkap terbaru](docs/SESSION_CHECKPOINT_2026-11-02.md) merangkum web/API live `24d6ef1`, GitHub main, APK 0.3.2/code 10, perbaikan cache UI, lima snack jadi stok 10 pcs, HPP sementara 0, empat resep yang masih kurang, hasil pengujian dan pekerjaan berikutnya. Pengguna sudah melihat notifikasi “Tampilan baru tersedia”; tampilan setelah Muat ulang dan printer fisik belum dikonfirmasi. Jangan reset/impor data lokal ke produksi. Bagian berikut adalah riwayat pengerjaan.

# Dubai Chewy Cookie juga siap sebagai barang jadi — 2 November 2026

Permintaan lanjutan selesai di live: persediaan Dapur/pcs baru, stok 10, harga beli sementara 0, resep versi 1 memakai 1 pcs/yield 1. Menu existing SNACK tetap Rp32.000. Backup, guard, audit tiga entri dan hash data lain lulus; baca ulang setelah COMMIT cocok. Sisa tanpa resep empat menu: Capcay Seafood, Garlic Pakcoy, Nasi Putih, Telur Ceplok. [Rincian](docs/FINISHED_SNACK_STOCK_2026-11-02.md#tambahan-dubai-chewy-cookie).

# Empat snack jadi sudah memiliki stok 10 pcs dan resep pemakaian — 2 November 2026

Croissant Dubai Kunafa, Croissant Triple Choco, Cromboloni Chocolate dan Cromboloni Tiramisu memakai menu SNACK existing. Masing-masing ditambahkan persediaan Dapur/pcs, stok masuk 10, resep versi 1 yield 1/pemakaian 1 pcs per menu. Harga jual Rp30.000/foto/kategori/menu lainnya tetap. Unit cost sementara 0 karena harga beli belum diberikan; jangan dianggap HPP final. Backup, guard anti-duplikasi, audit 12 entri dan hash data di luar scope lulus; COMMIT serta saldo 10/10/10/10 diverifikasi. Tersisa lima menu aktif tanpa resep. Tidak perlu APK/deploy baru. [Rincian](docs/FINISHED_SNACK_STOCK_2026-11-02.md).

# APK 0.3.2 memperbaiki UI offline yang tertinggal — 2 November 2026

Laporan screenshot pengguna membuktikan APK 0.3.1 masih memakai cache UI lama. Penyebab: refresh shell hanya mengikuti revisi data, bukan rilis UI. APK 0.3.2/code 10 kini memeriksa UI saat startup (batas tunggu dua detik, fallback offline), setiap lima menit, serta menawarkan Muat ulang bila unduhan generasi baru selesai ketika aplikasi sedang dipakai. Tidak ada penghapusan data/draft/printer atau reload paksa. Build signed/68 tes/typecheck lulus; sertifikat cocok versi lama; `adb install -r` emulator sukses dan firstInstallTime tetap. File Downloads/Desktop `Posmivo-POS-0.3.2.apk`. Verifikasi visual pengguna diminta, printer fisik belum diuji. [Rincian](docs/APK_0_3_2_SHELL_REFRESH_2026-11-02.md).

# APK 0.3.1 signed siap — 2 November 2026

APK pembaruan GoFood/GrabFood native berhasil dibangun: package tetap `com.coffeeshop.pos`, code 9, empat ABI, server VPS produksi. Tanda tangan diverifikasi sama dengan 0.3.0; 65 tes native/typecheck lulus. File tersedia di Downloads dan Desktop sebagai `Posmivo-POS-0.3.1.apk` (98.981.600 byte). Instal menimpa aplikasi lama tanpa uninstall. Tidak ada perangkat Android tersambung, jadi instalasi tablet dan printer fisik belum diuji. QRIS statis offline belum termasuk. [Artefak, hash, dan verifikasi](docs/APK_0_3_1_RELEASE_2026-11-02.md).

# Penanda GrabFood/GoFood sudah live — 2 November 2026

Kode `24d6ef1` di GitHub main dan web/API produksi. Pemilih satu baris telah disetujui, empat ikon berbeda, harga menu biasa. Build server lulus; baseline/hash source 24/24 cocok, HTTPS utama/health 200, 28 aset offline lulus hash. Data sebelum/sesudah sama: 126 produk, 158 bahan, 0 pesanan, 0 pembayaran, 138 mutasi. Backup privat tersedia; tanpa migrasi/reset/impor. Browser Owner live memverifikasi quote GoFood/GrabFood Rp7.000 tanpa mencatat transaksi; keranjang uji dikosongkan. APK lama perlu pembaruan quote native dan label ESC/POS; belum build APK. [Rincian rilis](docs/ONLINE_ORDER_MARKERS_LOCAL_2026-11-02.md#verifikasi-rilis-live).

# Penanda GrabFood/GoFood tersedia di lokal — 2 November 2026

Implementasi lokal sesuai kebutuhan terbaru client: harga biasa, penanda GoFood/GrabFood, konfirmasi pesanan merchant, pembayaran mitra terpisah dari tunai, label Pesanan/struk/laporan serta sumber cetak Android. 106 API / 154 web / 65 native / 53 contracts tes lulus, build API/web dan TypeScript lulus. Browser tablet lokal diperiksa; tidak membuat transaksi uji pada data operasional. Belum commit/push/live atau APK baru; QRIS statis offline masih rencana. [Rincian](docs/ONLINE_ORDER_MARKERS_LOCAL_2026-11-02.md).

# Roadmap tersimpan: QRIS statis offline & saluran online delivery — 2 November 2026

Penyederhanaan terbaru dari Pemilik: harga GrabFood/GoFood sama dengan harga menu biasa; client hanya membutuhkan penanda pesanan online. Tidak membuat harga khusus, markup, integrasi platform, atau rekonsiliasi komisi/pencairan. Pembayaran mitra tetap dibedakan dari uang tunai laci. Ini pembaruan rencana saja, belum implementasi/live.

Rencana pengembangan masa depan telah didokumentasikan dan disimpan tanpa membuat perubahan kode aplikasi:

1. Izin pembayaran QRIS Statis manual pada mode offline tablet Android.
2. Penambahan saluran pesanan online hanya GoFood (Gojek) dan GrabFood, sesuai konfirmasi Pemilik 2 November 2026. ShopeeFood tidak termasuk. Tahap awal pencatatan manual dari aplikasi merchant (input nomor order/nama driver, metode bayar piutang non-laci, tiket dapur/bar berformat delivery, dan pemotongan stok otomatis), belum penerimaan pesanan otomatis melalui integrasi API.
3. Kedua fitur direncanakan dirilis bersamaan dalam satu siklus pembaruan (APK v0.3.1). [Rincian rencana](docs/RENCANA_PENGEMBANGAN_QRIS_DAN_ONLINE_DELIVERY.md).

# Mode operasional offline — checkpoint 2 November 2026

Implementasi lokal, UAT emulator terisolasi, deployment server live, dan build signed APK produksi selesai: cold start tanpa server, tunai, dine-in/bawa pulang, split per pembayaran, tiga tujuan cetak, reprint, shift/kas dan replay tanpa duplikasi. Hasil dua pesanan Rp70.000, tiga pembayaran, kas akhir Rp180.000 cocok di database uji. 50 contracts/63 native/152 web/100 API sumber, TypeScript dan build lulus. Server produksi VPS (`posmivo.style.dev`) aktif dengan `POSMIVO_OFFLINE_OPERATIONS=1`, migrasi DB `0023_offline_workspaces`, dan feature flag `offline_sales=true`. APK produksi bertanda tangan resmi v0.3.0 (code 8) tersedia di Desktop dan direktori build. Data operasional live aman tanpa reset/impor. [Rincian dan langkah operasional](docs/OFFLINE_OPERASIONAL_2026-11-01.md). Bagian berikut merupakan riwayat.

# Foto default sudah live, tanpa perubahan API atau data — 1 November 2026

Rilis `a496c6c` hanya mengirim enam file frontend untuk foto pengganti Posmivo. Build VPS lulus dan hanya web dimuat ulang pada `.next-release-a496c6c`; API tidak direstart, PID serta seluruh hash build API tetap. Tidak ada migrasi/seed/impor/penulisan data; fingerprint 31 tabel identik sebelum/sesudah aktivasi. Preflight sumber serta paritas akhir 6/6 lulus. Izin aset publik yang sempat menyebabkan 403 sudah diperbaiki; 28 aset termasuk logo lulus HTTP/hash, halaman/health/readiness 200, PIN live terlihat normal. Data/foto/menu/HPIce tidak diatur ulang; skrip/data dari sesi lain tidak dikirim. Tidak perlu APK baru. [Laporan](docs/MENU_IMAGE_FALLBACK_2026-11-01.md#hasil-rilis-live). Bagian di bawah adalah riwayat sebelum rilis.

# Gambar pengganti menu tersedia di lokal — 1 November 2026

Foto kosong/rusak memakai logo Posmivo melalui komponen ProductImage yang sama pada kasir, keranjang, daftar menu dan Menu terlaris. Resolusi alamat foto yang sudah ada dipertahankan; logo pengganti ditampilkan utuh. Tidak ada perubahan database atau data live. 152 tes web, TypeScript dan build web lulus; kartu kasir serta thumbnail katalog diperiksa di tablet 1063 × 724 tanpa overflow. Keranjang pengguna tidak diubah. Pengguna kemudian mengizinkan hanya fitur foto default untuk dirilis; paket dibatasi frontend tanpa API/database. [Rincian](docs/MENU_IMAGE_FALLBACK_2026-11-01.md).

# Rilis Hot / Ice selesai, data baru live dipertahankan — 1 November 2026

Kode `7e8fc96` sudah di GitHub main dan live. Hanya 18 file kode/tes/dokumentasi dan migrasi tambahan kolom dikirim, tanpa database, seed, impor atau foto menu lokal. Build VPS/API/web lulus, migrasi menjadi 23, PM2 online dengan web `.next-release-7e8fc96`, aset Nginx lama dipertahankan. Backup/restore verifikasi di database terpisah membuktikan seluruh baris awal tetap identik; 3 bahan, 7 resep dan 44 rincian resep yang masuk dari sesi lain selama preflight ikut dipertahankan. Snapshot 31 tabel sebelum/sesudah aktivasi identik: 100 menu, 142 bahan, 38 resep, 157 rincian, 3 akun, belum ada pesanan/pembayaran. Tidak ada menu otomatis aktif Hot/Ice. Halaman, health/readiness HTTPS dan 26 hash aset lulus. Layar PIN live normal; tidak membuat transaksi atau menyimpan konfigurasi uji di produksi. Tidak perlu instal APK ulang untuk perubahan web ini. [Rincian dan cara mengatur](docs/HOT_ICE_2026-11-01.md). Catatan di bawah adalah riwayat sebelum rilis.

# Rilis Hot / Ice disetujui tanpa membawa data lokal — 1 November 2026

Pengguna menegaskan produksi sudah direset dan data operasional baru sudah dimulai. Otorisasi rilis hanya kode Hot/Ice dan migrasi tambahan kolom; jangan salin database lokal, seed, impor data/menu/bahan/foto, atau aktifkan resep suhu otomatis. Seluruh sumber runtime yang akan diganti cocok dengan baseline Git main; satu file tes server tertinggal tes SKU yang sudah ada di main, tanpa perubahan unik server. Backup privat dan fingerprint seluruh tabel disiapkan sebelum rilis. Hasil rilis dicatat setelah verifikasi produksi.

# Pilihan Hot / Ice tersedia di lokal — 1 November 2026

Permintaan terbaru: mengatur menu yang dapat dipesan Hot/Ice. Ditambahkan konfigurasi per menu dengan dua harga dan dua resep lengkap, pemilih radio wajib di kasir, pemisahan baris keranjang, snapshot nama suhu/resep untuk transaksi dan struk, serta pengenalan menu siap dijual di Ringkasan. Migrasi 0022 hanya diterapkan ke database loopback lokal; tidak mengaktifkan fitur pada menu lama secara otomatis, tidak mengubah data produksi atau APK, belum commit/push/deploy. Tipe, 152 tes web, 90 tes API dengan PostgreSQL terisolasi, serta build web/API lulus. Editor diperiksa pada ukuran tablet; formulir uji tidak disimpan. Cache development diperbaiki agar antarmuka terbaru terbaca. Aturan cup khusus takeaway belum dikerjakan. [Panduan, implementasi dan verifikasi](docs/HOT_ICE_2026-11-01.md).

# Identitas tiga akun live diperbarui — 31 Oktober 2026 pukul 01.53 WIB

Nama/email sekarang Kasir — kasir@posmivo.com, Manager — manager@posmivo.com, Owner — owner@posmivo.com. ID, kata sandi, PIN, status aktif dan hak akses tetap sama, diverifikasi dalam transaksi. Backup privat sebelum perubahan tersedia; tiga audit perubahan ditambahkan. Tidak melakukan reset kedua, restart layanan atau perubahan APK. Database lokal tidak diubah. [Rincian akun](docs/ACCOUNT_IDENTITIES_2026-10-31.md).

# Reset produksi selesai — 31 Oktober 2026 pukul 01.42 WIB

Reset dijalankan setelah instruksi eksplisit pengguna. Backup final database/aset/config privat tersimpan di server dan Mac, uji restore penuh dan rehearsal pembersihan lulus. Produksi sekarang menyisakan Aldi Owner, Aldi Manager dan Aldi Cashier; kredensial/PIN tidak berubah. Menu/kategori/resep/bahan/transaksi/shift/antrean kosong, pajak nol, diskon serta QRIS/EDC dibersihkan, satu audit reset baru disimpan. Identitas, 50 meja dan koneksi/perangkat printer dipertahankan; Bar/Dapur auto-print sementara nonaktif sampai kategori baru dipetakan, auto-print pelanggan tetap aktif. Semua sesi lama diakhiri. Kode `9153ebc` main/live menambahkan pembersihan draft/offline/cache sekali pada login sesudah reset, sambil menjaga profil printer. 150 tes web, 88 tes API dengan PostgreSQL terisolasi, build lokal/VPS dan paritas 130 sumber runtime lulus. Health/readiness/halaman HTTPS 200; halaman PIN live tampil. Database lokal tidak direset; APK tidak perlu instal ulang, cukup tutup/buka dan login ulang. Rincian backup dan hitungan di [laporan reset](docs/RESET_OPERASIONAL_2026-10-31.md#hasil-pelaksanaan). Berikutnya pengguna mengisi data operasional manual.

## Riwayat penetapan cakupan reset — 31 Oktober 2026

Pengguna memperluas reset ke katalog/foto/harga/kategori, resep, bahan dan seluruh atribut, pajak, diskon serta QRIS/EDC. Akun yang dipertahankan hanya Aldi Owner, Aldi Manager dan Aldi Cashier; pilihan Kasir dikonfirmasi setelah pemeriksaan baca saja database live menemukan Aldi Cashier dan Aldi 2. Rencana terperinci ada di [RESET_OPERASIONAL_2026-10-31.md](docs/RESET_OPERASIONAL_2026-10-31.md); NEXT_PLAN diberi penanda yang menggantikan cakupan lama. Pada tahap perencanaan tersebut belum mengubah data produksi; pelaksanaannya telah selesai seperti dicatat di atas. Setelah reset, perlu input ulang data operasional; waktu pengisian master data tidak termasuk estimasi reset.

# Catatan sesi POS

## Penyempurnaan UI, pembatalan pesanan kasir, chip kategori, dan rekap shift inline — 30 Oktober 2026 malam

Menindaklanjuti masukan pengguna:

1. Label tombol aksi di kartu dan popup tagihan aktif diseragamkan menjadi ringkas: `Bayar` (tidak lagi memakai "Lanjutkan bayar").
2. Gaya scroll tabel seluruh halaman (Menu & resep, Pesanan, Riwayat shift, Laporan) diselaraskan dengan halaman Persediaan: area atas (heading, filter, pencarian) tetap rapi dan diam di atas, scroll hanya berjalan di dalam tabel dengan header kolom (`th`) yang sticky di atas.
3. Filter kategori di halaman Menu & resep diubah dari dropdown `<select>` menjadi pemilih chip/kapsul horizontal (`.categoryChips`) yang mudah disentuh dengan satu ketukan.
4. Rekap Shift & kas aktif kini ditampilkan langsung (_inline_) di halaman tanpa popup modal, memanfaatkan ruang bawah halaman yang sebelumnya kosong secara informatif.
5. Bentuk input pencarian (`.toolbar input`), chip filter, dan tab diseragamkan menjadi kapsul/pill yang konsisten di seluruh aplikasi.
6. Akses pembatalan kasir: role `cashier` kini diberikan izin `sales.void` dan tombol pembatalan pesanan belum dibayar ditambahkan di menu Pesanan (`Orders`).
7. Logo dan QRIS diverifikasi sudah berada di Pengaturan (Informasi kedai & Akun pembayaran), sedangkan foto menu diunggah melalui Menu & resep.

## Self-hosted gambar menu, kesiapan offline, dan rilis live — 30 Oktober 2026 malam

Menindaklanjuti masukan pengguna terkait gambar produk yang rusak karena ketergantungan CDN eksternal Gojek:

1. Seluruh 49 gambar menu telah diunduh, dikonversi ke WebP ringan (~2 MB total), dan di-host lokal di bawah `apps/web/public/images/products/*.webp`.
2. Database lokal dan produksi telah di-update (`UPDATE products SET image_url = '/images/products/...'`).
3. Ditambahkan perlindungan `referrerPolicy="no-referrer"` dan graceful fallback `onError` pada `sales.tsx` dan `stock.tsx`.
4. Service Worker (`sw.js`) diperluas batas cache-nya untuk menampung seluruh gambar lokal secara persisten (`IMAGE_CACHE` maxEntries 120) menggunakan strategi `staleWhileRevalidate`.
5. Kode di-commit (`b12a90d`), di-push ke GitHub `main`, dan dirilis ke live VPS. Seluruh endpoint `/images/products/*.webp` diverifikasi mengembalikan HTTP 200 OK.
6. Auto-kompresi gambar upload: diverifikasi modul `compressImageFile` (`apps/web/app/image-upload.ts`) telah aktif otomatis pada modal upload produk (`stock.tsx`), logo, dan QRIS (maks 960px, target 150KB WebP).
7. Operasional offline/gangguan server: arsitektur antrean pesanan offline (`offline-queue.ts`) telah siap di kasir untuk menampung pesanan lokal (`localStorage`) dan sinkronisasi otomatis dengan _idempotency key_ saat server kembali online. Transaksi pembayaran/uang/stok ditahan demi integritas finansial.

## Tagihan aktif: grid 3 kolom, preview menu dan popup detail — 30 Oktober 2026 malam

Menindaklanjuti masukan pengguna pada kasir:

1. Grid kartu tagihan aktif diubah menjadi 3 kolom (`repeat(3, minmax(0, 1fr))`) sehingga ukuran kartu lebih proporsional pada tablet kasir dan tidak terlalu besar.
2. Preview menu yang dipesan (nama menu dan kuantitas, format `1× Kopi Susu`) ditampilkan langsung di dalam kartu sehingga kasir dapat langsung melihat pesanan meja.
3. Tombol berdesakan di depan kartu (sebelumnya 5 tombol) disederhanakan menjadi 2 tombol bersih: `[Detail]` dan `[Bayar]`. Tombol `[Detail]` atau mengetuk preview menu membuka Popup Modal Detail Tagihan yang memuat rincian lengkap seluruh item pesanan, rincian biaya (subtotal, diskon, pajak, layanan, total, sisa), serta menampung seluruh tombol aksi operasional: `[Batalkan tagihan]`, `[Ubah diskon]`, `[Cetak ▾]`, `[Tambah menu]`, dan `[Bayar]`.
4. Kategori menu kasir diubah menjadi filter pill murni tanpa icon. Tampilan lebih rapi, modern, hemat ruang horizontal, dan konsisten untuk semua kategori bawaan maupun kategori baru yang dibuat pengguna.

147 tes web (termasuk 12 tes `open-bills.test.tsx`), typecheck monorepo, dan build produksi Next.js lulus.
Kode telah di-commit ke Git (`bf6b66c`), di-push ke GitHub `origin/main`, dan dirilis ke live VPS production (`https://posmivo.style.dev`).
Backup database dan metadata tersimpan di `/home/ubuntu/backups/bills-bf6b66c/`. Build Turbopack VPS sukses, static chunks disinkronkan ke `/var/www/posmivo-next-static/`, PM2 `posmivo-web` restart online. Health check 200 OK dan verifikasi data sebelum/sesudah identik (32 pesanan, 35 pembayaran, 67 order_items, 62 bahan, 271 pergerakan stok).

## Tagihan aktif dan durasi — 30 Oktober 2026

Selesai di lokal, belum commit/push/deploy. Pemilih Daftar menu / Tagihan aktif (jumlah) berada di atas katalog; panel tagihan terpisah menggantikan katalog tanpa menghilangkan keranjang. Durasi berasal dari created_at pertama, diperbarui per menit dan saat kembali foreground, tanpa request tambahan. Kartu menunjukkan total/sisa pembayaran dan seluruh akses tindakan lama. 140 tes web, TypeScript dan build produksi lulus. Browser 1024×768, 960×600, 768×1024 tanpa overflow; keranjang dan tombol Bayar tetap dalam viewport, daftar bergulir mandiri. Bayar/Diskon menuju meja yang benar dibuka lalu ditutup tanpa menyimpan; keranjang uji ditambah/dihapus untuk memeriksa perpindahan tampilan. Tidak membuat transaksi atau mencetak. [Rincian](docs/OPEN_BILLS_2026-10-30.md). Ringkasan live sesudah pengguna login sudah terlihat sebagai Pemilik pada 20.29: lima aktivitas, tiga menu, kontrol segmented dan tanpa keterangan Hari ini belum lengkap. Popup detail live belum diuji karena pengguna kemudian berpindah ke kasir; pengujiannya tersedia di lokal.

## Rilis main dan live — 30 Oktober 2026

Perubahan Ringkasan terbaru sudah di-commit/push pada `9c05d14f` dan dirilis ke VPS. Termasuk perubahan nama/peran header yang sebelumnya tertinggal dari main. Build produksi VPS, health/readiness, 11 aset dan paritas source SHA-256 lulus; environment dan hash build API tidak berubah. Backup privat `/home/ubuntu/backups/summary-9c05d14f` tersedia. Sebelum/sesudah tetap 31 pesanan/35 pembayaran/65 item/62 bahan/271 pergerakan stok. Tidak migrasi/reset atau mengubah printer/APK. Tab live dimuat ulang tetapi kembali ke PIN; pengguna diminta login ulang, sehingga pemeriksaan visual terautentikasi live masih pending. APK 0.2.5 cukup refresh. Commit dokumentasi berikutnya hanya mencatat hasil rilis. Direktori penjualan dan flow-screenshots tidak dimasukkan karena di luar perubahan ini. [Rincian](docs/SUMMARY_REFERENCE_2026-10-30.md). Bagian lokal/belum dirilis di bawah merupakan riwayat sebelum rilis ini.

## Jarak panel Ringkasan — 30 Oktober 2026 pukul 18.05

Judul–deskripsi Tren, Kondisi kedai, Aktivitas dan Menu terlaris kini satu kelompok dengan jarak 4px yang diverifikasi di browser; keterangan Hari ini belum lengkap dihapus. 129 tes dan build produksi web lulus. Lokal saja, belum push/deploy.

## Ringkasan mengikuti referensi terbaru — 30 Oktober 2026

Redesign selesai di lokal dari baseline main `bb4a7ea`. Periode dan metrik memakai segmented control, empat KPI memiliki ikon lembut, grafik biru mendukung ketuk/keyboard dan tooltip, kondisi kedai mengikuti peringatan nyata, aktivitas maksimal lima baris yang membuka popup detail, dan tiga menu terlaris memakai foto/peringkat/jumlah porsi tanpa progress bar. Pemeriksaan browser menggunakan akun Pemilik lokal: preset, tanggal khusus, kondisi kosong, nilai harian, serta tablet 1024×768, 960×600 dan 768×1024; tidak ada overflow horizontal. Seluruh 129 tes web dan build produksi web lulus. Koreksi lanjutan pemilik sudah diterapkan: pill aktif seragam, popup detail dengan error/retry dan pemulihan fokus, tiga menu tanpa progress, serta Kondisi kedai seragam dengan satu indikator pulse yang menghormati reduced motion. Panduan desain diperbarui. [Rincian implementasi dan bukti](docs/SUMMARY_REFERENCE_2026-10-30.md). Belum commit/push/deploy; live tetap versi sebelumnya. Tidak mengubah API/database/printer/APK. APK 0.2.5 tidak perlu dibangun ulang untuk perubahan web ini setelah dirilis. Direktori dokumen penjualan dan flow-screenshots yang sudah ada tidak disentuh.

## Save session lengkap — 30 Oktober 2026

Checkpoint utama: [progres lengkap, rilis, bukti dan pekerjaan tersisa](docs/SESSION_CHECKPOINT_2026-10-30.md). [Urutan prioritas](docs/NEXT_PLAN.md) dan [status terkini](docs/STATUS.md) telah diperbarui. GitHub main sebelum commit dokumentasi adalah `13bb214`; live terverifikasi `e11f76b2`, jadi penyesuaian nama/peran header terakhir masih perlu dirilis. Optimasi daftar Pesanan sudah live: log Nginx terakhir yang terlihat mencatat body 2.559 byte dibanding sekitar 19,9 MB sebelumnya. Waktu buka tablet end-to-end terbaru belum diukur. APK tetap 0.2.5/code 7; web/API tidak membutuhkan instal ulang. Uji printer fisik, multi-tablet dan restore backup tetap tersisa. Pelayan live dilewati, notifikasi disembunyikan, QRIS dinamis ditunda, tidak ada shift di top bar atau area bahan Bersama. Sesi ini hanya memperbarui dokumentasi GitHub dan memeriksa server secara read-only; tidak deploy/reset/perubahan konfigurasi.

## Top bar ringkas dan payload Pesanan — 29 Oktober 2026 malam

Keluhan loading ditelusuri ke respons /api/sales sekitar 19,9 MB setiap 10 detik: snapshot pengaturan/aset struk ikut seluruh daftar. Proyeksi SQL daftar Pesanan/tagihan meja diringkas tanpa mengubah snapshot cetak. Akun top bar menampilkan avatar, nama depan dan level peran (misal Aldi Owner) satu baris; detail lengkap tetap pada dialog. 87 API + 121 web, typecheck dan build lulus. [Diagnosis, validasi dan status rilis](docs/RELEASE_COMPACT_HEADER_PERFORMANCE_2026-10-29.md). Tidak perlu update APK.

## Perbaikan Ringkasan dan top bar — 29 Oktober 2026

Enam rekomendasi selesai di lokal, dimulai identitas akun/outlet serta koneksi server. Ringkasan portrait memprioritaskan kondisi kedai, nama metrik diperjelas tanpa mengubah basis akuntansi, periode tersimpan per akun/outlet selama sesi, tanggal kontekstual dan aktivitas maksimal enam dengan konteks meja/pelanggan. Stok siap pakai konsisten dengan Persediaan. 121 tes web/86 tes API, lima typecheck, build API/web lulus; ukuran 768×1024, 960×600 dan 1024×768 tidak overflow. Gangguan/pemulihan API diuji hanya di lokal. APK tetap 0.2.5; web/API saja, driver printer dan data bisnis tidak diubah. [Rincian dan status rilis](docs/RELEASE_SUMMARY_TOPBAR_2026-10-29.md). Sudah push main dan live dari kode feece7c2. Health/readiness, 11 aset, environment dan paritas source lulus. Data sebelum/sesudah tetap 30 pesanan/34 pembayaran/63 item/62 bahan/261 ledger/50 resep/314 item resep. Pemilik live memverifikasi portrait, landscape, periode dan Persediaan. Pelayan live tetap dilewati dan Staf produksi tidak diaktifkan.

## Audit Ringkasan dan top bar per role — 29 Oktober 2026

Audit selesai sebagai laporan, tanpa mengubah aplikasi atau data bisnis. Pemilik, Manager dan dua akun Kasir diperiksa di live; Staf dan Pelayan diperiksa di lokal dengan kode yang sama. Akun Staf tidak memiliki membership produksi. Pengguna meminta melewati Pelayan live karena role belum dipakai. Total 32 pemeriksaan top bar/menu, Ringkasan live diuji 1024×768, 768×1024 dan 1280×800. Prioritas: hierarki kondisi outlet pada portrait, definisi metrik Penerimaan, konteks akun/outlet top bar, status koneksi server, persistensi periode dan copy tanggal, label pesanan manusiawi, serta konsistensi stok siap pakai. Tidak mengubah font, notifikasi atau menambahkan shift ke top bar. [Audit lengkap dan bukti](docs/AUDIT_RINGKASAN_TOPBAR_2026-10-29.md). Rekomendasi utama sudah ditindaklanjuti pada rilis Ringkasan/top bar di bagian atas.

## Persediaan tablet dan area bahan — 29 Oktober 2026

Perbaikan sembilan temuan audit dan penataan bahan telah dirilis. Hanya Bar/Dapur, tanpa Bersama. Pemeriksaan resep aktif menghasilkan 25 bahan Bar dan 37 Dapur; lokal sudah diatur tanpa mengubah saldo/resep. Stok masuk terpisah, rincian ringkas, filter kondisi dan riwayat berpaginasi/tanggal telah selesai. 85 tes API dan 108 web lulus; lima typecheck serta build API/web lulus. Rincian dan daftar 62 bahan: [catatan implementasi](docs/INVENTORY_REDESIGN_2026-10-29.md). Live sudah dirilis dari kode f3ab51d2; seluruh 62 bahan produksi dikelompokkan lewat UI Pemilik (25 Bar/37 Dapur, 0 belum diatur). Hash ledger, rincian bahan selain area, dan seluruh resep tetap sama. 29 pesanan/33 pembayaran/59 item/62 bahan tidak berubah. Health, 11 aset, Excel, environment dan paritas source server lulus; PM2 online. Riwayat live 261 catatan/14 halaman diuji, tidak ada overflow horizontal pada tablet. APK tetap 0.2.5 karena tidak ada perubahan native.

## Rilis operasional 11 poin — 29 Oktober 2026

Implementasi dan batas perilaku ada di [catatan rilis](docs/RELEASE_11_POINTS_2026-10-29.md). Mencakup struk per pembayaran split bill, area Bar/Dapur dan tanggal penerimaan bahan, template Excel 10 kolom, diskon tagihan meja sebelum pembayaran pertama, jenis pesanan awal kosong, laporan menu/bahan yang dipisahkan, penghapusan Salin ID, penjelasan riwayat, preload/cache navigasi dan penonaktifan sementara notifikasi. Data lama area bahan tetap Belum diatur agar tidak salah diklasifikasi.

277 tes lulus (83 API, 104 web, 52 mobile, 38 contracts), lima typecheck dan build produksi API/web serta APK signed 0.2.5/code 7 selesai. Migrasi 0021 sudah diuji pada database lokal dan database pengujian terpisah. Backup lokal disimpan privat. Live SumoPod telah diperbarui, migrasi 0021 aktif dan 29 pesanan/33 pembayaran/59 item/62 bahan tetap sama; backup server privat tersedia. Health, 11 aset, template dan environment lulus pemeriksaan. Browser Pemilik memverifikasi formulir diskon dine-in, stok/riwayat serta laporan bahan tanpa mengubah transaksi. APK 0.2.5/code 7 terpasang di emulator dengan sertifikat release lama dan tanpa menghapus data. Ponsel/tablet pengguna tetap perlu memasang pembaruan APK. Jangan menganggap kertas printer fisik sudah teruji.

## Popup printer, default 58 mm, dan riwayat ringkas — 29 Oktober 2026

Lihat [laporan UI printer](docs/PRINTER_UI_2026-10-29.md). Native popup diringkas menjadi tab pendek, dua panel koneksi/kertas pada tablet, footer Tes/Simpan yang menetap, dan pengaturan lanjutan untuk label/kalibrasi. Semua profil lama dimigrasikan sekali ke 58 mm tanpa kehilangan alamat printer; pilihan 80 mm berikutnya tetap dapat disimpan. Label printer hanya nama di Posmivo, bukan parameter pencarian. Pengaturan parsial diperbolehkan; profil kosong tidak dianggap siap. Penyimpanan menggunakan outlet yang diverifikasi ketika popup dibuka.

Web/API kini memisahkan catatan aktif dan riwayat lama, dengan ringkasan depan dan dialog rincian 8 per halaman. Catatan dapat ditandai diperiksa tanpa mencetak atau mengubah pembayaran. Riwayat tidak menjadi notifikasi gangguan baru. Pengujian terbaru: 79 API (33 integrasi PostgreSQL), 101 web, 51 mobile dan 38 contracts = 269 lulus, typecheck lima paket serta build API/web/APK lulus. Popup APK 0.2.4/code 6 sudah dibuka dan diverifikasi pada emulator oleh pemilik, bukti gambar tersimpan. API/web sudah dirilis ke SumoPod dari main; migrasi data 0020 menandai 16 antrean lama secara terkontrol. Live menampilkan 0 perlu ditangani dan 23 catatan riwayat melalui dialog 8 per halaman, tanpa menghapus atau mengulang job. Jumlah pesanan, pembayaran dan item tetap sama serta environment tidak berubah. Health dan 11 aset frontend lulus. APK final 0.2.4 terpasang di emulator tanpa menghapus data. Kertas fisik belum diuji. Tidak memuat kredensial dan tidak mengubah rekap shift.

## Printer: format, antrean aman, dan pencarian LAN — 29 Oktober 2026

Implementasi terbaru dijelaskan lengkap pada [laporan printer](docs/PRINTER_RELIABILITY_2026-10-29.md). Tiga tujuan, filter kategori, otomatis semua tipe pesanan dan manual langsung disatukan. Ditambah pembungkusan nama/nominal tanpa pemangkasan, parameter kertas 58/80 mm, pengiriman Bluetooth bertahap, pencarian LAN Android NSD + probe jaringan lokal terbatas, delivery_state, penyimpanan konfirmasi tablet, serta pemeriksaan kertas sebelum mengulang hasil yang belum pasti. Rekap shift dan alur uang tetap as-is.

Verifikasi: 78 API (32 integrasi PostgreSQL), 95 web, 48 mobile, 38 contracts; 259 tes lulus. Lima typecheck dan build produksi web/API/APK lulus. APK 0.2.3/code 5 memakai sertifikat release lama; dapat diperbarui tanpa uninstall. Uji startup emulator dilakukan; uji kertas pada perangkat asli belum dilakukan. Jangan menyatakan masalah dua kertas selesai sebelum uji RPP02N 58 mm oleh pemilik. Migrasi 0018/0019 lokal dan VPS sudah diterapkan. Rilis API/web di SumoPod sehat; seluruh aset publik halaman awal ikut diuji melalui HTTPS setelah penyesuaian lokasi static Nginx. Pemetaan live disimpan lewat akun Pemilik: empat kategori minuman ke Bar; Main Cours dan Snack ke Dapur, tiga auto-print true. Backup database/source/environment/proses tersedia di server dan Mac privat, tanpa secret di repository. Jumlah data bisnis sebelum/sesudah rilis sama. Enam belas antrean historis ditahan untuk tinjauan manual; tidak dihapus. Tiket staf gabungan lama tidak dapat diambil/retry setelah pemisahan; gunakan Bar/Dapur dari Pesanan. APK terbaru di Downloads/Posmivo-POS-0.2.3.apk, harus dipasang sebagai pembaruan untuk driver baru. Pemeriksaan fisik RPP02N dan TM-T82X masih memerlukan perangkat pemilik.

## Investigasi struk pelanggan terbelah dua kertas — 28 Oktober 2026

Pemilik melaporkan satu isi struk terbagi (bagian atas di kertas pertama, sisanya di kedua), dicetak langsung lewat APK Posmivo tanpa dialog; ukuran kertas 58 mm. Model printer dan foto titik pemisahan belum tersedia. Tidak ada perangkat ADB tersambung ke Mac. Database localhost tidak memiliki print agent; job lokal masih queued dengan attempts 0. Pemeriksaan VPS SumoPod dilakukan read-only: terdapat heartbeat historis APK 0.2.2 dengan profil pelanggan Bluetooth 58 mm, tetapi bukan bukti sumber kejadian atau konfigurasi perangkat saat cetak tersebut. Jangan menyimpulkan salah ukuran atau salah driver tanpa bukti perangkat.

Audit source: formatter 58 mm tidak mengirim perintah cut; 80 mm mengirim satu GS V di akhir. Teks disanitasi sehingga kontrol pemotong/form feed tidak dapat masuk dari nama menu/catatan. Native driver mengirim byte melalui satu output stream; source terbaru menserialisasi koneksi fisik. Ditambah dua regresi struk pelanggan 50 item pada 58/80 mm: seluruh item/footer ada, hanya satu init di awal, tidak ada form feed, cut hanya akhir untuk 80 mm. Mobile 38 tes dan typecheck lulus. Tidak ada perubahan formatter/driver/deployment/APK pada investigasi ini; penyebab fisik belum terkonfirmasi dan belum dinyatakan selesai.

Langkah berikut: minta foto kedua potongan (khusus akhir kertas pertama dan awal kedua) serta model printer/versi APK terpasang bila tersedia; cocokkan apakah perangkat memotong, memberi jeda/feed, atau menjalankan jalur legacy. Uji hasil kertas pada perangkat aktual sebelum menyatakan perbaikan berhasil. Tidak menjalankan job antrean production atau mengubah pengaturan server selama diagnosis.

## Verifikasi cetak otomatis semua tipe pesanan, 28 Oktober 2026

Dikonfirmasi dari kode dan integrasi nyata: dine-in serta takeaway memakai enqueue server yang sama pada simpan pesanan, pembayaran langsung dan pelunasan tagihan. Bar/Dapur otomatis sesuai kategori saat order tersimpan; pelanggan otomatis ketika lunas; pembayaran sebagian belum membuat struk lunas; pelunasan tidak membuat ulang tiket produksi. Tambahan dine-in hanya mencetak item putaran baru. Manual tetap tersedia pada kedua tipe melalui antrean yang sama dan hanya tujuan yang berisi item.

Ditambah satu skenario integrasi yang membuat 13 pesanan di database sementara: 12 kombinasi dua tipe × tiga isi (minuman/makanan/campuran) × dua alur (bayar langsung/simpan lalu bayar sebagian dan lunas), plus satu pesanan meja dengan putaran tambahan. Setiap permintaan simpan/bayar dicoba ulang dengan key yang sama; job tujuan dan payload item diperiksa. Cetak manual setelah otomatis mengantre memakai job yang sama tanpa menambah duplikat. Tidak ada printer fisik dipanggil. Hasil 78 tes API, termasuk 32 integrasi PostgreSQL, serta typecheck API lulus. Tidak diperlukan perubahan alur aplikasi karena enqueue sudah berlaku untuk kedua orderType; tambahan pada langkah ini berupa bukti regresi dan dokumentasi.

Database operasional lokal hanya dibaca untuk verifikasi: mode stations dan ketiga auto-print true. Tidak membuat transaksi GUI baru, mengubah setting live, commit/push/deploy atau build APK baru. Source/live/APK dan uji kertas tetap harus disamakan melalui rilis terkoordinasi sesi perangkat.

## Opsi cetak hanya untuk area yang memiliki item, 28 Oktober 2026

Permintaan terbaru: sembunyikan Tiket Dapur pada pesanan hanya minuman, dan sebaliknya; berlaku juga pada dine-in. Implementasi lokal selesai melalui satu fungsi kontrak `availablePrintTargets` berdasarkan ID kategori menu aktual dan pemetaan Bar/Dapur. API `/sales` serta `/table-orders` mengirim `printTargets` per pesanan tanpa query per baris dari frontend. Daftar Pesanan, Tagihan meja aktif dan halaman struk memakai tujuan yang benar-benar memiliki item. Struk pelanggan selalu tersedia; kategori tak dipetakan tidak membuat tiket produksi kosong. Pada pratinjau putaran tertentu, pilihan mengikuti item dalam putaran tersebut. Tautan lama ke area kosong beralih ke pratinjau yang berisi item dan tidak otomatis mencetak area lain.

Verifikasi: 77 API (31 integrasi PostgreSQL), 94 web, 38 contracts dan 36 mobile lulus; typecheck lima paket serta build production web lulus. Integrasi menguji opsi minuman saja, makanan saja dan campuran pada dine-in/bawa pulang, daftar Pesanan dan tagihan aktif, serta penolakan API untuk tujuan kosong. GUI browser sebagai Kasir membuktikan Meja 2 hanya menyediakan pelanggan + Bar; struk pesanan M-3CD83E795398 hanya memiliki pilihan Tiket Bar, tanpa Dapur. Bukti `docs/print-targets-dine-in-local-2026-10-28.png` dan `docs/print-targets-drinks-local-2026-10-28.png`. Tidak membuat transaksi baru melalui GUI atau mencetak kertas.

Perubahan masih working tree lokal; belum commit/push/deploy atau build APK baru oleh sesi ini. Konfigurasi pemisahan lokal dari langkah sebelumnya tetap aktif. API/web harus dirilis bersama agar opsi per pesanan tersedia di live; fallback frontend untuk API lama hanya struk pelanggan, bukan menampilkan semua area secara spekulatif.

Catatan verifikasi: satu pengulangan suite API dengan batas bawaan 5 detik mengalami timeout pada tes PIN paralel, lalu kasus berikutnya gagal karena server fixture sudah ditutup. Pengulangan seluruh 77 tes dengan `--maxWorkers=1 --testTimeout=15000` lulus. Tidak mengubah logika PIN atau mengendurkan autentikasi aplikasi. GUI daftar Pesanan juga sudah memverifikasi makanan saja (pelanggan + Dapur), minuman saja (pelanggan + Bar), dan campuran (ketiganya).

## Tiket masih tergabung: diagnosis dan perbaikan lokal, 28 Oktober 2026

Pemeriksaan PostgreSQL localhost membuktikan organisasi Posmivo Signature masih memakai mode `combined`, tanpa pemetaan kategori bar/dapur; ini penyebab tiket lama memuat Dimsum dan Blue Lemonade bersama. Setelah pengguna menyelesaikan konfirmasi kata sandi langsung pada dialog, Pengaturan lokal berhasil disimpan melalui aplikasi: mode stations, tiga auto-print aktif, Ice/Hot Coffee + Ice/Hot Non-Coffee + Cold Drink + Tea ke Bar, Main Cours + Snack ke Dapur. Database diverifikasi ulang: stations, empat kategori Bar, dua kategori Dapur, tiga auto-print true. Tidak melewati reautentikasi atau mengubah settings melalui SQL.

Kode pratinjau juga diperbaiki: label tiket menjadi Bar/Dapur pada mode stations dan filter kategori tetap diterapkan meskipun URL menyertakan daftar item eksplisit. Permintaan cetak dari pratinjau memakai ID item yang terlihat, serta tiket kosong tidak dapat dicetak. Lima tes regresi tambahan memastikan minuman/makanan terpisah, pelanggan tetap seluruh menu, item dari area lain tidak bocor, pemetaan kosong tidak menampilkan seluruh order, serta kompatibilitas tiket staf lama. Web 90 tes, typecheck dan build production lulus. UAT browser pada pesanan M-B1854C52F4A8 membuktikan Bar hanya Blue Lemonade dan Dapur hanya Dimsum Goreng/Kukus. Bukti `docs/ticket-bar-local-2026-10-28.png` dan `docs/ticket-kitchen-local-2026-10-28.png`. Tidak ada transaksi baru/cetak fisik atau deploy/API/native release baru. Mode/pemetaan yang sama masih perlu diterapkan melalui Pengaturan live setelah rilis API/web/APK tiga printer.

## Koreksi petunjuk cetak untuk Kasir, 28 Oktober 2026

Pesan printer tidak siap kini mengikuti izin pengguna: Pemilik/Manager diarahkan memeriksa Pengaturan; Kasir diminta memastikan Posmivo Android terbuka pada tablet printer dan meminta Pemilik/Manager menyiapkan koneksi. Akses Kasir ke pengaturan tidak diperluas. Profil printer tetap disimpan per tablet/outlet dan digunakan agen otomatis setelah beralih ke akun Kasir. Integrasi cetak mencakup pemeriksaan pesan berbeda untuk Pemilik dan Kasir. Perubahan tetap lokal, belum deploy/APK release.

## Cetak manual tanpa dialog A4/PDF, 28 Oktober 2026

Permintaan terbaru: tombol Cetak langsung memakai printer dan ukuran kertas tersimpan. Implementasi lokal selesai: kontrol Cetak pada Pesanan/tagihan aktif serta halaman struk mengirim `POST /sales/:id/print` ke antrean agen Android, tanpa `window.print()` atau tab cetak otomatis. Job queued/processing digunakan kembali, failed diantrekan ulang untuk tujuan yang sama, cetak ulang setelah printed membuat job baru dengan idempotensi request. API memeriksa akses/outlet/kategori dan agen Android aktif. Jika printer belum dikonfigurasi/agen tidak aktif, tampilkan pesan koneksi; native receipt bridge juga tidak membuka dialog sistem sebagai fallback. Laporan generik tidak termasuk perubahan ini.

Verifikasi terbaru: 77 tes API termasuk 31 integrasi PostgreSQL nyata, 85 web, 36 mobile; typecheck lima paket dan build web production lulus. UAT browser localhost mengonfirmasi Cetak langsung menampilkan pesan printer belum terhubung tanpa dialog A4/PDF. Printer fisik belum tersambung sehingga hasil kertas belum teruji. Tidak ada transaksi/pembayaran baru dibuat melalui GUI. Detail teknis, batas retry fisik dan handoff di `docs/THREE_PRINTERS.md`.

Belum commit/push/deploy atau membangun APK dari perubahan ini, karena sesi lain menangani migrasi/VPS/APK. URL HTTPS dan versi 0.2.2/code 4 dari sesi tersebut dipertahankan. Langkah selanjutnya: koordinasikan source lengkap, jalankan migrasi 0018 pada DB tujuan setelah backup, build API/web/APK dari revisi yang sama, lalu uji printer Bluetooth pelanggan+bar dan LAN dapur termasuk cetak manual ketika otomatis gagal. Jangan mengklaim source lokal sudah live.

## Printer Bluetooth bersama untuk pelanggan dan bar, 28 Oktober 2026

Pemilik mengklarifikasi satu printer Bluetooth dipakai untuk dua dokumen, dengan deteksi berdasarkan kategori pesanan. Pembatasan perangkat unik per tujuan dihapus. Pelanggan dan bar boleh memilih MAC Bluetooth yang sama; kedua profil tetap terpisah, dan lebar kertasnya harus sama. Penulisan dikunci berurutan per koneksi fisik termasuk cetak manual, tanpa mengunci printer LAN yang berbeda. Antrean dapat melanjutkan dokumen berikutnya setelah satu pengiriman gagal. Routing kategori pelanggan/bar/dapur dari implementasi sebelumnya tidak diubah. Tes mobile terbaru 36 lulus; perubahan masih lokal dan perlu masuk APK release sesi perangkat. Printer fisik belum diuji. Rincian dan handoff tetap di `docs/THREE_PRINTERS.md`.

## Tiga printer dan koordinasi VPS, 28 Oktober 2026

Permintaan terbaru mengganti dua tujuan cetak menjadi pelanggan Bluetooth, bar Bluetooth berdasarkan kategori minuman, dan dapur LAN/Wi-Fi berdasarkan kategori makanan/snack. Implementasi lokal, tes dan handoff tercatat di [Cetak tiga tujuan](docs/THREE_PRINTERS.md). API 77 tes (31 integrasi PostgreSQL), mobile 31, web 81, typecheck lima paket dan build web lulus. Pengaturan kategori sudah diuji sebagai pratinjau GUI lokal. Belum commit/push/deploy perubahan ini dan belum menguji kertas tiga printer.

Bootstrap VPS dasar selesai dan SSH disetujui pemilik. Pemilik mengonfirmasi sesi lain mengerjakan migrasi/APK; sesi ini berhenti mengubah deployment untuk mencegah benturan dan mempertahankan perubahan URL/versi yang ditemukan di working tree. Detail pengamatan dan batas konfigurasi ada di [setup SumoPod](docs/VPS_SUMOPOD_SETUP.md). Jangan menganggap seluruh migrasi sudah diaudit oleh sesi ini. Build APK harus memakai source tiga printer, menerapkan migrasi `0018_station_printers` pada database tujuan, lalu mengaktifkan pemetaan setelah profil perangkat siap.

## Update live selesai, 28 Oktober 2026

Kode aplikasi commit `2073230` sudah di-push ke GitHub `main` dan dibangun di InstaBox. API serta web dimuat ulang melalui PM2; pemeriksaan internal `/v1/health`, halaman utama, dan `/api/health` merespons 200. Build web menggunakan direktori `.next-release-2073230`; sumber/dist sebelumnya dicadangkan pada server sebelum pergantian. Tidak ada migrasi schema atau reset data. Informasi shift di topbar sudah dihapus. Tes web 81, mobile 21, API 72 termasuk 30 integrasi PostgreSQL, serta typecheck workspace lulus. Perbaikan native tersedia di source tetapi APK release pengguna belum dibangun ulang. UAT GUI penuh dan hasil dua printer fisik tetap belum diklaim lulus. Catatan checkpoint di bawah tetap merupakan riwayat sebelum rilis.

## Rilis diminta, 28 Oktober 2026

Pemilik meminta commit/push dan update live sekarang. Pengecekan terbaru: 81 tes web, 21 tes mobile, 72 tes API termasuk 30 integrasi PostgreSQL terpisah, serta typecheck lima paket lulus. Informasi shift di topbar sudah dihapus sesuai keputusan terbaru. Perubahan native Back/font scale masuk source GitHub, tetapi membutuhkan APK release baru untuk terpasang pada tablet; APK QA bukan paket client. Build/deployment web dan API sedang dijalankan; jangan menganggap catatan checkpoint historis sebagai status rilis terbaru. Pengujian dua printer fisik dan regresi GUI penuh tetap belum lulus.

## Penyesuaian setelah checkpoint, 28 Oktober 2026

Pemilik meminta informasi buka shift di topbar dihilangkan dahulu. Komponen shortcut beserta polling dan CSS khususnya sudah dihapus secara lokal. Akses halaman Shift & kas tetap tersedia. Ini menggantikan usulan shortcut topbar dalam checkpoint/audit sebelumnya; belum di-push/deploy.

## CHECKPOINT TERBARU: perbaikan tablet sedang berlangsung, 28 Oktober 2026

Pemilik sudah mengizinkan seluruh perbaikan audit, kemudian meminta save session. **Perubahan masih lokal, belum commit/push/deploy dan belum lulus verifikasi akhir.** Catatan terbaru ini menggantikan instruksi historis di bawah yang menyebut perbaikan belum diminta.

Detail progres per area, file/lingkungan uji, hasil tes, kendala, serta urutan resume tersimpan di [checkpoint perbaikan tablet](docs/SESSION_TABLET_FIXES_2026-10-28.md). Ringkasan: draft persisten, Back Android, panel notifikasi, produksi dine-in sebelum lunas, dialog pembayaran, akses shift topbar, laporan, dan struk sudah direvisi. Tes web 81, mobile 21, API 72 lulus; 30 tes integrasi database benar-benar berjalan. APK QA debug berhasil dibangun dan dipasang berdampingan, tetapi bootstrap lokal masih berhenti pada Menyiapkan akses; pemeriksaan GUI terbaru belum selesai. Lanjutkan diagnosis QA, UAT visual, typecheck/build/format/diff akhir sebelum rilis.

## UPDATE: Audit operasional dan UI tablet — 28 Oktober 2026

Permintaan aktif: uji APK melalui emulator Android Studio dengan seluruh peran, pembayaran, shift, laporan, struk, notifikasi, keranjang panjang dan audit UI/UX. Tidak ada perubahan kode aplikasi, commit, push atau deployment dalam audit ini.

- Laporan utama: `docs/UAT_TABLET_AUDIT_2026-10-28.md`; screenshot dan XML berada di `docs/uat-tablet-2026-10-27/`. Tanggal folder mengikuti awal pengambilan bukti, bukan tanggal laporan.
- Lima peran berhasil login. Pelayan membuat pesanan meja, Kasir membayar bertahap (tunai, EDC BCA, lalu QRIS/tunai), Staf menyiapkan/menandai siap, Pelayan menyelesaikan penyerahan.
- Satu pesanan simulasi `M-400EA15F2481`, pelanggan `UAT Tablet 27Okt`, Meja 25, total Rp62.800. Rincian tunai Rp39.250, EDC Rp15.700, QRIS Rp7.850; tidak ada perpindahan dana nyata. Jangan menghitungnya sebagai penjualan operasional. Data ini dipertahankan dengan audit trail, bukan diam-diam dihapus.
- Keranjang delapan item serta diskon nominal/preset diperiksa sebagai draft. Setelah emulator pulih, takeaway terpisah `S-016A2BBC7336` untuk pelanggan `UAT-28` dilunasi: Americano Rp31.400 dikurangi diskon 10% Rp3.140, total Rp28.260, bagi rata/tunai Rp14.130 lalu pelunasan Rp14.130. Total dua transaksi simulasi audit Rp91.060; total tunai Rp67.510, EDC Rp15.700, QRIS Rp7.850. Status takeaway masih antre produksi. Empat job cetak UAT menunggu, masing-masing satu staf/pelanggan per pesanan, attempts 0; tinjau sebelum menghubungkan printer nyata. Struk pelanggan dan tiket staf diperiksa; kertas belum diuji.
- `operations.test.ts` 22 tes dan `pin.test.ts` 8 tes lulus memakai PostgreSQL sementara. JUnit disimpan bersama bukti; tidak ada secret/PIN dicatat.
- P1: pulihkan draft setelah recreation/relaunch, tangani Back untuk dialog HTML, perbaiki panel notifikasi yang meluber, putuskan produksi pesanan meja sebelum pelunasan. P2: dialog bayar/footer tetap, chip shift topbar, format jumlah item, ringkas kategori/banner sukses, peran dalam tabel pesanan, label sumber dana dan pembesaran teks.
- Shift production lama tidak ditutup dan pesanan Meja 1 tidak diubah. Buka/kas/tutup shift diuji di database uji; GUI penutupan shift baru masih harus diuji pada data/outlet yang sesuai.
- Gangguan emulator di akhir disertai ruang disk Mac sekitar 687 MB. APK signed dicadangkan ke Downloads dengan hash identik, lalu `gradlew :app:clean --offline` membersihkan hasil build yang dapat dibuat ulang; source/keystore/database tidak diubah. Ruang kosong sekitar 2,7 GiB. Emulator berhasil boot kembali dengan renderer host; ini bukan bukti aplikasi crash. Toggle suara berhasil diverifikasi secara visual dan dikembalikan ke bisu; suara terdengar/background notification belum diberi status lulus.
- Rencana hosting terbaru: tetap InstaBox selama UAT/demo; pembelian SumoPod Tencent Jakarta 2 vCPU/8 GB/80 GB dilakukan di akhir setelah client setuju. QRIS dinamis tetap ditunda. Rencana lengkap diperbarui di `docs/NEXT_PLAN.md`.

Lanjutkan dari gate laporan audit, bukan mengulangi migrasi atau membuat APK dari nol. Perbaikan aplikasi belum diminta secara khusus setelah audit; sampaikan hasil dan rekomendasi terlebih dahulu.

## UPDATE: Optimasi kecepatan web dan APK, 27 Oktober 2026

- Audit membuktikan origin Next/API di mesin merespons sekitar 1–4 ms; hambatan terbesar berada pada tunnel publik InstaBox yang menambah sekitar 1–4,8 detik dan mengganti cache aset menjadi `no-store`.
- Service worker baru menyimpan hanya bundle Next.js dan aset lokal. API, autentikasi, HTML dinamis, dan transaksi tetap selalu melalui jaringan dan tidak di-cache.
- Foto login dikurangi dari 370.008 menjadi 70.958 byte dan logo dari 203.811 menjadi 84.720 byte. Rasio serta identitas visual dipertahankan.
- Navigasi tablet kini melakukan preload berdasarkan akses/peran dan mulai preload saat sentuhan. Data terakhir dapat langsung ditampilkan dari cache sesi terbatas sambil tetap diperbarui sesuai interval halaman.
- Polling autentikasi dikurangi, polling halaman berhenti ketika tab tersembunyi, dan satu request `/auth/me` yang duplikat setelah login dihapus.
- APK v0.2.1 sudah mengaktifkan cache WebView dengan mode bawaan `LOAD_DEFAULT`. APK terpasang mendapat service worker dari web production tanpa memerlukan instal ulang.
- Verifikasi lulus: typecheck web/APK, 77 tes web, 19 tes APK, build production Next.js, format file yang diubah, dan diff check. Detail: `docs/PERFORMANCE_OPTIMIZATION_2026-10-27.md`.
- Batas infrastruktur tetap dicatat: mesin saat ini berada pada paket InstaBox free dengan auto-suspend 30 menit dan batas runtime 480 menit. Cold load setelah mesin tidur tidak dapat dihilangkan dari kode aplikasi.

## UPDATE: Pengaturan printer dipindahkan dan APK v0.2.1, 27 Oktober 2026

- Tombol melayang tes printer dihapus dari seluruh area transaksi. Pengaturan dan tes printer kini dibuka dari **Pengaturan > Penghubung printer Android > Atur printer tablet ini** di dalam APK.
- Hanya Pemilik atau Manager yang memiliki izin `settings.manage` dapat mengubah profil perangkat. Pemilik, Manager, dan Kasir tetap dapat menjalankan agen cetak otomatis setelah login; Staff dan Pelayan tidak dapat mengubah perangkat printer.
- Printer pelanggan menggunakan Bluetooth SPP 58 mm untuk struk setelah pembayaran berhasil. Printer staf menggunakan LAN TCP 9100 80 mm untuk tiket produksi setelah pesanan tersimpan. Kedua target memakai antrean dan kunci idempoten terpisah agar kegagalan salah satu printer tidak membatalkan transaksi atau menggandakan hasil printer lain.
- IP printer staf tidak lagi memiliki nilai emulator sebagai bawaan. Pemilik/Manager wajib menyimpan IP statis printer yang benar pada tablet outlet.
- Popup pengaturan printer dirapikan khusus tablet: dua tab tujuan cetak, satu form aktif pada satu waktu, status konfigurasi yang terbaca, panduan koneksi kontekstual, area uji cetak, serta aksi simpan yang tetap terlihat saat menggulir.
- APK signed terbaru: `/Users/definiteuxd/Downloads/Posmivo-POS-0.2.1-web.apk`, version code 3, version name 0.2.1, SHA-256 `ae39358d43c7c1ae12cfed867b65854ee2fd30015e3c4c25795142b6daca5bc7`. APK Signature Scheme v2 lulus dan paket memakai logo Posmivo sebagai ikon launcher.
- Verifikasi otomatis lulus: 19 tes APK, 75 tes web, 42 tes API dengan 30 tes integrasi database dilewati karena database uji tidak dikonfigurasi, typecheck APK/web, build workspace, dan `git diff --check`. UAT hasil kertas pada kedua printer fisik masih wajib dilakukan di lokasi.

## UPDATE: Audit sinkronisasi InstaBox, GitHub, APK, dan dual printer — 27 Oktober 2026

- Source production dibangun ulang di InstaBox; API dan web berjalan melalui PM2 dalam mode production. Health check publik kembali `200` setelah konfigurasi proses dibersihkan dari environment lama.
- Database production mencatat 18/18 migrasi dengan SHA-256 identik terhadap repository. `0017_secure_ledger_function` mengunci `search_path` ledger ke `pg_catalog, public`.
- Secret production dirotasi dan hanya disimpan dalam `.env` server yang tidak dilacak Git. Lookup PIN diperbarui secara transaksional dan sesi lama dicabut. Tidak ada nilai password, PIN, token, atau secret yang ditulis ke dokumentasi.
- Opsi cetak otomatis pelanggan dan staf diaktifkan pada setting outlet. APK dapat mengambil antrean pelanggan ke Bluetooth 58 mm dan tiket staf ke LAN 80 mm selama pengguna berizin sudah login, kedua profil telah dikonfigurasi, dan aplikasi berjalan foreground/kiosk.
- APK `/Users/definiteuxd/Downloads/Posmivo-POS-0.2.0-web.apk` dibangun ulang dengan sertifikat rilis Posmivo, bukan debug, dan lolos APK Signature Scheme v2. SHA-256: `ed0cc6992fe0e4029e33add3f58d612d9a2b6ae59dc4ee2b3510e4bdfee0978b`.
- Emulator tablet membuktikan production web termuat dan modal dua profil tersedia. UAT printer fisik belum selesai: Bluetooth pelanggan harus dipasangkan, IP LAN staf harus diisi, lalu tes halaman serta transaksi harus menghasilkan kertas pada kedua printer di lokasi.

## UPDATE: Migrasi Sukses ke InstaBox Cloud Machine & Verifikasi Penuh Tablet, 26 Oktober 2026

- **Konteks:** Akun Vercel terkena pause limit (Fast Origin Transfer melebihi 10 GB kuota Hobby) sehingga Vercel mengunci deployment dan environment variables.
- **Tindakan:**
  1. Terhubung dengan akun InstaBox tanpa mencatat identitas akun di repository dan membuat mesin cloud khusus: **`posmivo-pos`** (4 vCPU, 8 GB RAM, 20 GB Disk, Ubuntu/Debian).
  2. Memasang PostgreSQL 17 di mesin cloud dan memulihkan seluruh data operasional (7 pengguna/role, 50 menu lengkap dengan foto, 14 pesanan, 5 PIN aktif).
  3. Mengunggah seluruh kode, `pnpm install`, dan build produksi untuk `@pos/contracts`, `@pos/database`, `@pos/api`, dan `@pos/web`.
  4. Menjalankan Fastify API (:4000) dan Next.js Web (:3000) di bawah kontrol PM2 (`posmivo-api` & `posmivo-web`).
  5. Memperbaiki proxy origin check di `apps/web/app/api/[...path]/route.ts` agar mendukung header reverse proxy (`x-forwarded-host`, `x-forwarded-proto`, `WEB_ORIGIN`).
  6. Mempublikasikan port 3000 ke domain publik HTTPS resmi: **`https://3000-agqxr64567a2lmwjqziamjsf44.instabox.tech`**.
  7. Memperbarui `apps/pos` agar mengarah ke URL InstaBox, mengekspor bundle baru, dan menandatangani release APK (`~/Downloads/Posmivo-POS-0.2.0-web.apk`, 94 MB).
  8. Memasang APK di emulator tablet Android 10,1", menguji login PIN kasir tanpa mencatat nilainya, dan memverifikasi layar kasir dengan 50 menu aktif serta indikator status "Online".

## UPDATE: Rilis APK Web Shell & Uji Sukses ESC/POS Printer pada Emulator Tablet Android, 26 Oktober 2026

- **Masalah Pengguna:**
  1. APK sebelumnya tidak identik dengan versi web produksi (`https://coffee-shop-pos-demo.vercel.app` / API).
  2. Pengguna meminta tampilan APK 100% identik dengan web dan dapat menjalankan tes printer.
  3. Emulator lama terasa berat, sering macet, dan ukurannya bukan tablet melainkan ponsel portrait.
- **Solusi & Hasil:**
  1. **Arsitektur WebView Shell Native (`apps/pos`)**: Menggantikan layar mobile lama dengan WebView Android native yang memuat langsung antarmuka web produksi secara 1:1, sambil mempertahankan jembatan native bridge (`expo-pos-printer`) untuk koneksi hardware langsung (Bluetooth & LAN ESC/POS).
  2. **Emulator Tablet Baru (`Posmivo_POS_Tablet_API_35`)**: Dikonfigurasi dengan Android 35, layar tablet 10,1 inci landscape (1920x1200, 240 dpi), 4 vCPU, 3072 MB RAM, dan akselerasi grafis Metal host GPU macOS. Booting < 10 detik, responsif dan lancar 60 FPS.
  3. **Signed Release APK**: Dipaketkan menjadi `~/Downloads/Posmivo-POS-0.2.0-web.apk` (94 MB, package `com.coffeeshop.pos`, v0.2.0).
  4. **Tombol Cepat "🖨️ Tes Printer"**: Ditambahkan floating button native di pojok layar tablet untuk membuka pengaturan dan uji cetak kapan saja, bahkan sebelum login.
  5. **Verifikasi Tes Cetak ESC/POS**: Menjalankan server fake LAN ESC/POS di port 9100, menekan "Tes tiket staf" di emulator tablet (`10.0.2.2:9100`), dan menerima 161 byte perintah ESC/POS (INIT, align center, bold, big text, timestamp, auto-cut). Aplikasi tablet menampilkan status sukses: `TM-T82X · Tiket staf berhasil mencetak halaman tes.`

## ROADMAP TERSIMPAN: Persiapan go-live, 26 Oktober 2026

- Keputusan hosting terbaru: seluruh proses demo APK tetap memakai Vercel dan Supabase yang aktif. VPS baru dipersiapkan setelah klien menyetujui produk untuk operasional.
- Roadmap setelah rilis `main` diselaraskan di `docs/NEXT_PLAN.md` dengan urutan: UAT operasional pada tablet target, uji koneksi putus dan beberapa tablet, persiapan go-live dan reset database satu kali, finalisasi printer/perangkat, ketahanan operasional, APK Android native, lalu QRIS dinamis.
- Reset database bukan pekerjaan pengembangan saat ini. Reset hanya dijalankan sekali setelah UAT data demo lulus, seluruh konfigurasi final selesai, backup telah diuji, dan pemilik memberi persetujuan eksplisit untuk mulai operasional nyata.
- Reset mempertahankan akun/PIN/role, identitas outlet, pengaturan, katalog, resep, bahan, dan perangkat. Reset mengosongkan data uji transaksi, pembayaran, shift/kas, mutasi/batch stok, antrean cetak, serta audit log sesuai prosedur yang disetujui.
- Setelah reset, tim mengisi stok fisik dan kas awal lalu memulai operasional. Koreksi setelah go-live dilakukan melalui void, refund, koreksi kas, dan penyesuaian stok yang tercatat. Database tidak di-reset ulang.

## UPDATE LOKAL: Antrean pesanan offline aman, 26 Oktober 2026

- Menambahkan antrean lokal per pengguna dan outlet untuk **pesanan/tagihan belum dibayar** yang dibuat ketika tablet offline atau koneksi terputus sebelum server membalas.
- Setiap item menggunakan kunci idempoten tetap dan device ID yang sama. Saat koneksi kembali, perangkat didaftarkan lalu pesanan dikirim ulang satu per satu tanpa menghapus item sebelum server menerimanya.
- Status terlihat di top bar dan halaman Kasir: **Offline**, jumlah pesanan yang menunggu, atau **Perlu tinjau**. Kasir dapat memilih kirim ulang secara eksplisit saat online. Setiap konflik menampilkan tujuan, waktu, jumlah menu, alasan, serta aksi kirim ulang atau hapus yang memerlukan konfirmasi.
- Konflik server (`409`) dan kegagalan validasi permanen disimpan untuk ditinjau; gangguan koneksi menahan seluruh item antrean agar tidak ada pesanan berikutnya yang hilang.
- Pembayaran, refund, kas, dan stok tidak pernah diantrikan. Pembayaran tetap ditahan sampai server dapat dijangkau.
- Verifikasi lokal lulus: 5 test antrean offline termasuk idempotensi, koneksi putus, konflik, dan validasi; seluruh 74 test web; typecheck web; production build web; dan `git diff --check`.
- Belum di-commit, belum di-push, dan belum di-deploy. UAT nyata pada tablet target serta UI pembetulan detail konflik masih menjadi tahap lanjutan.

## UAT LOKAL: Alur pesanan lintas peran, 26 Oktober 2026

- UAT transaksi demo satu item bernilai kecil untuk makan di tempat di Meja 1 berhasil melalui alur lengkap: **Pelayan membuat pesanan → Kasir mencatat pembayaran tunai → Staf menandai Disiapkan lalu Siap diambil → Pelayan menandai Selesai**.
- Status dan pembatasan peran bekerja sesuai desain: sebelum pembayaran, Staf tidak mendapatkan aksi produksi; setelah pembayaran, Staf dapat menjalankan `Menunggu → Disiapkan → Siap diambil`; hanya Pelayan dapat menyelesaikan penyerahan dalam uji ini.
- Pembayaran menghasilkan konfirmasi, tautan struk pelanggan, dan tiket staf. Tagihan meja tidak lagi tampil sebagai menunggu pembayaran setelah lunas.
- Sesi setiap peran ditutup kembali setelah pemeriksaan. UAT ini memang membuat satu transaksi demo; tidak mengubah pengaturan, katalog, stok secara manual, PIN, atau izin pengguna.
- Belum diuji pada tahap ini: pengantrean offline dengan koneksi benar-benar diputus/dipulihkan, QRIS/EDC/split bill/diskon, printer fisik, dan perangkat tablet target.

## UAT LOKAL: Pembatasan navigasi Pelayan, 26 Oktober 2026

- Uji PIN lokal mengonfirmasi Pelayan masuk langsung ke halaman Pesanan dan tidak memiliki akses pembayaran, shift, laporan, tim, pengaturan, atau audit.
- Navigasi Pelayan sempat menampilkan halaman baca **Menu & resep** dan **Persediaan** akibat izin pendukung katalog/stok. Navigasi kini dibatasi pada **Pesanan baru** dan **Pesanan** agar area kerja tetap fokus, sementara izin katalog tetap dipakai untuk memilih menu di kasir.
- Tidak ada transaksi atau perubahan data operasional dibuat selama UAT ini. Perubahan masih lokal dan belum di-push atau di-deploy.

## UAT LOKAL: Navigasi per peran, 26 Oktober 2026

- Audit read-only pada tablet lokal mengonfirmasi menu **Kasir** hanya memuat Kasir, Pesanan, Shift & kas, Menu & resep, dan Persediaan.
- Menu **Staf** hanya memuat Pesanan, Menu & resep, dan Persediaan. Halaman Pesanan menjelaskan batas kerja Staf: mengonfirmasi pesanan disiapkan/siap diambil, bukan pembayaran atau penyerahan.
- Menu **Manajer** memuat Ringkasan, Kasir, Pesanan, Shift & kas, Menu & resep, Persediaan, dan Laporan; tidak menampilkan pengelolaan tim, pengaturan, atau audit.
- Pelayan telah diverifikasi sebelumnya hanya melihat Pesanan baru dan Pesanan. Tidak ada pesanan, pembayaran, perubahan stok, maupun perubahan pengaturan dibuat sepanjang audit.
- Audit **Pemilik** selesai setelah PIN lokal yang benar diberikan. Menu menampilkan Ringkasan, Kasir, Pesanan, Shift & kas, Menu & resep, Persediaan, Laporan, Tim & akses, Pengaturan, dan Jejak aktivitas, sesuai kewenangan administrasi Pemilik.

## UPDATE LOKAL: Pelayan dan Pusat Notifikasi, 26 Oktober 2026

- Menambahkan peran `waiter` / **Pelayan** dengan izin aman yang terpisah dari pembayaran.
- Menambahkan izin `orders.create` agar pembuatan pesanan tidak otomatis memberi akses kasir, shift, dan pembayaran.
- Pelayan dapat membuat/tambah pesanan dan mengonfirmasi `ready → served`; tidak dapat menyiapkan, membayar, memberi diskon, membatalkan/refund, atau mengelola data.
- Menambahkan pusat notifikasi per pengguna/outlet dengan kategori Pesanan, Stok, Operasional, dan Perangkat.
- Pusat notifikasi menyediakan badge belum dibaca, filter termasuk **Belum dibaca**, tanda sudah dibaca, toast untuk notifikasi baru, suara prioritas tinggi yang bersifat opt-in, dan notifikasi sistem browser saat tab berada di latar belakang.
- Panel notifikasi tablet disederhanakan menjadi judul, kontrol ikon suara/perangkat/tutup, filter ringkas, serta daftar dengan ikon semantik per jenis kejadian; seluruh kontrol utama mempertahankan target sentuh minimal 44 px dan label aksesibilitas.
- Notifikasi pesanan tidak lagi menampilkan nomor internal seperti `K-...`; konteks memakai meja, nama pelanggan, atau jenis layanan. Daftar dikelompokkan menjadi Hari ini, Kemarin, dan Sebelumnya, sedangkan header aplikasi dipadatkan menjadi menu, judul/outlet, lonceng, dan status Online/Offline.
- Notifikasi pembayaran untuk Pemilik/Manajer menyertakan pembayaran lunas/sebagian, metode, dan sisa tagihan. Peringatan stok serta perangkat selesai otomatis setelah kondisi pulih.
- Verifikasi lokal lulus: migrasi `0016`, typecheck, lint, seluruh unit test aktif, production build, uji role Pelayan pada tampilan tablet, serta pemeriksaan API bahwa Pelayan dapat melihat detail pesanan tetapi ditolak (`403`) ketika meminta struk.
- Akun Pelayan QA sementara dan seluruh sesi/notifikasinya telah dihapus setelah pengujian; tidak ada kredensial uji yang ditinggalkan.
- Pemetaan lengkap akses dan notifikasi dicatat di `docs/ROLE_ACCESS_AND_NOTIFICATIONS.md`.
- Status: perubahan masih lokal, belum di-commit, belum di-push, dan belum di-deploy live.

## CHECKPOINT TERBARU: Tablet UI/UX, Copywriting DNA, Split Bill, Diskon Otomatis per Kategori, & Polish Login, 26 Oktober 2026

Checkpoint ini merilis paket perapihan UI/UX tablet, audit Copywriting DNA, fitur **Split Bill (Bagi Tagihan)**, **Diskon Otomatis per Kategori**, serta pembaruan foto & animasi keypad PIN di halaman login ke branch kerja `codex/apple-liquid-glass-redesign` dan `main`.

### Ringkasan paket yang diselesaikan

1. **Kerapihan & Konsistensi UI/UX Tablet/iPad (Awal Login sampai Akhir)**:
   - Memperbarui foto login dari Unsplash (`52zdoe8-kF0`) pada aset lokal `apps/web/public/images/login-coffee.webp`.
   - Memperbaiki perilaku sentuh (_tap_) tombol keypad PIN agar 100% bulat sempurna (`border-radius: 50% !important`, `clip-path: circle(50%)`, `-webkit-tap-highlight-color: transparent`) dengan animasi tekan melingkar yang halus (`scale(0.92)` + umpan balik `data-pressed` 150ms) serta mencegah _sticky hover_ pada layar sentuh.
   - Merapikan banner transaksi berhasil (`.success`), kartu aturan diskon di Pengaturan (`.discountPresetCard`), toolbar pencarian/aksi di Menu & Persediaan (`.toolbar`), serta panel filter periode laporan (`.reportControlPanel`).
   - Menyelaraskan touch target minimum `44px` pada kontrol aksi QRIS/logo di Pengaturan dan preset tanggal di Laporan, serta ukuran dialog/modal di viewport tablet (`761px`–`1180px`).
2. **Audit Copywriting DNA (Bahasa Indonesia Profesional & Konsisten)**:
   - Menstandarkan kapitalisasi tombol dan aksi ke _Sentence case_ di seluruh halaman (mis. `Unggah logo baru`, `Unggah berkas logo`, `Pakai logo bawaan`, `Pakai inisial`, `Unggah berkas QRIS`, `Pilih berkas lain`, `Ganti gambar`).
   - Menyeragamkan istilah operasional dari login hingga struk: `Nominal (Rp)` (menggantikan `Fix (Rp)`), `Tindakan` (menggantikan `Aksi`), `Siap diambil` dan `Belum lunas` pada status pesanan, serta format lokasi pesanan `Makan di sini · Meja ...`.
3. **Split Bill (Bagi Tagihan — Per Item, Bagi Rata, Per Nominal)**:
   - Migration `0015_split_bill.sql` serta penjaminan kolom idempoten (`ensureSplitBillColumns`) menambahkan `paid_quantity` pada `order_items` serta `split_mode`, `split_note`, dan `split_items` pada `payments`.
   - Kasir mendukung pembagian tagihan langsung dari keranjang maupun dari tagihan meja aktif dengan mode **Bayar penuh / Lunasi sisa**, **Per item**, **Bagi rata (per orang)**, dan **Per nominal**.
   - Tagihan tetap berstatus `open` (`Belum lunas`) selama `remaining_total > 0`, menyimpan riwayat pembayaran sebagian beserta catatan pembagian, dan otomatis berubah menjadi `paid` serta memotong stok bahan (`consumeStock`) tepat satu kali ketika sisa tagihan mencapai `Rp 0`.
   - Pembatalan tagihan meja yang sudah memiliki pembayaran sebagian diblokir untuk kasir biasa dan diarahkan ke alur void/refund Manajer/Pemilik; laporan tidak menghitung tagihan `open` sebagai transaksi dibatalkan.
4. **Diskon Otomatis per Kategori (Category-Scoped & Auto-Apply Discounts)**:
   - Preset diskon di **Pengaturan > Operasional kasir** kini mendukung cakupan kategori (`Semua kategori` atau satu/lebih kategori tertentu), mode penerapan (`Manual` vs `Otomatis diterapkan`), status aktif, batas potongan maksimum (`maxDiscount`), dan periode berlaku (`startDate`–`endDate`).
   - Kasir dan endpoint `/v1/sales/quote`, `/v1/sales`, serta `/v1/table-orders` mengevaluasi diskon otomatis hanya terhadap subtotal item pada kategori yang memenuhi syarat, memilih 1 aturan terbaik secara deterministik (tanpa menumpuk diskon), serta menyimpan snapshot diskon secara permanen pada transaksi.

### Verifikasi rilis

- `pnpm typecheck`: lulus 5 package (`@pos/contracts`, `@pos/database`, `@pos/api`, `@pos/web`, `@pos/mobile`).
- `pnpm lint`: lulus 5 package.
- `pnpm test`: seluruh unit test dan 66 test `@pos/api` (termasuk 22 test integrasi `operations.test.ts` dan 8 test `pin.test.ts` pada PostgreSQL lokal) lulus.
- `pnpm db:migrate`: lulus (`0015_split_bill.sql`).
- `pnpm build` & `git diff --check`: lulus tanpa error.

### Status sumber saat sesi disimpan

- Commit aplikasi terbaru: `a1d172c` (`fix(api): make table-orders and print queue queries schema-resilient on production`).
- `HEAD`, `origin/main`, dan `origin/codex/apple-liquid-glass-redesign` berada pada commit yang sama.
- Tidak ada perubahan source aplikasi yang tertunda. Perubahan lokal hanya pembaruan dokumentasi pada `docs/NEXT_PLAN.md` dan checkpoint sesi ini.
- Rencana terbaru disimpan di [Rencana pekerjaan berikutnya](docs/NEXT_PLAN.md). Dokumentasi ini belum di-commit atau di-push agar tidak memicu deployment baru tanpa perintah pemilik.

### Pekerjaan yang belum selesai

Urutan aktual setelah split bill, diskon kategori, dan hotfix production selesai:

1. Menambahkan role `waiter` atau Pelayan, izin baca yang terbatas, tujuan login ke Pesanan, dan hak mengonfirmasi pesanan dari Siap diambil menjadi Diserahkan.
2. Membuat pusat notifikasi terpadu untuk pesanan, stok, operasional, serta printer/perangkat; termasuk badge belum dibaca, panel notifikasi, toast, suara opsional, dan notifikasi sistem perangkat.
3. Menyiapkan prosedur go-live reset untuk menghapus transaksi uji tanpa menghapus akun, PIN, katalog, resep, bahan, pengaturan outlet, dan identitas kedai.
4. Memverifikasi migration production `0014_automatic_print_queue.sql` dan `0015_split_bill.sql`, lalu menjalankan UAT lintas peran pada database production.
5. Menambah ketahanan koneksi serta rekonsiliasi multi-device. Aturan operasi yang boleh dilakukan ketika offline harus disepakati sebelum implementasi penuh.
6. Mengintegrasikan QRIS dinamis setelah provider resmi, akun merchant, kredensial sandbox, callback, expiry, settlement, dan refund tersedia. QRIS statis/manual tetap menjadi fallback.
7. Pada tahap terakhir, menyelaraskan aplikasi Android, membangun APK native, lalu menguji RPP02N Bluetooth 58 mm dan Epson TM-T82X LAN 80 mm pada tablet serta printer fisik.

Prioritas implementasi berikutnya adalah nomor 1. Pusat notifikasi pada nomor 2 bergantung pada role Pelayan agar penerima notifikasi pesanan dapat dipetakan dengan benar.

## CHECKPOINT SEBELUMNYA: local, GitHub, web, dan API sinkron, 25 Oktober 2026

Checkpoint ini menggantikan semua keterangan historis di bawah yang menyebut perubahan masih lokal, working tree kotor, atau live belum diperbarui.

### Status sumber dan deployment

| Target              | Status                                                                           |
| ------------------- | -------------------------------------------------------------------------------- |
| Branch lokal        | `codex/apple-liquid-glass-redesign`                                              |
| HEAD lokal          | `38a44eb4a536c569dcc3e5a189c76c0ac224d507`                                       |
| GitHub `main`       | `38a44eb4a536c569dcc3e5a189c76c0ac224d507`                                       |
| GitHub branch kerja | `38a44eb4a536c569dcc3e5a189c76c0ac224d507`                                       |
| Working tree        | Bersih                                                                           |
| Web production      | `READY`, deployment `dpl_2AEkBK6EKo2j4JAh1BohNBqqygiS`, commit `38a44eb`         |
| API production      | `READY`, deployment `dpl_4F9ZZpJNwNLEG5mrq6ER2qkUs7Aw`, commit `38a44eb`         |
| Web utama           | `https://coffee-shop-pos-demo.vercel.app/`, HTTP 200                             |
| API utama           | `https://coffee-shop-pos-api.vercel.app/`, `/v1/health` dan `/v1/ready` berhasil |

Commit fitur utama adalah `fff2309` (`feat(pos): complete tablet operations audit`). Deployment API pertama untuk commit itu gagal karena Vercel tidak mendeteksi impor Fastify pada entrypoint. Commit `38a44eb` (`fix(deploy): restore Fastify entrypoint detection`) memulihkan entrypoint langsung dan membuat deployment API berhasil. Web kemudian dideploy ulang secara eksplisit dari commit `38a44eb`, sehingga local, GitHub, web production, dan API production sekarang memakai commit yang sama.

### Hasil paket operasional 10 poin

1. Tabel Pesanan dan aktivitas Ringkasan menampilkan kolom `Atas nama`; data kosong ditulis `Tanpa nama`.
2. Persediaan > Menu menyediakan tambah, ubah, filter, dan hapus kategori. Produk juga dapat diedit dan dihapus. Kategori yang masih dipakai produk tidak dapat dihapus.
3. Satu outlet memakai satu shift aktif bersama. Transaksi operator lain tetap masuk ke shift outlet yang sama. Kas masuk/keluar menyimpan pelaku dan alasan; penutupan menghitung kas yang diharapkan, kas aktual, dan selisih.
4. Layout tablet mendapat perapihan pada tabel, tab laporan, kontrol tanggal, editor kategori, dan panel operasional. Kasir mempertahankan area keranjang dengan scroll mandiri.
5. API dan UI menerapkan batas status pesanan yang sama. Staf, Pemilik, dan Manajer menangani Antrean sampai Siap diambil. Kasir, Pemilik, dan Manajer mengonfirmasi pesanan Diserahkan.
6. Laporan memiliki tab Ringkasan, Transaksi, dan Bahan terbuang. Tabel serta ekspor memuat pelanggan, tipe pesanan, meja, tender, provider, dan nilai transaksi.
7. Ringkasan menerima rentang tanggal khusus maksimal 90 hari. Periode pembanding otomatis memakai durasi yang sama tepat sebelum periode terpilih.
8. Struk pelanggan menyembunyikan baris bernilai nol dan informasi internal. Nama kasir serta jumlah tamu hanya muncul pada tiket staf bila relevan. QRIS/EDC memakai nama provider yang tersimpan.
9. Logo, foto produk, gambar QRIS, dan gambar akun pembayaran memakai upload berkas. Client memvalidasi file, mempertahankan proporsi, melakukan resize bertahap, dan mengonversi ke WebP dengan batas ukuran sesuai jenis aset.
10. Kebutuhan yang belum tersedia dicatat terbuka: split bill per item/orang, diskon otomatis per kategori, QRIS dinamis, offline multi-device, serta validasi APK native dan printer fisik.

### Verifikasi sebelum dan sesudah rilis

- `pnpm typecheck`: lulus untuk lima package.
- `pnpm lint`: lulus untuk lima package.
- `pnpm test`: 133 test aktif lulus. Sebanyak 29 test integrasi API dilewati karena `TEST_DATABASE_URL` tidak tersedia pada pemeriksaan tersebut.
- `pnpm build`: lulus untuk web Next.js, API, contracts, database, dan Expo Android export.
- Test hotfix API: 35 test aktif lulus; 29 test integrasi dilewati.
- Prettier scoped seluruh file perubahan: lulus.
- `git diff --check`: lulus.
- Smoke test production: web HTTP 200, API health `ok`, API readiness berhasil.
- `pnpm format:check` global masih menemukan berkas referensi vendor Apple Design dan dua berkas lama di luar paket perubahan. File yang dirilis sudah lulus pemeriksaan scoped.

### Batas dan keputusan yang tetap berlaku

- APK native dibuat pada tahap terakhir setelah fitur web/API stabil.
- Printer RPP02N Bluetooth 58 mm untuk pelanggan dan Epson TM-T82X LAN 80 mm untuk staf belum dinyatakan lulus sebelum diuji pada perangkat fisik.
- QRIS saat ini statis dan diverifikasi manual. QRIS dinamis memerlukan provider resmi serta kredensial merchant.
- Split bill dan diskon kategori belum tersedia.
- Tidak ada password, PIN, cookie, JWT, token Vercel, isi `.env`, atau kredensial database yang disimpan dalam dokumentasi.

Dokumen acuan:

- [Audit operasional 10 poin](docs/ten-point-operations-audit-2026-10-25.md)
- [Rencana pekerjaan berikutnya](docs/NEXT_PLAN.md)
- [Status implementasi](docs/STATUS.md)
- [Verifikasi cetak otomatis](docs/automatic-printing-verification-2026-10-25.md)

## CHECKPOINT TERBARU: audit operasional 10 poin siap rilis, 25 Oktober 2026

Audit terakhir menutup sepuluh area yang diminta pemilik: nama pelanggan di tabel Pesanan, CRUD kategori menu, shift bersama per outlet dan rekonsiliasi kas, perapihan layout tablet, pembatasan status pemenuhan berdasarkan peran, laporan bertab, rentang tanggal khusus pada Ringkasan, struk yang lebih ringkas, unggah aset melalui berkas dengan kompresi WebP, serta daftar pekerjaan lanjutan yang belum diklaim selesai.

Aturan status pesanan sekarang divalidasi di UI dan API: Staf/Pemilik/Manajer menangani Antrean sampai Siap diambil, sedangkan Kasir/Pemilik/Manajer mengonfirmasi penyerahan. Semua transaksi pada satu outlet masuk ke satu shift aktif bersama walau operator berganti. Sumber pembayaran/provider dicatat di histori dan struk.

Verifikasi sebelum rilis: typecheck dan lint lima package lulus; 133 test aktif lulus; build Next.js, API, contracts/database, dan Expo Android export lulus; seluruh berkas perubahan lulus Prettier scoped dan `git diff --check`. Sebanyak 29 test integrasi database dilewati ketika `TEST_DATABASE_URL` tidak tersedia. Pemeriksaan format global masih menemukan berkas referensi vendor Apple Design dan dua berkas lama di luar perubahan ini.

Rincian lengkap: [audit operasional 10 poin](docs/ten-point-operations-audit-2026-10-25.md).

## CHECKPOINT TERBARU: Redesign Apple Liquid Glass selesai lokal, 25 Oktober 2026

Master prompt redesign telah diselesaikan pada branch lokal `codex/apple-liquid-glass-redesign` dengan basis HEAD `12fcdc0`. Tidak ada commit, push, deploy, migration production, atau perubahan versi live. Working tree tetap sengaja kotor karena menyimpan redesign ini bersama pekerjaan printer/API/database/native Android dari sesi sebelumnya.

Hasil utama:

- Discovery, audit P0 sampai P3, inventaris route/komponen, design direction, design system, implementation summary, before/after, QA, quality gate 12 pertanyaan, dan Anti Slop Delivery Gate sudah tersedia.
- Login, shell, drawer, top bar, dashboard, kasir, tabel, form, dialog, toast, pengaturan, dan seluruh halaman operasional memakai sistem visual Posmivo yang konsisten.
- Liquid Glass dibatasi pada navigasi dan overlay. Panel data, tabel, form, kartu menu, serta keranjang tetap solid.
- Kasir terverifikasi pada tablet 768×1024 dengan 11 item: daftar pesanan memiliki scroll mandiri dan CTA tetap terlihat.
- Browser QA dilakukan pada 1440×900, 1280×800, 768×1024, dan 390×844. Semua halaman utama dibuka; dialog aman, filter, tab, drawer, download CSV, fokus keyboard, overflow, reduced motion, dan console diperiksa.
- Sesi QA sementara telah dihapus dari database lokal, cookie dibersihkan, browser QA ditutup, dan tidak ada token/cookie disimpan ke Git atau dokumentasi.
- Quality pass React terakhir memperbaiki error handling aksi Tes cetak dan Coba lagi pada panel printer. Typecheck web dan 60 test web kembali lulus setelah perubahan.

Verifikasi final:

- `pnpm typecheck`: lulus 5 package.
- `pnpm lint`: lulus 5 package.
- `pnpm test`: lulus, web 60, API 33, contracts 19, mobile 2; 29 test integrasi API dilewati oleh konfigurasi lingkungan.
- `pnpm build`: lulus untuk Next.js dan Expo Android export.
- Prettier scoped seluruh file redesign: lulus.
- `pnpm format:check` seluruh repo tetap gagal pada 128 file yang mencakup referensi vendor `.agents/`, satu file printer native yang sudah ada, dan lockfile. Ini dicatat apa adanya; file redesign lulus pemeriksaan scoped.

Dokumen final:

- [Audit](docs/apple-liquid-glass-audit-2026-10-25.md)
- [Design system](docs/design-system.md)
- [Implementation summary](docs/apple-liquid-glass-implementation-2026-10-25.md)
- [Before/after](docs/apple-liquid-glass-before-after-2026-10-25.md)
- [QA report](docs/apple-liquid-glass-qa-2026-10-25.md)
- [Anti Slop Delivery Gate](docs/anti-slop-delivery-gate-2026-10-25.md)

Semua screenshot final berada di `docs/apple-liquid-glass/`. Versi live tetap tidak berubah sampai pemilik secara eksplisit meminta commit/push/deploy. Jangan membuang perubahan printer/API/database/native Android yang bercampur di working tree.

## Riwayat checkpoint: Redesign Apple Liquid Glass dijeda, 25 Oktober 2026

Pemilik meminta pekerjaan disimpan dan dilanjutkan nanti siang. Goal redesign **belum selesai** dan sengaja dijeda; jangan menyatakan hasil final sebelum seluruh checklist master prompt terbukti. Semua pekerjaan berada hanya di lokal pada branch `codex/apple-liquid-glass-redesign` dengan basis commit `12fcdc0`. **Jangan commit, push, deploy, menjalankan migration production, atau mengubah versi live** sampai pemilik memberi instruksi baru. Live yang terlihat di Vercel bukan pratinjau redesign ini.

Master prompt yang menjadi sumber scope lengkap:

- `/Users/definiteuxd/.codex/attachments/3d05b7b5-34bf-4307-8ee7-9e2119ee7825/Pasted text.txt`

Target akhir tetap utuh: audit menyeluruh, pembaruan design system, implementasi seluruh halaman yang responsif, visual QA pada 1440×900 / 1280×800 / 768×1024 / 390×844, regression testing, dokumentasi sebelum-sesudah, dan quality gate 12 pertanyaan—tanpa push ke live.

### Yang sudah dikerjakan pada redesign lokal

- Design direction ditetapkan: Posmivo yang tenang, premium, taktil; `ENERGY 1`, `RHYTHM 2`, `MOTION 1`.
- Apple HIG menjadi acuan utama dan eBay Playbook menjadi acuan sekunder. Liquid Glass dibatasi untuk navigasi, toolbar, sidebar, dropdown, dialog, toast, dan kontrol; panel data, tabel, form, dan konten tetap solid agar terbaca.
- `apps/web/app/design-tokens.css` diperbarui dengan system font Apple/SF fallback, warna netral hangat, radius bertingkat, shadow halus, glass tokens, dan motion tokens.
- `apps/web/app/layout.tsx` tidak lagi memuat Google Inter; seluruh web memakai system font stack.
- Summary card, dashboard, login PIN, topbar, navigation drawer, tabel, form, dialog, toast, kasir tablet, Pengaturan, serta breakpoint ponsel/tablet telah mendapat lapisan visual awal yang konsisten.
- Grafik dashboard tidak lagi memakai gradient SVG dekoratif; area memakai fill solid transparan.
- Login memakai copy yang lebih ringkas: “Kasir, pesanan, stok, dan laporan kedai dalam satu ruang kerja.”
- Fallback `prefers-reduced-transparency`, `prefers-reduced-motion`, dan `prefers-contrast` sudah ditambahkan.
- Dokumen arah dan sistem desain telah diperbarui di `docs/design-direction.md` dan `docs/design-system.md`.
- Audit awal tersimpan di `docs/apple-liquid-glass-audit-2026-10-25.md`.
- Bukti sebelum perubahan tersimpan di `docs/apple-liquid-glass/before-dashboard-1058x725.png`.

### Verifikasi yang sudah dilakukan

- `pnpm --filter @pos/web typecheck` lulus.
- `pnpm --filter @pos/web lint` lulus.
- Pemeriksaan visual browser lokal 1058×725 menunjukkan dashboard lebih bersih dan area kasir lebih lapang; daftar tiga item serta CTA pembayaran terlihat dalam viewport tanpa mengirim transaksi.
- Versi live tidak disentuh dalam tahap redesign ini.

### Kondisi Git dan batas penting

- Branch aktif: `codex/apple-liquid-glass-redesign`.
- HEAD saat checkpoint: `12fcdc0`.
- Working tree masih sengaja kotor karena mencakup pekerjaan cetak otomatis sebelumnya dan redesign saat ini. Jangan membuang, reset, atau menimpa perubahan yang bukan bagian redesign.
- File utama redesign yang berubah: `apps/web/app/design-tokens.css`, `layout.tsx`, `styles.css`, `dashboard-analytics.tsx`, `dashboard.module.css`, `summary-card.module.css`, `pin-login.tsx`, dan `pin-login.module.css`.
- Perubahan printer/API/database/native Android yang sudah ada tetap harus dipertahankan. Migration `0014_automatic_print_queue.sql` masih lokal.
- Token autentikasi QA sementara di `output/playwright/apple-redesign/auth-token.txt` dihapus saat checkpoint ini; buat token sementara baru pada sesi QA berikutnya dan jangan menuliskannya ke dokumentasi atau Git.
- `next-env.d.ts` adalah file keluaran Next; periksa agar kembali ke path production sebelum final jika dev server mengubahnya.

### Urutan pekerjaan saat dilanjutkan

1. Baca kembali checkpoint ini dan master prompt; jangan memulai ulang atau menghapus perubahan yang sudah ada.
2. Audit sisa kontradiksi dokumentasi/token lama dengan pencarian `ENERGY`, `Inter`, radius 24/full, warna lama, serta penggunaan gradient dekoratif.
3. Periksa semua halaman secara visual dan fungsional: Login, Ringkasan, Kasir, Pesanan, Persediaan, Laporan, Shift, Tim & akses, Audit, dan Pengaturan.
4. Tuntaskan layout responsif dan hierarki pada desktop, tablet landscape/portrait, dan ponsel; fokus khusus pada kasir 768×1024 serta Pengaturan yang padat.
5. Siapkan browser QA terautentikasi. Playwright CLI sebelumnya terhalang folder cache `~/Library/Caches/ms-playwright` yang dimiliki root; coba `XDG_CACHE_HOME`/cache lokal yang aman setelah memeriksa source CLI, atau gunakan Playwright headless langsung dari paket yang sudah tersedia. Jangan membuka Chrome eksternal.
6. Ambil bukti sesudah pada tepat 1440×900, 1280×800, 768×1024, dan 390×844; simpan pilihan final di `docs/apple-liquid-glass/` dan periksa console/overflow/focus/touch target.
7. Jalankan contrast checker Anti Slop untuk pasangan warna utama, pencarian copy yang tidak konsisten, pemeriksaan target sentuh minimal 44px, reduced motion, reduced transparency, dan keyboard focus.
8. Jalankan verifikasi final: test web, test API/contracts/printer yang relevan, typecheck, lint, full build, format check, dan `git diff --check`.
9. Buat `docs/apple-liquid-glass-implementation-2026-10-25.md` dan `docs/apple-liquid-glass-qa-2026-10-25.md`, tambahkan perbandingan sebelum/sesudah serta jawaban quality gate 12 pertanyaan.
10. Audit requirement satu per satu terhadap master prompt. Goal baru boleh dinyatakan selesai setelah semua bukti lengkap; tetap jangan push live tanpa perintah eksplisit pemilik.

Server lokal sebelumnya tersedia pada `http://localhost:3000` dan API `http://127.0.0.1:4000`, tetapi status proses harus diperiksa ulang saat sesi dilanjutkan. Tidak ada password, cookie, JWT, isi `.env`, atau secret lain yang disimpan di checkpoint ini.

## Keputusan rencana APK — 25 Oktober 2026

Pemilik memutuskan pembuatan APK Android dilakukan pada tahap paling akhir. Sampai tahap tersebut, pekerjaan difokuskan pada penyelesaian fitur, UI/UX, API, database lokal, antrean cetak, dan pengujian otomatis tanpa mengubah live. Implementasi native printer yang sudah ada tetap dipertahankan dalam kode.

Tahap penutup sebelum rilis production adalah: menyiapkan JDK dan Android SDK, membuat APK Posmivo native, memasang APK pada tablet Android, menghubungkan RPP02N Bluetooth 58 mm dan Epson TM-T82X LAN 80 mm, menguji transaksi serta retry pada perangkat asli, kemudian menerapkan migration/deploy production hanya setelah hasil fisik lulus. Expo Go tidak digunakan untuk validasi printer. Selama foreground service belum dibuat, aplikasi Posmivo perlu tetap terbuka dalam mode kasir/kiosk agar worker cetak berjalan.

## Snapshot terbaru: cetak otomatis dua printer — 25 Oktober 2026

Cetak otomatis dua tujuan sudah diimplementasikan **hanya pada branch lokal** `codex/local-hig-refinement`; GitHub, Vercel, dan database production belum diubah. RPP02N Bluetooth 58 mm dipetakan ke struk pelanggan, sedangkan Epson TM-T82X LAN/TCP 80 mm dipetakan ke tiket staf. Profil perangkat disimpan pada tablet Android, mencakup koneksi, alamat/perangkat, lebar kertas, salinan, kategori tiket staf, tes cetak, dan status.

API dan database lokal sekarang memiliki print agent, antrean idempoten, claim atomik, heartbeat, complete/fail, retry bertahap, pengambilan kembali tugas stale, serta status untuk Pengaturan web. Transaksi disimpan sebelum tugas cetak; printer putus tidak membatalkan pembayaran dan tidak membuat transaksi duplikat. Tiket staf hanya memuat item baru. Popup otomatis web dihapus untuk mencegah cetak ganda, sementara cetak manual tetap tersedia.

Pengaturan web menampilkan tablet Android, dua tujuan printer, status, antrean, tes, dan retry. Pemeriksaan visual pada viewport 1058 px menemukan panel sempit; breakpoint Pengaturan diubah menjadi satu kolom sampai 1180 px, sehingga fieldset printer melebar dari 423 px menjadi 920 px tanpa overflow dan tanpa error console.

Migration `0014_automatic_print_queue.sql` sudah diterapkan hanya ke PostgreSQL lokal setelah hostname diverifikasi localhost. Modul Expo native lokal menyediakan Bluetooth SPP dan TCP port 9100. Modul tidak bekerja di Expo Go dan memerlukan native build. Mesin ini belum memiliki JDK/Android SDK dan dua printer fisik tidak tersedia, jadi APK Gradle serta hardware belum dapat divalidasi. Worker cetak saat ini mengandalkan aplikasi Posmivo Android tetap berjalan di foreground/kiosk; foreground service Android belum tersedia.

Struk otomatis pelanggan mencetak seluruh tender pembayaran campuran, nama provider QRIS/EDC, nominal diterima, dan total kembalian. Verifikasi final lokal lulus: 62 test API dengan PostgreSQL lokal, 60 test web, 19 test contracts, 2 test printer Android, typecheck/lint/build lima paket, Next production build, Expo Android JS export, autolinking modul native, pemeriksaan format, dan `git diff --check`. Browser lokal membuktikan status Offline yang aman sebelum tablet tersambung, tes cetak nonaktif, layout Pengaturan tablet tanpa overflow, dan console tanpa error.

Urutan rilis aman: build dan uji APK pada RPP02N/TM-T82X, terapkan migration 0014 ke production, deploy API lalu web, instal aplikasi Android, simpan/tes kedua printer, baru aktifkan dua sakelar otomatis. Jangan mengubah live sebelum urutan tersebut siap. Detail: [verifikasi cetak otomatis dua printer](docs/automatic-printing-verification-2026-10-25.md).

Disimpan: 24 Oktober 2026, zona waktu Asia/Jakarta.

## Snapshot lanjutan: live, database, dan cetak otomatis — 24 Oktober 2026

Snapshot ini menjadi acuan terbaru dan menggantikan keterangan lama yang masih menyebut seluruh paket prioritas hanya lokal. Sebelum catatan ini ditambahkan, `HEAD`, `origin/main`, dan `origin/codex/local-hig-refinement` sama-sama berada pada commit `12fcdc00999abce2ef0d40a27238ce3a6e523d77`. Aplikasi web live berada di `https://coffee-shop-pos-demo.vercel.app/` dan API live berada di `https://coffee-shop-pos-api.vercel.app`.

### Yang sudah dirilis ke GitHub/live

- Paket utama UI/operasional dirilis melalui commit `f6d81ff` (`feat(pos): complete tablet checkout and operations flow`), kemudian deployment API distabilkan pada `12fcdc0` (`fix(deploy): keep production migrations explicit`).
- Migration production `0008` sampai `0013` sudah diterapkan manual ke project Supabase production yang benar. Schema PIN, terminal tepercaya, snapshot pelanggan/diskon, penyedia pembayaran, dan izin diskon kasir sudah tersedia.
- Endpoint API `/v1/health` dan `/v1/ready` merespons 200. Endpoint `/v1/auth/terminal` kembali merespons 200 dan tidak lagi gagal 500.
- Login live dapat dimuat tanpa error console. PIN berlaku tanpa aktivasi tablet oleh Pemilik; terminal dipercaya persisten dan akses outlet diterbitkan ulang otomatis bila cookie browser hilang. PIN tim tetap perlu dibuat melalui Tim & akses sebelum login PIN dapat dipakai.
- Login memakai layout penuh dua kolom pada tablet/desktop, keypad PIN enam digit, fallback email, logo Posmivo yang dirapikan, serta layout satu kolom pada layar sempit.
- Kasir tablet memiliki pemilih meja, jumlah tamu, nama pelanggan opsional, catatan pesanan dan catatan per menu, stepper jumlah ringkas, tagihan meja aktif, serta area keranjang yang dapat digulir.
- Jumlah meja default menjadi 50 dan dapat diatur. Riwayat bahan menampilkan stok sebelum dan sesudah. SKU menu/bahan dibuat otomatis.
- Diskon mendukung nominal tetap dan persen, preset bernama dari Pengaturan, serta izin penggunaan untuk Pemilik, Manajer, dan Kasir.
- Pembayaran mendukung Tunai, QRIS, EDC, Tunai + QRIS, dan Tunai + EDC. Beberapa profil QRIS/EDC dapat disimpan di Pengaturan; snapshot penyedia disimpan pada transaksi. Verifikasi QRIS/EDC masih manual sesuai keputusan demo.
- Tagihan awal dapat dicetak sebelum pembayaran. Struk pelanggan dan tiket staf memiliki format terpisah; tiket staf hanya memuat item baru ketika pesanan meja diperbarui.
- Masalah validasi pilihan "QRIS utama" telah diperbaiki melalui penggunaan ID profil yang konsisten, bukan label tampilan sebagai nilai internal.
- Smoke test terakhir: web live 200, health/readiness API 200, auth terminal 200, dan login live tanpa error console.

### Status permintaan operasional

| Permintaan                                  | Status terbaru                                                |
| ------------------------------------------- | ------------------------------------------------------------- |
| Diskon nominal dan persen                   | Tersedia                                                      |
| Preset diskon yang dapat dipilih saat order | Tersedia                                                      |
| Diskon otomatis berdasarkan kategori menu   | Belum tersedia; preset saat ini berlaku pada subtotal pesanan |
| Dua hasil cetak: pelanggan dan staf         | Format dan pemicu tersedia                                    |
| Menyimpan dua perangkat printer tertentu    | Belum tersedia                                                |
| Silent print tanpa dialog browser           | Belum tersedia pada web biasa                                 |
| Stok sebelum/sesudah di riwayat bahan       | Tersedia                                                      |
| Total meja 50 dan dapat diatur              | Tersedia                                                      |
| Nama pelanggan pada order                   | Tersedia                                                      |
| Multi-provider QRIS dan EDC                 | Tersedia                                                      |
| SKU unik otomatis                           | Tersedia                                                      |
| Split bill per item/orang                   | Belum tersedia                                                |
| Cetak tagihan sebelum bayar                 | Tersedia                                                      |
| Pembayaran campuran                         | Tersedia untuk Tunai + QRIS dan Tunai + EDC                   |
| EDC dengan verifikasi manual                | Tersedia                                                      |

### Status printer saat snapshot disimpan

Pengaturan sudah mempunyai sakelar cetak otomatis pelanggan, sakelar tiket staf, dan judul tiket staf. Web sudah menyiapkan dua dokumen cetak terpisah dan memanggil dialog cetak setelah pembayaran/penyimpanan pesanan. Aplikasi Android memakai `expo-print`, sehingga saat ini juga masih melalui alur cetak sistem.

Yang belum ada adalah profil perangkat printer persisten, pemetaan printer pelanggan versus printer staf, tes koneksi, antrean/retry job, dan silent print langsung ke printer fisik. Browser web dan AirPrint iPad tidak boleh memilih printer serta mencetak diam-diam secara universal. Implementasi produksi yang disarankan adalah tablet Android dengan dua printer ESC/POS LAN atau sebuah local print bridge/kiosk: satu profil untuk struk pelanggan dan satu profil untuk tiket staf, lengkap dengan fallback ke dialog sistem. Model printer, lebar kertas, dan jenis koneksi perlu dikonfirmasi sebelum driver fisik dibuat agar tidak menghasilkan integrasi semu.

### Catatan rilis database

Percobaan menambahkan migration otomatis saat build pada commit `5404e49` gagal karena database production historis tidak memiliki tabel `drizzle.__drizzle_migrations`. Deployment gagal tersebut tidak pernah menggantikan live. Perubahan itu dikembalikan pada `12fcdc0`; migration production tetap eksplisit/manual. Deployment API production terakhir yang siap adalah `dpl_GMd5euSGMSSVsJZ3Mwqxjwwes2qQ`. Jangan menaruh password, token, cookie, secret JWT, atau isi `.env` dalam catatan sesi.

Catatan sesi ini sendiri baru disimpan lokal dan belum di-commit atau di-push.

## Pembayaran prioritas 2, 24 Oktober 2026

Tahap pembayaran lokal selesai: Pengaturan dapat menyimpan beberapa profil QRIS/EDC; kasir menerima Tunai, QRIS, EDC, campuran Tunai + QRIS, dan campuran Tunai + EDC pada penjualan langsung maupun tagihan meja. Setiap alokasi disimpan terpisah dengan snapshot penyedia, retry tetap idempoten, struk menampilkan semua tender, dan laporan tidak menggandakan omzet/jumlah pesanan.

Verifikasi akhir: 51 tes API dan 55 tes web lulus; typecheck, lint, dan build lima paket lulus. Browser dalam aplikasi memeriksa alur Tunai, QRIS, EDC, campuran, perhitungan sisa, dan dialog tablet. Tombol yang sempat menutupi input pada dialog pendek diperbaiki. Inspeksi tidak mengirim pembayaran baru. Migration 0012 diterapkan hanya ke PostgreSQL lokal.

Semua perubahan tetap lokal di branch `codex/local-hig-refinement`; belum commit, push, deploy, atau mengubah GitHub/Vercel/database production. Detail ada di [verifikasi pembayaran prioritas 2](docs/payment-priority-2-verification-2026-10-24.md).

## Paket operasional prioritas 1, 24 Oktober 2026

Tahap pertama dari audit operasional selesai di versi lokal: jumlah meja default dan data lokal menjadi 50, nama pelanggan opsional tersimpan bersama pesanan, preset diskon bernama dapat diatur dan dipilih kasir, SKU menu/bahan dibuat otomatis, riwayat bahan menampilkan saldo sebelum/sesudah, serta tagihan meja dapat dicetak sebelum pembayaran sebagai tagihan sementara. Migration 0011 menambah snapshot pelanggan dan diskon pada pesanan; migration hanya diterapkan ke database lokal.

Verifikasi akhir: 41 tes API lulus dengan PostgreSQL uji lokal, 54 tes web lulus, typecheck dan build lima paket lulus. Browser dalam aplikasi memeriksa Pengaturan, preset diskon, Kasir, pilihan Meja 1–50, disclosure pelanggan/diskon, Persediaan, saldo sebelum/sesudah, dan form bahan tanpa input SKU. Satu overflow editor preset pada kartu tablet ditemukan lalu diperbaiki. Tidak membuat transaksi, pembayaran, bahan, atau mutasi stok saat inspeksi; akun inspeksi sementara sudah dihapus. Detail ada di [verifikasi prioritas 1](docs/priority-1-operations-verification-2026-10-24.md).

Perubahan ini tetap lokal pada branch `codex/local-hig-refinement`. Belum commit, push, deploy, atau mengubah GitHub/Vercel/database production. Pembayaran campuran dan EDC/QRIS multi-provider kemudian diselesaikan pada paket prioritas 2 di atas; split bill dan diskon kategori masih belum diimplementasikan. Dua tujuan cetak web kini tersedia secara lokal: struk pelanggan setelah pembayaran dan tiket staf untuk item baru saat pesanan disimpan. Browser membuka dialog masing-masing; pemilihan printer fisik tanpa dialog masih memerlukan kiosk atau print bridge. Rincian ada di [verifikasi cetak dua tujuan](docs/dual-print-verification-2026-10-24.md).

## PIN zero-setup dan akses persisten, 23 Oktober 2026

Atas keputusan pemilik, browser tidak lagi perlu diaktifkan melalui akun Pemilik. Saat halaman login dibuka dan kedai sudah memiliki minimal satu PIN aktif, API menyiapkan akses outlet secara otomatis. Token outlet disimpan sebagai cookie HttpOnly; terminal database memakai `expires_at = infinity`. Batas penyimpanan cookie browser sekitar 400 hari ditangani dengan menerbitkan kembali akses secara otomatis ketika cookie hilang, sehingga tidak ada aktivasi manual atau kedaluwarsa yang terlihat oleh pengguna. Menu dan modal Akses PIN tablet dihapus. Sesi akun tetap 12 jam, PIN tetap diatur dari Tim & akses, dan lima kesalahan tetap memberi jeda 60 detik. Perubahan ini lokal saja; belum push/deploy dan migration 0010 belum diterapkan ke production.

## Tombol Kunci dihapus, 23 Oktober 2026

Atas permintaan pemilik, tombol Kunci pada header, CSS khususnya, dan auto-lock setelah 5 menit dihapus. PIN sekarang dipakai sebagai metode masuk cepat, bukan sebagai fitur penguncian layar; keluar secara sengaja tetap tersedia melalui menu. PIN tidak memiliki kedaluwarsa terjadwal dan sesi login tetap 12 jam. Catatan aktivasi 30 hari pada riwayat lama telah digantikan oleh alur zero-setup di atas.

## Login dua kolom, 23 Oktober 2026

Referensi terbaru diterapkan lokal: sambutan/foto kopi di kiri, logo dan keypad bulat di kanan dengan warna Posmivo. Ponsel memakai satu kolom; PIN enam digit dan fallback email tetap. Tidak push/deploy. Detail dan bukti pengujian: [verifikasi login dua kolom](docs/login-split-verification-2026-10-23.md). Arah ini menggantikan komposisi foto penuh pada catatan PIN lama, tanpa mengubah perilaku akses.

## Integrasi lokal PIN dan diskon, 23 Oktober 2026

Branch `codex/local-hig-refinement` menggabungkan backup PIN `ea92c2f` dengan pilihan diskon `b0a3b8c` dan hotfix pembayaran `134ef08`. Pekerjaan ini hanya lokal; tidak push, deploy, atau migrasi database production. Catatan verifikasi di bagian historis berikut berlaku pada sesi masing-masing, bukan hasil uji integrasi terbaru.

Integrasi terbaru: konflik dokumentasi diselesaikan dengan mempertahankan kedua riwayat. Pemulihan draft kasir disesuaikan untuk menyimpan tipe diskon, nominal tetap, dan input persen, bukan hanya hasil perhitungannya; draft lama bernominal Rupiah tetap terbaca. Ini juga menghapus pemanggilan setter lama dan ketergantungan effect ke variabel yang belum diinisialisasi. Lima tes regresi baru mencakup draft lama, nominal baru, persen yang dihitung ulang saat subtotal berubah, validasi persen, dan nilai rusak.

Verifikasi 23 Oktober: 53 tes web lulus; 39 tes API lulus termasuk 27 integrasi pada database uji sementara PostgreSQL lokal; typecheck lima paket dan build workspace lulus (tiga paket build menggunakan cache). Browser dalam aplikasi di localhost:3000 menampilkan login PIN enam digit, keypad, logo, dan fallback email setelah reload. Tidak mengatur PIN baru atau menjalankan pembayaran nyata; alur login akun/draft end-to-end setelah merge belum diulang di browser. Redesign HIG dashboard belum diimplementasikan pada tahap penggabungan ini.

## Fitur pilihan tipe diskon (Fix Rp & Persen %)

23 Oktober 2026. Menambahkan fitur pemilihan tipe diskon pada Kasir Web: pilihan Fix (Rp) dan Persen (%). Diskon persen dihitung secara otomatis dan reaktif terhadap subtotal keranjang, dengan opsi preset cepat (5%, 10%, 15%, 20%, 50%, 100%) dan live preview nominal potongan dalam Rupiah. Nilai diskon yang dikirim ke backend tetap berupa nominal Rupiah yang dihitung di client, menjaga kompatibilitas penuh dengan API dan database live tanpa perlu migrasi schema di production. Komponen dipisahkan secara modular dalam `discount-control.tsx` lengkap dengan unit test vitest. Perubahan lokal sebelumnya diamankan di branch `feat/pin-login-backup`, dan pekerjaan ini berbasis langsung dari branch live `origin/main`.

## Login PIN otomatis dan akses tablet

23 Oktober 2026. Pemilik meminta PIN 6 digit mengenali akun tanpa memilih nama untuk semua role serta visual sesuai referensi foto penuh/panel rounded. Login web sekarang memakai foto kopi yang sudah tersedia sebagai latar, logo asli, panel putih kanan dan caption kiri, satu kolom pada ponsel. Keypad touch 56–60px memproses digit keenam, menampilkan titik tersamarkan, hapus satu/semua, loading, error dan hitung mundur. Email/kata sandi serta eye toggle tetap tersedia.

Owner mengatur/reset/hapus PIN (termasuk miliknya) melalui Tim & akses. PIN unik per kedai, Argon2id serta lookup HMAC ber-secret server; tidak menyimpan PIN mentah pada audit/idempotency. Owner mengaktifkan browser tablet 30 hari untuk satu outlet melalui Menu > Akses PIN tablet, dan dapat mencabutnya. Token tablet serta sesi disimpan oleh proxy Next sebagai HttpOnly SameSite Strict cookies, Secure pada HTTPS. PIN hanya bekerja pada tablet aktif, sesuai akun/anggota/outlet yang masih aktif. Lima kesalahan memberi jeda 60 detik pada row database yang dikunci sehingga berlaku lintas instance/proses. Kata sandi dikonfirmasi ulang untuk perubahan admin sensitif, berlaku 5 menit.

Kunci layar mencabut sesi server dan menghapus cookie; UI dikunci segera saat menunggu koneksi. Auto-lock browser setelah 5 menit tanpa aktivitas memakai aktivitas bersama antartab. Draft keranjang, jenis pesanan, meja, tamu, diskon, dan catatan dipisahkan per pengguna/outlet. Kasir masuk langsung ke Kasir. Perubahan akun mengosongkan cache dan menolak refresh lama yang terlambat. Shift tidak ditutup otomatis. Native Android belum mendapat UI PIN.

Migration 0008 menambah pin_credentials, pin_terminals dan kolom sesi; 0009 mengaktifkan RLS pada dua tabel baru tanpa kebijakan publik. Kedua migration hanya diterapkan lokal. Production belum dimigrasikan/diubah, jangan push/deploy API ini sebelum migration 0007–0009 yang diperlukan diverifikasi dan diterapkan di target production yang benar. HEAD saat pekerjaan dimulai c09047f sudah berada di origin/main; fitur PIN ini belum commit/push.

39 tes API lulus dengan PostgreSQL lokal (27 integrasi termasuk 8 skenario PIN); 42 tes web lulus, typecheck lima paket dan build lulus. Pergantian outlet tidak memperbarui bukti password; sesi email tetap kompatibel dengan operasi admin native lama. Browser membuktikan auto login owner/kasir, hak menu, draft terpisah/pulih dengan Meja 6, PIN salah, jeda 60 detik, fallback email selama jeda, eye toggle, konfirmasi kata sandi salah/batal, dan lebar 320/834/1024. Dua PIN sementara pada akun owner/kasir telah dihapus setelah pengujian; password tidak diubah. Satu aktivasi browser lokal tetap tersedia, satu aktivasi uji sebelumnya dicabut. Tidak membuat transaksi/pembayaran/shift atau mutasi stok. Atur PIN pribadi sendiri di Tim & akses sebelum memakai PIN harian. Bukti dan batas pada [verifikasi PIN](docs/pin-login-verification-2026-10-23.md).

## Status terbaru: kontrol ringkas, rounded dan catatan per item

22 Oktober 2026. Stepper keranjang menjadi satu kelompok dengan target sentuh 44px. Header item memuat nama/total, thumbnail 56px, harga satuan hanya muncul untuk jumlah di atas satu. Catatan per baris menu memiliki dialog opsional maksimal 300 karakter dan tersimpan di order_items.note melalui migration 0007. Tambahan menu yang sama memilih baris tanpa catatan, sehingga pesanan dengan instruksi berbeda tidak tergabung. Catatan diteruskan ke quote, tagihan meja, penjualan langsung, detail, struk dan tiket barista. Catatan umum tetap tersedia untuk seluruh pesanan.

Dropdown native dan pemicu outlet kini pill; SummaryCard memakai radius 24px bersama pada Ringkasan/Laporan/Shift. Input teks tetap 8px, panel 16px. Perubahan sesuai penyederhanaan yang diminta pemilik dan adaptasi Evo, bukan pemasangan library baru.

Migration lokal berhasil setelah pemeriksaan hostname localhost. 31 tes API (termasuk 19 integrasi PostgreSQL dalam database uji sementara) dan 40 tes web lulus. Typecheck/build API, web, database lulus; diff check lulus. Browser memeriksa simpan/batal catatan, pemisahan item sama, jumlah dan harga, 320/390/834/1024px tanpa overflow, tombol 44px, dropdown 48px/pill dan KPI 24px. Sembilan halaman selain kasir dikunjungi untuk pemeriksaan gaya bersama. Tidak menyimpan transaksi atau pembayaran demo; perubahan draft uji dikembalikan sehingga dua item awal tanpa catatan tetap sama. Console akhir tanpa error.

Belum commit/push/deploy. PENTING saat rilis berikutnya: terapkan migration 0007 pada database production sebelum merilis API yang menulis order_items.note. Migration menambah kolom dengan default kosong, sehingga API lama tetap kompatibel. Hanya database lokal yang dimigrasikan pada sesi ini. Bukti dan batas di [verifikasi catatan/komponen](docs/item-notes-consistency-verification-2026-10-22.md).

## Rilis GitHub, 22 Oktober 2026

Pemilik meminta commit dan push revisi meja ke branch `main` pada repository `auladi691/coffee-shop-operating-system`. Paket perubahan mencakup pemilih meja/tamu ringkas, grid Meja 1–10, pengaturan jumlah meja, validasi API, tes schema, dan dokumentasi/pratinjau. Build dan typecheck lima paket berhasil; 35 tes web serta 12 tes API nonintegrasi lulus. Sebanyak 18 tes integrasi database dilewati karena TEST_DATABASE_URL tidak tersedia.

Catatan “masih lokal/belum dipush” di bawah adalah status pengujian sebelum permintaan rilis ini. Status GitHub dan deployment harus dicocokkan dengan commit aktual setelah push; keberhasilan build lokal bukan bukti production sudah diperbarui. Tidak ada migrasi schema database yang diperlukan. Pengaturan lama menggunakan default 10 sampai disimpan melalui Pengaturan.

## Status terbaru: dashboard minimalis

22 Oktober 2026. Grid dashboard memakai dua kolom tetap pada desktop: grafik/pesanan di utama, kondisi/menu terlaris di pendamping. Aliran masing-masing kolom mengurangi ruang kosong ketika panel berbeda tinggi. Tablet menumpuk kolom utama lalu dua panel pendamping, ponsel menjadi satu kolom. Pemilik meminta area periode disederhanakan: panel latar dan switch grafik dihapus, tanggal serta pembanding ringkas di kiri dan dropdown periode di kanan. Grafik selalu tersedia, dengan empty state bila belum ada transaksi. Label SVG tetap 13px karena viewBox menyesuaikan lebar aktual. Tidak mengubah API, metrik, transaksi atau stok.

40 tes web, typecheck, build web dan diff check lulus. Browser memeriksa 1440/834/390/320px tanpa overflow dokumen, nol switch, pergantian 30/7 hari dan metrik, serta disclosure 30 baris rincian. Console akhir tanpa error. Pratinjau dan bukti pada [verifikasi dashboard](docs/dashboard-minimal-verification-2026-10-22.md). Perubahan dashboard dan input nominal masih lokal, belum commit/push/deploy.

## Riwayat: input nominal dengan keypad angka

22 Oktober 2026. Harga menu, tambahan harga, biaya bahan, diskon, uang diterima, serta nominal kas buka/tutup/pergerakan kini memakai komponen rupiah bersama. Kontrol meminta keypad angka dan menambahkan titik ribuan otomatis, sehingga `25000` terbaca sebagai `25.000`, sementara nilai yang dikirim tetap `25000`. Input angka non-uang kini juga memberi browser petunjuk keypad numeric/decimal sesuai langkahnya. Pergerakan kas memakai pilihan Kas masuk/Kas keluar; UI mengirim nominal negatif saat keluar. Biaya bahan tetap menerima empat desimal melalui koma. Format database seperti `31400.00` dibaca dengan benar. Implementasi tidak mengubah API atau data tersimpan.

Verifikasi: 40 tes web, typecheck, build web, serta diff check lulus. Browser lokal membuktikan harga lama 31.400, format 25.000, penghapusan di pemisah, validasi huruf/kosong, kas awal 500.000, dan pembayaran total 67.000 dengan uang 100.000 menghasilkan kembalian 33.000. Uang 50.000 ditolak sebelum submit. Form diperiksa pada 320px dan 834px tanpa overflow, input setinggi 50px, Escape menutup, console tanpa error. Tidak menyimpan menu, shift, transaksi, atau pembayaran; dua item keranjang yang sudah ada dipertahankan. Keypad perangkat fisik belum diuji. Native Android belum diubah. Perubahan nominal masih lokal, belum commit/push/deploy. Bukti dan batas ada di [verifikasi input uang](docs/currency-input-verification-2026-10-22.md).

## Status terbaru: pilihan Meja 1–10 dan pengaturan jumlah meja

22 Oktober 2026. Pemilik menyetujui nomor 1 sampai 10 dan meminta pengaturannya. Dialog meja sekarang berupa grid tanpa kolom ketik atau riwayat pilihan perangkat. `tableCount` disimpan dalam JSON pengaturan kedai melalui endpoint dan izin settings.manage yang sudah ada. Default bersama 10 berlaku untuk konfigurasi lama; validasi API dan form menerima bilangan bulat 1–100. Pengaturan > Meja makan di sini > Jumlah meja berlaku untuk semua outlet. Kasir memakai nilai konteks kedai, sementara tagihan aktif di luar rentang baru tetap dapat dipilih sampai selesai.

Penyimpanan lokal diuji dari 10 ke 12, grid menjadi 12 pilihan; dikembalikan dan disimpan ke 10. Reload halaman tetap memuat 10. Uji jumlah 0 menampilkan error inline. Dialog kasir memuat tepat 10 tombol dan nol input. Build dan typecheck lima paket lulus, 35 tes web lulus, dan 12 tes API nonintegrasi lulus; 18 tes database dilewati karena TEST_DATABASE_URL tidak tersedia. Tidak membuat pesanan atau pembayaran. Dua penyimpanan pengaturan uji dicatat oleh audit lokal; jumlah akhir 10.

Perubahan meja tetap lokal, belum commit/push/deploy pada sesi ini. Native Android belum diubah ke pemilih nomor, meskipun export Android ikut berhasil dalam build monorepo. Bukti dan batas ada di [verifikasi meja bernomor](docs/cashier-numbered-tables-verification-2026-10-22.md).

## Riwayat: pratinjau pemilih meja dan tamu

22 Oktober 2026. Pemilik meminta mencoba dua pemilih ringkas di atas daftar pesanan. Implementasi lokal di `dine-in-picker.tsx`, dihubungkan melalui `sales.tsx`, mengganti form meja/tamu di footer. Dialog meja memuat input nomor/nama, tagihan aktif, dan pilihan terakhir per outlet pada sesi perangkat. Dialog tamu memuat stepper, pilihan cepat, dan validasi total 1–99 tamu. Batal/Escape tidak mengubah draft yang sudah dipilih. Memilih meja aktif yang berbeda mengambil jumlah tamu tagihan tersebut; backend tidak diubah.

Footer subtotal dirapatkan dan baris opsi kosong di item dihilangkan. Tampilan tablet 1024 × 768 dan 834 × 1112 serta ponsel 320/390 dan desktop 1440 diperiksa. Typecheck/build web dan 35 tes web lulus. Uji browser memeriksa pemilihan, validasi, Batal, keyboard, disclosure, dan pergantian jenis pesanan. Tidak membuat pesanan, pembayaran, atau mutasi stok. Keranjang uji dikosongkan dan tab uji diganti pratinjau bersih.

Perubahan ini masih lokal untuk ditinjau pemilik; belum commit/push/deploy pada sesi pemilih meja ini. Acuan dan bukti ada di [design system](docs/design-system.md) dan [verifikasi pemilih](docs/cashier-picker-verification-2026-10-22.md). Catatan setelah bagian ini adalah riwayat.

## Status terbaru: direct upload gambar QRIS dan integrasi QRIS CILA STORE

22 Oktober 2026. Fitur input URL teks QRIS telah ditingkatkan menjadi **Direct Upload** gambar langsung dari komputer/perangkat tanpa memerlukan URL eksternal:

- **Kontrak & Keamanan**: `isQrisImageUrl` di `@pos/contracts` mengizinkan format Base64 Data URL (`data:image/png|jpeg|jpg|webp`), aset statis bawaan (`/images/qris.png`), dan URL HTTPS, sambil memblokir format berbahaya (skrip `javascript:`, SVG dengan XSS, atau payload besar melebihi 5MB).
- **API Fastify**: `settingsSchema` di `apps/api/src/core.ts` telah disesuaikan dengan `isQrisImageUrl`, dan `bodyLimit` Fastify ditingkatkan menjadi 5MB untuk menerima payload upload gambar Base64 secara aman.
- **UI Pengaturan**: `apps/web/app/settings.tsx` menyediakan tombol "Unggah Berkas QRIS" langsung (file picker PNG/JPG/WebP), kompresi/optimasi kanvas otomatis di sisi klien (maksimal 1200px agar tetap tajam saat di-scan kamera pelanggan namun ringan <250KB), pratinjau instan, tombol "Ganti Gambar", dan tombol "Hapus QRIS".
- **Aset & Data Aktual**: Gambar QRIS GoPay Merchant resmi milik pemilik ("CILA STORE" - NMID ID1026621847387) telah diarsipkan ke `apps/web/public/images/qris.png`, disimpan ke database lokal `organizations.settings.qrisImageUrl`, dan feature flag `payments.qris_static` telah diaktifkan.
- **Penyederhanaan UI Login**: Teks bantuan akun ("Butuh bantuan masuk? Hubungi pemilik kedai...") dan garis pemisahnya telah dihilangkan dari form login agar tampilan lebih ringkas dan bersih.
- **Referensi QRIS Opsional**: Field "Referensi dari aplikasi merchant" pada alur pembayaran QRIS statis kini bersifat opsional di antarmuka web (`apps/web/app/sales.tsx`), aplikasi kasir Android (`apps/pos/app/index.tsx`), dan validasi API (`apps/api/src/modules/sales.ts`). Kasir dapat langsung menyelesaikan transaksi setelah mencentang konfirmasi dana masuk tanpa diwajibkan mengetik nomor referensi.
- **Kerapian Input Meja & Tamu**: Kolom `dineInFields` di keranjang kasir web diperlebar untuk jumlah tamu (`116px`) dengan `white-space: nowrap` agar label "Jumlah tamu" tidak terlipat menjadi dua baris, sehingga input "Nomor meja" dan "Jumlah tamu" sejajar dan rata sempurna.
- **Pengujian**: Semua typecheck (5/5 paket), 35 unit test web, 17 test contracts, 19 test API integration, dan build produksi monorepo lulus 100%.

## Status sebelumnya: adaptasi eBay Evo dan ilustrasi Posmivo

22 Oktober 2026. Permintaan pemilik untuk menerapkan fondasi eBay Evo sudah diimplementasikan dengan identitas Posmivo tetap dipertahankan. Acuan utama sekarang [design-system.md](docs/design-system.md), dengan token bersama di `apps/web/app/design-tokens.css`. Radius 8/16/24px, tombol pill, kontrol 48px, ikon bersama, panel tanpa shadow, tabel netral, dan snackbar bawah tengah diterapkan melalui komponen/CSS bersama. Lima varian ilustrasi SVG asli tersedia untuk setup, pesanan, inventaris, pencarian, dan periode penjualan kosong. Bukan integrasi paket resmi eBay.

Akses browser lokal sudah berhasil setelah pengguna membuka ulang tab. Pemeriksaan memakai browser dalam aplikasi, bukan Chrome eksternal. Sepuluh halaman pemilik diperiksa pada lebar 320px tanpa overflow dokumen; Ringkasan, kasir, Persediaan, dan login juga diperiksa pada ukuran tablet/desktop. Form kosong menampilkan validasi inline; dialog menjaga siklus Tab, dapat ditutup dengan Escape, dan mengembalikan fokus ke tombol asal. Keranjang uji dikosongkan kembali. Tidak membuat transaksi, pembayaran, mutasi stok, akun, atau perubahan pengaturan bisnis.

Typecheck web, 35 tes dalam enam file, dan build produksi berhasil. Log browser hanya memuat peringatan Fast Refresh selama penyuntingan, tidak ada entri error pada pemeriksaan akhir. Pengujian perangkat tablet fisik, printer, pembayaran nyata, dan kegagalan jaringan bukan cakupan sesi visual ini. Bukti, batas pengujian, dan Delivery Gate Anti Slop ada di [verifikasi Evo](docs/evo-verification-2026-10-22.md). Status Git/deployment dicatat setelah hasil aktual tersedia.

Server lokal berjalan pada web port 3000 dan API port 4000. Catatan setelah bagian ini adalah riwayat, bukan status kode terbaru. Jangan menyimpan password, cookie, token, atau isi `.env` dalam dokumentasi.

## Riwayat: persiapan commit dan push

Permintaan pemilik: lanjutkan dan commit/push perubahan tertunda. Inter, peringkasan dashboard, feedback bersama, validasi inline, konfirmasi tindakan, dan pengaman pengiriman ulang telah diimplementasikan. Perubahan UI/motion/logo dari sesi sebelumnya ikut dipertahankan.

Verifikasi ulang 22 Oktober: 35 tes web, typecheck web, dan build produksi Next berhasil. Browser 21 Oktober membuktikan Inter termuat, login 390px tanpa overflow, eye toggle dan validasi kosong bekerja, login owner berhasil, serta Ringkasan memuat data aktual. Screenshot login desktop tersimpan di docs/login-inter-2026-10-21.png. Akses tab lokal pada 22 Oktober ditolak kebijakan browser; tidak dicoba jalur lain. Pemeriksaan responsif dashboard dengan font baru dan dialog native secara visual masih perlu dilanjutkan.

Tidak mengubah transaksi, stok, akun, atau database demo. Status push harus dibuktikan dari hasil Git; build lokal bukan bukti deployment Vercel selesai. Lihat [verifikasi terbaru](docs/feedback-typography-verification-2026-10-22.md). Catatan setelah bagian ini adalah riwayat, bukan status kode terbaru.

## Tambahan terbaru: motion dan logo

Motion CSS ringan diterapkan pada tombol, sakelar, chevron, dropdown, serta pembukaan drawer/dialog. Logo asli ditampilkan tanpa bingkai berwarna, dengan ukuran konsisten dan nama di bawah logo navigasi. Reduced motion mencakup backdrop. Tidak ada library tambahan atau perubahan data bisnis. Tes web menjadi 25 lulus; typecheck dan diff check lulus. Lihat [verifikasi motion/logo](docs/motion-logo-verification-2026-10-21.md). Perubahan tetap lokal, belum di-commit/push/deploy.

Permintaan berikutnya adalah penilaian dashboard, font, dan feedback sukses/gagal. Belum mengganti font atau mengimplementasikan sistem notifikasi baru. Temuan: Urbanist kecil terlihat tipis; metadata dashboard berulang; feedback mencampur banner, pesan form, dan alert/confirm browser. Usulan perlu persetujuan implementasi berikutnya.

## Status terbaru: penyempurnaan UI 18–21 Oktober

Empat prioritas yang disetujui sudah diimplementasikan: branding Posmivo, tabel lebih terbaca, kasir tablet/ponsel, dan riwayat bahan yang tidak menyamakan isi pesanan dengan pemakaian per menu. `SummaryCard` dipakai bersama oleh Ringkasan, Laporan, dan Shift, semuanya dengan ikon relevan. Tidak ada perubahan aturan penjualan, stok, pembayaran, atau hak akses.

Pengaturan merek online sudah disimpan dan diverifikasi pada 18 Oktober: Posmivo Coffee & Resto, logo asli, hijau #294b38, alamat/Maps yang telah disetujui, serta outlet Posmivo Signature Cibadak. Pajak, layanan, dan kebijakan stok tidak diubah. Ini berbeda dengan perubahan kode layout yang masih lokal, belum di-commit/push/deploy pada sesi ini.

Web: 21 tes lulus, typecheck dan build produksi lulus. Pengujian browser memakai browser dalam aplikasi, bukan Chrome eksternal. Lihat [laporan verifikasi](docs/ui-consistency-verification-2026-10-21.md) untuk cakupan dan batasnya. Tidak membuat transaksi, pembayaran, mutasi stok, atau shift baru saat pemeriksaan. Keranjang uji telah dikosongkan kembali.

Jalankan `pnpm dev` di `/Users/definiteuxd/Documents/POS` bila server lokal berhenti. Pratinjau web di http://localhost:3000, API di 127.0.0.1:4000. `next-env.d.ts` adalah keluaran Next dan sudah berubah ke jalur `.next/dev/types` sebelum pekerjaan UI ini; jangan campurkan perubahan otomatisnya ke commit fitur tanpa memeriksa diff.

Catatan di bawah adalah riwayat sesi terdahulu, bukan status deployment terbaru.

Dokumen ini adalah ringkasan untuk melanjutkan pekerjaan, bukan transkrip lengkap, sesi login, atau backup kode/database. Tidak ada password, token, cookie, atau isi `.env` yang disimpan di sini.

## Lokasi dan konteks

Revisi Posmivo 14 Oktober: identitas lokal memakai Posmivo Coffee & Resto,
logo asli pemilik, hijau hutan #294B38, kanvas putih hangat, dan alamat serta tautan
Maps Cibadak. Nama outlet lokal juga sudah Posmivo Coffee & Resto saat dilanjutkan.
Foto login terbaru yang sudah ada di workspace dipertahankan, tidak diklaim sebagai
foto produk Posmivo. Kontrol input/tombol memakai radius 12px, status tetap pill.
Logo bawaan kini valid pada API, form pengaturan, login, dan navigasi. Pemilik
dapat mengubah nama outlet tanpa mengubah kode atau ID. Struk lama tidak ditimpa.
Perubahan belum di-commit/push/deploy; jangan menganggap tampilan Vercel sudah baru.
Panduan utama diperbarui di docs/design-direction.md.
Penyempurnaan login pagi 14 Oktober: gambar login diperbarui memakai foto
kopi dingin bersusu dari Unsplash (login-coffee.webp) yang relevan dan rapi,
CTA tautan Google Maps pada form login dihapus, dan framing visual diuji pada
desktop, tablet 834px, dan mobile. Seluruh tes dan build lokal lulus.
Sesi ini siap di-commit dan di-push ke repository remote.

Revisi copy login 13 Oktober: petunjuk huruf besar/kecil dihapus. Judul cukup
"Masuk", instruksi cukup satu kalimat, dan bantuan akun dipersingkat. Petunjuk
minimal 8 karakter hanya muncul saat membuat akun pemilik pertama, bukan saat
login. Tombol mata dan peringatan Caps Lock tetap tersedia.

Penyempurnaan terbaru: dashboard diringkas sesuai arahan pengguna agar tetap clean,
kondisi kedai dipindahkan ke samping grafik, dan form login memperoleh eye toggle,
petunjuk kata sandi, serta bantuan akun. Lihat
[catatan verifikasi](docs/dashboard-login-refinement.md). Perubahan ini belum
di-commit/push. Pemeriksaan lanjutan selesai: server lokal kembali berjalan,
login pemilik berhasil, eye toggle bekerja lewat klik dan keyboard, serta layout
dashboard/login diperiksa pada desktop, tablet 834 px, dan ponsel 390 px tanpa
overflow horizontal. Screenshot final dan batas uji tersimpan pada catatan verifikasi.
Peringatan Caps Lock baru diperiksa pada kode; simulasi tombol di browser tidak
mengaktifkan status lock sistem. Tidak ada data transaksi yang diubah.

Pembaruan 13 Oktober: login memakai foto mesin espresso di kiri dan form di kanan,
copy antarmuka disederhanakan, dan Riwayat bahan baku menjadi pilihan utama di atas
Persediaan. Pedoman ada di [bahasa antarmuka](docs/ui-copy.md), bukti dan batas uji
ada di [verifikasi login dan riwayat](docs/login-inventory-verification.md).
Pengguna meminta commit dan push perubahan sesi ini ke `origin/main`.
Status deployment perlu diverifikasi setelah push. Tidak ada perubahan
database, password, pembayaran, atau persediaan.

Pembaruan terbaru: perbaikan Pengaturan (toggle bersama, warna identitas pada seluruh kontrol utama, invalidasi cache, status resep sesuai dependensi) sudah diuji lokal. Bukti dan batas ada di [pemeriksaan Pengaturan](docs/settings-verification.md). Test API kini dijalankan dengan database test terpisah: 18 lulus, tidak dilewati. Tidak ada kredensial dalam catatan ini. Deployment yang lebih lama di bawah adalah riwayat; periksa Git/Vercel untuk commit produksi terkini.

- Root proyek: `/Users/definiteuxd/Documents/POS`. Pengguna meminta semua pekerjaan tetap di sini, tanpa membuat proyek lain.
- Folder mirror ChatGPT di `.codex/.chatgpt-projects/` bukan root aplikasi; `sources/` di sana adalah referensi read-only.
- Aplikasi lokal terakhir diperiksa di `http://localhost:3000/`. README mencatat API di port 4000. Periksa proses saat melanjutkan, jangan menganggap server selalu hidup.
- Proyek merupakan monorepo Coffee Shop Operating System. Fokus sesi terakhir adalah UI web Next.js, bukan implementasi ulang backend.

## Deployment demo produksi

- Repository GitHub private: `https://github.com/auladi691/coffee-shop-operating-system`, branch produksi `main`.
- Aplikasi web: `https://coffee-shop-pos-demo.vercel.app/`.
- API: `https://coffee-shop-pos-api.vercel.app`.
- Web dan API memakai Vercel Hobby. Supabase memakai Free Plan.
- Supabase berada di organisasi terpisah `coffee-shop-pos-demo`, bukan organisasi lama. Project ref: `fnfurogufsnrpmwygjxv`, region Singapore.
- Migrasi database 0000 sampai 0007 dan data demo lokal sudah dipindahkan. Data yang diverifikasi mencakup 49 produk, 49 resep aktif, 313 komponen resep, 62 bahan, serta akun dan data operasional demo.
- API memakai akun database khusus `pos_app` melalui transaction pooler Supabase. Kredensial hanya tersimpan sebagai secret Vercel dan tidak dicatat di repository atau dokumen ini.
- Semua 26 tabel aplikasi memiliki izin baca dan tulis yang diperlukan. Akun tersebut bukan superuser, tidak dapat membuat database, dan tidak dapat membuat role baru.
- Deployment API produksi terbaru memakai commit `89a6d24` dan berstatus Ready setelah variabel database diperbarui.

## Verifikasi produksi 12 Oktober 2026

- `GET /v1/health` pada API dan `/api/health` pada web mengembalikan HTTP 200.
- Status setup auth pada API dan proxy web mengembalikan `initialized: true`.
- Login owner berhasil dan membuka halaman Ringkasan.
- Ringkasan memuat data aktual, satu shift terbuka, 49 dari 49 menu siap dijual, pesanan terbaru, dan status persediaan.
- Halaman Kasir memuat 49 menu dalam 6 kategori. Americano dapat ditambahkan dan dikurangi kembali tanpa membuat transaksi.
- Semua 49 gambar produk selesai dimuat tanpa gambar rusak.
- Viewport tablet 834 x 1112 tidak mengalami horizontal overflow. Lebar dokumen sama dengan lebar viewport.
- Console browser produksi tidak mencatat error selama pengujian.
- Keranjang dikembalikan kosong setelah pengujian. Tidak ada transaksi, pembayaran, atau mutasi stok baru yang dibuat.
- Pemeriksaan lokal lulus: format, TypeScript 5 paket, build 5 paket, dan 7 tugas test. Tiga test dijalankan dan lulus; 17 test operasi database dilewati karena tidak ada `TEST_DATABASE_URL` khusus pada sesi ini.

## Permintaan pengguna yang sedang dikerjakan

Pengguna meminta audit dan redesign berdasarkan 14 mockup POS Bakehouse, kemudian menegaskan bahwa hasil sebelumnya belum sesuai. Gaya yang diminta adalah Clean Soft Minimalism: Urbanist, ruang lapang, permukaan putih/abu muda, bayangan halus, bentuk rounded/pill, dan warna untuk fungsi.

Pengguna mewajibkan Anti Slop. Pilihan mode pada percakapan ini adalah DURING. Ini mencatat pilihan sesi, bukan perubahan preferensi global.

Permintaan paling baru: simpan panduan agar desain konsisten dan simpan konteks sesi ke file Markdown. Pada langkah dokumentasi ini tidak ada perubahan aplikasi atau database.

## Sumber acuan

- [Panduan desain utama](docs/design-direction.md): arah, token, komposisi, dan cara menjaga konsistensi.
- [Catatan verifikasi visual](docs/ui-reference-review.md): bukti pengujian redesign sebelumnya dan batasnya.
- [PRD](docs/PRD.md), [status proyek](docs/STATUS.md), dan [arsitektur](docs/architecture.md): konteks fitur. Baca serta cocokkan dengan kode sebelum menganggap seluruhnya terkini.
- Mockup asli ada di lampiran percakapan. Path clipboard awal memakai folder sementara macOS, belum diarsipkan permanen dalam proyek.

## Revisi visual yang sudah dikerjakan

- Navigasi drawer menggantikan sidebar permanen; tombol Menu membuka dialog, Escape menutup dan mengembalikan fokus.
- Header ringkas menampilkan halaman, outlet, tanggal, dan koneksi. Judul besar tambahan pada kasir dihilangkan secara visual.
- Kategori kasir berbentuk tile berikon dengan jumlah menu aktual, lalu pencarian pill dan grid foto produk.
- Panel tagihan berada di kanan pada desktop/tablet; katalog dan tagihan ditumpuk pada ponsel.
- Baris keranjang memiliki thumbnail, harga, kontrol jumlah, dan total. Catatan/diskon berada di bagian yang bisa dibuka.
- Pilihan makan di tempat mempertahankan nomor meja, jumlah tamu, dan aksi simpan tagihan. Tagihan meja aktif berada di bawah katalog.
- Urbanist lebih ringan, permukaan netral, radius konsisten, dan bayangan tipis diterapkan melalui stylesheet bersama.
- Tabel metode pembayaran diperbaiki agar tidak memaksakan lebar minimum tabel besar pada panel kecil.
- Foto dan data produk yang sudah ada dipertahankan. Foto tersebut bukan aset bakery cutout pada referensi.

## File yang terlibat

| File                          | Peran                                                  |
| ----------------------------- | ------------------------------------------------------ |
| `apps/web/app/page.tsx`       | Shell, header, drawer, navigasi dan ringkasan          |
| `apps/web/app/sales.tsx`      | Kasir, kategori, pencarian, keranjang dan tagihan meja |
| `apps/web/app/styles.css`     | Token, komponen visual bersama dan breakpoint          |
| `apps/web/app/settings.tsx`   | Penyesuaian panel tabel metode pembayaran              |
| `apps/web/app/components.tsx` | Referensi komponen form, dialog dan tabel bersama      |

Worktree bersih sebelum pembaruan catatan deployment ini. Commit aplikasi yang aktif di Vercel adalah `89a6d24`.

## Hasil verifikasi sebelumnya

- Build produksi web dan TypeScript berhasil. Ini hasil sesi redesign sebelumnya, bukan pengujian baru saat menyimpan dokumen.
- Kategori Tea menampilkan 2 produk; pencarian Americano menampilkan 1; kata tanpa hasil menampilkan empty state.
- Uji jumlah Americano: 1 menjadi 2 lalu kembali ke 1, dengan subtotal Rp31.400 menjadi Rp62.800 lalu kembali Rp31.400.
- Pilihan makan di tempat, catatan/diskon, dan panel tagihan meja diuji tanpa menyimpan order baru.
- Seluruh 10 tujuan drawer terbuka. Escape dan pengembalian fokus diuji.
- Viewport kasir 1440, 834, 390, dan 320px tidak membuat root halaman melebar. Kategori/tabel dapat bergulir di dalam areanya.
- Kontras pasangan putih/biru aksi 5,66:1; teks sekunder/kanvas 5,03:1. Ini bukan sertifikasi aksesibilitas seluruh aplikasi.
- Pemeriksaan console terakhir tidak melaporkan error.
- Halaman browser terakhir: Kasir, ukuran viewport dikembalikan ke default. Draft semula tetap Americano 1 item, Rp31.400. Keadaan ini dapat berubah setelah pengguna memakai aplikasi.

Tidak membuat pembayaran, transaksi, atau mutasi stok saat verifikasi visual. Tidak menguji ulang seluruh role, refund, kegagalan jaringan, printer, Android, atau seluruh skenario bisnis.

## Konteks bisnis yang harus dipertahankan

Percakapan sebelumnya mencakup hubungan menu dengan resep aktif, stok dan kedaluwarsa, riwayat penggunaan bahan, shift kasir, tambahan pesanan pada meja yang sama, jumlah tamu, status sudah/belum bayar, serta pembatasan penghapusan pengguna untuk owner. Ini adalah konteks kebutuhan pengguna, bukan klaim bahwa semuanya diverifikasi ulang pada sesi visual.

## Status dan langkah berikutnya

Versi demo produksi sudah online dan alur login owner, Ringkasan, data menu, foto produk, keranjang lokal, serta layout kasir tablet telah diverifikasi. Ini belum berarti semua skenario bisnis dan semua role telah diuji penuh.

1. Lakukan uji penerimaan bersama pengguna atau client pada URL produksi.
2. Uji satu transaksi demo lengkap dengan role cashier bila pengguna mengizinkan pembuatan transaksi baru.
3. Audit mendalam halaman selain Kasir tetap dilakukan per fitur agar hasil dan batas pengujiannya jelas.
4. Siapkan database test terpisah bila 17 test operasi database perlu dijalankan di CI tanpa menyentuh data demo.
5. Perbarui catatan sesi setelah perubahan berikutnya. Jangan menyimpan password, token, cookie, atau isi secret Vercel.

## Pemeriksaan dokumentasi

- Akurasi PASS: ringkasan membedakan implementasi, hasil pengujian terdahulu, kebutuhan historis, dan pekerjaan tersisa.
- Konsistensi PASS: hanya `docs/design-direction.md` menjadi acuan desain utama; nilai token dibandingkan dengan stylesheet.
- Keamanan PASS: dokumen tidak menyalin password, cookie, token, atau konfigurasi rahasia.
- Lingkup PASS: hanya dokumentasi yang berubah pada langkah penyimpanan ini; tidak mengklaim backup atau pemulihan sesi login otomatis.

# 13 Oktober 2026: revisi dashboard dan login

User meminta style lebih dekat referensi. Dashboard dipindahkan ke CSS Module agar tidak tertimpa style `.metrics` global. Kartu lebih ringkas dengan unit di kanan dan growth sejajar; grafik kurva tanpa overshoot, ringkasan grafik, produk terlaris berdasarkan paid orders, dan toggle grafik. Login memakai ilustrasi kopi SVG ringan di panel kiri, form putih kanan; ponsel memakai intro compact.

Build web, typecheck seluruh workspace, 18 tes API dan 8 tes web lulus. Lokal: login owner berhasil, toggle Space bekerja, periode/metrik berfungsi. Tidak ada horizontal overflow pada viewport 390 dan 834. Tampilan desktop telah diperiksa; tablet fisik belum diuji. Warna identitas tersimpan tetap dipakai, bukan diubah menjadi biru secara diam-diam. Preview: `docs/dashboard-redesign-preview.png` dan `docs/login-redesign-preview.png`.

# 25 Oktober 2026: riwayat shift dan laporan sumber dana

Permintaan terbaru adalah membuat riwayat shift setara kebutuhan operasional Moka, mencatat sumber dana aktual (contoh: QRIS BCA), serta membuat halaman laporan lebih jelas. Implementasi saat ini hanya berada di branch lokal dan belum didorong atau dideploy.

Perubahan yang telah dibuat:

- Halaman Shift & kas dipisah menjadi tab `Shift saat ini` dan `Riwayat shift`.
- Setiap shift dapat dibuka menjadi rekap lengkap berisi petugas, outlet, waktu, jumlah transaksi, produk terjual/refund, kas awal, pembayaran tunai, refund tunai, kas masuk/keluar, kas seharusnya, kas aktual, dan selisih.
- Rekap shift memisahkan pembayaran berdasarkan kanal dan sumber dana. Label akun yang pendek seperti `BCA` atau `BRI` ditampilkan sebagai `QRIS BCA`/`QRIS BRI`; EDC mengikuti pola yang sama. Nilai tetap berasal dari akun pembayaran yang dipilih saat transaksi, bukan ditebak dari metode pembayaran.
- Rekap shift menyediakan `Cetak rekap` dan format cetak khusus tanpa navigasi atau dialog aplikasi.
- Laporan penjualan mempunyai panel periode/filter yang jelas, tiga KPI utama, strip rekonsiliasi, tabel menu terjual, tabel sumber pembayaran per akun, waste, dan detail transaksi yang menampilkan sumber dana.
- CSV/XLSX sekarang menyertakan kolom `payment_sources`.
- API baru `GET /shifts/:id` tetap dibatasi organisasi dan outlet aktif.
- Tidak ada migrasi database: `payments.provider_name` yang sudah tersedia menjadi sumber label akun pembayaran.

Verifikasi lokal:

- `git diff --check`, lint seluruh workspace, 116 tes yang tersedia, dan build seluruh workspace lulus. Sebanyak 29 tes integrasi PostgreSQL tetap dilewati karena `TEST_DATABASE_URL` tidak tersedia pada sesi ini.
- Browser lokal tidak mencatat error/warning console.
- Shift saat ini, riwayat shift, detail rekap aktif/tertutup, dan sumber pembayaran diperiksa pada desktop serta viewport iPad 834 × 1194. Dialog tetap dapat digulir dan tidak melebar keluar layar.
- Data demo memperlihatkan pemisahan Kas tunai, QRIS, QRIS BRI, dan QRIS utama. Ini membuktikan pembacaan label akun yang sudah tersimpan; tidak ada transaksi baru dibuat saat verifikasi.

Pekerjaan yang belum dilakukan:

- Belum commit, push, atau deploy ke live.
- Tes integrasi database baru untuk sumber dana dan rekap shift sudah ditambahkan, tetapi baru akan benar-benar berjalan ketika database test terpisah tersedia.
- Printer fisik dan hasil kertas rekap shift belum diuji; print preview browser siap untuk pengujian perangkat.

# 26 Oktober 2026: APK Android demo Posmivo POS

APK demo Android kini dibuat secara lokal untuk presentasi klien, tanpa mengubah
deployment web/API produksi. Paket menggunakan API production langsung
`https://coffee-shop-pos-api.vercel.app`, sehingga tidak membutuhkan alamat API
manual pada tablet.

- Layar masuk native menggunakan keypad PIN enam angka. API secara otomatis
  menyiapkan identitas tablet, menyimpannya di Android Secure Store, lalu
  menentukan pengguna serta perannya dari PIN.
- Nama aplikasi Android diubah menjadi **Posmivo POS**. Paket `com.coffeeshop.pos`
  tetap dipertahankan agar pembaruan berikutnya memasang di aplikasi yang sama.
- Modul printer native berhasil dikompilasi untuk Bluetooth dan LAN. Artefak rilis
  ditandatangani dengan keystore lokal yang tidak dilacak Git.
- APK tersedia di
  `/Users/definiteuxd/Downloads/Posmivo-POS-0.1.0-demo.apk`.
- Build rilis, typecheck mobile, test mobile, dan pemeriksaan `git diff --check`
  lulus. APK telah diverifikasi memakai Android `apksigner` (APK Signature Scheme
  v2) dan Android SDK memeriksa `minSdk 24`, `targetSdk 36`.

Batas pengujian yang masih ada: belum ada tablet terhubung melalui ADB dan belum
ada printer fisik yang dipasangkan, sehingga pemasangan perangkat nyata, login PIN
dengan akun operasional, Bluetooth RPP02N, dan LAN Epson TM-T82X tetap perlu diuji
di tablet target. Tidak ada PIN, token terminal, kata sandi keystore, atau secret
yang dicatat dalam dokumen ini. Perubahan native ini hanya disiapkan secara lokal;
tidak akan di-push atau di-deploy ke Vercel tanpa perintah pemilik.
