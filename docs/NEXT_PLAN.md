# Rencana pekerjaan berikutnya

Pembaruan terakhir: 25 Oktober 2026, Asia/Jakarta.

Dokumen ini menjadi urutan kerja setelah rilis `38a44eb`. Pekerjaan APK native dan printer fisik tetap berada di tahap terakhir sesuai keputusan pemilik.

## Status awal

- Local, GitHub `main`, web production, dan API production memakai commit `38a44eb4a536c569dcc3e5a189c76c0ac224d507`.
- Web dan API production berstatus `READY`.
- Working tree bersih.
- Paket audit operasional 10 poin sudah dirilis.

## Prioritas 0: UAT operasional live

Tujuan tahap ini adalah membuktikan alur yang sudah dirilis sebelum menambah schema atau logika pembayaran baru.

Skenario pemeriksaan:

1. Masuk memakai akun Pemilik, Manajer, Kasir, dan Staf pada tablet.
2. Buka satu shift, lakukan transaksi Tunai, QRIS, EDC, dan pembayaran campuran, lalu tutup shift.
3. Buat pesanan makan di tempat serta bawa pulang dengan nama pelanggan, catatan item, diskon, meja, dan jumlah tamu.
4. Jalankan alur Antrean, Disiapkan, Siap diambil, dan Diserahkan dengan akun yang berbeda untuk membuktikan batas peran.
5. Bandingkan Pesanan, histori Shift, Ringkasan, Laporan, ekspor, tagihan awal, struk pelanggan, dan tiket staf terhadap transaksi yang sama.
6. Uji tambah, ubah, pindah, dan hapus kategori serta produk.
7. Unggah logo, foto produk, dan QRIS dari tablet. Periksa orientasi, proporsi, ketajaman, serta waktu muat.
8. Periksa tablet portrait dan landscape untuk overflow, keranjang, dialog pembayaran, tabel, dan kontrol tanggal.

Acceptance criteria:

- Nilai transaksi konsisten pada Pesanan, Shift, Laporan, dan struk.
- Tidak ada tindakan status pesanan yang dapat ditembus oleh peran yang salah.
- Tidak ada kehilangan scroll, CTA tertutup, overflow dokumen, atau kontrol di bawah target sentuh 44 px pada halaman operasional utama.
- Upload gambar tidak memutar orientasi, memotong konten, atau menghasilkan file di atas batas yang ditentukan client.
- Setiap temuan dicatat dengan langkah reproduksi, peran, perangkat, halaman, hasil aktual, dan hasil yang diharapkan.

## Prioritas 1: split bill

Ruang lingkup:

- Memilih item dan jumlah yang dibayar oleh setiap pelanggan.
- Membagi berdasarkan item, jumlah orang, atau nominal.
- Mendukung beberapa pembayaran sampai saldo tagihan nol.
- Menyimpan setiap alokasi pembayaran tanpa menggandakan omzet atau stok.
- Menampilkan sisa tagihan, riwayat pembayaran parsial, pembatalan yang aman, dan struk per pembayaran.

Dependensi:

- Desain schema alokasi item dan tender parsial.
- Aturan idempotensi untuk setiap bagian pembayaran.
- Kebijakan refund untuk pembayaran parsial dan campuran.
- Penyesuaian laporan, shift, receipt, dan audit log.

Acceptance criteria:

- Total seluruh bagian sama dengan total pesanan sampai satu Rupiah terakhir.
- Retry tidak membuat pembayaran atau pengurangan stok ganda.
- Pesanan tidak dapat ditandai lunas sebelum seluruh saldo terbayar.
- Laporan menghitung satu pesanan dan semua tendernya dengan benar.
- Test mencakup pembagian item, pembagian nominal, pembayaran campuran, pembatalan, retry, dan refund.

## Prioritas 2: diskon otomatis per kategori

Ruang lingkup:

- Preset diskon dapat memilih satu atau beberapa kategori.
- Aturan memiliki tipe nominal/persen, periode berlaku, status aktif, dan batas maksimal bila diperlukan.
- Kasir melihat diskon yang diterapkan beserta alasan dan dapat memilih preset yang diizinkan.
- Sistem menyimpan snapshot aturan pada pesanan agar histori tidak berubah ketika preset diedit.

Acceptance criteria:

- Hanya item dari kategori yang dipilih menerima diskon.
- Pajak dan layanan dihitung dari basis yang sudah disepakati dan diuji.
- Perubahan kategori produk tidak mengubah pesanan lama.
- Konflik dua preset memiliki aturan prioritas yang eksplisit dan tidak menumpuk tanpa izin.
- Laporan serta struk menjelaskan sumber potongan tanpa menampilkan konfigurasi internal.

## Prioritas 3: ketahanan koneksi dan multi-device

Ruang lingkup:

- Queue lokal untuk aksi aman ketika koneksi terputus.
- Status sinkronisasi yang terlihat oleh kasir.
- Kebijakan konflik untuk pesanan meja, shift, stok, dan pembayaran.
- Rekonsiliasi ketika dua tablet bekerja pada outlet yang sama.

Acceptance criteria:

- Pembayaran tidak diklaim berhasil sebelum server menyimpannya.
- Retry memakai idempotency key yang sama.
- Konflik tidak ditimpa diam-diam dan memiliki tindakan pemulihan yang jelas.
- Kasir dapat membedakan data tersimpan, menunggu sinkronisasi, gagal, dan perlu diperiksa.

Catatan: fitur ini memerlukan keputusan bisnis tentang operasi apa yang boleh dilakukan saat offline. Jangan membuat mode offline penuh sebelum aturan tersebut disepakati.

## Prioritas 4: QRIS dinamis

Prasyarat dari pemilik:

- Pilihan provider/acquirer resmi.
- Akun merchant aktif dan lingkungan sandbox bila tersedia.
- Kredensial API disimpan di secret manager, bukan source code atau dokumentasi.
- Keputusan callback, expiry, settlement, refund, dan rekonsiliasi.

Acceptance criteria:

- QR dibuat di server dari nominal transaksi dan memiliki waktu kedaluwarsa.
- Pembayaran hanya berubah menjadi berhasil setelah callback atau verifikasi server yang sah.
- Callback diverifikasi dengan signature dan idempotensi.
- Status pending, paid, expired, failed, dan refunded tampil jelas.
- Laporan menyimpan provider, reference ID, waktu konfirmasi, dan settlement tanpa mengekspos secret.

QRIS statis/manual tetap tersedia sebagai fallback sampai integrasi dinamis lulus UAT.

## Prioritas 5: APK native dan printer fisik

Tahap ini dikerjakan terakhir.

Urutan:

1. Siapkan JDK dan Android SDK yang kompatibel.
2. Build APK native Halmit. Expo Go tidak dipakai untuk verifikasi printer.
3. Pasang APK pada tablet target dan aktifkan mode kiosk/foreground sesuai kebutuhan operasional.
4. Hubungkan RPP02N Bluetooth 58 mm untuk struk pelanggan.
5. Hubungkan Epson TM-T82X LAN/TCP 80 mm untuk tiket staf.
6. Simpan kedua profil printer, jalankan tes cetak, lalu restart aplikasi dan tablet untuk memastikan profil tetap tersedia.
7. Uji transaksi, reprint, printer offline, retry, duplikasi job, pergantian kertas, dan antrean setelah aplikasi dibuka kembali.
8. Uji kategori tiket staf dan pastikan printer staf tidak menerima informasi pembayaran pelanggan.

Acceptance criteria:

- Transaksi tetap tersimpan ketika salah satu printer offline.
- Setiap job memakai ID idempoten dan tidak tercetak dua kali setelah retry.
- Struk pelanggan serta tiket staf masuk ke perangkat yang benar secara otomatis.
- Profil printer tetap tersimpan setelah restart.
- Operator melihat status tersambung, offline, mencetak, berhasil, dan gagal.
- Hasil cetak fisik terbaca pada lebar 58 mm dan 80 mm tanpa teks terpotong.

## Quality gate setiap tahap

Sebelum commit dan deployment:

1. Jalankan typecheck, lint, test, build, Prettier scoped, dan `git diff --check`.
2. Jalankan test integrasi database pada database khusus yang namanya berakhiran `_test` ketika schema atau transaksi berubah.
3. Audit tablet portrait dan landscape pada halaman yang berubah.
4. Periksa izin UI dan API dengan semua peran terkait.
5. Pastikan migration production bersifat eksplisit, terurut, dan kompatibel dengan versi API yang sedang live.
6. Push commit yang sudah diuji ke branch kerja dan `main` hanya setelah target rilis dikonfirmasi.
7. Verifikasi deployment web dan API memakai SHA yang sama, status `READY`, web HTTP 200, API health, dan API readiness.

## Hal yang tidak perlu dikerjakan ulang

- Redesign visual Apple Liquid Glass dan design system Halmit sudah selesai serta sudah live.
- Login PIN, upload aset, kategori menu, shift bersama, laporan bertab, custom date, struk ringkas, dan batas peran status pesanan sudah tersedia.
- Jangan mengubah ulang area tersebut tanpa temuan UAT atau kebutuhan bisnis baru yang spesifik.
