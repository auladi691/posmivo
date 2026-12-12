# Handoff Posmivo · warna, ilustrasi, dan splash

> **Pembaruan 23.02 WIB** · Baca [sesi redesign POS terbaru](SESSION_POS_LIGHT_2026-12-11.md) dan [prompt lanjutan](PROMPT_LANJUT_POS_LIGHT.md) terlebih dahulu. Catatan di bawah merekam sesi aset sebelumnya. Keputusan tentang tema, font, durasi splash dan status uji telah berubah.

Disimpan 11 Desember 2026, WIB. **Prioritas pemilik adalah aplikasi POS → Super Admin pengelola SaaS → website pemasaran.** Pekerjaan saat ini bersifat lokal di branch `main`. Aset dan perubahan kode berada di working tree, termasuk berkas yang belum dilacak Git. Agen di mesin lain memerlukan salinan working tree ini. Sebelum melanjutkan, baca [aturan proyek](../AGENTS.md), [aturan frontend](../apps/web/AGENTS.md), [panduan Velodrome](../DESIGN.md), dan [inventaris aset](../design-system/ASSETS.md).

## Keputusan visual pemilik

| Bagian | Acuan yang disetujui |
| --- | --- |
| Identitas | Nama tampilan **Posmivo**. Pakai lettering dan simbol mesin kasir dari [master logo](../design-system/brand-concepts/posmivo-kafe/logo.svg). Ikon aplikasi memakai simbol mesin kasir yang sama. |
| Warna dan huruf | Primer **Blue Ribbon `#1D65F3`**. Referensi juga menentukan Orange `#F05C06`, Calypso `#287192`, Lavender `#C78BFF`, serta **Public Sans** dengan bobot 400, 500, 600, 700 untuk UI. Lettering logo memakai aset tersendiri. Lanjutkan melalui token dan komponen Velodrome yang sudah ada. |
| Ilustrasi | Suasana kafe Indonesia, kasir melayani pelanggan, gaya editorial gouache 2D, tekstur kertas, pencahayaan hangat dan aksen biru. Gunakan [master tablet](../design-system/brand-concepts/posmivo-kafe/ilustrasi-tablet.webp) dan [master ponsel](../design-system/brand-concepts/posmivo-kafe/ilustrasi-ponsel.webp). |
| Motion | Gestur kasir menyentuh terminal, kertas keluar dari printer, pelanggan menerima struk, dan lettering Posmivo muncul mengikuti bentuknya. Hormati pengurangan gerak. Pertahankan waktu masuk kasir yang singkat. |

## Yang sudah tersedia di working tree

- **Warna.** Token primer, varian tekan, dan label putih ada di [tokens.css](../apps/web/app/tokens.css) dan [tema runtime](../apps/web/app/brand-theme.ts). Primer sudah biru pada Terang, Gelap, dan Sistem. Aksen brand di beberapa peran masih lime, sedangkan ring fokus dan sebagian grafik masih violet. Tipografi UI masih memakai Geist. Migrasi seluruh palet dan Public Sans masih terbuka.
- **Aset.** Paket master memuat logo, simbol, ikon, ilustrasi, poster, dan dua video. Web memakai video atau poster sesuai orientasi dan preferensi gerak. Shell Android merujuk GIF atau poster lokal. Pada web, preview penuh `?splash=1` diberi waktu 5,5 detik, sementara pembukaan normal menampilkan sekitar 1,05 detik sebelum memudar. Periksa bahwa logo dan inti adegan terbaca pada pembukaan normal. [Inventaris](../design-system/ASSETS.md) · [Splash web](../apps/web/app/splash.tsx) · [Splash Android](../apps/pos/app/index.tsx)
- **Ilustrasi state.** Seluruh 16 WebP transparan berukuran 384 × 384 px telah diimpor oleh komponen bersama. Alias lama masih berfungsi. Nota terbuka memakai `orders` → `no-orders`, notifikasi kosong memakai `no-activity`, panel koneksi memakai `connection` → `connection-lost`, dan penjualan yang tersimpan lokal memakai `offline-saved`. Seluruh 16 gambar termuat di galeri pengembangan. [Registri](../apps/web/app/ui-illustration.tsx) · [Pratinjau](../design-system/brand-concepts/posmivo-kafe/state-preview.jpg)
- **Pembuatan aset berikutnya.** Ada **18 prompt siap salin**, satu untuk tiap state dan satu untuk tiap orientasi splash. Tiap blok menyebut referensi, adegan, warna, ukuran, dan nama berkas. Gunakan aset yang sudah disetujui untuk pekerjaan pemasangan. [Prompt per aset](../design-system/PROMPT_ILUSTRASI.md)
- **Ikon layanan POS.** Paket 17 ikon memakai objek datar dan bidang pastel organik dengan palet dari token Velodrome. Komponen bersama tampil di Beranda mobile, Semua fitur, dan galeri desain. BrowserOS Neo memverifikasi delapan pintasan Beranda dan 13 menu Semua fitur, termasuk navigasi serta perpindahan tema. Tes web 254/254 dan build web lulus. [Komponen ikon](../apps/web/app/mobile-home-icons.tsx)

## Urutan kerja agen berikutnya

1. **Hubungkan tiga state ke alur nyata.** Mulai dari kondisi hasil pembayaran yang belum pasti di [sales.tsx](../apps/web/app/sales.tsx) untuk `payment-pending-review`. Bedakan hasil pembayaran dari hasil simpan pesanan pada cabang yang sama. Telusuri hasil pengiriman dan kegagalan pada [direct-print.tsx](../apps/web/app/direct-print.tsx) untuk `print-receipt` dan `printer-error`. Gunakan komponen umpan balik yang ada. Tulis pesan sesuai bukti yang tersedia, misalnya “dikirim ke printer” bila perangkat baru mengakui pengiriman. Uji setiap cabang dengan fixture. Lanjutkan dengan mencocokkan seluruh registri ke lokasi pemanggil langsung, alias, atau komponen bersama.
2. **Selesaikan migrasi warna dan tipografi POS.** Inventarisasi aksi primer, navigasi aktif, fokus, grafik, status, dan permukaan di kasir serta admin toko. Petakan setiap peran ke token bersama, tentukan pasangan teks/latar yang lulus kontras, lalu sinkronkan CSS, tema runtime, spesimen, dan dokumen desain. Untuk Public Sans, sediakan font lokal agar APK dan web yang dicache tetap bisa merender saat offline. Pertahankan pilihan tema tersimpan, identitas outlet, semantik status dan keterbacaan struk cetak.
3. **Periksa identitas dan ergonomi per layar.** Cek logo di layar masuk, sidebar, navigasi ringkas, PWA, dan launcher Android. Gunakan simbol tersendiri di ruang sempit serta master lettering saat ruang mencukupi. Audit alur kasir dan admin toko, terutama formulir, dialog, tabel/kartu, notifikasi, serta state kosong. Pertahankan foto produk dan perilaku transaksi. [Alur UX](ux-flows.md) · [Matriks perangkat](../quality/device-matrix.md)
4. **Verifikasi di BrowserOS Neo dan MuMu Player.** Pakai data sintetis, ponsel dan tablet, portrait serta landscape. Periksa Terang, Gelap, Sistem, pengurangan gerak, ukuran ilustrasi 96/144 px, buka awal dan muat ulang. Uji transaksi offline secara end-to-end pada APK uji, lalu sambungkan kembali dan pastikan antrean tersinkron satu kali. Simulasikan cetak tanpa mengaktifkan printer produksi. Catat build, perangkat, state, hasil, dan bukti. Ukur ukuran aset, waktu pembukaan, serta kebutuhan memori agar aplikasi tetap ringan. [Kriteria penerimaan](../quality/acceptance-criteria.md) · [Aturan bisnis](business-rules.md)
5. **Lanjutkan lingkup SaaS sesuai tahap.** Untuk POS, catat kebutuhan import/export serta self-order melalui WhatsApp sebagai backlog dan periksa fitur yang sudah tersedia sebelum membuat tiket. Sesudah POS terverifikasi, lanjutkan Super Admin untuk tenant/outlet, paket, dan peninjauan langganan sesuai [rencana paket](PAKET_POSMIVO.md) serta [tracker lokal](agents/issue-tracker.md). Website pemasaran berada di tahap terakhir, dengan cerita visual dari alur transaksi kafe dan animasi yang menyambung saat scroll. Target biaya VPS sekitar Rp50 ribu per bulan masih perlu dibuktikan dengan pengukuran beban dan biaya hosting.

## Bukti dan batas verifikasi saat sesi disimpan

| Pemeriksaan | Status | Cakupan |
| --- | --- | --- |
| Registri dan galeri web | PASS | BrowserOS Neo memuat 16 ID unik di `/dev/design-system`. Masing-masing gambar melaporkan lebar intrinsik 384 px. |
| Typecheck, lint, audit design system | PASS | Pemeriksaan sesi aset lulus. Audit memeriksa 28 pasangan kontras pada tema Terang dan Gelap. |
| Build produksi web | PASS | Build lokal dari salinan sumber selesai. Ini belum memverifikasi APK atau produksi. |
| Seluruh suite tes sesi aset | BLOCKED | Eksekusi melalui Turbo terkendala izin tulis cache/log. Eksekusi alternatif tidak meninggalkan ringkasan hasil lengkap. Ulangi di checkout lokal yang dapat ditulis dengan PostgreSQL uji. |
| MuMu WebView 95 pada build kompatibilitas terdahulu | PASS | Terbatas pada login dan membuka Kasir. |
| Ikon layanan pada MuMu WebView 95 | BLOCKED | Browser bawaan MuMu dapat masuk ke fixture, tetapi build web standar kehilangan gaya shell. Verifikasi visual ikon perlu build kompatibilitas. |
| APK dengan aset terbaru, transaksi offline lalu sinkron, matriks visual lengkap | NOT TESTED | Perlu bukti pada build dan perangkat yang diuji. Server uji lama di port 3177 telah berhenti. |

Gunakan [panduan lingkungan](ENVIRONMENTS.md) untuk GitHub, VPS, dan setup lokal. Periksa status proses serta working tree saat melanjutkan. Sesi ini menyimpan perencanaan lokal. Publikasi Git maupun deploy memerlukan izin eksplisit pemilik.
