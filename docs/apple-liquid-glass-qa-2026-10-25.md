# QA Redesign Apple Liquid Glass Posmivo

Tanggal: 25 Oktober 2026  
Lingkungan: server lokal, branch `codex/apple-liquid-glass-redesign`. Produksi tidak diubah.

## Verifikasi visual dan responsif

| Ukuran   | Area yang diperiksa                                   | Hasil                                                                                  |
| -------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------- |
| 1440×900 | login, dashboard, kasir kosong/terisi                 | Lulus; hierarki, panel, gambar, dan aksi utama terbaca                                 |
| 1280×800 | dashboard dan seluruh halaman operasional             | Lulus; lebar dokumen sama dengan viewport pada delapan halaman                         |
| 768×1024 | kasir dengan 4 dan 11 item                            | Lulus; dua kolom tetap efektif, daftar pesanan scroll mandiri, checkout tetap terlihat |
| 390×844  | login, dashboard, kasir, pengaturan, pesanan, laporan | Lulus; dokumen 390px tanpa overflow; tabel lebar scroll di panel sendiri               |

Pengukuran tablet dengan 11 item: `.cartLines` memiliki `clientHeight` 637px, `scrollHeight` 994px, dan `overflow-y: auto`. Pengukuran ponsel menunjukkan `documentElement.scrollWidth` sama dengan `clientWidth` 390px. Pada tabel ponsel, wrapper memiliki overflow lokal, misalnya Pesanan 360/1058px dan Laporan 360/622px.

## Interaksi dan aksesibilitas

- Keyboard: Tab memindahkan fokus ke aksi yang dapat digunakan. Focus ring terukur `3px solid` dengan offset 2px.
- Reduced motion: emulasi browser mengaktifkan media query; transition menjadi 0,00001 detik dan animation 0 detik.
- Reduced transparency: tidak dapat diemulasikan oleh Playwright Chromium yang tersedia. Aturan CSS diverifikasi untuk mengganti glass dengan permukaan solid dan menghapus backdrop blur.
- High contrast: aturan `prefers-contrast: more` menegaskan border kontrol dan panel.
- Target sentuh: kontrol utama minimum 44px; input dan CTA utama 48px atau lebih.
- Semantik: halaman memakai heading, navigation, region/aside, label input, aria-label pada aksi ikon, aria-pressed untuk pilihan, dan dialog native.
- Kontras WCAG: pasangan teks utama 14,55:1; teks sekunder pada putih 5,73:1; sukses 6,39:1; kritis 5,85:1; warning 6,59:1; putih pada hijau Posmivo 9,73:1. Semua lulus 4,5:1 untuk teks normal.

## State yang diperiksa

- Login tanpa sesi dan akses email cadangan.
- Dashboard berisi data.
- Kasir kosong dan terisi, termasuk 11 item serta scroll ke item terakhir.
- Loading dan data tersedia pada Pesanan dan Jejak aktivitas.
- Tabel status, filter, input, switch, badge, tombol destruktif, dan sticky action pengaturan.
- Console setelah autentikasi tidak menunjukkan error aplikasi. Dua respons 401 pada halaman login adalah pemeriksaan sesi tanpa autentikasi yang diharapkan.

## Pengujian otomatis

| Perintah                            | Hasil                                                                                                                                                                                         |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm --filter @pos/web test`       | Lulus, 12 file dan 60 test                                                                                                                                                                    |
| `pnpm --filter @pos/web typecheck`  | Lulus                                                                                                                                                                                         |
| `pnpm --filter @pos/web lint`       | Lulus                                                                                                                                                                                         |
| `pnpm --filter @pos/api test`       | Lulus, 33 test; 29 test integrasi dilewati karena mode lingkungan                                                                                                                             |
| `pnpm --filter @pos/mobile test`    | Lulus, 2 test printer                                                                                                                                                                         |
| `pnpm --filter @pos/contracts test` | Lulus, 19 test                                                                                                                                                                                |
| `pnpm typecheck`                    | Lulus, 5 package                                                                                                                                                                              |
| `pnpm lint`                         | Lulus, 5 package                                                                                                                                                                              |
| `pnpm test`                         | Lulus; web 60, API 33, contracts 19, mobile 2; database tidak memiliki file test                                                                                                              |
| `pnpm build`                        | Lulus; Next.js production build dan Expo Android export selesai                                                                                                                               |
| Prettier scoped pada file redesign  | Lulus                                                                                                                                                                                         |
| `pnpm format:check` seluruh repo    | Gagal pada 128 file, terutama referensi vendor `.agents/`, satu file printer native yang sudah ada, dan lockfile; bukan regresi visual. File redesign yang disentuh lulus pemeriksaan scoped. |

Sesudah quality pass React, typecheck web dan 60 test web dijalankan kembali dan tetap lulus. Aksi panel printer kini menangkap kegagalan API dan menampilkannya melalui error inline, bukan membiarkan promise gagal tanpa feedback.

## Click-through browser

Playwright membuka semua menu utama: Ringkasan, Kasir, Pesanan, Shift & kas, Menu & resep, Persediaan, Laporan, Tim & akses, Pengaturan, dan Jejak aktivitas. Pemeriksaan aman tanpa mengubah data juga mencakup:

- unduh CSV dengan nama `laporan-2026-10-25-2026-10-25.csv`;
- filter periode dashboard dan filter status pesanan;
- pilihan makan di sini serta dialog meja;
- dialog diskon dan pelanggan/catatan;
- dialog tambah menu, kategori, bahan, anggota, dan buka shift, semuanya ditutup dengan Escape;
- tab Riwayat bahan baku;
- drawer navigasi, scroll keranjang, tombol kategori, dan fokus keyboard.

Tidak ada error atau warning aplikasi pada console setelah sesi terautentikasi. Aksi yang menyimpan, membayar, menghapus, atau mengubah data tidak dikirim selama QA visual.

## Skenario yang belum diverifikasi

- Printer fisik, mode kiosk, dan APK Android tidak diuji karena perangkat serta Android SDK/JDK tidak tersedia pada mesin ini.
- Reduced transparency diverifikasi dari source CSS, bukan emulasi OS.
- Screen reader perangkat keras dan VoiceOver belum diuji langsung.
- Tidak ada transaksi pembayaran baru yang dikirim selama QA visual. Produk yang ditambahkan hanya draft keranjang pada sesi browser lokal.

## Known issues

- Tabel kompleks pada ponsel memerlukan scroll horizontal lokal. Ini dipilih agar kolom dan tindakan tidak hilang; untuk pekerjaan tabel intensif, tablet atau desktop tetap lebih sesuai.
- Halaman Pengaturan panjang. Pada desktop panel fitur sticky mengurangi perpindahan; pada ponsel alur tetap satu kolom dan memerlukan scroll vertikal.

## Final design quality gate

1. Ya. Tugas utama, periode, KPI, dan tindakan kasir memiliki urutan visual yang lebih cepat dipindai.
2. Ya. Satu drawer dan label halaman yang konsisten dipakai pada seluruh modul.
3. Ya. Glass menandai lapisan fungsional; data dan form tetap berada di permukaan solid.
4. Ya. Dashboard memakai grid proporsional, kasir tablet mempertahankan katalog dan pesanan, serta ponsel menumpuk secara alami.
5. Ya. Buka kasir, Simpan, Periksa & bayar, Tambah, dan ekspor berada dekat konteksnya.
6. Ya. Grafik selalu terlihat dan tabel tetap lengkap dengan scroll lokal pada layar sempit.
7. Ya. Material glass tidak dipakai pada kartu data, baris tabel, atau tile produk.
8. Ya. Token, radius, input, tombol, status, panel, tabel, dan focus digunakan lintas halaman.
9. Ya. Identitas hijau, logo, foto kopi, dan ritme tenang memberi karakter tanpa efek dekoratif berlebih.
10. Ya. Kontrak API, alur autentikasi, transaksi, izin, dan data tidak diubah oleh redesign.
11. Ya untuk pemeriksaan browser, keyboard, kontras, reduced motion, dan responsive viewport. VoiceOver serta printer/perangkat fisik tetap belum diverifikasi.
12. Ya. Token berada pada satu file, komponen yang ada diperbaiki, dan tidak ada library UI paralel atau dependensi baru.

Laporan Anti Slop yang diwajibkan tersedia di [delivery gate](anti-slop-delivery-gate-2026-10-25.md).
