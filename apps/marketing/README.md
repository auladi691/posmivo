# Website Posmivo — pratinjau lokal

Buka [Beranda](http://127.0.0.1:3193/), [demo](http://127.0.0.1:3193/demo/), atau [Harga](http://127.0.0.1:3193/harga/). Demo berjalan di browser tanpa API. Masuk dan pendaftaran membuka aplikasi kasir terpisah. Jangan gunakan akun nyata pada fixture lokal.

## Menjalankan dari root

```sh
pnpm --filter @pos/contracts build
pnpm --filter @pos/marketing test
NEXT_DIST_DIR=.next-marketing-dev pnpm --filter @pos/marketing dev
```

Alternatif tanpa server dev: setelah port 3193 bebas, sajikan ekspor lokal yang sudah dibangun:

```sh
python3 -I -m http.server 3193 --bind 127.0.0.1 --directory artifacts/ui-verification/marketing/build-work/apps/marketing/out
```

Pada checkout dengan izin tulis normal, `pnpm --filter @pos/marketing build` menghasilkan `apps/marketing/out/`. Pada mesin verifikasi, beberapa subdirektori `.next` dan `out` lama dimiliki root. Hasil baru ada di salinan terisolasi di atas, bukan di `apps/marketing/out/`. Next memakai `.next` untuk cache internal saat ekspor, meski `distDir` ekspor diubah. Jangan mengunggah hasil lokal: tujuan kasir masih `http://localhost:3192/`.

## Inventaris 24 rute

- [Beranda](http://127.0.0.1:3193/) dan [Cara kerja](http://127.0.0.1:3193/cara-kerja/). Tautan lama [#paket](http://127.0.0.1:3193/#paket) tetap berfungsi.
- [Semua fitur](http://127.0.0.1:3193/fitur/), [Kasir](http://127.0.0.1:3193/fitur/kasir/), [Pesanan](http://127.0.0.1:3193/fitur/pesanan/), [Meja](http://127.0.0.1:3193/fitur/meja/), [Self order](http://127.0.0.1:3193/fitur/self-order/), [Stok](http://127.0.0.1:3193/fitur/stok/), [Karyawan](http://127.0.0.1:3193/fitur/karyawan/), [Shift dan kas](http://127.0.0.1:3193/fitur/shift/), [Laporan](http://127.0.0.1:3193/fitur/laporan/).
- [Solusi usaha](http://127.0.0.1:3193/solusi/), [Kedai kopi](http://127.0.0.1:3193/solusi/kedai-kopi/), [Restoran](http://127.0.0.1:3193/solusi/restoran/), [Gerai cepat saji](http://127.0.0.1:3193/solusi/cepat-saji/).
- [Harga](http://127.0.0.1:3193/harga/) dan [Demo](http://127.0.0.1:3193/demo/).
- [Pusat bantuan](http://127.0.0.1:3193/bantuan/), [Panduan memulai](http://127.0.0.1:3193/bantuan/memulai/), [Pertanyaan umum](http://127.0.0.1:3193/bantuan/faq/), [Hubungi kami](http://127.0.0.1:3193/hubungi-kami/).
- [Tentang](http://127.0.0.1:3193/tentang/), [Privasi](http://127.0.0.1:3193/privasi/), [Syarat](http://127.0.0.1:3193/syarat/).

## Akses, publikasi, analitik

- Sebelum publikasi, tetapkan dan verifikasi `POSMIVO_SITE_ORIGIN` dan `POSMIVO_CASHIER_ORIGIN` di build. Keduanya wajib origin HTTPS permanen tanpa kredensial atau path. Masuk menuju `/`, pendaftaran menuju `/?daftar=free` dan `/?daftar=pro`. Konfigurasi tanpa domain website hanya untuk lokal, tanpa canonical, URL Open Graph, atau alamat dalam sitemap. `robots.txt` baru mencantumkan sitemap setelah domain tersedia.
- Privasi dan Syarat berisi kerangka `noindex`, tidak masuk sitemap. Butuh naskah dan tanggal berlaku yang disahkan. Lihat [registri ilustrasi dan hak pakai](ILUSTRASI.md).
- `app/events.ts` hanya menyimpan event di memori tab dan memancarkan `posmivo:event`. Nama: `signup_free_click`, `signup_pro_click`, `demo_start`, `demo_complete`, `pricing_calculate`, `recommendation_complete`, `custom_contact_click`. Untuk integrasi kelak, daftarkan satu listener setelah persetujuan aktif, lepas saat dicabut, teruskan hanya `name` dan `category` terpilih. Jangan sertakan URL lengkap, kontak, teks, atau isi pesan. Klik bukan konversi. Tidak ada pengiriman analitik eksternal.

## Memeriksa ekspor

Gunakan hanya profil khusus BrowserOS Neo dengan port lokal 9520 dan tanpa tab pengguna. Dari root:

```sh
CHECK=1 FULL=1 node apps/marketing/browser.mjs http://127.0.0.1:3193/ artifacts/ui-verification/marketing/final 1440x900 390x844 1024x768 320x568 390x844:dark 1440x900:reduce
```

Bukti lokal tersimpan di `artifacts/ui-verification/marketing/`: `final/`, `matrix.json`, `export-check.json`, `hero-and-flows.log`, `navigation.log`, `result-mobile-*.json` dan `result-desktop.json`. Pengukuran Lighthouse menggunakan Chrome headless dengan HTTP Brotli di port 3194; bukan metrik lapangan. Pengujian BrowserOS Neo terpisah dari skor Lighthouse.
