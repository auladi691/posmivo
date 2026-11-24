# Top bar ringkas dan respons daftar pesanan

## Diagnosis

Log Nginx produksi menunjukkan GET /api/sales sekitar 19.899.000 byte setiap 10 detik. Pemeriksaan internal /api/ready 0,008 detik; load average VPS 0,07. Ini menunjukkan masalah transfer payload, bukan bukti kekurangan CPU/RAM. Pemeriksaan agregat database menemukan receipt_settings menyumbang 26.665.370 byte pada seluruh pesanan. Pengaturan struk/aset tersimpan ini tidak diperlukan pada daftar.

## Perubahan

- Proyeksi SQL eksplisit untuk daftar Pesanan dan tagihan meja: tidak lagi mengambil receipt_settings dengan SELECT o.*. Identitas pesanan, status, item, catatan, nilai pembayaran dan tujuan cetak tetap tersedia.
- Snapshot struk tetap disimpan dan dibaca endpoint detail/cetak. Tidak ada perubahan ledger, nilai transaksi, resep, driver, atau pengaturan printer.
- Akun pada top bar menampilkan avatar 28 px, nama depan dan level/peran (misal `Aldi Owner`) satu baris dengan target sentuh minimum 44 px. Pada mobile (<600px), label peran disembunyikan agar tidak overflow. Nama lengkap, peran dan outlet tetap ada pada dialog dan label aksesibilitas. Warna/font mengikuti sistem Posmivo, tanpa dekorasi baru.
- Polling tetap 10 detik agar status pesanan tetap mutakhir; masalah diselesaikan dengan mengurangi data, bukan memperlambat pembaruan.

## Validasi sebelum rilis

- 87 tes API termasuk integrasi PostgreSQL terisolasi: aset struk 1 MB tidak masuk daftar (respons di bawah 20 KB pada fixture), tetapi tetap tersedia untuk cetak.
- 121 tes web, 5 workspace typecheck, build produksi API dan web lulus.
- Pemeriksaan browser lokal: kontrol akun membuka nama/peran/outlet lengkap, target 44 px; layout landscape 1024×768 diperiksa.
- APK 0.2.5 tidak perlu diganti: hanya web/API, bukan kode native.

## Status

Kode optimasi `e11f76b2` sudah live. Pada checkpoint 30 Oktober, marker rilis dan hash source header server cocok dengan e11f76b. Backup `/home/ubuntu/backups/operations-e11f76b2`, build server lulus, dan hitungan data sebelum/sesudah deployment identik: 30 pesanan/34 pembayaran/63 item/62 bahan. Environment tetap identik dengan backup. Readiness publik 200 sekitar 0,051 detik pada pemeriksaan checkpoint.

Enam respons /api/sales terakhir yang terlihat di log Nginx 29 Oktober berstatus 200 dengan body terkirim 2.559 byte, dibanding sekitar 19,9 MB sebelum optimasi. Ini ukuran transfer log server; waktu end-to-end tablet terbaru belum diukur. Verifikasi visual live dan portrait setelah rilis susulan belum selesai.

Penyesuaian nama depan + peran pada satu baris terdapat pada main `13bb214`, tetapi belum terverifikasi dirilis ke live (masih e11f76b). Deskripsi tampilan pada bagian Perubahan mencerminkan main. [Checkpoint dan langkah lanjut](SESSION_CHECKPOINT_2026-10-30.md).
