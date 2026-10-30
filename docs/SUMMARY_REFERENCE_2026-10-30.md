# Ringkasan sesuai referensi pemilik — 30 Oktober 2026

Status: sudah commit/push ke main dan dirilis ke VPS dari `9c05d14fb94c8aa2e909311e7879dae62d0a98f7` pada 30 Oktober 2026. Baseline sebelumnya `bb4a7ea`; pengujian interaksi browser memakai akun Pemilik lokal. Pemeriksaan visual terautentikasi live masih menunggu login ulang pengguna.

## Perubahan

1. Pilihan Hari ini, 7 hari, 30 hari dan Pilih tanggal terlihat langsung di samping Buka kasir. Tanggal pembanding dan waktu pembaruan tetap ada. Rentang khusus tetap berlabel dan dibatasi 90 hari.
2. Empat KPI mempertahankan perhitungan sebelumnya: Penjualan lunas, Tagihan lunas, Rata-rata tagihan dan Laba kotor. Ikon memakai aksen lembut, kartu beradius 22px dan shadow tipis. Growth dan angka pembanding tidak direkayasa. Nilai pembanding nol/negatif tetap Belum terukur.
3. Grafik biru mendukung ketuk, pointer serta slider keyboard tersembunyi yang memiliki label dan fokus terlihat. Tooltip menunjukkan tanggal dan nilai asli. Penjualan, Tagihan dan Laba dapat diganti tanpa mengubah KPI. Pemilihan disimpan berdasarkan tanggal, bukan indeks yang dapat menunjuk hari berbeda setelah periode berubah. Data satu titik serta laba negatif tetap didukung.
4. Panel Kondisi kedai berisi status berdasarkan data aktual, rincian shift dan peringatan stok/menu. Shift lama memunculkan Perlu perhatian; tidak ada indikator semua sistem siap atau persentase stok buatan. Akses tindakan mengikuti izin yang sudah berlaku.
5. Aktivitas terbaru maksimal lima baris dengan ikon makan di sini/bawa pulang, meja, pelanggan, waktu, status dan total. Ketuk baris membuka dialog Detail pesanan melalui endpoint detail yang sudah ada, tanpa tab baru. Memuat menu/catatan, subtotal, diskon, pajak/layanan, total, status dan sumber pembayaran. Ada status memuat, error/Coba lagi, Escape dan pengembalian fokus. Aktivitas tetap di luar filter grafik.
6. Menu terlaris hanya tiga teratas dengan foto asli, fallback ikon bila foto gagal, peringkat, kategori dan jumlah porsi. Tidak ada batang progres.
7. Tidak menambahkan tombol titik tiga tanpa fungsi, kartu KPI yang seolah dapat diklik, notifikasi atau shift di top bar. Komponen bersama SummaryCard hanya mendapat className opsional agar perubahan visual lokal Ringkasan tidak mengubah Laporan/Shift.

## Penyempurnaan pukul 17.58

Empat koreksi dari screenshot pemilik: pill aktif mengikuti radius induk dengan padding/gap seragam tanpa translasi ketika ditekan; aktivitas lima dan popup; produk tiga tanpa progres; kondisi kedai tiga bagian dengan ikon, judul, tombol 44px dan deskripsi seragam, tanpa kotak bertingkat. Indikator pulse hanya pada Perlu perhatian; reduced motion mematikan pulse. Warning shift memakai amber, tanpa menyatakan kesalahan fatal atau semua sistem siap.

## Jarak judul dan deskripsi — pukul 18.05

Judul dan deskripsi dikelompokkan menjadi satu; kontrol di kanan tidak lagi mendorong deskripsi ke bawah. Jarak ke deskripsi 4px pada Tren, Kondisi kedai, Aktivitas dan Menu terlaris, diverifikasi melalui layout browser. Keterangan Hari ini belum lengkap dihapus sesuai permintaan. 129 tes web dan build produksi tetap lulus; kemudian dirilis pada commit yang tercatat di atas. [Bukti](screenshots/summary-reference-2026-10-30/spacing-1024.png).

## Pemeriksaan

- 129 tes web lulus, termasuk delapan tes interaksi: preset/tanggal kosong dan valid, perubahan metrik tanpa mengubah KPI, pemilihan hari dan pergantian periode, peringatan shift lama status aktivitas belum lunas/dibatalkan, batas lima/popup/tutup/pemulihan fokus, error/retry detail, dan tiga menu tanpa progres.
- Build produksi web lulus, termasuk pemeriksaan TypeScript. Tidak mengubah source API/native atau migrasi sehingga tidak menjalankan ulang build APK.
- Browser: Hari ini (tanpa penjualan), 7 hari, 30 hari, tanggal khusus 24–28 Oktober, validasi tanggal kosong, tooltip 28 Oktober Rp258.010 dan laba Rp199.905, serta kontrol keyboard tanggal berhasil diperiksa.
- Ukuran 1024×768, 960×600 dan 768×1024: lebar dokumen sama dengan viewport, tanpa overflow horizontal. Target kontrol periode/metrik 44px. Empat KPI pada landscape, dua kolom pada portrait. Pada landscape sempit, growth/pembanding ditumpuk seragam.
- Pada portrait, Kondisi kedai diprioritaskan sebelum grafik sesuai keputusan audit sebelumnya. Berikutnya aktivitas dan menu terlaris.
- Ini pemeriksaan browser pada ukuran tablet, bukan bukti UAT perangkat fisik atau printer. Tidak membuat/mengubah transaksi bisnis.

## Bukti visual

- [Tablet landscape 1024×768, halaman penuh](screenshots/summary-reference-2026-10-30/tablet-1024-full.png).
- [Tablet portrait 768×1024, halaman penuh](screenshots/summary-reference-2026-10-30/tablet-768-full.png).

## Bukti penyempurnaan

- [Ringkasan 1024×768](screenshots/summary-reference-2026-10-30/refined-1024-full.png).
- [Ringkasan portrait](screenshots/summary-reference-2026-10-30/refined-768-full.png).
- [Popup detail pesanan](screenshots/summary-reference-2026-10-30/detail-tablet-1024.png).

Popup nyata diuji pada 1024×768 dan 960×600; tinggi dialog 540px pada viewport 600px, kontrol tutup 44px tetap terlihat. Escape mengembalikan fokus ke baris asal. Pemeriksaan daftar: lima aktivitas, tiga produk dan satu indikator pulse. Tidak ada overflow pada tiga ukuran tablet.

## Verifikasi rilis live

- Kode aplikasi `9c05d14f` sudah berada di GitHub main dan di VPS. Marker `.release-commit` cocok; seluruh source web terlacak cocok berdasarkan SHA-256, kecuali file next-env yang dihasilkan build.
- Build produksi di VPS lulus. Health/readiness HTTPS serta halaman awal dan 11 aset static mengembalikan respons berhasil.
- Backup privat tersedia di `/home/ubuntu/backups/summary-9c05d14f`: database dump dengan manifest terbaca, source web, environment dan metadata proses. Jalur pemulihan ke output web sebelumnya disiapkan.
- Tidak menjalankan migrasi/reset atau me-restart API. Hash seluruh berkas build API dan environment sebelum/sesudah identik.
- Jumlah sebelum/sesudah tetap 31 pesanan, 35 pembayaran, 65 item pesanan, 62 bahan dan 271 pergerakan stok.
- Tab live dimuat ulang, tetapi sesi kembali ke layar PIN. Login ulang diminta melalui aplikasi; pemeriksaan popup terautentikasi live belum dinyatakan lulus. Interaksi lokal dan paritas build/source telah diverifikasi.
- APK WebView 0.2.5 cukup memuat ulang halaman; pengaturan printer dan driver native tidak berubah. Tidak membuat APK baru.
- `docs/penjualan/` dan `docs/flow-screenshots/` tetap lokal dan tidak dimasukkan ke commit ini karena merupakan dokumen terpisah dari perubahan Ringkasan.
