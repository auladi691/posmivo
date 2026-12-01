# Persiapan VPS SumoPod

Tanggal: 28 Oktober 2026, Asia/Jakarta.

## Status 29 Oktober 2026

Rilis printer pada `main` sudah diterapkan di instalasi SumoPod yang ada. API/web, health HTTPS dan aset CSS/JS diperiksa. Database tidak di-reset. Backup sebelum migrasi tersimpan di server dan Mac privat; pemetaan Bar/Dapur disimpan lewat Pengaturan akun Pemilik. Nginx static memakai `/var/www/posmivo-next-static/`, dengan aset hash lama tetap tersedia. Lihat [laporan printer](PRINTER_RELIABILITY_2026-10-29.md) untuk hasil, batas uji fisik dan langkah deployment berikutnya. Bagian di bawah adalah riwayat persiapan sebelumnya.

## Identitas dan progres

- Nama VPS: `posmivo-pos-prod`.
- Provider: Tencent melalui SumoPod, region Jakarta.
- Paket yang dibeli: 2 vCPU, RAM 8 GB, disk 80 GB, bulanan.
- OS teramati melalui konsol: Ubuntu 24.04.4 LTS.
- Domain aktif: `baru.149.41.201.43.sslip.io` (lama: `pos.149.41.201.43.sslip.io`); akun awal: `ubuntu`. Catatan: `posmivo.style.dev` di bawah adalah riwayat dan bukan bagian proyek ini.
- Pemilik sudah login melalui Web Console dan secara eksplisit mengizinkan pemasangan kunci publik SSH khusus Mac ini pada akun ubuntu. Login SSH dan sudo berhasil diuji; private key tidak masuk repository.
- Bootstrap berhasil dijalankan. Verifikasi menemukan Node 22.23.4, PostgreSQL 17.11, Nginx, Fail2ban, serta UFW aktif. SSH dan HTTP/HTTPS diizinkan; database hanya mendengarkan loopback. Script kemudian diberi guard agar tidak diulang ketika aplikasi sudah berjalan.
- **Pemilik mengonfirmasi ada sesi lain yang mengerjakan VPS/APK.** Sesi ini menghentikan perubahan deployment agar tidak menimpa pekerjaannya, lalu berfokus pada implementasi tiga printer.
- Saat pemeriksaan, sudah ada instalasi POS dari sesi lain di `/home/ubuntu/pos`, PM2/autostart dan Certbot timer aktif, serta HTTPS aktif `https://posmivo.style.dev`. Health API internal merespons 200. Ini pengamatan instalasi yang ada, bukan klaim bahwa sesi ini memigrasikan atau mengaudit seluruh data.
- Domain milik sendiri belum tersedia menurut pemilik. Audit paritas database, backup final, cutover dan rilis APK tetap harus dikoordinasikan dengan sesi migrasi. Jangan mematikan InstaBox atau menerima transaksi pada dua sumber data sekaligus tanpa keputusan cutover yang jelas.

## Urutan konfigurasi

1. Selesaikan login awal dan verifikasi identitas mesin. Siapkan akses administrasi yang disetujui pemilik; simpan private key hanya pada perangkat administrator, bukan repository.
2. Bootstrap dasar sudah selesai. Untuk kelanjutan gunakan instalasi yang ada dan audit perbedaannya; jangan mengulang setup awal atau memindah proses PM2 sesi lain tanpa koordinasi. Script sumber berada di `infra/vps/bootstrap.sh`.
3. Verifikasi firewall provider dan OS. Hanya SSH, HTTP dan HTTPS yang perlu dapat diakses publik; PostgreSQL/API/Next harus tetap internal. Periksa akses SSH kedua sebelum menutup sesi administrasi awal.
4. Backup konsisten database InstaBox menggunakan pg_dump custom, inventaris file/aset lokal, hash backup, dan catat jumlah tabel/baris serta migrasi. Tidak mencetak atau menyimpan secret pada dokumentasi.
5. Pindahkan backup dan konfigurasi melalui koneksi terenkripsi. Pertahankan kompatibilitas lookup PIN dan autentikasi; jangan mengganti JWT secret tanpa strategi pembaruan lookup PIN. Buat akun database tujuan dengan hak yang diperlukan dan file environment berizin ketat.
6. Restore pada database tujuan yang baru, lalu bandingkan seluruh tabel, migrasi, jumlah data, dan aset. Jangan seed/reset data lama atau menjalankan migrasi ulang secara membabi buta.
7. Deploy arsip commit yang sama dari GitHub ke direktori release; build API/web. PM2 berjalan sebagai pengguna aplikasi, bind API dan Next ke loopback, bukan IP publik.
8. Hubungkan domain milik pemilik, pasang HTTPS dan reverse proxy, verifikasi cookie secure, login PIN lima peran, API, gambar, laporan, dan antrean cetak. Jangan mengekspos POS pada HTTP biasa untuk transaksi.
9. Sebelum cutover, pastikan tidak ada penulisan baru yang tertinggal di server asal: jadwalkan jeda transaksi singkat, buat backup final/restore final, kemudian alihkan pengguna. Hindari dua database aktif yang menerima transaksi bersamaan.
10. Bangun APK release untuk URL HTTPS baru dengan tiga profil printer sesuai [rencana cetak tiga tujuan](THREE_PRINTERS.md), lalu instal pada tablet. Perubahan URL/versi APK oleh sesi lain dipertahankan. Jangan membagikan build yang dibuat sebelum implementasi tiga printer lengkap dan lolos pemeriksaan.
11. Aktifkan backup otomatis, retensi, uji restore, pemantauan disk/layanan, restart saat reboot dan runbook rollback. Backup di disk yang sama bukan satu-satunya salinan; tujuan off-server perlu ditentukan.

## Referensi instalasi

- [Repository PostgreSQL resmi untuk Ubuntu](https://www.postgresql.org/download/linux/ubuntu/).
- [Distribusi Node.js 22 dan checksum resmi](https://nodejs.org/dist/latest-v22.x/).

Tidak memuat password, PIN, token VNC, token SSH, connection string dengan password, atau private key.
