# Checkpoint sesi POS: 2 November 2026

Dokumen ini merangkum kondisi terbaru dan mengalahkan catatan historis yang masih menyebut rencana/belum live/APK lama. Tidak berisi password, PIN, token, isi keystore atau URL database berkredensial.

## Produksi dan source

- Repository kerja: `/Users/definiteuxd/Documents/POS`, branch `main`.
- Produksi: https://pos.43.173.41.177.sslip.io/ (VPS SumoPod). Tidak menggunakan Vercel, Supabase atau InstaBox untuk layanan produksi sekarang.
- Kode web/API live: `24d6ef1`, build web `.next-online-24d6ef1`. PM2 menjalankan halmit-api dan halmit-web.
- Source native terbaru: `81092cc`, APK 0.3.2. Perubahan native tidak memerlukan penyalinan source mobile ke server web.
- Perubahan data snack didokumentasikan pada `aa111fc` dan `f3007d0`; resep/persediaan sudah diterapkan di database live, bukan seed lokal yang harus diimpor lagi.
- Source dan dokumentasi sesi sudah di-commit/push ke GitHub main. Server tidak berupa checkout Git; verifikasi rilis menggunakan manifest/hash berkas. Jangan menganggap commit dokumentasi harus dibangun ulang di server.
- Perubahan UI tidak memindahkan data pengembangan ke live. Data produksi sudah direset sebelumnya dan sekarang berisi data operasional baru; jangan reset, seed, atau menyalin database lokal.

## GoFood dan GrabFood

- Client hanya meminta penanda kanal GoFood/GrabFood, harga sama dengan menu biasa. Tidak ada ShopeeFood, markup, harga platform, sinkronisasi API platform atau rekonsiliasi komisi/pencairan.
- Pesanan diterima di aplikasi merchant, lalu dicatat manual pada Halmit. Pilihan jenis pesanan berada pada satu dropdown ringkas di keranjang, bukan empat tombol permanen. Opsi: Makan di sini, Bawa pulang, GoFood, GrabFood.
- Ikon empat opsi berbeda; pemilih 48 px, menu mengikuti posisi pemicu, mendukung keyboard/Escape dan klik luar. Tampilan dua baris tombol dibatalkan karena memakan area daftar pesanan tablet.
- Kanal mitra tidak memakai meja/jumlah tamu. Tidak menambah field wajib nomor pesanan/driver. Nama pelanggan dan catatan existing tetap tersedia.
- Pembayaran melalui mitra dicatat terpisah dari uang tunai laci, sehingga tidak menambah kas fisik shift. Nominal mitra bukan bukti dana bersih sudah cair ke rekening.
- Stok memakai resep existing. Cetak otomatis/manual dan kategori Bar/Dapur memakai mekanisme lama; label kanal ikut pesanan/struk/tiket/laporan dan ekspor.
- Transaksi mitra memerlukan internet; tidak diam-diam dijadikan tunai offline. Pembayaran tunai offline existing tetap tersedia.
- Verifikasi release: 106 tes API PostgreSQL terpisah, 156 tes web, 53 contracts lulus; build server/source 24/24 cocok; HTTPS utama/health 200; 28 aset offline SHA-256 cocok. Browser live quote GoFood/GrabFood Air Mineral Rp7.000 diperiksa tanpa menyimpan transaksi.
- [Rincian implementasi dan rilis](ONLINE_ORDER_MARKERS_LOCAL_2026-11-02.md).

## APK terbaru dan cache UI

- Gunakan **Halmit-POS-0.3.2.apk**, versionCode 10, package `com.coffeeshop.pos`. File di Downloads dan Desktop Mac. Jangan gunakan 0.3.1 untuk pemeriksaan pembaruan UI.
- Link lokal: `/Users/definiteuxd/Downloads/Halmit-POS-0.3.2.apk`.
- SHA-256: `6b24e31c9e0a675c224b859b09494f4865a645ee7318c7ee35188aa155279b7c`; 98.984.168 byte, empat ABI. Tanda tangan sama dengan APK sebelumnya, dipasang sebagai update tanpa uninstall/clear data.
- Build memakai JDK 17 di Mac; JDK 25 bawaan Android Studio sempat menyebabkan konfigurasi CMake gagal. Sandi signing tersedia di Keychain dan hanya dipakai dalam memori, tidak dicatat di repository.
- 0.3.1 sudah mendukung quote/label GoFood/GrabFood, tetapi screenshot pengguna menunjukkan dua tombol lama karena cache UI native tidak otomatis diperbarui saat rilis web. Pemeriksaan dulu hanya mengikuti revisi katalog/data, bukan versi UI. Instal APK mempertahankan cache lama.
- 0.3.2 memeriksa UI saat startup dengan batas tunggu dua detik/fallback offline, lalu setiap lima menit. Jika unduhan UI baru selesai saat aplikasi digunakan, tombol **Muat ulang** tersedia; tidak memaksa reload di tengah transaksi. Cache/aset/foto lama dipertahankan dan manifest berganti atomik setelah unduhan valid.
- Build signed, 68 tes native, TypeScript, tanda tangan, versi dan host produksi lulus. `adb install -r` emulator sukses, versi berubah 0.3.1 ke 0.3.2 dengan firstInstallTime tetap.
- Pengguna mengonfirmasi muncul **“Tampilan baru tersedia”**. Sudah diarahkan menekan Muat ulang saat tidak ada pembayaran berlangsung. Belum ada konfirmasi lanjutan bahwa dropdown terbaru sudah terlihat setelah reload; jangan mengklaim visual final/printer fisik sudah lulus.
- [Laporan APK 0.3.2](APK_0_3_2_SHELL_REFRESH_2026-11-02.md).

## Lima snack jadi selesai di live

| Menu | Stok awal masuk | Unit | Pemakaian per penjualan | Harga jual tetap |
|---|---:|---|---:|---:|
| Croissant Dubai Kunafa | 10 | pcs | 1 | Rp30.000 |
| Croissant Triple Choco | 10 | pcs | 1 | Rp30.000 |
| Cromboloni Chocolate | 10 | pcs | 1 | Rp30.000 |
| Cromboloni Tiramisu | 10 | pcs | 1 | Rp30.000 |
| Dubai Chewy Cookie | 10 | pcs | 1 | Rp32.000 |

- Menu existing kategori SNACK tetap dipakai, tanpa menggandakan menu atau mengubah foto/harga/kategori/status.
- Persediaan masing-masing dibuat di area **Dapur**, satuan pcs. Resep versi 1/yield 1 memotong 1 pcs barang jadi, tidak merinci bahan mentahnya.
- Harga beli/HPP masing-masing **sementara 0**, karena belum diberikan. Pemilik perlu mengisinya; nilai ini belum menggambarkan biaya beli sesungguhnya.
- Tanggal masuk 2 November 2026. Tidak mengarang kedaluwarsa atau batas minimum stok.
- Backup database privat, transaksi dengan guard scope/nama/harga/resep/bahan ganda, hash data di luar scope dan audit (12 + 3 entri) selesai. Tidak membuat transaksi penjualan uji di produksi.
- Baca ulang setelah COMMIT membuktikan saldo 10 pcs masing-masing, relasi resep 1 pcs dan area kitchen.
- [SKU dan rincian perubahan](FINISHED_SNACK_STOCK_2026-11-02.md).

## Snapshot baca ulang database

Pada checkpoint ini: **126 produk**, **100 menu aktif**, **163 bahan/barang persediaan**, **0 pesanan**, **0 pembayaran**, **143 pergerakan stok**. Angka ini snapshot, bukan target yang harus dipaksakan jika data pengguna bertambah nanti.

Empat menu aktif belum mempunyai resep:

1. Capcay Seafood.
2. Garlic Pakcoy.
3. Nasi Putih.
4. Telur Ceplok.

## Urutan berikutnya

1. Konfirmasi dropdown terbaru di APK 0.3.2 setelah tombol Muat ulang; uji di tablet operasional dan tiga tujuan printer fisik. Hasil kertas, sambungan Bluetooth/LAN, serta reprint tetap membutuhkan perangkat nyata.
2. Isi harga beli lima snack jadi. Jangan mengarang nilainya atau menganggap HPP 0 final.
3. Minta bahan/takaran empat menu tersisa, atau konfirmasi jika ada yang merupakan barang jadi. Jangan menebak resep/stok.
4. QRIS statis saat offline masih rencana; QRIS dinamis ditunda oleh pengguna. Rilis 0.3.1/0.3.2 tidak mengimplementasikan QRIS statis offline.
5. Optimasi kecepatan yang dianalisis masih backlog pada [rencana performa](PERFORMANCE_NEXT_PLAN_2026-11-02.md); jangan mengklaim semua rekomendasi itu sudah diimplementasikan.

## Berkas lain yang dipertahankan

Ada dokumen audit menu, skrip laporan dan direktori output yang sebelumnya untracked. Tidak dimasukkan sembarang ke commit atau dihapus. Artefak gambar/APK/backup tidak perlu dipaksa masuk Git. Mirror project ChatGPT di `sources/` tetap read-only.
