# Tagihan aktif: posisi, durasi, grid 3 kolom dan popup detail — 30 Oktober 2026

Status: sudah dirilis dan aktif di production live (`https://pos.43.173.41.177.sslip.io`) pada commit `bf6b66c`. APK WebView cukup me-refresh halaman; tidak ada perubahan database atau native printer.

## Keputusan layout

Pemilih Daftar menu / Tagihan aktif (jumlah) berada di atas katalog, di luar area yang digulir. Daftar tagihan memakai seluruh ruang panel kiri ketika dipilih. Keranjang tetap terlihat di kanan. Panel lipat lama di bawah katalog dihapus sehingga daftar tidak lagi dibatasi tinggi 240px.

### Pembaruan Grid dan Tampilan Kartu

1. **Grid 3 Kolom**: Kartu diatur dalam grid 3 kolom (`repeat(3, minmax(0, 1fr))`), responsif menjadi 2 kolom pada tablet portrait/layar sedang dan 1 kolom pada ponsel. Kartu tidak lagi berukuran kaku 280px sehingga ruang kerja tablet kasir terisi lebih proporsional dan tidak kebesaran.
2. **Daftar Menu Dipesan di Kartu**: Kartu kini menampilkan preview menu yang dipesan (hingga 3 baris dengan format `1× Kopi Susu`, dan indikator `+X menu lainnya` jika pesanan banyak). Kasir langsung mengetahui isi pesanan tanpa harus menebak.
3. **Penyederhanaan Tombol Depan & Popup Detail**:
   - Kartu depan hanya menampilkan dua tombol utama: **`[Detail]`** dan **`[Bayar]`** (primary). Tidak ada lagi 5 tombol berdesakan di depan kartu.
   - Menekan **`[Detail]`** atau mengetuk kotak preview menu akan membuka **Popup Detail Tagihan**:
     - Menampilkan rincian lengkap pesanan (nama menu, catatan, modifier, harga satuan, subtotal per item).
     - Rincian biaya akurat (Subtotal, Diskon, Layanan, Pajak, Grand Total, Riwayat pembayaran yang sudah masuk, dan Sisa tagihan).
     - Menampung seluruh tindakan operasional secara seamless: **`[Batalkan tagihan]`**, **`[Ubah diskon / Diskon]`**, **`[Cetak ▾]`** (DirectPrintControl Bar/Dapur/Pelanggan), **`[Tambah menu]`**, dan **`[Bayar]`**.

## Perhitungan dan batas

- Durasi dari created_at pesanan pertama yang sudah tersedia di endpoint table-orders. Tambahan menu tidak mereset waktu. Urutan server tetap dari created_at paling lama.
- Pembaruan setiap 60 detik selama panel tagihan dibuka dan saat aplikasi kembali foreground. Menggunakan jam perangkat, tanpa request API tambahan atau perubahan data server.
- Label: Baru dibuka, 25 menit, 1 jam 10 mnt, atau 1 hari 2 jam. Timestamp tidak valid menjadi Durasi belum tersedia; selisih negatif karena perbedaan jam dibatasi nol. Waktu pembukaan lengkap tersedia melalui title pada durasi.
- Jumlah adalah jumlah tagihan terbuka, bukan jumlah meja unik. Endpoint tetap mencakup dine-in dan bawa pulang yang belum lunas.
- Nilai paid_total, sisa, pembatasan diskon setelah pembayaran pertama, izin role, kategori dokumen cetak, pembatalan dan alur pembayaran sebelumnya dipertahankan. Tidak menambahkan status meja kosong/terisi atau ambang peringatan keterlambatan buatan.
- Data memuat, gagal dimuat dan kosong memiliki tampilan berbeda. Keranjang/filter katalog tidak dihapus saat berpindah tampilan.

## Verifikasi

- 147 tes web lulus (termasuk 12 pengujian `open-bills.test.tsx` untuk durasi, preview menu pada kartu, pembukaan popup detail, dan eksekusi tindakan).
- TypeScript monorepo (`pnpm typecheck`) dan build produksi web (`next build`) lulus. Tidak ada perubahan API/database/native, migrasi, APK atau pengaturan printer.
- Browser Pemilik lokal: grid 3 kolom diperiksa; kontrol tindakan 44px; pembukaan popup detail dan transisi ke formulir pembayaran / penambahan menu berjalan tanpa error.
