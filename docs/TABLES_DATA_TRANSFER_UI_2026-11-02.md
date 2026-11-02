# Tabel, kelola data Excel, dan kartu ringkasan - 2 November 2026

## Ruang lingkup

- Tabel bersama pada Menu & resep, Pesanan, Shift/kas, laporan, tim/akses, dan pengaturan memakai satu menu Lainnya bila tindakan baris lebih dari satu. Tindakan tunggal tetap langsung terlihat. Antrean produksi staf mempertahankan tindakan tahap pesanan agar tidak menambah langkah kerja.
- Menu tindakan memakai portal agar tidak terpotong area scroll. Posisi mengikuti tombol dan batas layar; menutup saat halaman digeser; mendukung Escape, panah, Home/End, dan klik luar. Target sentuh minimum 44 px.
- Tabel bersama memakai scroll vertikal/mendatar, sticky header, dan tinggi berdasarkan viewport, mengikuti Persediaan. Tabel rincian grafik juga dibatasi tingginya. Saat mencetak, batas scroll dilepas agar laporan lengkap.
- Menu & resep: Kelola data berisi Unduh template Excel, Ekspor Excel, Impor Excel, dan Kelola kategori. Tambah menu tetap sebagai aksi utama.
- Persediaan: Kelola data menyatukan template/ekspor/impor; Tambah bahan dan Stok masuk tetap terlihat.
- Seluruh SummaryCard memakai bentuk ikon lingkaran, ukuran 40px, garis dan warna lembut yang sama dengan Home. Warna mengikuti jenis metrik: penjualan biru, tagihan ungu, kas/rata-rata jingga, laba hijau.

## Excel

- Format .xlsx, maksimal 1 MB/500 baris per sheet. Template dibuat langsung oleh API dengan sheet Panduan.
- Menu: sheet Menu (SKU, Nama menu, Kategori, Harga, Status), sheet Resep opsional (SKU menu, SKU bahan, Jumlah per porsi). SKU existing memperbarui metadata, SKU kosong membuat master baru. Resep hanya berubah bila sheet Resep diisi; membuat versi baru dan mempertahankan riwayat.
- Bahan: sheet Bahan (SKU, Nama bahan, Satuan, Area Bar/Dapur, Harga pokok, Batas minimum, Status). Tidak mengubah satuan bahan existing lewat impor.
- Ekspor bahan menyertakan sheet Stok (referensi), termasuk saldo dan tanggal masuk terakhir. Impor bahan tidak mengubah saldo stok/tanggal masuk. Penerimaan tetap lewat Stok masuk agar riwayat dan kedaluwarsa tetap tervalidasi.
- Pratinjau menampilkan tambah/perbarui, SKU, harga, status, kategori/area dan rincian resep. Tidak ada penulisan sebelum Simpan impor.
- Validasi menolak SKU ganda, nama baru yang menduplikasi data existing, kategori/bahan tidak ditemukan, angka tidak valid, formula/tautan, dan berkas terlalu besar. Resep Hot/Ice terpadu tetap diedit melalui editor Hot/Ice.
- Semua perubahan dalam satu transaksi tenant dan idempotency key. Jika data berubah setelah pratinjau, penyimpanan ditolak dan perlu pratinjau ulang.
- Impor membutuhkan catalog.manage atau inventory.manage; feature gate tetap berlaku. Ekspor mengikuti izin baca. Tidak mengubah izin peran.

## Verifikasi

- 153 tes web, termasuk portal menu baris, satu tindakan langsung, fokus keyboard dan Escape, serta regresi persediaan.
- 103 tes API menggunakan database uji terisolasi: unduh template/ekspor, pratinjau tanpa tulis, impor menu/bahan/resep, retry tanpa duplikasi, penolakan data berubah, invalid row/formula, dan akses kasir ditolak.
- Typecheck API/web dan build produksi lulus.
- Browser data uji diperiksa pada viewport 921px: tabel menu, menu Lainnya, sticky header saat scroll, Kelola data, dan dialog impor. Data operasional tidak dipakai sebagai data uji impor.
- Tidak ada migrasi database, reset, impor produksi otomatis, atau perubahan APK native. APK mengambil UI baru setelah refresh/sinkronisasi online.

## Rilis

Status rilis dan pemeriksaan produksi dicatat setelah deployment selesai. Berkas .env, password, PIN, token, dan backup database tidak masuk Git.
