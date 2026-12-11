# Spesifikasi dashboard Admin Platform dan kapasitas VPS

Status: ready-for-agent

## Masalah

Pekerjaan Admin tersebar di daftar Klien dan dialog Bantuan. Super Admin perlu melihat apa yang harus ditangani, membuka konteksnya, dan kembali ke daftar tanpa mengulang pencarian. Pengaturan paket juga perlu tempat sendiri. Semua itu harus berjalan tanpa mengganggu transaksi Kasir pada VPS bersumber daya terbatas.

## Solusi

Bangun dashboard khusus Admin Platform dengan beranda berbasis antrean, menu Paket tersendiri, dan navigasi Velodrome. Muat data yang diperlukan untuk layar aktif. Buktikan kapasitas melalui uji satu instalasi Web, API, dan PostgreSQL pada VPS 2 vCPU/RAM 2 GB yang terpisah dari produksi.

## Cerita pengguna

1. Sebagai Super Admin, saya ingin melihat Langganan hampir habis, undangan belum dipakai, tiket menunggu, dan insiden aktif agar tahu mana yang perlu ditangani.
2. Sebagai Super Admin, saya ingin membuka item langsung ke konteks klien, tiket, atau insiden terkait.
3. Sebagai Super Admin, saya ingin membuka Beranda, Klien, Paket, Bantuan, Audit, dan kotak masuk dengan mudah.
4. Sebagai Super Admin, saya ingin mencari dan memfilter daftar, lalu kembali dari detail ke halaman, filter, dan posisi yang sama.
5. Sebagai Super Admin, saya ingin informasi inti dan aksi utama tetap dapat dijangkau dari layar sempit.
6. Sebagai Super Admin, saya ingin tahu kapan ringkasan terakhir berhasil diperbarui dan bisa memuatnya ulang ketika penyegaran gagal.
7. Sebagai Super Admin, saya ingin melihat versi aktif, draf, dan riwayat Starter, Bisnis, serta Pro di menu Paket.
8. Sebagai Super Admin, saya ingin mengubah isi paket dalam draf dan melihat dampaknya ke klien sebelum menerbitkan.
9. Sebagai Kasir, saya ingin pencatatan pembayaran dan sinkronisasi tetap berjalan saat Super Admin mencari atau memfilter data.
10. Sebagai pengelola HalmitPOS, saya ingin mengetahui kapasitas VPS yang benar-benar lulus uji sebelum mengandalkannya untuk klien.

## Keputusan implementasi

- **Cakupan:** dashboard baru hanya untuk Admin Platform. Pertahankan layar dan alur Kasir. Periksa regresi waktu respons POS saat dashboard aktif.
- **Beranda dan navigasi:** dahulukan antrean kerja dengan tautan langsung. Angka ringkasan mendukung antrean; grafik besar dan animasi tidak boleh menghambat tugas. Sediakan halaman Beranda, Klien, Paket, Bantuan, dan Audit serta akses mudah ke kotak masuk. Status sudah dibaca tidak menutup item antrean.
- **Daftar dan detail:** gunakan tabel Velodrome dengan pencarian, filter, dan aksi utama terlihat di desktop. Pada layar sempit, tampilkan informasi inti dan pindahkan rincian ke detail. Simpan filter, halaman, dan posisi daftar saat kembali. Muat detail saat dibuka dan bagi daftar panjang per halaman di server. Gunakan komponen kanonik, tema Terang/Gelap/Sistem, serta keadaan memuat, kosong, dan gagal yang bisa dipahami dan diakses lewat keyboard.
- **Penyegaran:** muat ringkasan dan antrean lebih dulu. Segarkan ringkasan setiap 60 detik saat tab terlihat; hentikan penyegaran otomatis saat tersembunyi. Sediakan Muat ulang dan waktu pembaruan terakhir. Jika penyegaran gagal, pertahankan data terakhir dan tampilkan kegagalan secara jelas.
- **Menu Paket:** tampilkan versi aktif, draf, dan riwayat Starter, Bisnis, serta Pro. Admin bisa mengubah pilihan fitur yang didukung, tarif Starter/Bisnis, dan batas Outlet sesuai aturan paket. Pro tetap memakai nominal per kontrak. Simpan draf dan Terbitkan adalah tindakan terpisah. Sebelum terbit, tampilkan perubahan, dampak ke klien, dan alasan penerbitan. Periode berbayar tetap memakai aturan yang dikunci; Halmit tetap Beli putus.
- **Runtime VPS:** uji satu instalasi Web, API, dan PostgreSQL bersama pada batas 2 vCPU dan RAM 2 GB. Kompilasi dilakukan di mesin lain; VPS menjalankan hasil build. Uji memakai data sintetis dan lingkungan terpisah dari instalasi produksi. Saat kapasitas terbatas, kurangi beban ringkasan dan penyegaran Admin lebih dulu; prioritaskan pembayaran POS dan replay offline sah.

## Keputusan pengujian

### Dashboard

- Gunakan API dengan PostgreSQL terpisah untuk memverifikasi ringkasan, filter dan pagination, cakupan akses Admin, serta versi paket yang sesuai. Uji respons dan perilaku yang terlihat, mengikuti pola integrasi Admin Platform dan isolasi Organisasi yang ada.
- Verifikasi di BrowserOS Neo dengan Velodrome: desktop, tablet, layar sempit, Terang/Gelap/Sistem, fokus keyboard, dan kembali dari detail tanpa kehilangan keadaan daftar. Cek tautan antrean, titik masuk menu Paket dan kotak masuk, serta penyegaran terlihat/tersembunyi dan pemulihan saat gagal.
- Uji alur Paket dari draf sampai terbit, termasuk pratinjau dampak, periode yang sudah dibayar, serta akses Halmit yang tetap sama. Verifikasi aturan bisnis melalui API dan tampilan terkait di browser.

### Kapasitas VPS

- Siapkan lima Outlet dengan 45.000 transaksi historis selama 90 hari. Jalankan 10 sesi POS aktif dan satu Super Admin. Tiap sesi POS melakukan rata-rata satu penjualan per menit; Admin melakukan satu pencarian atau perubahan filter tiap 10 detik. Tambahkan lonjakan 100 transaksi offline dari lima tablet saat beban ini tetap berjalan.
- Jalankan beban gabungan 30 menit setelah pemanasan. Ukur waktu respons dari mesin uji terpisah di jaringan yang sama. Waktu printer fisik tidak dihitung. Laporkan konfigurasi runtime, volume permintaan per alur, p95, CPU, RAM, kegagalan, dan hasil replay.
- **Lulus jika:** p95 pencatatan pembayaran POS ≤1 detik dan p95 pencarian/filter Admin ≤800 ms; tidak ada restart, kehabisan memori, HTTP 5xx, pembayaran ganda, atau replay ganda; RAM tersedia minimal 256 MB selama uji. Pastikan transaksi offline yang sah selesai disinkronkan, bukan sekadar tidak terduplikasi.
- Jika target 2 GB gagal, ringankan ringkasan dan penyegaran Admin, lalu uji ulang dengan beban yang sama. Jika tetap gagal, laporkan bottleneck dan kapasitas terendah yang benar-benar lulus. Target 2 GB bukan klaim kelayakan sampai pengujian lulus.

## Di luar cakupan

- Mendesain ulang POS/Kasir, menetapkan RAM minimum tablet atau laptop, atau menjanjikan kapasitas di luar profil beban yang diuji.
- Build pada VPS minimum, uji beban terhadap produksi, dan perubahan layanan instalasi lama.
- Mengubah aturan paket, penangguhan, atau pembayaran yang sudah ditetapkan di spesifikasi terkait.

## Catatan

Dokumen ini merangkum 17 keputusan dalam [catatan keputusan](decisions.md). Menu Paket mengikuti [spesifikasi pengaturan paket](spec-pengaturan-paket.md) dan tiket 08–12. Beranda, kotak masuk, insiden, dan audit mengikuti [spesifikasi perluasan Admin Platform](spec-perluasan-admin-platform.md). Spesifikasi ini tidak mengubah status tiket atau menerapkan perubahan produksi.
