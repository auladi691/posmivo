# Audit UI Posmivo

Tanggal audit: 22 November 2026  
Mode: After (audit read-only), dilanjutkan dengan perbaikan F-01–F-11 atas perintah pengguna — lihat §15  
Cakupan: web UI source, desain dan kontrak akses; inspeksi runtime pada route publik, showcase lokal, dan 10 layar operasional setelah login lokal. Audit awal read-only; perbaikan berikutnya hanya menyentuh source web/kontrak dan dokumen desain, tidak ada perubahan API/DB produksi.

## Ringkasan eksekutif

Struktur aplikasi punya 10 area kerja sebagai tab internal pada `/`, komponen mobile lokal dipakai luas, dan token mencakup light/dark, breakpoint, safe area, fokus, serta reduced motion. Temuan paling penting: acuan visual antar dokumen bertentangan, warna teks putih pada nav oranye gagal AA untuk teks normal berdasarkan token, wrapper form V8 tidak meneruskan semantik required/error ke input, radio group switcher tidak menerapkan pola keyboard radio, dan izin `sales.void` kasir bertentangan dengan dokumen produk.

Runtime dijalankan dengan `pnpm --filter @pos/web exec next dev --webpack -p 3101` dan API lokal `pnpm --filter @pos/api dev` di `http://127.0.0.1:4000`. Login dilakukan lewat BrowserOS (akun `User-1, Pemilik`), dan 10 layar operasional diukur pada viewport 320/360/390/768/834/1024/1194/1440 px. Showcase `/dev/design-system` memiliki overflow nyata pada viewport 320/390 px (scrollWidth 678 px); klaim "tidak overflow" pada laporan sebelumnya salah dan dibatalkan. Showcase bukan rute operasional. Layar operasional pada 320 px punya overflow kecil pada dua area: Persediaan (4 px pada baris alat) dan Jejak aktivitas (7 px pada tombol "Tampilkan aktivitas lagi"); pada 360/390 px keduanya rapi. Zoom browser asli, keyboard end-to-end, tema gelap/outlet accent, dan Web Vitals belum diuji.

## 1. Inventaris

### Route dan area

| Permukaan | Jenis | Bukti |
|---|---|---|
| `/` | Shell aplikasi, login, dan 10 tab internal | `apps/web/app/page.tsx:488-499,1013-1025,2092-2115` |
| `/offline` | Struk offline/fallback | `apps/web/app/offline/page.tsx:11-24` |
| `/receipt/[id]` | Struk pelanggan/tiket | `apps/web/app/receipt/[id]/page.tsx:28-33` |
| `/dev/design-system` | Showcase dev-only | `apps/web/app/dev/design-system/page.tsx:12-17` |
| `/api/[...path]`, `/api/offline-shell` | API/proxy, bukan halaman UI | `apps/web/app/api/[...path]/route.ts:116-119`; `apps/web/app/api/offline-shell/route.ts:13-18` |

Tab: Ringkasan, Kasir, Pesanan, Shift & kas, Menu & resep, Persediaan, Laporan, Tim & akses, Pengaturan, Jejak aktivitas (`page.tsx:488-499`). Pilihan tab diatur dalam React; tidak mengubah URL (`page.tsx:1066-1097`).

### Sistem UI

- Token primitif dan semantik berada di `design-tokens.css` dan `v8-tokens.css`; brand outlet runtime dikelola `brand-theme.ts` (`globals.css:6-13`; `brand-theme.ts:5-38,237-260`). Palet aktif dari `v8-tokens.css:167-208,358-402`.
- V8 punya 13 modul TSX dan ekspor bersama (`components/v8/index.ts:1-63`). UI lokal operasional juga memakai `app/components.tsx`, `mobile-primitives.tsx`, `select-control.tsx`, dan komponen lokal lain.
- Peta duplikasi button/select/overlay/badge/skeleton tercatat di `design-system/COMPONENT_SYSTEM.md:20-28`. Ini risiko pemeliharaan, bukan bukti bug tampilan.
- Enam CSS utama berjumlah 18.846 baris dalam snapshot audit: `styles.css` 12.238, `app-pages.css` 1.613, `app-shell.css` 983, `cashier-pilot.css` 1.132, `mobile-v4.css` 2.272, `v8-components.css` 608. Perintah verifikasi: `wc -l` pada file tersebut. Inventaris dokumen berbeda (`COMPONENT_SYSTEM.md:18`), lihat F-03.

## 2. Fase 1: acuan dan konsistensi

Dokumen `DESIGN.md` menetapkan Bakehouse Crisp POS × Vivid Orange, kanvas `#F6F6F6`, teks `#0B0C0D`, dan dials ENERGY 2 / RHYTHM 2 / MOTION 2 (`DESIGN.md:3,9-23`). Tetapi `SPEC_APLIKASI.md` masih menyebut Warm Document × Pill dengan kanvas `#f5f3f2` dan primary ink `#191919` (`docs/SPEC_APLIKASI.md:15-18`). `COMPONENT_SYSTEM.md` menyatakan Warm Document × Pill di bagian status, lalu menerangkan primary ink hitam/putih sebagai arah final (`design-system/COMPONENT_SYSTEM.md:3,55-80`). Riwayat di `DESIGN.md:75-78` juga menyebut Warm Document × Pill disetujui. **F-01** mencatat konflik ini; jangan menyimpulkan arah pemilik tanpa klarifikasi.

Acuan komponen menyebut primary ink hitam/putih, tetapi V8 `V8Button` memakai `--primary` dan token aktif `#C84B04` (`COMPONENT_SYSTEM.md:67-73`; `components/v8/button.tsx:22-35`; `v8-tokens.css:167-177`). Sidebar CSS menampilkan active state netral menurut token saat ini, sedangkan mobile menggunakan warna `--mobile-nav-active-bg`. Pilihan gaya utama belum konsisten dengan dokumentasi komponen.

Temuan dokumentasi tambahan:
- `COLORS.md:15-22,32-73` masih mendeskripsikan warna biru dan neutral/ink, berlawanan dengan palet oranye aktif pada `DESIGN.md:20-23` dan `v8-tokens.css:167-186`.
- `TYPOGRAPHY.md:5-10,25-29` menyebut Manrope serta penggantian ke Plus Jakarta Sans; layout memuat Inter, Plus Jakarta Sans, Instrument Serif (`layout.tsx:14-49`). Font Instrument Serif hanya ditemukan pada deklarasi token dalam audit statis; biaya transfer aktual tidak diukur.
- `DESIGN.md:44` menyebut panel 300 ms/sheet 340 ms, sejalan dengan CSS (`v8-tokens.css:92-98`), namun `lib/v8/motion.ts:7-18,40-51` memakai nilai JS berbeda dan `MOTION.md:5-11` mencampur sumber/nilai. `report-trend-chart.tsx:140-153` mempertahankan fade 140 ms saat reduced motion, sementara token CSS diatur 0 ms (`v8-tokens.css:702-718`). **F-07**.
- `globals.css:6-7` memuat kedua token file pada layer base. Ada token yang tumpang tindih; perbandingan statis subagent menemukan 123 nama berulang dan 16 nilai berbeda di blok root pertama. Contoh gradient hero dan nav glass memiliki deklarasi berbeda (`design-tokens.css:247-255,187-195`; `v8-tokens.css:151,293-294`). Runtime cascade bergantung urutan import; belum dibuktikan sebagai bug visual. **F-08**.
- Angka ukuran CSS pada `COMPONENT_SYSTEM.md:18` sudah usang dibanding snapshot saat audit. **F-03**.

## 3. Fase 2: komponen bersama

Komponen adaptif mobile (`MobileTopAppBar`, sheet, filter/search/date) digunakan nyata pada beberapa area. V8 exports lebih luas, namun pemakaian production terpusat pada ThemeSwitcher, LocaleSwitcher, menu lebih, toast viewport dan provider. V8 buttons, form controls, cards/KPI, table, dialogs, tabs sebagian besar tampil di showcase/test, bukan halaman operasional produksi (inventaris JSX oleh subagent; contoh showcase `apps/web/app/dev/design-system/showcase-client.tsx:288-318,433-500,580-737`).

Perbedaan sistem ini perlu diperlakukan sebagai utang pemeliharaan, bukan alasan migrasi massal tanpa persetujuan. `COMPONENT_SYSTEM.md:46-53` sendiri menandai konsolidasi sebagai draft menunggu persetujuan.

## 4. Fase 3: hierarki dan navigasi

Desktop memakai sidebar berkelompok, tablet dock, ponsel tiga tujuan utama plus Lainnya (`page.tsx:1741-1798,2118-2164`; `app-shell.css:264-304,635-669,769-816`). Route disaring berdasar permission, feature, offline, dan role waiter (`page.tsx:1433-1444`). Tab berisi layar internal sehingga URL tidak membedakan layar; deep link/refresh ke tab tertentu belum tersedia menurut implementasi navigasi (`page.tsx:1066-1097`).

Peran waiter dibatasi ke cashier/orders dan tidak memerlukan pembayaran; ini cocok dengan matriks akses (`page.tsx:1435-1444,1636-1639`; `ROLE_ACCESS_AND_NOTIFICATIONS.md:9-23`).

**F-02, prioritas tinggi, izin void kasir bertentangan dengan acuan.** Spesifikasi menyatakan kasir tidak punya void/refund secara default (`SPEC_APLIKASI.md:41`; `ROLE_ACCESS_AND_NOTIFICATIONS.md:20`). Default permission cashier justru menyertakan `sales.void` (`packages/contracts/src/access.ts:35-42`); UI menampilkan void untuk order queued jika izin itu ada (`apps/web/app/sales.tsx:4159-4166`), dan API mengizinkan tindakan jika permission terpenuhi (`apps/api/src/modules/sales.ts:1274-1294`). Ini konflik antara aturan yang terdokumentasi dan default runtime. API tetap melakukan pemeriksaan permission. Jangan ubah perilaku tanpa keputusan pemilik.

Catatan gate shift: nav Shift tidak memiliki feature key (`page.tsx:492`), sedangkan filter hanya menguji feature saat key tidak kosong (`page.tsx:1435-1439`). API gate shifts terlihat pada pembuatan shift, sementara daftar/tutup perlu ditinjau bila feature dinonaktifkan (`apps/api/src/modules/sales.ts:1045-1048,1085-1087`, bukti subagent). Perlu definisi apakah flag mematikan seluruh area.

## 5. Fase 4: matriks layout/responsif

Source menyediakan breakpoints phone `<768`, tablet `768–1199`, desktop `≥1200`, aturan 359 px, serta tablet cashier reflow (`app-shell.css:264-304,635-669,769-803`; `cashier-product-card.module.css:204-223`; `styles.css:10169,10205-10251`). Viewport mendukung `viewportFit: cover`, dan safe-area dipakai pada dock/sheet (`layout.tsx:51-56`; `app-shell.css:652-665,894-907`). Teks CSS memakai rem, tidak ditemukan `font-size` literal px di 27 CSS app/module yang dipindai. `meta text-scale` ada (`layout.tsx:148-150`).

| Viewport | Bukti runtime | Batas |
|---|---|---|
| 320×800 | Ringkasan/Pesanan/Shift/Laporan/Tim/Pengaturan: scrollWidth = 320. Persediaan: 324 (4 px), Jejak aktivitas: 327 (7 px) | Persediaan 4 px, Jejak 7 px (F-10) |
| 360/390 px | Semua 10 layar: scrollWidth = 360/390, tanpa overflow halaman | Target kecil Kasir 38 px (F-11) |
| 768×1024 | Ringkasan/Shift/Laporan: 768. Pesanan 768/s9, Menu 768/s3 | Target kecil Kasir/Pesanan |
| 834×1194 | Ringkasan/Shift: 834/s1. Pesanan 834/s9, Menu 834/s3 | Target kecil Kasir/Pesanan |
| 1024×768 | Ringkasan: 1024/s0. Pesanan 1024/s8, Menu 1024/s2 | Target kecil Kasir/Pesanan |
| 1194×834 | Ringkasan/Shift: 1194/s0. Pesanan 1194/s8 | Target kecil Kasir/Pesanan |
| 1440×900 | Ringkasan: 1440/s2. Kasir 1440/s5, Pesanan 1440/s10, Menu 1440/s4 | Target kecil Kasir/Pesanan |
| Zoom 200% | Approksimasi viewport 720/640: semua layar scrollWidth = viewport, tanpa overflow | Zoom browser asli & pinch belum diuji |

**F-04**, prioritas sedang, overflow showcase dev pada viewport 320/390 px. Setelah emulasi viewport yang benar, halaman `/dev/design-system` mempunyai scrollWidth 678 px pada viewport 320/390 px; elemen terluar yang melampaui viewport ialah `.v8-glass-stage` lebar ±664 px, dan tombol dalam nav adaptif memiliki posisi kanan di luar viewport. Pengukuran langsung dilakukan via DOM bounds/scrollWidth di browser. CSS halaman showcase mengatur konten demo lebar tetap untuk contoh navigasi/table; tidak mewakili rute operasional. Temuan dibatasi hanya pada showcase dev.

**F-10**, prioritas sedang, overflow horizontal minor pada dua layar operasional di 320 px. Pengukuran DOM scrollWidth pada viewport 320×800 menemukan `Persediaan` 324 px (4 px lebih lebar) dan `Jejak aktivitas` 327 px (7 px lebih lebar). Sumber pada Persediaan: baris tab/status `.tabs.statusFilter.inventoryTabs.mtaSubTabs` dan `.mtaSecondaryToolRow` lebarnya 308 px dengan left 16, sehingga ujung kanan 324 px; tombol `.actionMenuTrigger` ikut terdorong. Sumber pada Jejak: tombol `.button` "Tampilkan 30 aktivitas lagi (267 tersisa)" lebar 334 px, left −7, right 327. Kedua elemen masih terlihat dan dapat digulir, tetapi menggeser kanvas halaman 4–7 px. Pada 360/390/720/640 px kedua layar tidak overflow. Delapan layar lain tidak overflow pada 320–1440 px.

**F-11**, prioritas rendah, target sentuh 38 px pada keranjang Kasir. Pada viewport 390 px, tombol `.itemNoteButton` (Catatan) dan tombol Kurangi/Tambah kuantitas terukur 38×38 px, di bawah acuan 44 px; enam tombol terlihat untuk dua item. Ini target nyata (bukan elemen hias). Checkbox Persediaan yang sempat tampak 24×24 sebenarnya dibungkus `label.inventoryCheckbox` berukuran 44×44, jadi targetnya memenuhi acuan; angka 163 adalah hitungan `<input>` dalam, bukan kegagalan tap target. `select-control_native` 1×1 pada Kasir adalah kontrol native yang disembunyikan secara visual, bukan target.

## 6. Fase 5: konsistensi visual dan konten

Pengukuran kontras WCAG dihitung dari nilai hex token menggunakan luminance sRGB. `#FFFFFF` pada `#FA5F05` = **3.13:1**, gagal 4.5:1 untuk teks normal; `#FFFFFF` pada `#C84B04` = **4.70:1**. Token mobile active foreground/background adalah putih/oranye (`v8-tokens.css:180-181`), dipakai `.navDrawer .navItem.active` dan `.bottomNavItem.active` (`app-shell.css:247-251,845-849`). **F-05, prioritas tinggi:** pasangan token active nav tidak memenuhi AA untuk teks ukuran normal. Runtime tema terang mengonfirmasi computed style: `.bottomNavItem.active` 11px/700 dan `.navItem.active` 14px/600 sama-sama `rgb(255,255,255)` pada `rgb(250,95,5)` (`#FA5F05`), rasio 3.13:1; keduanya bukan "large text". Blok dark (`v8-tokens.css:377-378`) memakai pasangan token identik, sehingga rasio yang sama berlaku secara statis; runtime dark dan outlet accent belum diukur.

Arah visual oranye dijelaskan sebagai identitas di `DESIGN.md:3,20-28`; keberadaan gradient bukan otomatis masalah. Namun sumber desain lain berbeda. Token category pastel perlu diuji per kombinasi setelah penetapan sumber palet final. Produk kasir dibekukan: tidak ada perubahan dilakukan; penilaian foto/kartu visual runtime tidak dapat dibuat dari sesi ini.

## 7. Fase 6: aksesibilitas

Fondasi ada: global focus ring (`globals.css:127-138`), token target sentuh 44 px (`design-tokens.css:155-159`), tab keyboard roving focus (`components/v8/tabs-segmented.tsx:38-59`), dialog native dengan label, Escape dan restore focus (`components/v8/overlay-dialog-sheet.tsx:86-100`; `app/dialog-focus.ts:3-22`), forced-colors/contrast overrides parsial (`v8-tokens.css:730-738`; `styles.css:9462-9480`). Ukuran sentuh diukur sebagian: tombol Catatan/Kurangi/Tambah keranjang Kasir 38×38 px (F-11), label checkbox Persediaan 44×44 px; kontrol pada state modal/sheet lain belum disisir.

**F-06, prioritas tinggi, relasi aksesibel form wrapper tidak tersambung.** `V8FormField` menghasilkan ID untuk label/hint/error, tetapi memberikan `children` apa adanya; required hanya menampilkan `*`, dan error `<p role="alert">` tidak direlasikan ke input lewat `aria-describedby`/`aria-errormessage` (`components/v8/form-controls.tsx:29-68`). Input V8 hanya meneruskan `aria-invalid` dari prop `invalid` (`:78-134`). Jika digunakan bersama, label wrapper menunjuk ID yang belum tentu sama dengan kontrol anak; diperlukan audit consumer sebelum menilai setiap field produksi.

`ThemeSwitcher` dan `LocaleSwitcher` menetapkan `radiogroup`/`radio` (`components/v8/navigation.tsx:51-78,112-150`) tetapi semua tombol berpotensi masuk tab order dan tidak ada handler panah/roving tabIndex pada komponen tersebut. Ini tidak mengikuti interaksi radio group APG; verifikasi keyboard runtime belum dijalankan. Forced-colors memiliki override di sejumlah area saja, belum ada bukti cakupan semua control.

## 8. Fase 7: motion

Reduced motion tersedia di token CSS, stylesheet global, dan sebagian motion/react. Nilai CSS dan JS berbeda, dan chart reduced-motion masih fade 140 ms (`report-trend-chart.tsx:140-153`; `v8-tokens.css:702-718`; `lib/v8/motion.ts:7-18,40-51`). F-07 dokumentasikan drift; ini mismatch spesifikasi, bukan klaim gangguan pengguna tanpa runtime.

## 9. Fase 8: performa dan stabilitas

Route operasional memakai dynamic import (`page.tsx:135-154`), dashboard chart dipisah (`dashboard-chart.tsx:15-24`), gambar produk default lazy/async (`product-image.tsx:22-30`), dan polling berhenti saat dokumen tersembunyi (`page.tsx:374-380`). Tidak ada pengukuran bundle, network, CPU, Web Vitals, atau memory. Jangan menyatakan skor performa.

Server Next lokal berhasil compile dengan webpack dan mengembalikan HTTP 200; API lokal aktif di `127.0.0.1:4000` dan login berhasil (`User-1, Pemilik`). Karena itu status koneksi, shifts, dashboard, catalog, table-orders, notifications, dan print-agent/status dapat diamati secara read-only. Tidak ada transaksi, shift close, atau cetak fisik yang dibuat. Build production dan test tidak dijalankan; performa (bundle/network/CPU/memory/Web Vitals) tidak diukur.

## 10. Fase 9: locale dan teks

Toggle locale tersedia. Namun formatter operasional pada `app/lib.ts:15-38` memakai `id-ID` tetap; chart laporan/dashboard juga memakai formatter/label Indonesia (`report-trend-chart.tsx:93-113`; `dashboard-analytics.tsx:168-187`). Translation key fallback ke Indonesian jika key EN kosong (`lib/v8/i18n/context.tsx:102-123`). Ini membuat tampilan English berpotensi campuran bahasa dan angka; **prioritas sedang**. Cakupan seluruh string operasional belum dihitung.

## 11. Fase 10: kebersihan kode UI

- Sistem V8 dan legacy tumpang tindih. `styles.css` 12.238 baris dan terdapat 152 `!important` dalam semua app CSS yang dihitung statis; 152 adalah jumlah literal, tidak dengan sendirinya membuktikan bug.
- `design-tokens.css` dan `v8-tokens.css` sama-sama mendeklarasikan token dasar. Banyak nilai berulang; sebagian berbeda. Drift perlu dikurangi setelah pemilik menentukan source of truth, bukan refactor audit ini.
- Legacy scan awal `modern-web-guidance` memberi 14 peluang statis, termasuk array-copy sebelum sort/reverse. Ini daftar heuristik, bukan temuan defect; tidak dimasukkan sebagai rekomendasi prioritas tanpa verifikasi kebutuhan/browser.
- Shadcn dipakai terbatas pada tooltip menurut inventaris `COMPONENT_SYSTEM.md:14-18`; konsolidasi telah ditandai draft dan butuh persetujuan (`:46-53`).

## 12. Kartu nilai per layar

Skor 1–5 adalah penilaian heuristik dari kelengkapan kebutuhan yang tampak di source dan cek runtime terbatas, bukan UX score yang terukur. Semua 10 layar operasional dibuka dan diukur (scrollWidth/target) pada viewport 320–1440 px; 360/390 px dan approksimasi zoom (720/640) juga dicek. Interaksi data, keyboard, screen reader, tema gelap/outlet accent, dan zoom browser asli belum dijalankan.

| Layar | Skor | Nilai & bukti source | Batas / catatan |
|---|---:|---|---|
| Ringkasan | 4/5 | KPI/tren, rentang, export CSV, alert operasi (`page.tsx:2340-2361`; `dashboard-analytics.tsx:361-439`; `dashboard-operations.tsx:45-64`) | Rentang custom dibatasi 90 hari (`dashboard-analytics.tsx:365-383`) |
| Kasir | 5/5 | Pencarian/kategori, cart, checkout, split payment; antrean order offline (`sales.tsx:1399-1476,1537-1645,2785-2831,856-865`) | Pembayaran tertahan saat offline; tombol catatan/qty 38 px (F-11); tidak diuji live |
| Pesanan | 4/5 | Queue/table/history, filter/sort, fulfillment (`sales.tsx:2962-3048,3050-3068`) | Date filter dikecualikan untuk role operasional (`sales.tsx:2996-3004`) |
| Shift & kas | 4/5 | Buka/tutup, cash movement, rekap, riwayat (`sales.tsx:4332-4454,4576-4665,4755-4805`) | Riwayat tanpa date/search filter terlihat |
| Menu & resep | 4/5 | Filter kategori/status, sort, resep/varian/add-on (`stock.tsx:220-260,450-599,617-733`) | Daftar tidak menampilkan saldo stok |
| Persediaan | 4/5 | Status low/empty/expired, filter/sort, penerimaan/mutasi (`inventory.tsx:121-173,307-359,1332-1364`) | Riwayat punya page size 20; overflow 4 px di 320 px (F-10); tap target checkbox 44×44 memenuhi acuan |
| Laporan | 5/5 | Filter tanggal/metode, export, sales/profit reconciliation (`settings.tsx:321-385,401-435,466-573,703-750`) | Rentang maks 366 hari |
| Tim & akses | 4/5 | Cari/filter role, hitung status/PIN, edit anggota/izin (`settings.tsx:835-898,973-1036,1267-1303`) | Tidak tampak filter status aktif/PIN |
| Pengaturan | 4/5 | Identitas, struk/printer, pembayaran, fitur, outlet/perangkat (`settings.tsx:2934-2978,3041-3059,3230-3260,3938-4004`) | Banyak tab; konsistensi save flow perlu runtime |
| Jejak aktivitas | 4/5 | Cari, filter action, sort, detail, incremental load (`settings.tsx:4137-4184,4367-4458`) | Tidak tampak date range/export; overflow 7 px di 320 px (F-10) |
| Login | 4/5 | PIN/email, retry/loading/error, alternate login (`pin-login.tsx:46-89,147-215,236-257`) | Backend auth lokal tersedia; login email berhasil di BrowserOS |
| Struk | 4/5 | Customer receipt/production ticket, station, print controls (`receipt/[id]/page.tsx:46-63,72-103,145-217`) | Data printer/API tidak diuji |
| Offline | 4/5 | Queue pending/failed/conflict, retry/remove/sync (`offline-queue.ts:3-18,66-81,121-154`; `cashier-draft.ts:4-5`) | Cakupan penuh mode offline belum diverifikasi |

## 13. Batas verifikasi

- Source/docs diperiksa untuk web; API dibaca pada jalur permission reversal dan diamati lewat request read-only. Database, Android APK/WebView, printer fisik, pembayaran, autentikasi produksi tidak diuji.
- Next.js dev server dijalankan dengan webpack di localhost:3101; API lokal aktif di 127.0.0.1:4000. Login dilakukan dengan akun `User-1, Pemilik`; 10 layar operasional diukur pada viewport 320/360/390/768/834/1024/1194/1440 px. Tidak ada transaksi, tutup shift, atau cetak fisik.
- BrowserOS menguji route login, offline fallback, showcase, dan semua tab operasional. Showcase overflow nyata pada 320/390 px (F-04). Layar operasional overflow kecil pada Persediaan (4 px) dan Jejak aktivitas (7 px) di 320 px (F-10); delapan layar lain rapi.
- Tidak diuji: mode data empty/loading/error pada tiap screen, tema gelap/outlet accent computed contrast, keyboard end-to-end, screen reader, target sentuh di semua state/halaman modal, safe area perangkat nyata, zoom browser asli, browser selain Chromium, build/test/lint/typecheck, Web Vitals.
- Tidak ada perubahan pada aset/foto produk Kasir yang dibekukan.

## 14. Urutan perbaikan

1. **F-02, tinggi:** pemilik putuskan kebijakan `sales.void` kasir; samakan SPEC, role matrix, default permission dan perilaku UI/API. Pertahankan permission checks API.
2. **F-05, tinggi:** ganti foreground active nav ke token yang memenuhi 4.5:1 untuk teks normal, lalu cek light/dark dan outlet accent. `#C84B04` pada putih terukur 4.70:1; jangan anggap semua override setara.
3. **F-06, tinggi:** perbaiki kontrak `V8FormField` dan consumer agar ID/label/hint/error/required/invalid benar-benar tersambung; tambah test aksesibilitas terarah.
4. **F-01, tinggi:** pemilik tetapkan satu arah visual source of truth. Sinkronkan DESIGN, SPEC, COMPONENT_SYSTEM, COLORS, TYPOGRAPHY dan mockup; jangan migrasi tampilan sebelum keputusan.
5. **F-04, sedang:** perbaiki overflow khusus `/dev/design-system` pada 320–390 px, atau tandai navigasi/frame demo sebagai horizontal scroller yang dibatasi. Uji ulang viewport.
6. **F-10, sedang:** perbaiki overflow 4 px pada Persediaan (`.tabs.statusFilter.inventoryTabs.mtaSubTabs`/`.mtaSecondaryToolRow`) dan 7 px pada Jejak aktivitas (tombol "Tampilkan 30 aktivitas lagi") di 320 px; pastikan kanvas tidak bergeser. Uji ulang 320 px.
7. **F-07/F-08/F-03, sedang:** satukan motion token/dokumentasi, kurangi token declaration overlap dengan urutan ownership yang eksplisit, dan perbarui hitungan dokumentasi CSS.
8. **Locale, sedang:** audit string dan formatter ketika EN aktif; pastikan angka, tanggal dan label chart sesuai locale yang dipilih.
9. **F-11, rendah:** perbesar tombol Catatan/Kurangi/Tambah keranjang Kasir ke ≥44 px tanpa mengubah ilustrasi produk yang dibekukan.
10. Lanjutkan runtime: peran selain Pemilik, tema gelap & outlet accent, keyboard, zoom browser asli, state empty/loading/error. Jangan membuat transaksi produksi untuk audit.

## Temuan bernomor untuk pilihan

1. **F-01, tinggi:** dokumen desain visual bertentangan.
2. **F-02, tinggi:** permission void kasir berbeda dari spesifikasi.
3. **F-03, rendah:** ukuran CSS pada inventaris dokumentasi usang.
4. **F-04, sedang:** showcase dev overflow pada viewport 320/390 px (scrollWidth 678 px).
5. **F-10, sedang:** overflow 4 px pada Persediaan dan 7 px pada Jejak aktivitas pada viewport 320 px.
6. **F-05, tinggi:** active nav putih/oranye token gagal AA untuk teks normal.
7. **F-06, tinggi:** wrapper V8 form tidak menghubungkan required/hint/error ke kontrol anak.
8. **F-07, sedang:** motion tokens, implementasi JS, dan dokumen tidak selaras; chart masih fade saat reduced motion.
9. **F-08, sedang:** dua token files punya banyak nama berulang dan sebagian nilai berbeda.
10. **F-09, sedang:** formatter dan string Indonesia tercampur saat locale EN.
11. **F-11, rendah:** tombol Catatan/Kurangi/Tambah di keranjang Kasir 38×38 px, di bawah acuan 44 px.

Layar operasional, API auth, printer, APK, dan akses produksi: **tidak seluruhnya terverifikasi** (F-04 terbatas showcase dev; zoom browser asli, tema gelap/outlet accent runtime, keyboard, dan state error/empty/loading belum diuji). Perbaikan atas temuan tercatat di §15.

---

## 15. Tindak lanjut: perbaikan F-01–F-11

Semua perubahan bersifat lokal pada branch `feat/revamp-pill-2026-11`. Tidak ada `git add`/`commit`/`push`, PR, deploy, atau perubahan remote. Foto/ilustrasi produk Kasir yang dibekukan tidak disentuh.

| Temuan | Status | Perubahan | Bukti / catatan |
|---|---|---|---|
| F-01 | Selesai (dokumen) | `docs/SPEC_APLIKASI.md` §2, `COMPONENT_SYSTEM.md`, `COLORS.md`, `TYPOGRAPHY.md`, `MOTION.md`, `NAVIGATION.md`, dan log `DESIGN.md` diselaraskan ke "Bakehouse Crisp POS × Vivid Orange"; bagian Concept C/Warm Document ditandai superseded | Tidak ada migrasi tampilan; dokumentasi mengikuti runtime yang sudah berjalan |
| F-02 | Selesai, **perubahan default perlu persetujuan pemilik** | `sales.void` dihapus dari default `cashier` di `packages/contracts/src/access.ts`; test izin diperbarui | Sesuai `SPEC_APLIKASI.md` §4 dan matriks akses. Pemeriksaan permission API di `apps/api/src/modules/sales.ts` tidak diubah; owner/manager tetap bisa void; role kustom dapat memberi izin ini |
| F-03 | Selesai | Hitungan CSS di `COMPONENT_SYSTEM.md`/`TYPOGRAPHY.md` diperbarui: styles 12.238, app-pages 1.613, app-shell 983, cashier-pilot 1.132, mobile-v4 2.274, v8-components 608, 9 module CSS; jumlah `!important` dihitung ulang | Diukur dari file saat ini |
| F-04 | Selesai, **terverifikasi runtime** | Semua grid demo showcase memakai `grid-cols-1` pada base (`minmax(0,1fr)`), sehingga stage tidak lagi memaksa lebar max-content | `scrollWidth` = 320/390/1440 px sesuai viewport (sebelum: 678 px); `.v8-glass-stage` kini 292 px pada 320 px |
| F-05 | Selesai, **terverifikasi runtime** | `--mobile-nav-active-bg` → `#c84b04`, fg `#ffffff` di light/dark/accent | Computed token `#c84b04`; pill aktif `rgb(200,75,4)`; putih di atasnya 4,70:1 (lolos AA teks normal) |
| F-06 | Selesai | `V8FormField` kini meng-clone satu child kontrol dan meneruskan `id`, `required`, `aria-invalid`, `aria-describedby`, `aria-errormessage`; label/hint/error memakai ID yang sama | Typecheck/build/test lolos. Belum diuji dengan screen reader atau kombinasi child majemuk di luar showcase |
| F-07 | Selesai | `V8_DURATION` JS disamakan dengan CSS (press 0,15; panel 0,30; sheet 0,34); chart tidak lagi fade 140 ms saat reduced motion; `MOTION.md` diperbarui | Belum diukur ulang dengan `prefers-reduced-motion` di browser |
| F-08 | **Sebagian** | Aturan kepemilikan token ditulis di header `design-tokens.css` dan `v8-tokens.css`; duplikat `--mobile-nav-active-*` dihapus dari file primitif | Tumpang tindih lain masih ada; konsolidasi penuh ditunda karena urutan cascade dua file berisiko bagi UI operasional. Perlu refactor terpisah + regresi visual |
| F-09 | Selesai (formatter) | `rupiah`/`number`/`date` di `apps/web/app/lib.ts` memakai formatter per locale (`id-ID`/`en-US`) berdasarkan `document.documentElement.lang`, cache per locale | Locale diubah I18nProvider; fallback `id` saat SSR. Belum ada audit menyeluruh untuk string hardcode di semua halaman |
| F-10 | Selesai (statik) | `.mtaSecondaryStack` memakai `grid-template-columns: minmax(0,1fr)`; tombol "Tampilkan 30 aktivitas lagi" memakai `max-w-full whitespace-normal text-center` | Akar overflow 4 px ialah grid track auto yang mengikuti max-content; 7 px ialah `.button` `white-space: nowrap`. Belum diukur ulang di 320 px karena sesi login tidak tersedia di browser pengujian |
| F-11 | Selesai (statik) | `.itemNoteButton` dan `.quantity button` di `cashier-pilot.css` dinaikkan 38 px → 44 px | Target sentuh kini memenuhi acuan; tidak ada perubahan pada gambar produk |

### Verifikasi otomatis setelah perbaikan

- `pnpm --filter @pos/contracts test`: **55/55 lulus** (6 file).
- `pnpm --filter @pos/web test`: **211/211 lulus** (39 file).
- `pnpm --filter @pos/web typecheck` dan `pnpm --filter @pos/web lint`: lulus.
- `pnpm --filter @pos/web build` (`next build`): **lulus**, 5 halaman statis, 6 route dinamis.
- Runtime showcase setelah perbaikan: lebar viewport = `scrollWidth` pada 320/390/1440 px; token nav aktif terverifikasi (`#c84b04`/`#ffffff`).

### Risiko residual

1. F-02 mengubah default izin kasir untuk organisasi baru. Jika pemilik ingin perilaku lama, kembalikan `'sales.void'` pada array `cashier` dan test terkait — API tetap memeriksa izin apa pun keputusan yang diambil.
2. F-08 belum selesai: 123 nama token masih dideklarasikan di dua file; konsolidasi perlu urutan ownership yang diuji per tema.
3. F-10/F-11 belum diukur ulang dengan login; verifikasi statik + build lolos, tetapi pengukuran DOM 320 px perlu diulang saat sesi tersedia.
4. Zoom browser asli, tema gelap, fokus keyboard, dan state empty/loading/error belum diuji setelah perbaikan.