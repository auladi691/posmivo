# Posmivo Web

Cabang rilis web Posmivo. Baca [spesifikasi](docs/SPEC_APLIKASI.md), [design system](DESIGN.md), serta [catatan sesi](SESSION_REDESIGN.md). Source API, basis data, dan Android di cabang ini mengikuti baseline historis yang dijelaskan di bawah. Deployment web untuk Posmivo ditujukan ke Freestyle `posmivo-vm`.

## Baseline operasional Halmit

Halmit POS adalah aplikasi Point of Sale untuk restoran dan kafe. Kasir, pesanan, shift, menu dan resep, persediaan, serta laporan berada dalam satu sistem dengan akses berdasarkan organisasi, outlet, dan peran pengguna.

Tablet dan ponsel menjadi perangkat operasional utama; antarmuka web juga mendukung desktop. Aplikasi Android memakai WebView untuk menampilkan web yang sama, dengan kemampuan native untuk printer dan operasi offline.

## Status saat ini

Diperbarui 17 November 2026.

| Bagian           | Status                                                                           |
| ---------------- | -------------------------------------------------------------------------------- |
| Web live         | [Halmit POS](https://pos.43.173.41.177.sslip.io/)                                |
| Rilis UI terbaru | Commit `077df3b`; [hasil verifikasi dan rollback](docs/RELEASE_UI_2026-11-17.md) |
| Android          | Versi `0.3.6`, versionCode `14`, package `com.coffeeshop.pos`                    |
| Hosting aktif    | VPS, reverse proxy Nginx, proses web dan API terpisah melalui PM2                |
| Pembaruan UI web | Tidak memerlukan APK baru selama kontrak native/bridge tetap kompatibel          |
| Database         | Terpisah dari source code; push/deploy web tidak memindahkan data lokal ke live  |

Rilis UI terbaru menyelaraskan toolbar dan daftar pada halaman yang tersedia, menyederhanakan filter tanggal Ringkasan menjadi satu pemicu kalender, serta membatasi animasi kemunculan pada kanvas grafik. API, database, dan APK tidak diganti pada rilis tersebut.

[SESSION.md](SESSION.md) mencatat status pekerjaan. Bagian bertanggal di dalamnya merupakan riwayat; gunakan catatan paling baru dan laporan rilis untuk mengetahui kondisi aktif. Dokumen arsitektur dan laporan lama dapat menggambarkan tahap sebelumnya.

## Fitur yang tersedia

- **Ringkasan:** metrik penjualan, rentang tanggal, perbandingan periode, grafik, menu terlaris, aktivitas, dan kondisi kedai sesuai hak akses.
- **Kasir dan pesanan:** katalog, keranjang, modifier, catatan, jenis pesanan, meja, pembayaran tunai, QRIS statis dengan konfirmasi manual, serta detail dan riwayat pesanan.
- **Shift dan kas:** buka/tutup shift, pencatatan kas masuk/keluar, kas yang diharapkan, dan selisih kas.
- **Menu dan resep:** kategori, menu, versi resep, bahan, serta pengaturan terkait menu yang sudah tersedia.
- **Persediaan:** bahan, stok masuk, ledger pergerakan, penyesuaian, waste, stock count, dan transfer sesuai izin.
- **Laporan:** filter periode dan metode/kasir, grafik, tabel, serta ekspor CSV/XLSX pada layar yang mendukungnya.
- **Tim dan pengaturan:** peran/izin, outlet, perangkat kasir, konfigurasi yang tersedia, dan jejak aktivitas.
- **Cetak:** struk pelanggan, tiket staf, antrean cetak, dan penghubung printer Android. Cetak fisik memerlukan perangkat serta konfigurasi yang kompatibel.

Ketersediaan aksi mengikuti izin, feature flag, konfigurasi outlet, dan kemampuan perangkat. Daftar ini tidak berarti semua pengguna dapat mengakses semua modul.

## Arsitektur dan teknologi

| Lapisan   | Implementasi                                                                 |
| --------- | ---------------------------------------------------------------------------- |
| Web       | Next.js 16, React 19, TypeScript                                             |
| UI        | Token dan komponen Halmit, CSS/CSS Modules, Lucide, Recharts, Motion         |
| API       | Fastify, TypeScript, validasi Zod                                            |
| Data      | PostgreSQL, Drizzle ORM dan migration                                        |
| Android   | Expo, React Native, WebView, modul printer Kotlin, penyimpanan lokal offline |
| Workspace | pnpm, Turborepo, Vitest                                                      |

Browser berkomunikasi melalui proxy Next.js `/api/*`; API Fastify memakai rute `/v1/*`. Android menambahkan kemampuan perangkat melalui bridge. Kontrak dan skema bersama berada dalam workspace terpisah.

```text
apps/
  web/                 Web kasir dan administrasi Next.js
  api/                 API Fastify dan integration tests
  pos/                 Source Android, package @pos/mobile
packages/
  contracts/           Kontrak, izin, identitas merek, dan tipe bersama
  database/            Skema, migration, dan database client
scripts/               Utilitas pengembangan, pemeriksaan, dan impor manual
docs/                 Panduan desain, arsitektur, audit, dan laporan rilis
```

Skrip impor dalam `scripts/` bersifat manual dan dapat menulis data. Jangan menjalankannya sebagai bagian dari start, test, atau deployment biasa. Skrip yang memakai database harus menerima `DATABASE_URL` secara eksplisit, tanpa alamat koneksi bawaan.

## Design foundation

- **Apple Human Interface Guidelines:** keterbacaan, hierarki, aksesibilitas, adaptasi layar, dan interaksi; disesuaikan untuk web/Android.
- **Astryx:** acuan token, anatomi komponen, dan pola UI. Paket Astryx tidak terpasang; implementasi memakai komponen serta styling Halmit yang ada.
- **Lucide:** ikon. **Recharts:** grafik yang tersedia. **Motion:** transisi yang relevan dengan dukungan reduced motion.
- **Anti Slop:** evaluasi kualitas selama pengerjaan.
- **Identitas:** Minimal Premium POS, permukaan netral, hijau Halmit, font sistem, komponen membulat, serta copy Bahasa Indonesia yang ringkas.

Enam screenshot pemilik di [referensi utama](docs/references/halmit-primary-ui/) menjadi sumber visual utama. Fitur, konten, dan workflow tetap mengikuti Halmit. eBay Evo tidak digunakan sebagai referensi.

Baca [design system](docs/design-system.md), [arah desain](docs/design-direction.md), dan [aturan proyek](AGENTS.md) sebelum mengubah UI. Verifikasi ponsel 320/360/390px, tablet portrait/landscape, serta desktop; hasil build saja bukan bukti kualitas visual atau aksesibilitas.

## Menjalankan lokal

### Prasyarat

- Node.js 24 direkomendasikan untuk pengembangan lokal. Rilis VPS terakhir dibangun dengan Node.js 22.23.4.
- pnpm `11.9.0`, sesuai `packageManager` pada root `package.json`.
- PostgreSQL lokal. Docker Compose menyediakan PostgreSQL 17 sebagai pilihan untuk pengembangan.
- Android SDK, JDK, serta emulator/perangkat jika mengembangkan source Android native.

### Konfigurasi

```sh
pnpm install --frozen-lockfile
cp .env.example .env
```

Isi `.env` dengan koneksi database lokal dan secret acak milik lingkungan lokal. Jangan menyalin environment produksi untuk development. Jika memakai Docker Compose, sesuaikan koneksi dengan konfigurasi database development tersebut.

| Variabel                    | Kegunaan                                                                             |
| --------------------------- | ------------------------------------------------------------------------------------ |
| `DATABASE_URL`              | Koneksi PostgreSQL lingkungan yang dipilih                                           |
| `JWT_SECRET`                | Secret penandatanganan sesi; production mensyaratkan secret acak minimal 48 karakter |
| `API_HOST`, `API_PORT`      | Alamat bind API; contoh lokal memakai port `4000`                                    |
| `WEB_ORIGIN`                | Origin web untuk API; harus HTTPS pada production                                    |
| `API_URL`                   | Alamat API yang digunakan proxy Next.js                                              |
| `NODE_ENV`                  | Lingkungan development/test/production                                               |
| `HALMIT_OFFLINE_OPERATIONS` | Capability operasi offline; nilai `1` mengaktifkan pada server yang sudah disiapkan  |
| `TEST_DATABASE_URL`         | Koneksi khusus integration tests, terpisah dari data operasional                     |

Untuk database lokal baru yang sudah dipastikan tujuannya:

```sh
pnpm db:migrate
pnpm dev
```

Web default: [localhost:3000](http://localhost:3000). API default: [localhost:4000](http://localhost:4000). Setup pertama membuat organisasi, outlet, dan akun Pemilik melalui aplikasi. Tidak ada akun produksi bawaan yang dibagikan dalam README.

Jika perlu memakai port web `3001`, jalankan API dan web di terminal terpisah, setelah build package bersama:

```sh
pnpm --filter @pos/contracts build
pnpm --filter @pos/database build
pnpm --filter @pos/api dev
```

```sh
pnpm --filter @pos/web dev --port 3001
```

Sesuaikan `WEB_ORIGIN` lokal menjadi `http://localhost:3001`. Jangan menjalankan dua server web pada port yang sama.

### Android

```sh
pnpm --filter @pos/mobile dev
pnpm --filter @pos/mobile android
```

Perangkat fisik harus dapat menjangkau alamat server yang dipakai; `localhost` pada ponsel menunjuk ponsel itu sendiri. Lihat [panduan Android](apps/pos/README.md) dan [dokumentasi source APK](docs/APK_SOURCE_CODE_DOCUMENTATION.md) untuk bridge, printer, dan build. APK rilis memerlukan signing key privat; export Expo saja bukan APK signed.

## Offline dan perangkat kasir

Operasi offline memerlukan APK yang kompatibel, capability server aktif, perangkat terdaftar, serta menu dan data yang berhasil disiapkan saat online. Indikator jaringan **Online** tidak otomatis berarti perangkat sudah **Siap offline**.

- Satu outlet hanya dapat terikat pada satu perangkat offline aktif.
- Gunakan **Data perangkat → Hubungkan offline** pada perangkat tujuan saat online.
- Untuk pindah perangkat, sinkronkan antrean perangkat lama dan gunakan **Lepaskan offline** sebelum menghubungkan perangkat baru.
- Pemilik dapat mengelola perangkat lewat **Pengaturan → Outlet & Perangkat → Perangkat kasir**. Pelepasan perangkat lain meminta konfirmasi bahwa perangkat lama sudah berhenti dipakai dan tersinkron; server tidak dapat membaca antrean lokal perangkat lain secara langsung.
- Menghapus perangkat mencabut pendaftarannya; tindakan tersebut tidak sama dengan menghapus riwayat transaksi.

Jangan uninstall atau menghapus data aplikasi sebelum transaksi/antrean lokal selesai disinkronkan. Browser web biasa tidak menyediakan seluruh kemampuan offline native APK.

## Pengujian

Pemeriksaan web tanpa mengubah database:

```sh
pnpm --filter @pos/web typecheck
pnpm --filter @pos/web lint
pnpm --filter @pos/web test --maxWorkers=2
pnpm --filter @pos/web build
```

Script `lint` saat ini menjalankan TypeScript, bukan ESLint. Build web memerlukan output package `@pos/contracts`; build package tersebut terlebih dahulu pada checkout baru.

Pemeriksaan workspace:

```sh
pnpm typecheck
pnpm --filter @pos/contracts test
pnpm --filter @pos/mobile test
pnpm build
```

Integration test API memerlukan `TEST_DATABASE_URL` yang menunjuk server PostgreSQL khusus pengujian dengan izin membuat database sementara. Atur variabel tersebut secara privat, lalu jalankan:

```sh
pnpm --filter @pos/api test
```

Jangan arahkan test atau seed ke database live. QA seed hanya untuk database uji terpisah dan bukan bagian deployment.

Pada rilis UI 17 November: TypeScript/lint/build web lokal, build VPS, dan 198 tes web lulus. Run tes awal mengalami dua timeout; run ulang dengan dua worker lulus seluruh suite. Pemeriksaan browser mencakup Ringkasan dan kalender lintas ukuran serta smoke navigasi desktop. Transaksi produksi, printer, Android fisik, dan seluruh state pada setiap layar tidak diuji ulang dalam rilis itu. Rincian ada di [laporan rilis](docs/RELEASE_UI_2026-11-17.md).

## Deployment dan pembaruan APK

Hosting aktif menggunakan VPS dengan Nginx dan PM2; panduan Vercel lama bukan prosedur deployment yang sedang dipakai.

1. Uji perubahan lokal dan tinjau diff; commit/push/deploy memerlukan izin pemilik.
2. Siapkan source commit yang pasti dalam direktori release baru. Gunakan environment server yang sudah ada tanpa memasukkannya ke Git.
3. Build package bersama yang dibutuhkan dan web ke `NEXT_DIST_DIR` terpisah. Jangan menimpa build yang sedang aktif.
4. Publikasikan static assets baru ke alias Nginx yang aktif; pertahankan chunks lama untuk sesi yang masih terbuka. Verifikasi canary sebelum pengalihan web.
5. Alihkan hanya proses yang perlu diperbarui, periksa HTTPS, API health/readiness, dan hash aset manifest offline. Simpan target rollback sebelumnya.
6. Migration, impor, seed, dan sinkronisasi database merupakan pekerjaan terpisah dengan persetujuan tersendiri.

UI web dapat diperbarui tanpa APK baru bila bridge/native tidak berubah. Perubahan native, izin Android, dependensi native, atau kontrak bridge yang memerlukan kemampuan baru harus dievaluasi untuk rilis APK. Pada APK yang kompatibel, pilih **Muat ulang** jika versi web baru tersedia. Jangan menghapus data aplikasi untuk memaksa pembaruan.

## Kredensial dan berkas privat

- `.env`, environment produksi, token, signing key, dan password tidak boleh masuk Git. `.env.example` hanya berisi nama variabel dan placeholder.
- Simpan credential lokal/server secara privat. Jangan menulis URL database dengan password langsung di source, dokumentasi, log, issue, atau commit message.
- `.gitignore` melindungi environment privat, material signing, dump database, `output/`, serta screenshot operasional lokal. Berkas yang sudah tracked tetap perlu diperiksa; ignore tidak menghapus riwayat Git.
- Fixture test dan konfigurasi Docker development bukan credential produksi dan tidak boleh dipakai untuk live.
- Jika secret nyata pernah ter-push, hapus literal dari source dan rotasi credential terkait. Penghapusan pada commit baru tidak menghilangkan versi lama; pembersihan riwayat memerlukan koordinasi dan izin pemilik.

[Pemeliharaan keamanan 17 November](docs/SECURITY_MAINTENANCE_2026-11-17.md) mencatat rotasi kredensial dan sanitasi riwayat. Setelah sanitasi, gunakan clone baru untuk pekerjaan di salinan lain; jangan menggabungkan kembali riwayat lama. Hash pada laporan rilis lama dapat berbeda dari hash GitHub saat ini.

Pemeriksaan pola otomatis dan telaah temuan membantu mendeteksi kebocoran; keduanya tidak menjamin seluruh secret yang mungkin ada terdeteksi. Jangan membagikan nilai temuan saat melaporkan hasil audit.

## Dokumen lanjutan

- [Status sesi terbaru](SESSION.md)
- [Rilis UI 17 November dan rollback](docs/RELEASE_UI_2026-11-17.md)
- [Checkpoint Android/offline 15 November](docs/SESSION_CHECKPOINT_2026-11-15.md)
- [Design system](docs/design-system.md) dan [arah desain](docs/design-direction.md)
- [Arsitektur](docs/architecture.md) dan [PRD](docs/PRD.md)
- [Source APK dan printer](docs/APK_SOURCE_CODE_DOCUMENTATION.md)
