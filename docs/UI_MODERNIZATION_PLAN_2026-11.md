# Rencana & Progres Modernisasi UI Posmivo POS (November 2026)

Dokumen ini mencatat keputusan, daftar risiko, rencana tahapan, dan progres modernisasi lapisan presentasi `apps/web` agar selaras dengan referensi visual minimal-premium POS tanpa mengubah fitur, alur bisnis, API, database, maupun kontrak tes.

---

## 0. Sumber Referensi Visual (Mockup Resmi)

Seluruh mockup berikut adalah **referensi resmi** untuk modernisasi ini. Berkas berada di `docs/references/posmivo-primary-ui/` (WebP, 2048 × 1536). Nama berkas dipertahankan apa adanya — jangan diubah, diganti, atau disalin ulang. Yang ditiru hanyalah **bahasa visualnya** (komponen, ritme, ruang, kontras, status); fitur, data, nama menu, dan alur milik Posmivo tidak diambil dari mockup.

| Berkas | Isi | Tahap terkait |
| --- | --- | --- |
| `docs/references/posmivo-primary-ui/01Kasir.webp` | Halaman Kasir: bar kategori pill, grid kartu produk dengan foto & tag kategori, panel keranjang kanan, CTA Bayar terpaku di bawah | **Tahap 2 — Kasir** |
| `docs/references/posmivo-primary-ui/02Kasir.webp` | Varian Kasir: keadaan pencarian/kategori aktif dan detail ringkasan tagihan (Subtotal/Pajak/Diskon/Total) | **Tahap 2 — Kasir** |
| `docs/references/posmivo-primary-ui/03Side Menu.webp` | Drawer navigasi samping: identitas akun, baris menu berlingkaran well, status aktif, aksi keluar | **Tahap 1 — Top bar & drawer** |
| `docs/references/posmivo-primary-ui/04BillQueue.webp` | Antrean tagihan/pesanan: bar filter status pill (Semua/Aktif/Tutup), daftar pesanan, kartu pantau pesanan | **Tahap 3 — Pesanan & tagihan** |
| `docs/references/posmivo-primary-ui/05Oreder-History.webp` | Riwayat pesanan: filter tanggal/waktu pill, tabel riwayat ber-header kapsul, badge status lunas | **Tahap 3 — Pesanan & tagihan** |
| `docs/references/posmivo-primary-ui/06Ringkasan.webp` | Ringkasan/laporan: kartu KPI, grafik tren, produk favorit, tabel pesanan terbaru | **Tahap 4 — Ringkasan** (juga acuan gaya grafik **Tahap 6 — Laporan**) |

Catatan:

- Hanya ada **satu** aksen warna di aplikasi: Posmivo green `#294B38`. Warna biru/hijau lain pada mockup bersifat referensi komponen, **bukan** palet yang diadopsi.
- Mockup bersifat **referensi tampilan**, bukan sumber fitur. Tidak ada elemen (nomor meja, promo, QRIS, dsb.) yang boleh ditambahkan hanya karena muncul di mockup.
- Berkas gambar lain: `docs/references/modern-soft-3d-pos-style-reference.png` tetap menjadi acuan gaya ilustrasi soft-3D.

---

## 1. Fondasi & Keputusan yang Disetujui

- **Aksen tunggal**: Posmivo green `#294B38` (`--primary` / `--color-accent`).
- **Tipografi**: System font stack (`--font-ui`), bobot hanya `400` dan `500`, angka metrik/harga memakai `tabular-nums`.
- **Bentuk (Shape)**:
  - Semua kontrol satu baris (tombol, input, select, chip, tab, pencarian) berbentuk **pill** (`--radius-control: 9999px`).
  - Thumbnail / well foto produk: `--radius-thumb: 12px`.
  - Kartu / item / textarea: `--radius-card: 16px`.
  - Panel utama / modal / drawer / tabel: `--radius-panel: 24px`.
- **Permukaan**: Membedakan lapisan dengan nada warna (`#f2f3f0` kanvas → `#f8f9f7` ruang kerja → `#ffffff` permukaan utama → `#f2f4f1` well), bukan garis tepi tebal.
- **Glass**: Hanya untuk layar/drawer navigasi mengambang. Top bar dan dialog bersifat solid.
- **Ikon**: `lucide-react` (`stroke-width: 1.75`). Kategori di halaman Kasir berupa pill teks tanpa ikon.
- **Grafik**: `recharts` dimuat secara dinamis (`next/dynamic`) hanya pada Ringkasan dan Laporan, sambil mempertahankan kontrol slider `input` dan `output` yang diuji oleh tes.
- **Animasi**: `motion` dengan `MotionConfig reducedMotion="user"` untuk transisi komponen non-dialog. Elemen `<dialog>` tetap dikendalikan penuh oleh DOM native (`showModal()` / `close()`).
- **Identitas & Motif (Anti Slop — ENERGY 1 / RHYTHM 2 / MOTION 1)**:
  - Titik hijau kecil di depan judul bagian (`section h2`).
  - Well foto produk 4:3 berwarna lembut dengan tag kategori berwarna (`--tag-1` s.d. `--tag-5`).
- **Top Bar**: Tombol menu bulat, judul halaman `/ nama outlet`, pill Tanggal dan pill Jam (jam perangkat `Asia/Jakarta`), pill status koneksi, dan pill akun.
- **Kasir**: Tombol utama Bayar berupa bar penuh yang menempel di bagian bawah panel keranjang.

---

## 2. Status Tahapan Pengerjaan

### Tahap 0 — Token, Paket & Dokumentasi Sistem Desain
**Status: SELESAI**
- [x] Pasang `lucide-react@^1.71.0`, `recharts@^3.10.1`, `motion@^14.12.0`, `react-is@^19.3.0` di `apps/web`.
- [x] Tulis ulang `apps/web/app/design-tokens.css` dengan token permukaan, teks, status, tag kategori (`--tag-1`..`--tag-5`), ukuran sentuh (`44px`), radius, dan alias bergaya Astryx.
- [x] Perbarui `docs/design-system.md` dan `docs/design-direction.md` (menghapus referensi eBay Evo).
- [x] Verifikasi `typecheck` dan 33 file tes (163 tes) lulus.

### Tahap 1 — Top Bar, Drawer Navigasi & Komponen Bersama
**Status: SELESAI — Delivery Gate PASS**
- [x] Aturan dasar tombol pill, input pill (border kontras 3:1 `--color-border-control`), textarea `16px`, fokus terlihat jelas.
- [x] `TopbarClock` (pill Tanggal & Jam dengan ikon `CalendarDays` dan `Clock3`) di `apps/web/app/workspace-header.tsx`.
- [x] Top bar solid dengan tombol menu bulat, identitas halaman `/ outlet`, pill status koneksi, dan pill akun.
- [x] Drawer navigasi dengan ikon Lucide di dalam lingkaran well (`48px`), baris aktif hijau lembut (`--primary-soft`), dan tombol tutup bulat.
- [x] Tombol tutup `Modal` memakai ikon Lucide `<X />` dengan `aria-label="Tutup dialog"` tetap terjaga.
- [x] Badge status `.badge.ready` dinetralkan agar tidak tertukar dengan status lunas.
- [x] Kapsul header tabel (`th`), gaya chip filter aktif, titik hijau judul bagian, dan stepper bulat.
- [x] Verifikasi di browser lokal (`http://localhost:3001`), pemeriksaan responsif via analisis media query (breakpoint 1180/960/760/600), serta `typecheck` + 163 tes lulus.

> Catatan: pembungkus `MotionConfig` / transisi toast sengaja dipindah ke **Tahap 2 (Kasir)** sesuai keputusan — integrasi Motion menyasar item keranjang sebagai target pertama.

### Tahap 2 — Halaman Kasir (POS)
**Status: SELESAI — Delivery Gate PASS** ([laporan gate](DELIVERY_GATE_KASIR_2026-11-13.md))
- [x] Bar pencarian pill dan deret kategori pill tanpa ikon.
- [x] Kartu produk: well foto 4:3 (`--radius-thumb: 12px`), tag kategori berwarna (`--tag-1`..`--tag-5`), nama produk, harga `tabular-nums`, dan kontrol tambah/stepper bulat `44px`.
- [x] Panel keranjang kanan (`--radius-panel: 24px`): pemilih jenis pesanan pill, daftar item dalam well lembut, ringkasan tagihan dengan garis putus-putus, dan tombol CTA Bayar penuh yang menempel di bawah panel.
- [x] Verifikasi tes, pemeriksaan responsif tablet/ponsel, dan Delivery Gate Tahap 2.

> Catatan penyimpangan (disengaja): pemilih jenis pesanan tetap dropdown pill karena nilai awalnya kosong membentuk cabang alur bayar — mengubahnya jadi segmen berarti mengubah perilaku. `MotionConfig reducedMotion="user"` sudah terpasang dan item keranjang menjadi target animasi pertama.

### Tahap 3 — Halaman Pesanan & Tagihan Terbuka
**Status: SELESAI — Delivery Gate PASS** ([laporan gate](DELIVERY_GATE_PESANAN_2026-11-13.md))
- [x] Bar filter status berbentuk pill yang seragam dan panel tabel ber-header kapsul.
- [x] Penyelarasan `open-bills.module.css` dan `order-type-picker.module.css` dengan token baru.
- [x] Verifikasi dialog detail pesanan, bagi tagihan (split bill), cetak struk (`[data-print-target]`), tes, dan Delivery Gate Tahap 3.

### Tahap 4 — Halaman Ringkasan (Dashboard)
**Status: SELESAI — Delivery Gate PASS** ([laporan gate](DELIVERY_GATE_RINGKASAN_2026-11-13.md))
- [x] Kartu KPI bersih dengan ikon di dalam well bulat, angka metrik `tabular-nums`, dan badge perbandingan.
- [x] Grafik tren penjualan memakai `recharts` (`AreaChart` / `ResponsiveContainer`) yang dimuat dinamis pada `apps/web/app/dashboard-chart.tsx` dan `dashboard.module.css`, dengan tetap mempertahankan elemen `input[type="range"]` dan `output` untuk aksesibilitas serta kecocokan tes.
- [x] Penyelarasan panel Kondisi Kedai, Aktivitas, dan tabel pesanan terbaru.
- [x] Verifikasi tes (`dashboard-interaction.test.tsx`), pemeriksaan visual, dan Delivery Gate Tahap 4.

### Tahap 5 — Persediaan, Menu & Resep
**Status: BELUM DIMULAI**
- [ ] Penyelarasan toolbar pencarian/filter, kartu peringatan stok, tabel kapsul, dan dialog form.
- [ ] Verifikasi tes dan Delivery Gate Tahap 5.

### Tahap 6 — Laporan, Shift & Kas, Tim, Pengaturan, Audit & Login PIN
**Status: BELUM DIMULAI**
- [ ] Penyelarasan halaman Laporan, Shift & kas, Tim & akses, Pengaturan (termasuk pratinjau struk), dan Jejak aktivitas.
- [ ] Penyelarasan layar masuk PIN (`pin-login.tsx` / `pin-login.module.css`) dengan estetika minimal-premium.
- [ ] Pemeriksaan `apps/web/public/sw.js` untuk kesiapan cache offline dan build produksi (`pnpm --filter @pos/web build`).
- [ ] Verifikasi menyeluruh seluruh suite tes, pemeriksaan lintas ukuran layar, pembaruan akhir `SESSION.md`, dan Delivery Gate Penutup.

---

## 3. Batasan Keamanan & Kontrak yang Wajib Dijaga

1. **Jangan menyentuh port layanan lain**: tetap gunakan web dev di `:3001` dan API yang sudah berjalan di `:4000`. Jangan menghentikan proses pada port `3000`, `4002`, `5432`, dll.
2. **Jangan mengubah produksi VPS** (`https://posmivo.style.dev`) ataupun database lokal/produksi.
3. **Kontrak Android Web Bridge (`apps/pos/lib/web-bridge.ts`)**: selector `dialog[open]`, `[data-print-target]`, `.printerBridgeHeading`, dan `.badge` tidak boleh rusak.
4. **Kontrak Tes (`apps/web/app/*.test.tsx`)**: jangan mengedit file tes untuk meloloskan perubahan; pertahankan `aria-label`, `role`, struktur `.accountControl` / `.accountIdentity`, serta slider `input` + `output` pada grafik Ringkasan.
