# Pemeriksaan Pengaturan, 12 Oktober 2026

## Ruang lingkup dan arah

Pengaturan owner mengalir dari form/sakelar ke API, database, konteks sesi, lalu tampilan aplikasi. Arah tetap Clean Soft Minimalism dari pemilik: Urbanist, permukaan terang, kontrol membulat. ENERGY 2 / RHYTHM 2 / MOTION 1. Tidak menambah aset atau mengganti identitas tersimpan.

## Perbaikan

- Sakelar menjadi komponen bersama dengan track rounded, thumb bundar, target sentuh 48 × 44px, fokus keyboard, serta status Aktif/Nonaktif/Menyimpan. Bentuk menjelaskan kontrol biner dan mengikuti referensi pengguna.
- Warna identitas diterapkan pada aksi utama, navigasi/kategori terpilih, sakelar, dan bingkai logo. Warna kontrol diturunkan dari identitas dengan kontras yang terukur; warna status berhasil/berisiko tetap semantik.
- Pratinjau nama, logo, dan warna berada dalam kelompok identitas. Pratinjau warna berbentuk sampel, bukan tombol interaktif.
- Cache halaman dibersihkan saat konteks sesi diperbarui agar halaman berikutnya mengambil konfigurasi terbaru. Draf form yang sedang dibuka tetap utuh saat sakelar disimpan.
- Status resep memperhitungkan katalog dan persediaan, sama seperti pemeriksaan backend. Ketika dependensi mati, sakelar resep menampilkan nonaktif dan penjelasan.
- Gagal memuat ulang sesudah penyimpanan tidak lagi ditandai sukses penuh.

## Bukti uji

- Build produksi web dan TypeScript lulus.
- Delapan test warna lulus: putih, kuning, hijau terang, hitam, merah, hijau brand, biru default, serta nilai tidak valid. Teks putih pada aksi dan teks aksi pada latar lembut memenuhi rasio 4,5:1.
- Delapan belas test API lulus, termasuk 17 test operasi dengan database PostgreSQL terpisah yang dibuat dan dihapus oleh test runner. Tidak ada test database yang dilewati pada pemeriksaan ini.
- Test API mencakup penyimpanan nama/alamat/logo/warna/pesan struk/pajak/layanan/QRIS/kebijakan stok; pembacaan kembali; logo di konteks sesi; penolakan nilai pajak/layanan/URL/warna tidak valid; penolakan akses kasir; audit penyimpanan; fitur belum tersedia; cakupan outlet asing; dan penolakan menutup fitur shift saat shift masih terbuka.
- Browser lokal: owner masuk, Pengaturan terbuka, nama/warna pratinjau berubah, Cetak struk dimatikan tanpa menghapus draf nama/warna, form disimpan, tombol berubah hijau, reload mempertahankan nama/warna baru.
- Browser lokal: Cetak struk diaktifkan kembali dengan Space; persediaan dimatikan membuat resep nonaktif dengan penjelasan; persediaan diaktifkan kembali memulihkan status resep.
- Dropdown cakupan outlet menampilkan label mengikuti default organisasi. Fitur belum tersedia tetap tidak dapat diaktifkan.
- Nama, warna, Cetak struk, dan Persediaan dikembalikan ke nilai semula setelah uji lokal. Tidak membuat transaksi atau mengubah stok demo.
- Console browser lokal tidak memiliki error saat pemeriksaan. Lebar dokumen sama dengan viewport aktual 1280px dan 1058px. Permintaan override 834px tidak diterapkan oleh browser, jadi tidak diklaim sebagai uji tablet 834px atau perangkat fisik.

## Batas pemeriksaan

Penyimpanan diuji pada database lokal dan database test terpisah. Tidak mengubah konfigurasi produksi untuk percobaan. Tidak menonaktifkan perangkat nyata, mencetak ke printer fisik, atau menguji transaksi QRIS sungguhan. Pemeriksaan wiring pajak/layanan/QRIS/struk juga dilakukan pada kode checkout dan struk. QRIS dinamis dan transaksi offline tetap belum tersedia.

## Gate Anti Slop untuk perubahan ini

- Hard Gate PASS dalam lingkup teruji: kontrol memiliki aksi nyata, status loading/error/sukses tersedia, keyboard Space bekerja, warna dihitung dengan test, build dan click-through tercatat. Batas viewport fisik disebutkan di atas.
- Purpose Gate PASS: radius membedakan sakelar biner, warna mengikuti identitas tersimpan, status semantik tetap terpisah, tanpa aset atau dekorasi baru.
- Liveliness PASS: dial 2/2/1, fokus pada identitas dan aksi Simpan, ruang antarkelompok dan Urbanist mengikuti arah pemilik.
- Craftsmanship PASS dalam lingkup teruji: bentuk sakelar bersama, cache konfigurasi diperbarui, status resep sesuai dependensi, kegagalan refresh tidak diklaim sukses. Bukti tidak mencakup printer dan perangkat tablet fisik.
