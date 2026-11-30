# Prosedur Visual Regression & Enforcement Otomatis — HalmitPOS

Dokumen ini mendefinisikan mekanisme deteksi regresi otomatis dan visual untuk mencegah kembalinya drift design system.

## 1. Enforcement Otomatis Lokal (`pnpm audit:design-system`)

Skrip audit dijalankan sebagai bagian dari verifikasi rutin (`pnpm audit:design-system` / `node scripts/audit-design-system.mjs`) dan memeriksa:

- Validitas seluruh tautan relatif pada file Markdown proyek.
- Otoritas tunggal `:root` pada `apps/web/app/tokens.css`, kelengkapan blok Light, Dark, dan pre-hydration System (tanpa `color-scheme: light` pada Dark).
- Perhitungan matematis rasio kontras WCAG 2.2 AA (`>= 4.5:1` teks normal, `>= 3.0:1` non-teks / teks besar) untuk 28 pasangan token Light dan Dark.
- Nol variabel CSS tak terdefinisi (`var(--...)`) pada seluruh stylesheet dan komponen kanonik.
- Nol file/impor legacy berversi (`v8-tokens.css`, `mobile-v4.css`, `cashier-pilot.css`, `components/v8`, `lib/v8`, `V8Button`).
- Penolakan warna legacy terlarang (`#007cff`, `#0064d2`, `#294b38`) di seluruh sumber web (`apps/web/**/*.{ts,tsx,css}`, kecuali file test), larangan em-dash UI (Anti-Slop R-02), dan anggaran `!important` per file (hanya boleh turun).
- Pengecualian sempit: `apps/web/app/ui-illustration.tsx` dan `apps/web/app/mobile-home-icons.tsx` adalah ilustrasi beku ([ASSETS.md](../design-system/ASSETS.md)) yang mempertahankan palet biru aslinya, jadi hanya dua aturan biru Passport yang dilewati di dua file itu. Aturan hijau lama dan semua file lain tetap ditegakkan.
- Keberadaan file dokumentasi otoritatif dan skill `design-system-guardian`.

## 2. Suite Visual Regression Otomatis (`pnpm test:visual`)

Skrip [scripts/visual-regression.mjs](../scripts/visual-regression.mjs) menjalankan sesi Chromium headless terisolasi (tanpa menyentuh sesi BrowserOS Neo pengguna, tanpa transaksi nyata, tanpa cetak fisik) dan membandingkan hasil PNG piksel demi piksel terhadap baseline di `tests/visual-baselines/`:

```bash
# Verifikasi regresi visual terhadap baseline tersimpan
VISUAL_BASE_URL=http://localhost:3001 pnpm test:visual

# Perbarui baseline secara sadar setelah inspeksi visual disetujui
pnpm test:visual:update
```

Kondisi deterministik yang ditegakkan oleh runner:

- Set `VISUAL_BASE_URL` untuk suite publik. Mode `--fixture` mengambil alamat web dari fixture. Default runner `http://localhost:3000` bentrok dengan OpenChamber di mesin ini.
- Kunci dimensi CSS viewport yang sama persis (`deviceScaleFactor` konsisten).
- Pastikan font `Geist` selesai dimuat (`document.fonts.ready`) dan aset gambar telah tampil.
- Kunci tema eksplisit (`light`, `dark`, atau `system` + `Emulation.setEmulatedMedia`).
- Matikan/tunggu animasi selesai sebelum tangkapan layar.
- Setiap tangkapan gagal bila ada overflow horizontal, badge hydration error, console error atau exception halaman, gambar rusak, target sentuh kecil, kontrol tanpa nama, atau tema salah.

### 2a. Layar terautentikasi deterministik (`--auth --fixture`)

Tangkapan auth lama (dari sesi/data operasional) hanya arsip historis, bukan baseline.

```bash
pnpm visual:fixture        # terminal 1: DB sekali pakai + API :4102 + web :3002, jam beku
pnpm test:visual:auth      # terminal 2: bandingkan dengan tests/visual-baselines/auth/
```

Mode `--auth --fixture` hanya menjalankan skenario terautentikasi. Jalankan suite publik terhadap aplikasi lokal dengan konfigurasi outlet dan mode PIN yang digunakan baseline publik.

Fixture (`scripts/visual-fixture-server.ts`):

- Membuat database `pos_visual_fixture_<uuid>` baru di PostgreSQL lokal, migrasi, lalu seed lewat API publik (bisnis contoh "Kedai Contoh", 12 menu dengan foto produk lokal yang sudah ada, 7 hari riwayat penjualan dan shift, 3 tagihan terbuka, satu bahan stok rendah). Database operasional tidak dibaca maupun diubah; Ctrl+C menghapus database fixture.
- Jam database dibekukan di `2026-11-28T10:30:00+07:00`: `public.now()` membayangi `pg_catalog.now()` lewat `search_path`. Batas: `current_date` dan `new Date()` di API tetap mengikuti jam nyata, jadi seed menghindari jalur yang membacanya.
- Kata sandi acak per run, hanya ditulis ke `/tmp/posmivo-visual-fixture.json` (mode 0600, dihapus saat fixture berhenti). Tidak ada kredensial di source, log, atau baseline. Tidak ada bypass auth dan tidak ada kode khusus test di build produksi.
- Runner mengunci jam browser ke instan yang sama, zona waktu `Asia/Jakarta`, locale `id-ID`.
- ID item mengikuti urutan menu yang ditentukan saat seed. Tampilan daftar dan detail pesanan mengurutkan item berdasarkan ID, sehingga UUID acak akan mengubah urutan visual.

Mode baseline (tidak pernah menimpa atau menyetujui otomatis):

| Mode | Perintah | Menulis ke |
| :--- | :--- | :--- |
| Capture saja | `--auth --fixture --capture-only <dir>` | `<dir>/auth/` |
| Kandidat baseline | `--auth --fixture --candidate <dir>` | `<dir>/auth/` + `manifest.json` (sha256 per layar, isu tangkapan) |
| Pembaruan disetujui | `--approve <dir>` setelah pengguna meninjau kandidat | `tests/visual-baselines/auth/` |
| Bandingkan | `--auth --fixture` | diff ke `tests/visual-diffs/` |

`--update --auth` ditolak. `--approve` menolak kandidat tanpa `--fixture`, dengan isu tangkapan, atau dengan file yang berubah sejak manifest ditulis. Ambang diff tetap `0.40%`.

`node scripts/visual-regression.mjs --self-test` membuktikan tanpa browser bahwa baseline hilang, dimensi salah, diff melebihi ambang, PNG rusak, overflow, hydration, console error, dan tema salah semuanya gagal. `VISUAL_ONLY=<prefix,...>` hanya untuk debugging, tidak sah untuk verdict.

## 3. Penanganan Saat Terjadi Perbedaan Visual

1. Inspeksi perbedaan visual secara langsung pada gambar before vs after.
2. Tentukan apakah perubahan disengaja sesuai `DESIGN.md` atau merupakan regresi.
3. Perbaiki akar masalah pada token/komponen bersama bila tidak disengaja.
4. Verifikasi ulang seluruh konsumen komponen bersama yang terpengaruh.
5. Perbarui bukti baseline hanya setelah perubahan diverifikasi lulus semua gerbang kualitas.
