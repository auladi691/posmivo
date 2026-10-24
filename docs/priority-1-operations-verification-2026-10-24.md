# Verifikasi paket operasional prioritas 1

Tanggal: 24 Oktober 2026, Asia/Jakarta. Cakupan: kode dan database lokal pada branch `codex/local-hig-refinement`. GitHub, Vercel, dan database production tidak diubah.

## Hasil

- PASS jumlah meja: default bersama dan pengaturan lokal bernilai 50. Dialog kasir menampilkan pilihan Meja 1 sampai Meja 50 tanpa input keyboard.
- PASS pelanggan: nama pelanggan opsional diteruskan ke pesanan tunai maupun tagihan meja, serta ditampilkan kembali pada daftar/detail pesanan dan struk.
- PASS preset diskon: pengaturan menerima preset bernama bertipe persen atau nominal. Kasir dapat memilih preset dan tetap memiliki kontrol diskon manual. Editor menggunakan kontrol native, label tetap, target sentuh minimal 44px, dan grid dua kolom yang tidak meluber dari kartu tablet.
- PASS SKU: pembuatan menu/bahan tidak meminta SKU; API membentuk SKU dan indeks database mempertahankan keunikannya. Form edit tetap menyediakan SKU untuk kebutuhan migrasi katalog.
- PASS riwayat stok: tabel menampilkan saldo sebelum dan sesudah untuk penerimaan maupun pemakaian penjualan.
- PASS tagihan awal: tagihan meja aktif menyediakan aksi cetak sebelum pembayaran. Struk terbuka memakai label tagihan sementara dan tidak mengklaim pembayaran atau kembalian.

## Bukti pengujian

- API: 41 tes lulus dengan PostgreSQL uji lokal, termasuk penyimpanan pelanggan, diskon, SKU otomatis, serta saldo stok sebelum/sesudah.
- Web: 54 tes lulus, termasuk pemilihan preset diskon.
- Typecheck: 5 dari 5 paket lulus.
- Build: 5 dari 5 paket lulus, termasuk build produksi Next.js dan export Android Expo.
- Browser dalam aplikasi: login, Pengaturan, editor preset, Kasir, disclosure pelanggan/diskon, pemilih Meja 1–50, Persediaan, saldo sebelum/sesudah, dan form bahan tanpa SKU diperiksa di `localhost:3000`. Tidak menyimpan pesanan, pembayaran, preset, bahan, atau mutasi stok saat pemeriksaan visual.

## Batas

- Printer fisik, tagihan yang benar-benar dicetak, dan tablet fisik belum diuji.
- Split bill, pembayaran campuran, dua printer otomatis, variasi EDC/QRIS, serta diskon kategori berada pada paket berikutnya dan belum diklaim selesai.
- Akun pemeriksaan lokal sementara dibuat hanya untuk inspeksi browser, lalu sesi, membership, dan akun tersebut dihapus. Tidak ada kredensial yang disimpan dalam dokumentasi.
