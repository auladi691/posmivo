# Posmivo — verifikasi lokal 11 Desember 2026

Status pilot: belum siap (**NO-GO**). Semua transaksi dan akun pada pemeriksaan ini sintetis.

**Pelayan konfirmasi di meja, menu pelanggan seperti Kasir, menu Habis (terbaru):**

| Gerbang | Status |
| :--- | :--- |
| Typecheck & lint | PASS (6/6) |
| `@pos/api` | PASS (147/147) |
| `@pos/web` | PASS (252/252) |
| Audit design system | PASS |
| Build web | PASS (percobaan ulang; percobaan pertama gagal unduh font Google) |
| BrowserOS Neo | PASS |
| Gambar QR per meja | BLOCKED (dependensi `uqr` belum diizinkan) |

- Bukti: `artifacts/ui-verification/self-order-waiter-soldout/`.

**Pesanan mandiri QR meja, bayar sekarang atau nanti (terbaru, menggantikan alur WhatsApp pesanan mandiri):**

| Gerbang | Status |
| :--- | :--- |
| Typecheck & lint | PASS (6/6) |
| `@pos/api` | PASS (146/146) |
| `@pos/web` | PASS (252/252) |
| Audit design system | PASS |
| Build web | PASS |
| BrowserOS Neo (fixture Pro sintetis) | PASS |
| Gambar QR per meja | BLOCKED (menunggu izin dependensi `uqr`) |
| Migrasi `0041` di DB non-uji, printer fisik, APK | NOT TESTED |

- Bukti: `artifacts/ui-verification/self-order-table-qr/`.

**Pesanan mandiri ke kasir, WhatsApp `wa.me`, printer USB/76 mm, tab `Pesanan, meja & stok` (hasil terakhir lokal):**

| Gerbang | Status | Catatan |
| :--- | :--- | :--- |
| Typecheck & lint `@pos/web` | PASS | |
| Tes `@pos/web` | PASS | 252/252 |
| Tes `@pos/api` | PASS | 146/146 |
| Tes `@pos/mobile` | PASS | 103/103 |
| Audit design system | PASS | |
| Build web | PASS | Artefak dibersihkan. |
| BrowserOS Neo | PASS | Lihat rincian di bawah. |

- **BrowserOS Neo:**
  - Alur yang diuji:
    - Popup dan badge pesanan masuk.
    - Tolak dengan alasan.
    - Hubungkan perangkat, lalu terima & bayar tunai.
    - Status pelanggan ditolak dan diterima, termasuk setelah reload.
    - Tautan WhatsApp di struk, rekap shift, dan pesanan pelanggan.
  - Matriks: 1440/1024/768/390 dan landscape 844×390, `overflowX=0`. Terang, Gelap, dan Sistem (mengikuti OS) dengan reload.
  - Bukti: `artifacts/ui-verification/self-order-whatsapp/`.
- **NOT TESTED:**
  - Printer fisik (LAN, Bluetooth, USB).
  - APK di perangkat.
  - Migrasi `0040` di DB selain DB uji.

**Tahap 2 — Audit & perapihan Admin `/platform` (hasil terakhir lokal):**
- **Typecheck & lint:** PASS (`6/6` paket).
- **Audit design system:** PASS (`28` pasangan kontras Light+Dark, `77/77` `!important`).
- **Tes:** `@pos/web` `249/249` PASS (termasuk regresi `invoiceLabels` di `upgrade-panel.test.tsx`). Paket lain tidak berubah sejak Tahap 1 (`551/551`).
- **Build:** `NEXT_DIST_DIR=.next-verify-admin-build pnpm --filter @pos/web build` PASS (artefak dibersihkan).
- **BrowserOS Neo (`http://127.0.0.1:3197` + API `127.0.0.1:4197`, DB sementara dihapus):** PASS setelah perbaikan kartu KPI (bukan lagi pill di dalam kartu, 2 kolom di ponsel, klik menggulir ke bagian terkait), kartu `Antrean masalah` mengikuti isi, nama klien sejajar, badge tagihan berbahasa Indonesia di detail klien, dan `Reset filter` `44px`. Matriks: `1440×900`, `768×1024`, `390×844`, `720×450` (zoom 200%), `overflowX = 0`, tanpa target `< 44px`, Terang/Gelap/Sistem + reload, focus ring terlihat, empat dialog utama. Bukti: `artifacts/ui-verification/admin-audit/`.
- **NOT TESTED:** QRIS asli pemilik (belum diterima), aksi `Cocok & aktifkan`/`Tolak`/penangguhan lewat UI pada putaran ini (sudah tercakup tes API), portrait/landscape perangkat fisik.

**Tahap 1 — Audit & perapihan menyeluruh Aplikasi Web (`apps/web`, hasil terakhir lokal):**
- **Typecheck & lint:** PASS (`6/6` paket).
- **Audit design system (`node scripts/audit-design-system.mjs`):** PASS (`34` berkas acuan, `228` tautan markdown, `28` pasangan kontras Light+Dark, `36` berkas CSS tanpa variabel tak terdefinisi, `77/77` `!important`).
- **Suite tes per workspace (`551/551` PASS):** `@pos/contracts` `61/61`, `@pos/database` `0` tes, `@pos/mobile` `96/96`, `@pos/web` `248/248` (termasuk regresi `payment-form.test.tsx`, `dashboard-analytics.test.tsx`, `settings.test.tsx`), `@pos/api` `146/146` dengan PostgreSQL `coffee_pos_test` (termasuk cek SKU slug `setup-outlet` di `phone-auth.test.ts`).
- **Build:** `NEXT_DIST_DIR=.next-verify-app-build pnpm --filter @pos/web build` PASS (artefak sementara dibersihkan & `apps/web/next-env.d.ts` dipulihkan).
- **BrowserOS Neo (`http://127.0.0.1:3196` + API `127.0.0.1:4196`, DB sementara `pos_app_audit_verify` dihapus):** PASS sesudah perbaikan untuk gating paket Free (`hasBasicSales`, nol `403` `/api/table-orders`, tanpa kartu `Pesanan per tipe` / `Laba kotor Rp 0` / peringatan resep palsu, sakelar `Persediaan` & `Resep` terkunci Pro), pelestarian `Uang tunai diterima` saat re-select metode & kembalian pada `/receipt/[id]`, kartu menu placeholder tidak menimpa judul, modal `Anggota baru` tidak tembus pandang, footer `Pengaturan` tidak menumpuk di atas kontrol, filter `"Semua pembayaran"` utuh, target sentuh `>= 44×44 px`, `0 px` overflow horizontal di `1440×900`, `768×1024`, `390×844`, & `720×450` (zoom 200%), serta tema Terang/Gelap/Sistem. Bukti: `artifacts/ui-verification/app-audit/`.
- **Terkendala lokal (`BLOCKED`):** `apps/web/app/pesan/[outletId]/page.tsx` berizin `root:staff` (perapihan minor `"Makan di tempat"` & `min-h-11` tertunda sampai `chown`).
- **Belum selesai / tetap NO-GO:** Tahap 3 (Website `apps/marketing`), gambar QRIS asli milik pemilik, APK terbaru di MuMu (`127.0.0.1:26688`), dua UI kasir konflik tunai, Resend email nyata, dan laporan Ticket 27.

**Daftar WhatsApp, pembayaran Pro QRIS + screenshot bukti bayar, & notif WA (`a215a34`):**
- **Migrasi DB tes lokal (`0039_pro_qris_proof.sql`):** PASS pada `coffee_pos_test` (`upgrade_invoices.proof_image_url` dan `platform_billing_settings`).
- **Typecheck & lint:** PASS (`6/6` paket).
- **Audit design system (`node scripts/audit-design-system.mjs`):** PASS (`34` berkas acuan, `228` tautan markdown, `28` pasangan kontras Light+Dark, `77/77` `!important`).
- **Suite tes per workspace (`548/548` PASS):** `@pos/contracts` `61/61`, `@pos/database` `0` tes, `@pos/mobile` `96/96`, `@pos/web` `245/245` (termasuk `upgrade-panel.test.tsx`), `@pos/api` `146/146` dengan PostgreSQL `coffee_pos_test` (termasuk skenario QRIS + upload screenshot + review WA di `saas-pilot-operations.test.ts`).
- **Build:** `NEXT_DIST_DIR=.next-verify-qris pnpm --filter @pos/web build` PASS (artefak sementara dibersihkan); `pnpm --filter @pos/marketing build` PASS.
- **BrowserOS Neo (`http://127.0.0.1:3195` + API `127.0.0.1:4195`, DB sementara dihapus):** PASS untuk `/platform` unggah QRIS → `/?daftar=pro` daftar WhatsApp tanpa OTP → buat tagihan QRIS (tanpa input nomor referensi) → unggah screenshot bukti bayar + catatan → pratinjau screenshot & `Cocok & aktifkan` di `/platform` → tombol `Kirim WA ke pemilik (6281277778888)`, plus cek responsif `1440×900` & `390×844` (`overflowX = 0`) dan tema Gelap. Bukti: `artifacts/ui-verification/pro-qris/`.
- **Belum selesai / tetap NO-GO:** gambar QRIS asli milik pemilik belum dimasukkan, APK terbaru di MuMu (`127.0.0.1:26688` menolak koneksi), dua UI kasir konflik tunai, Resend email nyata, dan laporan Ticket 27.

**Pendaftaran & login nomor HP tanpa OTP (`bc0501b`):**
- **Migrasi DB tes lokal (`0038_phone_login.sql`):** PASS pada `coffee_pos_test` (`users.email` nullable, indeks unik `users_phone_key`, constraint `users_contact`).
- **Typecheck & lint:** PASS (`6/6` paket).
- **Audit design system (`node scripts/audit-design-system.mjs`):** PASS (`28` pasangan kontras Light+Dark, `0` variabel CSS tak terdefinisi, `77/77` `!important`).
- **Suite tes per workspace (`546/546` PASS):** `@pos/contracts` `61/61`, `@pos/database` `0` tes, `@pos/mobile` `96/96`, `@pos/web` `244/244` (termasuk `pin-login.test.tsx` dan `workspace-header.test.tsx`), `@pos/api` `145/145` dengan PostgreSQL `coffee_pos_test` (termasuk `apps/api/src/phone-auth.test.ts`: normalisasi HP, constraint DB, daftar tanpa/dengan email, login lokal & `+62`, duplikat HP/email legacy, kuota 40 slot Free penuh, rate limit, profil email opsional, proteksi identifier tunggal, dan login akun email lama). Catatan: `pnpm test` via Turbo terhambat izin `root:staff` di `.turbo/cache/`, sehingga seluruh suite dijalankan langsung per workspace.
- **Build:** `NEXT_DIST_DIR=.next-verify-phone pnpm --filter @pos/web build` PASS (artefak sementara dibersihkan). `@pos/marketing build` BLOCKED lokal karena `apps/marketing/.next/build/package.json` dan `apps/marketing/out/` berizin `root:staff` (tidak ada perubahan di `apps/marketing` sejak `b9b77b3`).
- **BrowserOS Neo (`http://127.0.0.1:3194` + API `127.0.0.1:4194`, tanpa Resend):** PASS pada Desktop `1440×900`, Tablet `768×1024`, Phone `390×844` (`overflowX = 0`), Terang/Gelap/Sistem, `Daftar Free` tanpa OTP → `Siapkan outlet`, login `+62`, `/?daftar=pro` → `Langganan Pro` → `Lanjut siapkan outlet`, `Akun aktif` email opsional & blokir hapus identifier terakhir, serta login/profil akun email lama tanpa HP. Tangkapan layar: `artifacts/ui-verification/phone-login/`.
- **Belum diuji / tetap NO-GO:** APK terbaru di MuMu (`127.0.0.1:26688` menolak koneksi), dua UI kasir konflik tunai, Resend email nyata (belum dikonfigurasi), dan laporan final Ticket 27.

Operasional outlet ini memakai satu tablet kasir, termasuk saat kasir berganti shift. Uji utama: pembayaran pada tablet yang sama tetap tercatat sekali saat internet kembali. Konflik dua perangkat adalah skenario terpisah, di luar penggunaan harian outlet ini.

**Konflik kas ganda (hasil terakhir):** tes API + PostgreSQL di `apps/api/src/offline.test.ts` mencatat satu pembayaran Rp20.000. Replay mendapat `409` sampai Pemilik mengonfirmasi uang kedua telah dikembalikan. Jumlah yang salah ditolak; dua retry sesudah konfirmasi tidak menambah pembayaran atau mutasi stok. Ada satu catatan audit. Menu: Pengaturan → Outlet & perangkat → Penerimaan tunai ganda. Typecheck, lint, 7/7 tugas tes, audit desain dan build web lulus. Dua UI dan APK terbaru belum diverifikasi; ADB fixture `127.0.0.1:26688` menolak koneksi.

### Susulan — checkout QR dan kapasitas tiga outlet

- **Respons konfirmasi QR hilang, terminal Android (tes JS): PASS.** Untuk tablet yang sudah disiapkan, permintaan konfirmasi kasir online disimpan sebelum dikirim; setelah restart, `Coba sinkronkan` memakai kunci transaksi yang sama. Respons dari server memperbarui snapshot lokal. Suite mobile: 96/96. Belum bukti dua UI dengan konflik uang tunai riil; jika pelanggan sudah membayar, jangan membuat pembayaran pengganti.

- **Cold start MuMu: sesi lanjut; katalog Free gagal pada APK lama.** Kedua port fixture dilepas sebelum force-stop dan launch. [Layar Kasir terbuka tanpa login ulang, tetapi katalog kosong](../artifacts/ui-verification/local-pilot/free-resumed-no-products.png). Dua produk tersedia saat online. Filter lokal menerima `starter` tetapi melewatkan `free` tanpa resep. Filter kini memakai `hasBasicSales`; tes terminal 19/19 lulus. Rekomendasi: lanjutkan sesi kasir terakhir, login baru dan pindah akun tetap online sesuai `docs/OFFLINE_OPERASIONAL_2026-11-01.md`. Port dipulihkan tanpa menghapus antrean. Uji APK hasil perbaikan dicatat terpisah.
- **BrowserOS Neo, tambahan:** `/dev/design-system` pada server development: kontrol Terang/Gelap/Sistem bekerja dan tidak ada overflow horizontal pada 390/720/768/1440 CSS px (Sistem mengikuti OS gelap). Kasir dan Pesanan terbuka di empat lebar tersebut; Shift terbuka di 390/720/768. Tombol Shift tidak ditemukan langsung pada navigasi 1440 di percobaan ini. Antrean tunai kini tersedia di layar Pesanan untuk izin `sales.create`; alur dari UI sampai buku pembayaran belum dinyatakan lulus.
- **Gerbang setelah perubahan:** typecheck, lint, audit desain, build web standar dan suite workspace lulus. Run pertama memiliki tiga timeout di `platform.test.ts` ketika ada build bersamaan; run ulang tanpa build paralel: API 137/137, workspace 7/7 tugas. Timeout tidak diubah.

- **PASS, API + PostgreSQL.** Konfirmasi pesanan mandiri memakai checkout Kasir dalam transaksi yang sama. Dua porsi dengan resep 10 g/porsi @ Rp50/g mencatat HPP Rp1.000, satu mutasi −20 g dan satu pembayaran Rp44.000; konfirmasi berikutnya ditolak 409. Bukti: `apps/api/src/saas-pilot-operations.test.ts` (2/2). Cakupan kasir lewat UI dan cetak fisik terpisah.
- **PASS, beban singkat lokal.** `TEST_DATABASE_URL=<URL DB uji lokal> pnpm --filter @pos/api exec tsx ../../scripts/local-outlet-load.ts`. Satu organisasi, tiga outlet, tiga shift, hingga sembilan permintaan HTTP paralel. 96 penjualan, 96 retry dengan kunci asal, 96 laporan. DB akhir: 32 pembayaran senilai Rp640.000 di setiap outlet. 288/288 berhasil dalam 5,21 detik (55,3 permintaan/detik). p50/p95/p99 dalam ms: jual 104/494/715; retry 106/490/720; laporan 20/106/312. Proses Node gabungan API + pembangkit beban: CPU rata-rata 34,3% satu inti, RSS terukur tertinggi 228,4 MiB; PostgreSQL, web dan OS di luar angka tersebut. **VPS Rp50.000/bulan: belum terbukti layak.** Data pendek ini tidak mengukur beban sepanjang shift, riwayat besar, total RAM server atau margin.
- **PASS terbatas, BrowserOS Neo.** Login `/platform`, `/undangan-pemilik`, `/offline`, menu publik `/pesan/[outletId]` dengan outlet sintetis dan beranda marketing: selisih lebar dokumen terhadap viewport 0 px pada 390, 720, 768 dan 1440 CSS px. Pengukuran lebar saja tidak menguji zoom browser, aksesibilitas, atau persistensi. `/dev/design-system` sengaja 404 pada build produksi; login POS berada di `/`, bukan `/masuk`.
- **Belum lulus pilot:** antrean pesanan mandiri lewat UI kasir, konflik lewat dua UI sampai resolusi Pemilik, cold start PIN offline, matriks lengkap tampilan admin/POS dan MuMu, email nyata serta praktik satu shift dengan printer fisik. Tiga alternatif simbol ada di `.scratch/brand-candidates/`; simbol aktif tidak diganti.

**Uji susulan MuMu, 11 Desember:** PASS untuk transaksi tunai bawa pulang offline pada terminal yang sudah disiapkan. Dari Beranda, Pemilik membuka shift Rp100.000, lalu menjual Kopi UAT Rp20.000. Setelah kedua port web/API dilepas dari ADB, Snack UAT Rp15.000 dibayar tunai. [Kasir menampilkan menunggu sinkronisasi](../artifacts/ui-verification/local-pilot/tablet-offline-snack-pending.png); DB saat itu hanya memuat pembayaran Rp20.000. APK dihentikan, port dipulihkan, lalu APK dibuka lagi. `scripts/fixture-lost-response.mjs` menjatuhkan respons sukses `/v1/offline/replay` sesudah commit dan meneruskan respons retry. PostgreSQL memuat tepat satu pembayaran Rp15.000 dan satu Rp20.000; [Beranda menampilkan dua tagihan lunas, Rp35.000](../artifacts/ui-verification/local-pilot/tablet-after-replay.png). Printer fisik dan cold start dengan PIN offline tidak termasuk bukti ini.

| Area | Status | Bukti dan batas |
|---|---|---|
| Perbaikan layout Beranda APK & penyelarasan `DESIGN.md` bergaya Apple (warna Posmivo) | PASS (MuMu WebView 95 landscape/Light + BrowserOS Neo Desktop/Tablet/Phone/Zoom 200%, Terang/Gelap/Sistem + audit & 530 tes) | `DESIGN.md` disusun ulang mengikuti struktur `DESIGN-apple.md` sambil mempertahankan warna Velodrome, tipografi Geist, dan tema Light/Dark/System. Penyebab utama hilangnya padding & melubernya elemen di WebView 95 diperbaiki lewat `apps/web/postcss-unwrap-layers.cjs` (menghapus 46.971 bom spesifisitas `:not(#\#)`, menurunkan CSS chunk dari 1,00 MB menjadi 578 KB), `apps/web/app/velodrome-hig.css` (`100vh` + `@supports (height: 100dvh)` + `:not([data-home-dock])`), dan `apps/web/app/dashboard.module.css` (menghapus posisi absolut `:has(.pkMark)`). MuMu WebView 95: [atas](../artifacts/ui-verification/local-pilot/home-v2-top.png), [tengah](../artifacts/ui-verification/local-pilot/home-v2-mid.png), [bawah](../artifacts/ui-verification/local-pilot/home-v2-bottom.png), [akhir](../artifacts/ui-verification/local-pilot/home-v2-end.png), dan cek regresi Kasir [cashier-v2-check.png](../artifacts/ui-verification/local-pilot/cashier-v2-check.png). BrowserOS Neo memverifikasi padding kartu 24 px (desktop/tablet) & 16 px (ponsel), jarak kontrol ke kartu 24 px, `overflowX: 0`, dock tidak menimpa isi, `Tampilan: Terang | Gelap | Sistem` langsung aktif & bertahan setelah reload, dan focus ring keyboard `#a78bfa` di Dark mode. MuMu portrait & perangkat fisik: NOT TESTED. |
| Rekonsiliasi setelah replay, MuMu + PostgreSQL | PASS | [CSV per tagihan](../artifacts/ui-verification/local-pilot/reconciliation.csv): `K-F51AB385FE92` memuat 1 item, 1 pembayaran Rp15.000 dan 1 mutasi bahan −10 g. Pembayaran tagihan Kopi yang awalnya terbuka dilakukan belakangan, khusus untuk uji konflik. |
| Konflik pembayaran antarperangkat | PASS pada MuMu + klien API terpisah | Tablet membuka pembayaran Kopi Rp20.000, lalu koneksinya diputus. Klien kedua dengan sesi dan ID perangkat sendiri melunasi tagihan tersebut. Kasir tablet mencatat tunai pada tagihan lama. Setelah tersambung, [Data perangkat menunjukkan satu pembayaran perlu ditinjau](../artifacts/ui-verification/local-pilot/conflict-review-online.png); `S-653C6CDAF2CE` tetap memiliki satu pembayaran Rp20.000. Setelah restart, [pindah outlet ditolak](../artifacts/ui-verification/local-pilot/conflict-switch-blocked.png). Catatan konflik sintetis dipertahankan untuk rekonsiliasi pemilik; penyelesaian manual dan dua tablet fisik NOT TESTED. |
| Draf setelah restart APK | PASS | Dua Snack UAT Rp30.000 [sebelum](../artifacts/ui-verification/local-pilot/draft-before-restart.png) dan [sesudah](../artifacts/ui-verification/local-pilot/draft-after-restart.png) force-stop dan cold start; diverifikasi dengan membuka Kasir kembali. |
| Ganti outlet dari Kasir, Pemilik via email | PASS setelah perbaikan | Sebelumnya [sesi berakhir](../artifacts/ui-verification/local-pilot/outlet-switch-session-expired.png). Respons 401 kasir kini tidak menghapus cookie sesi pengganti. Uji ulang dari tombol outlet: [outlet B, keranjang kosong dan shift belum dibuka](../artifacts/ui-verification/local-pilot/outlet-b-cart-empty.png); kembali ke [outlet A, draf Rp30.000 dan shift aktif](../artifacts/ui-verification/local-pilot/outlet-a-draft-restored.png). |
| Kartu produk dalam APK, MuMu WebView 95, Terang, landscape | PASS untuk nama/harga dua produk contoh | [Tampilan akhir](../artifacts/ui-verification/local-pilot/cashier-webview95-final.png). Keterangan berada di bawah gambar pada permukaan solid. Fixture memakai gambar pengganti; badge jumlah pada kartu Snack berdekatan dengan bintang favorit. Build web kompatibilitas lokal, APK shell 0.3.8 (16) yang sama. Gelap/Sistem, portrait, produk berfoto, kasir pada tablet fisik: NOT TESTED pada putaran ini. Typecheck, lint, audit desain, build kompatibilitas dan 530 tes lulus; log `$TMPDIR/opencode/posmivo-cashier-final.4ASp/`. |
| Impor menu desktop, BrowserOS Neo, tema awal | PASS | Manajer masuk di `http://127.0.0.1:3176`. Menu & resep → Kelola data → Impor Excel. Berkas berkolom Harga/Nama menu/SKU/Status/Kategori menampilkan Outlet Utama, dampak semua outlet Kedai Contoh, 1 tambah dan 0 resep berubah. Sesudah Simpan, tabel menampilkan Es teh audit, QA-00042, Rp19.000, Aktif. |
| Impor API PostgreSQL | PASS | `apps/api/src/data-transfer.test.ts`: konfirmasi berkas berbeda 409; dua konfirmasi satu preview memberi 200/409; ekspor diimpor kembali, SKU numerik berformat `00000` dan SKU otomatis terjaga. Termasuk penolakan Kasir serta retry dengan kunci sama. |
| Undangan Free API | PASS | `apps/api/src/platform.test.ts`: sebelum perbaikan dua undangan untuk slot terakhir sama-sama 200. Setelah perbaikan 200/409. Undangan kedaluwarsa melepas slot, penerbitan ulang harus mendapatkan slot, undangan yang masih aktif dapat diperbarui ketika penuh. |
| Typecheck, lint, audit design system, build | PASS | Workspace pnpm; `website/` berada di luar workspace. Log lokal `$TMPDIR/opencode/posmivo-pilot.A3Yt8P/` dan `$TMPDIR/opencode/posmivo-retest.BqOcIj/`. |
| Test | PASS | `pnpm test --concurrency=1`: Web 240, API 135, Android/JS 94, kontrak 61 (530). Run sebelumnya gagal pada timeout hook platform dan alur shift, diikuti 409 shift masih terbuka. Run ulang API memakai satu worker, tanpa menaikkan timeout atau menghapus skenario. Log kedua run: `$TMPDIR/opencode/pilot-otp-retest.EMhssM/{test,workspace-final}.log`. |
| Pendaftaran dan pemulihan email, fixture | PASS terbatas | BrowserOS Neo: Daftar Free, kirim kode ke inbox sintetis, konfirmasi, lalu formulir Siapkan outlet. API PostgreSQL: batas lima percobaan, satu akun dari dua konfirmasi serentak, setup tersimpan, shift diblokir sebelum setup, dan sesi lama dicabut saat pemulihan. Pengiriman email nyata BLOCKED; perjalanan BrowserOS sampai transaksi pertama NOT TESTED. |
| Restore PostgreSQL 17 lokal | PASS | Dump 176 KiB, restore 1,88 dtk ke `pos_restore_1796949924`. Jumlah dan checksum cocok untuk organisasi (1), outlet (1), order (51), item (93), pembayaran (48), shift (8), kas (0), ledger stok (130). Dump lokal: `$TMPDIR/opencode/posmivo-restore.hjc41N/fixture.dump`. Pemulihan eksternal belum diuji. |
| Beban API lokal | PASS | `node scripts/fixture-sale-load.mjs "$TMPDIR/opencode/posmivo-fixture-3175.json" http://127.0.0.1:4175`. Satu outlet; 12 putaran, tiap putaran penjualan tunai, retry dengan ID/kunci sama, laporan dan ekspor paralel. p50/p95 (ms): jual 45/112; retry 44/114; laporan 20/51; ekspor 22/53. ID, kembalian, dan seluruh respons retry cocok. Bukan uji putus jaringan, sync Android, beberapa outlet atau sepanjang shift. |
| APK MuMu tablet: build, instalasi, login email | PASS | Varian `offlineUat` 0.3.8 (16), `com.posmivo.pos.offlineuat`, arm64-v8a. Build satu worker Kotlin in-process selesai 11m21s. Instalasi baru tanpa menimpa paket lain. Android 12, WebView 95.0.4638.74, landscape 1280×800. Login Manajer mencapai Beranda Outlet Utama melalui WebView, web produksi lokal (ADB 3175 ke host 3176), API fixture 4175. [Layar masuk](../artifacts/ui-verification/local-pilot/tablet-uat-login.png). |
| Navigasi tablet — Terang, WebView 95 | PASS pada build kompatibilitas; FAIL pada build standar | [Sebelum](../artifacts/ui-verification/local-pilot/tablet-uat-manager-webview95.png): navigasi menumpuk. `POSMIVO_LEGACY_WEBVIEW=1 pnpm --filter @pos/web build` mengompilasi cascade layers Velodrome yang diabaikan WebView 95. [Sesudah](../artifacts/ui-verification/local-pilot/tablet-uat-manager-fixed.png): navigasi tampil dan tombol Buka kasir membuka [Kasir](../artifacts/ui-verification/local-pilot/tablet-uat-cashier.png). Belum ada pemilihan build otomatis. CSS gzip agregat semua chunk naik 117.206 menjadi 131.133 byte pada build kompatibilitas. Kontras nama/harga terhadap foto produk di WebView 95 belum lulus; jangan anggap seluruh tampilan tablet sudah lolos. |
| APK tanpa koneksi ke fixture, cold start tanpa persiapan PIN | PASS | Setelah dua pemetaan port fixture diputus khusus emulator ini, shell membuka layar masuk, menyatakan PIN belum bisa dimuat, dan menawarkan muat ulang. [Bukti](../artifacts/ui-verification/local-pilot/tablet-uat-disconnected.png). Kedua pemetaan port sudah dipulihkan. Pembayaran, replay dan akses PIN pada terminal yang sudah disiapkan belum diuji lewat APK. |
| Printer fisik, MuMu ponsel, tema Gelap/Sistem, WCAG lengkap, offline end-to-end | NOT TESTED | Gerbang statis dan tes JS tidak mewakili perangkat atau penilaian aksesibilitas manual. |
| Website pemasaran dan demo, desktop BrowserOS Neo | PASS untuk alur lokal | Aplikasi terpisah `apps/marketing`, ekspor statis pada `127.0.0.1:3193`. Klik Coba satu shift; Buka shift, Catat pesanan, Terima tunai, Cocokkan laci, Shift selesai dan Ulangi demo. Klik Daftar Free dari beranda membuka dialog pendaftaran email di kasir fixture (`localhost:3192`). Poster berasal dari screenshot MuMu sintetis. Typecheck, lint, audit design system, build dan 530 tes workspace lulus; log `$TMPDIR/opencode/marketing-verify.yebKi5/`. |
| Website: matriks aksesibilitas dan perangkat; kandidat logo, splash, self-order, antrean pendaftaran dan tagihan upgrade | NOT TESTED | Belum lulus end-to-end. Batas 40 pada undangan yang sudah bekerja belum mencakup antrean pendaftaran publik. |
| VPS Rp50.000/bulan dan margin pilot | NOT TESTED | Angka laptop tidak membuktikan kapasitas VPS, biaya bantuan, atau margin. |

Perubahan produk: `apps/api/src/modules/{data-transfer,platform}.ts`, `apps/web/app/data-transfer.tsx`, `apps/web/app/platform/{platform-clients,client-detail}.tsx`, `packages/contracts/src/index.ts`. Pengujian: `apps/api/src/{data-transfer,platform}.test.ts`, `scripts/fixture-sale-load.mjs`, `turbo.json`.

Jangan gunakan `localhost` beda port untuk mengisolasi cookie sesi dua fixture. Port bukan bagian dari cakupan cookie. Saat pengujian dengan dua fixture, pratinjau pada port 3175 menerima 401. Pengujian lewat build lokal pada `127.0.0.1:3176`, API 4175, berhasil. Tidak ada staging Git, commit, push, PR atau deploy.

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
