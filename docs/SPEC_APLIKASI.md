# Spesifikasi Aplikasi Posmivo

> Status: acuan tunggal spesifikasi produk-teknis. Rincian desain visual ada di `DESIGN.md` + `design-system/`; rincian akses di `ROLE_ACCESS_AND_NOTIFICATIONS.md`; rincian cetak di `THREE_PRINTERS.md`.

---

## 1. Ringkasan produk

**Posmivo** (*Modern, Innovative, Versatile, Optimized*) adalah platform Point of Sale untuk kedai/kuliner yang berjalan di tiga permukaan: **Web (Next.js)** sebagai aplikasi utama, **API (Fastify)** sebagai backend, dan **APK Android (`com.posmivo.pos`)** sebagai shell WebView + agen cetak. Dirancang multi-organisasi, multi-outlet, multi-peran, dan **tahan offline** — kasir tetap bisa mencatat transaksi saat internet putus dan menyinkronkan setelah pulih.

Pengguna utama: Pemilik/Manajer (dashboard, laporan, pengaturan), Kasir (kasir, pembayaran, shift), Staf produksi (pesanan masuk, tiket), Pelayan (pesanan meja).

## 2. Prinsip desain & kualitas

- **Arah visual aktif (Velodrome)**. Seluruh Foundations, 8 kategori komponen, 12 state, dan interaksi mengikuti sistem **Velodrome** dengan dukungan penuh mode **Terang**, **Gelap**, dan **Sistem** (default `Sistem`), tipografi tunggal **Geist**, aksi primer kontras tinggi, aksen **lime** (`#9DBF3A` / `#C5D94A` dengan teks gelap) dan **lavender** (`#7A5CD6` / `#A78BFA`), kartu radius `24px`, serta kontrol pill `999px`. Acuan tunggal bersama: [DESIGN.md](../DESIGN.md) dan [design-system/components.md](../design-system/components.md).
- **Apple HIG sebagai disiplin**: hierarki lewat ukuran/berat, satu aksi primer per layar, feedback tiap aksi, Escape/klik-luar menutup panel, focus ring selalu terlihat di Light dan Dark, Dynamic Type via `meta text-scale` (tipografi rem penuh).
- **Filter antislop** (`.agents/skills/`): tanpa em dash, tanpa statistik/testimoni palsu, kontras WCAG 2.2 AA terukur, state empty/loading/error wajib, nol overflow di seluruh matriks viewport.
- **Matriks uji wajib**: [quality/device-matrix.md](../quality/device-matrix.md) dan [quality/theme-verification.md](../quality/theme-verification.md) (ponsel/tablet/desktop portrait & landscape, zoom `200%`, fokus keyboard, target sentuh >= `44px`, safe area, Light/Dark/System, ID+EN).

## 3. Arsitektur

Monorepo pnpm + Turbo, lima workspace:

| Paket | Teknologi | Isi |
| --- | --- | ---|
| `@pos/contracts` | TypeScript + Zod | Skema bersama klien-server: peran/izin, saluran order, target cetak (`availablePrintTargets`), kontrak brand, offline |
| `@pos/database` | PostgreSQL + Drizzle | Skema (32 tabel), 24 migrasi SQL |
| `@pos/api` | Fastify (`/v1/*`) | Auth/session/PIN, katalog, sales, reports, printing, notifications, offline, admin, data-transfer, health |
| `@pos/web` | Next.js App Router + Tailwind + motion/react | UI operasional, service worker `posmivo-*`, proxy `/api/*` → API |
| `@pos/mobile` | Expo + Kotlin (`com.posmivo.posprinter`) | WebView shell + agen cetak Bluetooth SPP / ESC-POS TCP |

**Aliran request**: bearer token + `Idempotency-Key` untuk mutasi yang bisa diulang → API validasi sesi → membership → permission → feature flag → service menulis perubahan domain **dan audit event dalam satu transaksi**.

**Boundary tenant**: `organization_id` batas tenant; data operasional selalu punya `outlet_id`. Role tidak ditanam di user — akses lewat `memberships`.

## 4. Peran, izin, dan navigasi

Lima peran: **Pemilik, Manajer, Kasir, Staf, Pelayan**. Matriks lengkap di `ROLE_ACCESS_AND_NOTIFICATIONS.md`; inti:

- **Pemilik/Manajer**: semuanya (Manajer terbatas sesuai izin untuk tim/pengaturan/audit).
- **Kasir**: kasir + pembayaran + diskon + shift/kas + sajikan; **tidak** laporan, kelola menu, void/refund (default).
- **Staf**: siapkan pesanan (`queued → preparing → ready`), stok (jika diberi izin), tiket produksi.
- **Pelayan**: buat/kirim pesanan (`orders.create`) + baca katalog + sajikan — **tanpa** akses pembayaran/shift (`sales.create` dipisah sengaja).

Prinsip: menyembunyikan tombol bukan pembatasan; **setiap tindakan divalidasi ulang di API**. Default tab saat login mengikuti peran (Kasir → kasir, Pelayan/Staf → pesanan, lainnya → ringkasan). Navigasi ringkas ponsel maksimal 4 tujuan + "Lainnya".

## 5. Modul fungsional

### 5.1 Autentikasi & perangkat
- Login **email + Argon2id** dan login **PIN 6 digit** per terminal (`pinCredentials`, `pinTerminals`).
- Sesi: access token pendek + refresh/session token di-hash, dapat dicabut per perangkat (`sessions`, `devices`).
- Endpoint auth: `/setup`, `/me`, `/logout`, `/auth/terminal`, `/auth/terminals`, `/auth/terminals/:id/revoke`, `/team/:id/pin`.

### 5.2 Multi-outlet & shift
- Outlet berganti langsung dari sidebar (`memberships` menentukan pilihan); semua query operasional terikat outlet aktif.
- **Shift & kas**: buka/tutup shift dengan kas awal, catat kas masuk/keluar, rekap dicetak; status shift tampil di topbar (pill) dan menahan aksi kasir bila belum sesuai.
- Peringatan "shift hari sebelumnya belum ditutup" tampil di dashboard.

### 5.3 Kasir
- Katalog pil kategori + grid kartu produk (foto beku dari AGENTS), pencarian, stepper bulat ±; kerja penuh tanpa reload.
- Keranjang: nama pelanggan, catatan per item, opsi produk, promo/diskon, pajak & biaya layanan sesuai pengaturan.
- Jenis pesanan: **dine-in (meja)** dan **takeaway**; tagihan meja aktif bisa disimpan dulu, dibayar sebagian, lalu dilunasi.
- Pembayaran: tunai (kembalian dihitung), QRIS/EDC via mitra, pembayaran split; status `open → paid`, `sync_status` untuk offline.
- Struk pelanggan + tiket produksi otomatis mengikuti aturan cetak (§8).

### 5.4 Pesanan
- Tampilan ganda: **grid kartu** (default, ala referensi) dengan daftar item, ring umur pesanan (<24 jam, ambang warna 20/45 menit), total, aksi berpasangan — dan **tabel** dengan pill toggle Kartu/Tabel.
- Filter status (Semua/Menunggu/Disiapkan/Siap diambil), search, rentang tanggal, ekspor CSV.
- Alur fulfillment: `queued → preparing → ready → served` dengan izin per peran.
- Detail pesanan: item + harga, rincian pembayaran per metode, tautan struk, bahan tercatat, cetak per tujuan, pembatalan transaksi (reversal).

### 5.5 Katalog & resep
- Produk + SKU, kategori, harga, status aktif/arsip, opsi (Pilihan), Hot/Ice.
- **Resep**: bahan + qty per produk versi tersimpan pada order — sumber konsumsi stok.
- Pemetaan kategori → area cetak (Bar/Dapur) di Pengaturan; satu kategori satu area.

### 5.6 Persediaan
- Sumber kebenaran: **movement ledger immutable**; saldo dari materialized balance yang bisa direkonsiliasi.
- Batch dengan kedaluwarsa, stok minimum + peringatan, area penyimpanan (Dapur/Bar), stok masuk + penyesuaian, riwayat bahan baku.
- Penjualan menghasilkan consumption movement dari resep versi order.

### 5.7 Laporan
- Penjualan lunas, penjualan bersih (setelah diskon), laba kotor (dikurangi biaya bahan), tren harian, sumber pembayaran (tunai/QRIS/EDC/mitra), menu terlaris.
- Periode cepat (hari ini/7/30) + rentang kustom, ekspor CSV, cetak PDF.

### 5.8 Tim, pengaturan, audit
- **Tim & akses**: undang/atur anggota + peran + PIN terminal.
- **Pengaturan**: profil kedai (nama, alamat, Maps, logo, warna aksen per outlet — legacy di-migrate ke ink), template struk & printer (mode stations/combined, tiga sakelar otomatis, tujuan per kategori), pembayaran/pajak/diskon, fitur operasional, outlet & perangkat (lepaskan/hapus perangkat dengan konfirmasi sinkronisasi offline).
- **Jejak aktivitas**: audit trail semua aksi sensitif (actor, outlet, target, metadata, IP, user agent) dengan filter + detail.

### 5.9 Notifikasi
- Pusat notifikasi popover (non-modal) dengan tab Semua/Belum dibaca/Perangkat, sinkronisasi 10 detik, toast untuk item baru, notifikasi sistem browser opsional per tablet, nada hanya untuk prioritas tinggi dan diopt-in.
- Distribusi per peran mengikuti matriks; aktor tidak menerima notifikasi aksinya sendiri; peringatan stok/kedaluwarsa/perangkat selesai otomatis saat pulih.

### 5.10 Offline
- `POSMIVO_OFFLINE_OPERATIONS=1` mengaktifkan mode transaksi offline: ID dibuat client (UUID), waktu client/server terpisah, status sync eksplisit (`pending/synced/failed/conflict`), Idempotency-Key mencegah duplikasi.
- Antrean offline tampil sebagai badge koneksi di topbar; detail perangkat + sinkronisasi di popover koneksi.

## 6. Data model (32 tabel PostgreSQL)

- **Tenant & identitas**: organizations, outlets, users, roles, permissions, rolePermissions, memberships, sessions, devices, pinCredentials, pinTerminals, featureFlags, auditLogs
- **Katalog**: categories, products, productOptions, ingredients, recipes, recipeItems
- **Persediaan**: inventoryBatches, inventoryMovements
- **Transaksi**: orders, orderItems, payments, reversals, idempotencyRecords, offlineWorkspaces
- **Operasional**: shifts, cashMovements, notifications
- **Cetak**: printAgents, printJobs

## 7. API (Fastify `/v1/*`)

| Area | Endpoint utama |
| --- | ---|
| Auth | `GET /setup`, `GET /me`, `POST /logout`, `GET/POST /auth/terminal`, `POST /auth/terminals/:id/revoke`, `PUT /team/:id/pin` |
| Sales | CRUD pesanan, tagihan meja (`/table-orders`), pembayaran, fulfillment, `POST /sales/:id/print`, ekspor CSV |
| Catalog | produk, kategori, opsi, resep, arsip |
| Inventory | batch, movement, penyesuaian, riwayat |
| Reports | ringkasan, tren, sumber pembayaran, ekspor |
| Printing | status agen (`/print-agent/status`), antrean per tujuan, claim/retry |
| Notifications | daftar, unread, read, read-all |
| Offline | workspace + antrean sinkronisasi |
| Admin/Data-transfer | manajemen organisasi, ekspor/impor |
| Health | `/api/ready` (web probe) |

Aturan API: validasi Zod dari `@pos/contracts`, pemeriksaan permission per tindakan, idempotensi untuk mutasi ulang, audit event dalam transaksi yang sama.

## 8. Cetak — tiga tujuan

| Tujuan | Perangkat | Isi | Pemicu otomatis |
| --- | --- | --- | ---|
| Pelanggan | Bluetooth kasir 58 mm | Menu, harga, diskon, pajak/layanan, pembayaran, kembalian | Lunas berhasil |
| Bar | Bluetooth (bisa sama dengan kasir) | Hanya item kategori minuman; meja/pelanggan/catatan, tanpa harga | Pesanan tersimpan |
| Dapur | LAN/Wi-Fi ESC-POS 80 mm | Hanya item kategori makanan/snack, tanpa harga | Pesanan tersimpan |

- Pemetaan kategori menentukan target (`availablePrintTargets`), bukan tebakan nama item; area tanpa item tidak dicetak.
- Per tujuan: kunci idempotensi, claim, status, retry, notifikasi sendiri; kegagalan dapur tidak membatalkan pelanggan/bar.
- Cetak manual dari Pesanan/struk tanpa dialog browser (`POST /sales/:id/print`); **wajib agen APK aktif** — antrean server bukan bukti kertas keluar.
- Kertas fisik **belum diuji**; all unit/integration hijau (dokumen THREE_PRINTERS.md).

## 9. UI/UX & design system

- **Shell adaptif**: desktop `>= 1200px` (sidebar mengambang `.vdSidebar` di kiri), tablet `768–1199px` (floating liquid glass dock + `TabletMorePopover`), ponsel `< 768px` (floating liquid glass dock + `MobileMoreMenuSheet` berisi outlet, grid menu ikon tanpa kotak, dan pengatur tampilan). Transisi antar-tab memakai View Transitions API (fallback instan).
- **Topbar & Hero**: pada Beranda memakai hero foto fluted-glass hijau full-bleed yang menyatu ke kanvas; pada halaman operasional lain memakai topbar polos `.vdTopbar` yang ringkas.
- **Popover & Overlay**: `V8Dialog`, `V8ConfirmDialog`, `V8BottomSheet`, `V8SideSheet` (drawer kanan desktop/tablet ke bottom sheet mobile), `V8Popover`, dan `Tooltip`.
- **Katalog komponen kanonik (8 kategori + 12 state)**: Actions, Form & Input, Navigation, Data Display, Overlay, Feedback, Filter & Search, Layout di `apps/web/components/design-system/index.ts`. Showcase live: `/dev/design-system`.
- **Tema dan warna**: Web mendukung penuh **Terang (`light`)**, **Gelap (`dark`)**, dan **Sistem (`system`, default)** melalui `ThemeProvider` (`apps/web/lib/design-system/theme.tsx`) dan token semantik Velodrome di `apps/web/app/tokens.css`. Bahasa ID/EN dan Tampilan dapat dipilih di Pengaturan tanpa tombol Simpan. Tipografi memakai satu keluarga **Geist** (`rem`).
- **Login**: Latar fluted-glass hijau penuh dengan kartu akses PIN/Email mengambang yang adaptif pada mode Light dan Dark.
- Acuan lengkap: [DESIGN.md](../DESIGN.md), [BRAND_GUIDELINES.md](../BRAND_GUIDELINES.md), [design-system/components.md](../design-system/components.md), [design-system/navigation.md](../design-system/navigation.md), [design-system/design-tokens.md](../design-system/design-tokens.md), dan [design-system/themes.md](../design-system/themes.md).

## 10. Keamanan

- Argon2id untuk password; token pendek; refresh token hashed & revocable per device.
- Secret tidak masuk repositori; koneksi DB tidak dibawa ke client.
- Audit trail untuk aksi sensitif dengan actor/outlet/target/metadata/IP/UA.
- Permission divalidasi di API untuk setiap tindakan, tidak cukup menyembunyikan UI.

## 11. Environment & deployment

| Variabel | Fungsi |
| --- | ---|
| `DATABASE_URL` | Koneksi PostgreSQL |
| `JWT_SECRET` | Secret token (≥48 karakter acak di produksi) |
| `WEB_ORIGIN` | Origin publik web (HTTPS di produksi) |
| `API_URL` | URL internal API untuk proxy Next.js (default `http://127.0.0.1:4000`) |
| `POSMIVO_OFFLINE_OPERATIONS` | `1` = mode transaksi offline tablet |
| `EXPO_PUBLIC_WEB_URL` | URL WebView APK |

- Dev memakai `pnpm dev` (API :4000 dan web :3000). Rilis Posmivo aktif di [posmivo.style.dev](https://posmivo.style.dev/) pada VM Freestyle `posmivo-vm`.
- VM menjalankan `posmivo-web.service` (Next.js standalone pada port 3000), `posmivo-api.service` (Fastify pada loopback port 4000), dan PostgreSQL 16 di VM tersebut. HTTPS diakhiri di Freestyle. Web mem-proxy `/api/*` ke API internal.
- Basis data Freestyle berasal dari snapshot PostgreSQL lokal pada 22 November 2026, diverifikasi hash transfer dan kesetaraan isi enam tabel. Ini penyalinan satu kali. Rilis web berikutnya dapat memakai basis data Freestyle yang sudah berjalan.
- Periksa `/`, `/api/health`, `/api/ready`, dan `/api/offline-shell` setelah perubahan. Artefak deploy, buku menu operasional, dan konfigurasi rahasia mengikuti penyimpanan privat yang sesuai. Kredensial dan dump tidak masuk GitHub.
- APK: versi 0.3.6 (versionCode 14), scheme `posmivopos`.

## 12. Kualitas

- Test: contracts (55), web (210), api + mobile (baseline terdokumentasi di docs) — semuanya lulus pada revamp terakhir; typecheck & lint 5/5 paket.
- Audit UI otomatis: sweep radius/warna/border computed-style per halaman, overflow matrix, kontras AA terukur (termasuk titik terburuk gradient), alur Tab, klik nyata komponen.
- Riwayat keputusan desain: `DESIGN.md` (log keputusan); riwayat cetak: `THREE_PRINTERS.md`.

## 13. Batasan (zona beku)

- Ilustrasi & foto produk Kasir (`.media`, `.image`, `product-image.tsx`, `ui-illustration.tsx`) dan blok cetak struk: **tidak diubah**.
- Business logic/API/database/payment/cart/inventory/printer/offline tidak pernah diubah oleh pekerjaan desain.
- Tanpa transaksi/pengaturan produksi hanya untuk audit; tanpa commit/push/deploy tanpa izin pemilik.

## 14. Status & arah terbuka

- Branch aktif: `feat/revamp-pill-2026-11` (revamp Pill), arsip `archive/notion-reskin-2026-11-21`; merge ke `main` menunggu pemilik.
- Terbuka: pengujian printer fisik & APK baru, cetak kertas, sisi Android pasca-rebrand (app icon/splash).
