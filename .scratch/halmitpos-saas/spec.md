Revisi aktif untuk `/platform`: [Super Admin Posmivo, audit dan urutan 28–42](spec-super-admin-posmivo.md). Spesifikasi rilis awal di bawah tetap menjadi arsip, bukan acuan harga atau navigasi baru.

# Spesifikasi rilis awal SaaS HalmitPOS

Status: ready-for-agent

## Masalah

HalmitPOS sudah memisahkan Organisasi dan Outlet, tetapi setup yang ada hanya menerima Organisasi pertama. Pemilik platform perlu menambah klien berlangganan tanpa setup database per klien, tanpa mengganggu klien pertama yang Beli putus, dan tanpa menyentuh instalasi HalmitPOS lama.

## Solusi

Satu Admin Platform membuat Organisasi, menetapkan Paket, mencatat pembayaran manual, dan mengundang Pemilik. Pemilik menyiapkan Outlet dan mengaktifkan tablet untuk Outlet yang dipilih. Pelanggan menggunakan web dan APK yang sama; akses mengikuti Organisasi, Outlet, Peran, dan Paket.

## Operasional klien dan bantuan

Satu alamat POS untuk semua klien. API mengambil Organisasi, Outlet, dan akun pelapor dari sesi terverifikasi. Semua pengguna POS yang masuk dapat membuat tiket, termasuk Pemilik yang paketnya belum aktif. Pemilik melihat tiket Organisasi. Manajer melihat tiket Outlet yang ditugaskan. Kasir, Staf, dan Pramusaji hanya melihat tiket sendiri di Organisasi sesi. Admin Platform melihat antrean lintas Organisasi. Catatan internal, prioritas, penanggung jawab, dan kode insiden hanya tersedia untuk Admin Platform.

Laporan berisi kategori, judul, uraian, kode referensi error opsional, dan versi APK bila tersedia. Antrean laporan offline terikat pada akun, Organisasi, dan Outlet di penyimpanan sesi perangkat; tombol kirim tidak mengubah transaksi. Balasan klien membuka kembali tiket selesai. Kode insiden yang sama mengelompokkan tiket, sementara setiap klien hanya menerima balasan di tiketnya sendiri.

## Cerita pengguna

1. Sebagai Admin Platform, saya ingin melihat daftar klien, Paket, masa aktif, dan status undangan agar tahu siapa yang siap mulai.
2. Sebagai Admin Platform, saya ingin membuat Organisasi dan Outlet awal sekaligus, tanpa duplikasi saat permintaan dikirim ulang.
3. Sebagai Admin Platform, saya ingin mencatat pembayaran dan perpanjangan secara manual agar akses mengikuti masa yang dibayar.
4. Sebagai Admin Platform, saya ingin menyalin undangan Pemilik ke WhatsApp dan menerbitkan ulang undangan yang kedaluwarsa.
5. Sebagai Pemilik baru, saya ingin menerima undangan dengan email yang dituju agar bisa menyiapkan toko dari akun sendiri.
6. Sebagai Pemilik, saya ingin menyiapkan katalog, staf, dan PIN untuk Organisasi saya tanpa melihat data klien lain.
7. Sebagai Pemilik, saya ingin mengaktifkan tablet baru pada Outlet yang dipilih dan memeriksa identitas Outlet sebelum staf masuk dengan PIN.
8. Sebagai Kasir, saya ingin tablet yang sudah aktif tetap terikat ke Outlet yang benar setelah rilis baru.
9. Sebagai pelanggan Starter, saya ingin memakai fitur Starter untuk satu Outlet, tanpa akses ke operasi khusus Bisnis.
10. Sebagai pelanggan Bisnis, saya ingin menambahkan Outlet yang dilanggan dan menjalankan fitur Bisnis pada masing-masing Outlet.
11. Sebagai Pemilik Custom, saya ingin melihat ringkasan gabungan dan rincian cabang mulai dari dua Outlet; manajer hanya melihat cabang yang menjadi tanggung jawabnya.
12. Sebagai pelanggan bulanan, saya ingin mendapat jeda tujuh hari sebelum transaksi baru dibatasi dan bisa melanjutkan penjualan setelah perpanjangan dicatat.
13. Sebagai Kasir saat jeda habis, saya ingin melunasi tagihan yang sudah ada tanpa membuka tagihan baru atau menambah item.
14. Sebagai Kasir offline, saya ingin mencatat transaksi sampai batas akses terakhir tablet dan mempertahankan antrean sah hingga berhasil disinkronkan.
15. Sebagai Pemilik setelah akses dibatasi, saya ingin tetap bisa membaca dan mengekspor data usaha saya.
16. Sebagai klien Beli putus yang sudah beroperasi, saya ingin akses, kedua Outlet, dan riwayat saya tetap berlaku tanpa masa aktif bulanan.

## Keputusan implementasi

- Klien baru mendapat Organisasi terpisah dalam database SaaS yang sama. VPS belum ditetapkan. Instalasi dan database proyek sebelumnya berada di luar cakupan.
- Pisahkan akun Admin Platform dari Peran Pemilik. Gunakan ulang logika setup untuk provisioning Organisasi, Outlet, dan Peran standar melalui jalur admin terautentikasi. Pertahankan setup instalasi kosong.
- Undangan Pemilik berlaku 24 jam, sekali pakai, terikat ke email tujuan, dan dibatalkan saat diganti. Pemilik dengan akun yang sudah ada menerima lewat akun dengan email yang cocok.
- Terapkan hak Paket dan Peran di API. Starter satu Outlet; Bisnis dihitung per Outlet; Custom mulai dua Outlet dengan dasbor gabungan, rincian cabang, dan akses manajer per cabang. Gunakan catatan paket sebagai acuan fitur.
- Konfirmasi pembayaran manual mengaktifkan atau memperpanjang masa akses. Setelah masa aktif dan jeda tujuh hari berakhir, batasi transaksi baru; pertahankan pelunasan tagihan lama, baca/ekspor Pemilik, dan sinkronisasi antrean offline yang sah. Tablet offline mengikuti batas akses terakhir yang diterima.
- Satu APK bertanda tangan untuk URL web tujuan. Tablet baru tanpa Outlet sampai Pemilik mengaktifkannya. Terminal sah yang sudah terdaftar tetap terikat ke Outlet sebelumnya.
- Pertahankan data dan hak klien pertama. Perubahan skema harus kompatibel dengan data lama, diuji lokal dan menunggu persetujuan, cadangan di luar VPS, serta uji pemulihan sebelum produksi.

## Keputusan pengujian

- API dan PostgreSQL uji: uji perilaku lewat rute publik aplikasi dengan dua Organisasi. Buktikan onboarding idempoten, batas undangan, isolasi lintas Organisasi, pembatasan Paket, jatuh tempo, pelunasan tagihan lama, serta akses klien Beli putus yang sudah ada. Gunakan pola tes PIN, operasi, dan offline yang sudah ada.
- Browser dan APK: uji dari undangan sampai aktivasi tablet, login PIN, transaksi offline sebelum dan sesudah batas akses, sinkronisasi ulang, serta cetak sesuai hak Outlet. Verifikasi tablet dan printer fisik sebelum rilis.
- Uji riwayat, laporan, ekspor, dan pekerjaan cetak sebagai data milik Organisasi dan Outlet yang benar. Jangan memakai database produksi untuk tes.

## Di luar cakupan

- Pendaftaran publik, payment gateway, dan penawaran Beli putus untuk klien baru.
- Pengelolaan beberapa Admin Platform, menu/harga terpusat, dan penyesuaian Custom di luar inti multi-outlet.
- Perubahan ke instalasi HalmitPOS lama atau pemindahan data klien pertama.

## Catatan

Keputusan yang disepakati ada di [decisions.md](decisions.md). Pembagian fitur tercatat di [catatan paket](../../docs/PAKET_POSMIVO.md). Status dokumen tidak berarti izin untuk deploy atau mengubah produksi.
