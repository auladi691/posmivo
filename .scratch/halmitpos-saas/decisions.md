# Keputusan rilis awal SaaS HalmitPOS

- **Onboarding:** Admin Platform membuat Organisasi baru dan mengirim undangan kepada Pemilik. Pendaftaran mandiri di luar cakupan rilis awal.
- **Klien pertama:** Organisasi Halmit Signature dan kedua Outlet tetap dengan akses sekarang. Skema Beli putus tidak diberi masa aktif bulanan atau dipaksa memilih Paket baru.
- **Pembayaran:** Admin Platform mengonfirmasi pembayaran Langganan bulanan dan mencatat masa aktif secara manual. Payment gateway di luar cakupan rilis awal.
- **Undangan:** Tautan berlaku 24 jam dan sekali pakai, dikirim manual via WhatsApp. Kirim ulang membatalkan tautan lama. Penerimaan terikat pada email Pemilik yang diundang.
- **Jatuh tempo:** Langganan mendapat jeda 7 hari. Setelahnya, transaksi baru dibatasi; sinkronisasi transaksi offline yang sudah sah dan akses baca/ekspor untuk Pemilik tetap tersedia.
- **Aktivasi:** Tablet baru belum terikat Outlet. Pemilik masuk dengan email, memilih Outlet milik Organisasi, lalu mengaktifkan tablet. Terminal yang sudah terdaftar tetap terikat ke Outlet sebelumnya.
- **Tagihan lama:** Setelah jeda habis, tagihan yang sudah ada boleh dilunasi. Jangan menambah item atau membuka tagihan baru.
- **Kasir offline:** Tablet boleh mencatat transaksi baru offline sampai batas akses terakhir yang diterima. Setelah batas itu, tablet perlu tersambung untuk memeriksa perpanjangan. Antrean lama tetap disimpan.
- **Admin Platform:** Satu akun khusus untuk rilis awal, terpisah dari peran Pemilik usaha.
- **Paket rilis awal:** Starter, Bisnis, dan Custom. Custom mulai dua Outlet dan mencakup dasbor gabungan, rincian cabang, serta akses manajer per cabang sesuai kontrak. Menu/harga terpusat dan penyesuaian khusus menyusul setelah siap.
- **Skema penjualan rilis awal:** Klien baru memakai Langganan bulanan. Penawaran Beli putus baru menunggu keputusan harga dan hosting; hak Beli putus klien pertama tetap berlaku.
- **Verifikasi:** API dengan PostgreSQL uji untuk isolasi dan aturan paket; browser, APK dan perangkat fisik untuk onboarding, aktivasi, antrean offline, dan cetak. Gunakan data uji terpisah dari produksi.

## Pengaturan paket di Admin Platform

- Versi pertama mengatur fitur, harga, dan kuota Starter, Bisnis, serta Pro (Custom). Membuat paket baru di luar cakupan.
- Pengecualian per klien hanya menambah fitur, dengan alasan dan tanggal berakhir opsional. Izin peran tetap berlaku. Tambahan khusus bisa mulai sebelum perpanjangan.
- Pengaturan paket baru berlaku untuk pelanggan baru setelah diterbitkan. Pelanggan aktif mempertahankan harga, fitur, dan kuota periode yang sudah dibayar sampai perpanjangan.
- Pengaturan ini hanya berlaku untuk Langganan. Halmit tetap Beli putus dengan akses saat ini, tanpa jatuh tempo atau tagihan bulanan.
- Perubahan paket disimpan sebagai draf. Sebelum terbit, Admin melihat dampak harga, fitur, kuota, dan klien. Penerbitan mencatat pelaku dan alasan.
- Pembayaran lebih awal mengunci harga, fitur, dan kuota periode berikutnya saat dicatat. Hak periode baru mulai setelah periode sebelumnya berakhir.
- Admin hanya memilih fitur yang sudah didukung. Sistem menolak konfigurasi jika prasyarat fitur belum aktif.
- Saat akses fitur berakhir, hentikan penggunaan baru dari fitur itu tanpa menghapus data atau membatalkan pekerjaan sah. Tagihan terbuka tetap bisa dilunasi tanpa menambah item; transaksi offline yang sah tetap bisa disinkronkan.
- Tolak pencatatan perpanjangan jika kuotanya lebih kecil daripada jumlah outlet aktif. Sistem tidak menonaktifkan outlet otomatis.
- Harga Starter per bulan, Bisnis per outlet per bulan, dan Pro sesuai kontrak per klien. Admin dapat menerbitkan tarif Starter/Bisnis baru; nominal Pro diisi saat mencatat pembayaran.
- Upgrade berlaku pada periode berikutnya, tanpa prorata. Kebutuhan fitur langsung memakai tambahan khusus; penurunan paket lewat pencatatan pembayaran tetap tidak tersedia.
- Terbitkan sekarang tanpa penjadwalan. Simpan versi terbit sebagai riwayat; koreksi melalui versi baru tanpa mengubah periode yang sudah dibayar.
- Tambahan fitur ikut berhenti jika prasyaratnya tidak aktif; tampilkan alasannya di detail klien. Tablet offline mengikuti batas akses terakhir yang diterima.
- Penambahan outlet harus memenuhi kuota periode sekarang dan semua periode mendatang yang sudah dibayar.
- Saat fitur dirilis, salin aturan paket yang berlaku dan pertahankan akses serta tanggal aktif klien lama. Terapkan perubahan berikutnya sesuai aturan penerbitan dan perpanjangan.
- Jika tarif berubah setelah form pembayaran dibuka, hentikan pencatatan dan minta Admin memeriksa ulang nominal. Jika klien sudah membayar sesuai penawaran lama, Admin dapat mencatat berdasarkan versi penawaran itu dengan alasan yang masuk audit.
- Selama tenggang 7 hari, gunakan fitur dan kuota periode terakhir serta tambahan khusus yang masih berlaku. Setelah tenggang, pertahankan aturan pembatasan yang ada sampai pembayaran dicatat.
- Tambahan fitur berlaku untuk satu Organisasi dan tunduk pada izin peran serta outlet. Pencabutan dini wajib beralasan dan berlaku langsung secara online; perangkat offline mengikuti batas akses terakhir yang diterima sampai tersambung kembali.
- Starter tetap 1 outlet, Bisnis mulai 1, dan Pro mulai 2. Admin dapat mengatur batas maksimum Bisnis dan Pro tanpa memotong kuota yang sudah dibayar.
- Pemilik tetap dapat membaca dan mengekspor data historis yang dibuat saat fitur aktif. Data baru setelah fitur berakhir tidak mendapat akses historis tersebut.
- Tarif lama hanya dapat dipakai untuk penawaran yang sudah disampaikan sebelum perubahan tarif. Catat versi, referensi penawaran, dan alasan. Sistem menghitung nominal Starter dan Bisnis dari versi itu tanpa nominal bebas.
- Hanya fitur bisnis yang dapat dipaketkan. Login, izin peran, isolasi Organisasi, dan Bantuan tidak bisa dinonaktifkan melalui pengaturan paket.
- Batas outlet yang lebih rendah boleh diterbitkan. Pratinjau mencantumkan klien yang perlu ditindaklanjuti. Akses berjalan tetap utuh; perpanjangan dengan kuota yang tidak cukup ditolak.

## Perluasan Admin Platform

- Cakupan saat ini hanya satu akun Super Admin dengan seluruh izin operasional. Tidak ada ketergantungan pada akun Admin kedua.
- Admin melihat status akun, Langganan, Outlet, perangkat, tiket, dan ringkasan operasional. Tidak ada fitur masuk sebagai klien. Detail transaksi hanya untuk kasus dukungan yang membutuhkannya, dengan akses terbatas dan tercatat.
- Beranda mengutamakan antrean yang bisa ditindaklanjuti: Langganan hampir habis, undangan belum dipakai, tiket menunggu, dan insiden aktif. Setiap item membuka konteks terkait.
- Super Admin tunggal harus bisa menangguhkan Organisasi secara manual dan mengoreksi pembayaran tercatat tanpa persetujuan Admin kedua. Metode pengamanan tindakan masih perlu diputuskan.
- Otomasi awal membantu deteksi, pengingat, dan penugasan; tidak mengonfirmasi pembayaran atau menangguhkan Organisasi sendiri. Aturan akses Langganan yang sudah berlaku tetap berjalan.
- Detail transaksi untuk Bantuan hanya dibuka dari tiket terkait, satu transaksi, baca-saja, dengan alasan. Catat siapa yang membuka dan kapan. Jangan tampilkan data kartu atau kredensial.
- Insiden punya catatan sendiri dengan status Terdeteksi, Ditangani, dan Selesai, serta sinyal, tiket terkait, dan riwayat tindakan. Klien tetap hanya melihat tiket sesuai cakupan masing-masing.
- Pengingat awal masuk kotak masuk Admin Platform, dengan status sudah dibaca dan tautan ke klien, tiket, atau insiden. Pengiriman otomatis ke klien dibahas terpisah.
- Super Admin masuk dengan sandi saja. Penangguhan, pengaktifan kembali, dan koreksi pembayaran membutuhkan masukkan ulang sandi, pratinjau dampak, alasan wajib, dan audit. Tidak memerlukan Admin kedua.
- Koreksi pembayaran dibuat sebagai catatan baru yang merujuk pembayaran asli. Tampilkan dampak ke nominal, masa aktif, dan akses sebelum menyimpan. Koreksi pencatatan tidak otomatis mengembalikan uang.
- Penangguhan manual hanya untuk Organisasi langganan. Blokir penjualan baru dan tambahan item; pertahankan pelunasan tagihan lama, replay offline yang sah, baca/ekspor Pemilik, dan Bantuan. Pengaktifan kembali dilakukan manual dengan alasan. Halmit Beli putus dikecualikan.
- Super Admin dapat melihat dan mencabut sesi aktif. Batasi percobaan masuk; perubahan sandi mencabut semua sesi lama.
- Pembayaran dan koreksi tetap dapat dicatat saat ditangguhkan tanpa mengaktifkan kembali Organisasi. Pengaktifan kembali tidak memperpanjang Langganan. Tampilkan kedua status secara terpisah.
- Audit lintas klien punya filter Organisasi, tindakan, dan tanggal, serta ekspor sesuai filter. Catat tindakan akses dan pembayaran serta pembukaan detail transaksi tanpa sandi, token, atau isi transaksi.
- Status sudah dibaca hanya untuk notifikasi. Antrean tetap menampilkan masalah sampai ditangani atau kondisinya selesai. Gabungkan pengingat berulang untuk masalah yang sama.
- Pemulihan sandi Super Admin melalui akses server oleh pengelola HalmitPOS, tanpa reset publik. Penggantian sandi mencabut semua sesi lama.
- Nominal pembayaran lama dapat dikoreksi. Perubahan masa aktif atau akses hanya boleh menyentuh periode berbayar terakhir; tolak perubahan yang menggeser periode berikutnya yang sudah dibayar.
- Detail transaksi dari tiket hanya menampilkan nomor transaksi, waktu, Outlet, status, metode pembayaran, nominal, dan status cetak. Transaksi harus berasal dari Organisasi dan Outlet tiket. Nama pelanggan, daftar item, dan ekspor transaksi di luar cakupan awal.
- Gabungkan sinyal baru selama insiden masih terbuka. Setelah selesai, buat insiden baru jika ambang tercapai lagi dan tautkan insiden sebelumnya. Penyelesaian wajib mencatat hasil dan tidak otomatis menutup tiket klien.
- Kotak masuk memberi notifikasi untuk tiket baru, balasan klien, insiden baru, Langganan yang masuk tujuh hari sebelum jatuh tempo, dan undangan belum dipakai saat kedaluwarsa. Tidak ada email atau WhatsApp otomatis pada tahap awal.
- Penangguhan berlaku langsung di server. Pratinjau menjelaskan bahwa tablet offline mengikuti batas akses terakhir yang diterima. Transaksi yang sah menurut izin offline terakhir tetap bisa disinkronkan; tablet memblokir penjualan baru setelah menerima status penangguhan.
- Koreksi yang memperpendek masa aktif dan melewati tenggang boleh langsung membatasi penjualan baru. Pratinjau wajib menunjukkan perubahan akses. Pertahankan transaksi sah, pelunasan tagihan lama, baca/ekspor Pemilik, dan Bantuan.
- Cakupan pengelolaan Organisasi: onboarding, detail klien, penangguhan, dan pengaktifan kembali. Hapus atau gabung Organisasi, pemindahan data antar-Organisasi, dan masuk sebagai klien di luar cakupan.

## Dashboard Admin dan target VPS

- Dashboard baru khusus Admin Platform. Layar Kasir tetap seperti sekarang dan diuji agar tidak melambat.
- Beranda mengutamakan antrean yang bisa ditindaklanjuti. Navigasi menyediakan Beranda, Klien, Paket, Bantuan, dan Audit, dengan kotak masuk mudah dijangkau. Menu Paket memuat pengaturan Starter, Bisnis, dan Pro sesuai spesifikasi paket.
- Gunakan Velodrome, termasuk Terang, Gelap, dan Sistem. Utamakan kecepatan dan respons filter. Muat ringkasan dan antrean lebih dulu, detail saat dibuka, dan bagi daftar panjang per halaman.
- Target uji VPS: 2 vCPU dan RAM 2 GB untuk satu instalasi HalmitPOS yang menjalankan Web, API, dan PostgreSQL. Ini target uji, belum klaim kapasitas.
- Uji lima Outlet, sepuluh sesi POS aktif, dan satu Super Admin. Jalankan transaksi dan pencarian/filter Admin secara bersamaan, termasuk lonjakan sinkronisasi saat tablet kembali terhubung.
- Kompilasi di mesin lain. Uji beban di lingkungan terpisah dengan data sintetis. VPS minimum hanya menjalankan hasil build.
- Saat server sibuk, utamakan kasir, pembayaran, dan sinkronisasi sah. Kurangi frekuensi penyegaran atau berat ringkasan Admin lebih dulu. Ukur waktu respons, CPU, RAM, dan kegagalan.
- Ukur dari mesin uji terpisah di jaringan yang sama, tanpa waktu printer fisik. Target beban gabungan: p95 pencatatan pembayaran POS ≤1 detik dan p95 pencarian/filter Admin ≤800 ms.
- Jalankan beban gabungan selama 30 menit setelah pemanasan. Syarat lulus: tidak ada restart, kehabisan memori, HTTP 5xx, atau pembayaran dan replay ganda. RAM tersedia minimal 256 MB; laporkan pemakaian CPU dan RAM.
- Fixture sintetis mencakup 45.000 transaksi historis selama 90 hari pada lima Outlet. Tambahkan lonjakan sinkronisasi 100 transaksi offline dari lima tablet saat aktivitas POS dan Admin berjalan.
- Beranda menyegarkan ringkasan setiap 60 detik saat tab terlihat, berhenti saat tersembunyi, dan menyediakan Muat ulang. Tampilkan waktu pembaruan terakhir. Jika penyegaran gagal, pertahankan data terakhir dan tampilkan pesan yang jelas.
- Desktop memakai tabel dengan pencarian, filter, dan aksi utama yang terlihat. Layar sempit menampilkan informasi inti dan membuka sisanya di detail. Pertahankan halaman, posisi, dan filter saat kembali dari detail.
- Menu Paket menampilkan versi aktif, draf, dan riwayat Starter, Bisnis, serta Pro. Pisahkan Simpan draf dari Terbitkan; konfirmasi penerbitan menampilkan perubahan dan dampak ke klien.
- Laju uji beban: rata-rata satu penjualan per sesi POS per menit (sekitar sepuluh per menit total), dan satu pencarian atau perubahan filter Admin tiap sepuluh detik, di luar lonjakan replay lima tablet.
- Jika 2 vCPU dan RAM 2 GB belum lulus, ringankan kueri ringkasan dan penyegaran Admin, lalu uji ulang dengan beban yang sama. Jika tetap gagal, laporkan bottleneck dan kapasitas terendah yang benar-benar lulus.

## Batas pengerjaan yang dikonfirmasi

- Instalasi dan database proyek sebelumnya berada di luar cakupan.
- Jangan gunakan atau ubah data produksi klien pertama, Halmit. Pertahankan akun, transaksi, Outlet, dan akses Beli putus. Pengembangan dan pengujian memakai data sintetis di lingkungan terpisah, termasuk uji beban VPS.
- Pengerjaan bersifat lokal. Rilis atau migrasi produksi memerlukan izin terpisah dan hanya dapat menargetkan instalasi `baru.` dan database `halmitpos_fresh` sesuai aturan proyek.
