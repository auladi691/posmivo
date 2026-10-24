# Verifikasi pembayaran prioritas 2

Tanggal: 24 Oktober 2026, Asia/Jakarta.

## Hasil

Versi lokal mendukung profil QRIS dan mesin EDC yang dapat diatur, pembayaran tunai, QRIS, EDC, serta campuran tunai + QRIS atau tunai + EDC. Perubahan berlaku pada penjualan langsung dan pelunasan tagihan meja.

Backend memvalidasi bahwa alokasi tepat sama dengan total tagihan, hanya memiliki satu bagian tunai dan satu bagian non-tunai, penyedia masih tersedia, tunai cukup, dan QRIS/EDC sudah dikonfirmasi. Setiap bagian disimpan sebagai pembayaran terpisah dengan nama penyedia saat transaksi. Idempotency tetap memakai satu nomor transaksi dengan suffix stabil untuk setiap bagian.

Laporan tidak lagi bergantung pada join pembayaran yang dapat menggandakan baris pesanan. Omzet dan jumlah pesanan dihitung sekali dari pesanan, sedangkan rincian metode menjumlah nilai alokasi. Refund dan void memproses semua bagian pembayaran. Struk menampilkan metode serta penyedia setiap bagian.

## Pemeriksaan antarmuka

Browser dalam aplikasi digunakan pada localhost, bukan browser eksternal. Dialog tagihan meja diperiksa untuk Tunai, QRIS, EDC, dan campuran. Pilihan QRIS lokal berisi QRIS utama, BCA, dan BRI; pilihan EDC berisi BCA dan BRI. Campuran Rp50.000 tunai dari total Rp125.600 menghasilkan sisa Rp75.600 pada inspeksi manual, dan komponen terotomasi membuktikan contoh Rp40.000 + Rp60.000 dari total Rp100.000.

Tombol aksi yang sempat menutupi kolom pada dialog pendek ditemukan saat inspeksi dan diperbaiki. Tombol sekarang mengikuti alur dokumen setelah konfirmasi. Bagian atas dan bawah dialog dapat digulir tanpa isian tertutup. Tidak ada pembayaran yang dikirim saat inspeksi browser.

## Pengujian

- Tes API: 51 lulus, termasuk pembayaran campuran langsung/meja, retry idempoten bersamaan, laporan tanpa duplikasi, refund, void, dan pemulihan stok.
- Tes web: 55 lulus, termasuk interaksi komponen Tunai + EDC dan payload dua alokasi.
- Typecheck: lima paket lulus.
- Lint: lima paket lulus pada pemeriksaan sebelum penutupan dokumentasi.
- Build produksi: lima paket lulus pada pemeriksaan sebelum penutupan dokumentasi; web Next dan export Android berhasil.
- Migration `0012_natural_pyro.sql` diterapkan hanya pada PostgreSQL lokal dan menambah snapshot `payments.provider_name`.

## Batas dan status rilis

QRIS tetap QRIS statis/manual, bukan QRIS dinamis sesuai nominal dari acquirer. EDC hanya mencatat hasil yang dikonfirmasi kasir, tidak berkomunikasi langsung dengan terminal. Printer fisik, settlement bank, QRIS nyata, dan perangkat tablet fisik belum diuji.

Perubahan berada di branch lokal `codex/local-hig-refinement`. Belum commit, push, deploy, atau mengubah database production. Live GitHub/Vercel tetap seperti sebelumnya sampai pemilik meminta rilis dan migration production diverifikasi.
