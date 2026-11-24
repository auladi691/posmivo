# Verifikasi cetak otomatis dua printer — 25 Oktober 2026

## Keputusan urutan pengerjaan

Pembuatan APK Android dan pengujian dua printer fisik ditempatkan pada tahap paling akhir. Kode native printer, antrean, UI pengaturan, dan pengujian otomatis tetap disimpan sekarang; live tidak diubah. APK baru dibuat setelah fitur dan UI/UX lain dinyatakan selesai, lalu menjadi gerbang terakhir sebelum migration dan deployment production.

## Hasil yang diimplementasikan

Versi lokal sekarang mempunyai jalur cetak otomatis langsung untuk aplikasi Posmivo Android, tanpa dialog cetak browser:

- **Struk pelanggan** diarahkan ke RPP02N melalui Bluetooth ESC/POS, lebar kertas 58 mm.
- **Tiket staf** diarahkan ke Epson TM-T82X melalui LAN/TCP ESC/POS, lebar kertas 80 mm dan port baku 9100.
- Kedua profil disimpan per outlet pada tablet. Setelah disimpan, kasir tidak perlu memilih printer setiap transaksi.
- Setiap tujuan dapat diaktifkan sendiri, diberi nama, jumlah salinan 1–3, lebar kertas, jenis koneksi, serta tombol tes cetak.
- Tiket staf dapat dibatasi per kategori menu. Tiket hanya memuat item yang baru ditambahkan agar dapur/barista tidak menerima duplikat seluruh pesanan.
- Web Pengaturan menampilkan status tablet Android, ringkasan kedua printer, jumlah antrean/gagal/selesai, tes cetak, dan aksi coba lagi.

## Alur transaksi

1. API menyimpan transaksi atau perubahan pesanan terlebih dahulu.
2. API membuat tugas cetak dengan kunci idempoten:
   - struk pelanggan: satu tugas setelah pembayaran berhasil;
   - tiket staf: satu tugas untuk kumpulan item baru pada pesanan.
3. Aplikasi Posmivo Android mengirim heartbeat dan mengambil tugas untuk tujuan printer yang sudah aktif serta dikonfigurasi.
4. Tablet menyusun byte ESC/POS, mengirim langsung melalui Bluetooth atau TCP/LAN, lalu menandai tugas selesai.
5. Bila koneksi terputus, transaksi tetap tersimpan. Tugas masuk retry bertahap dan tidak membuat transaksi atau tugas duplikat.
6. Tugas yang gagal permanen terlihat di Pengaturan web dan dapat dikirim ulang.

Claim tugas memakai penguncian database `FOR UPDATE SKIP LOCKED`. Tugas yang tertahan pada status proses dapat diambil kembali setelah dua menit. Setiap tugas memiliki batas percobaan dan waktu percobaan berikutnya.

## Komponen teknis

- Migration `0014_automatic_print_queue.sql` menambah `print_agents` dan `print_jobs`.
- API printing menyediakan heartbeat, claim, complete, fail, status, test, dan retry.
- Penjualan langsung membuat tiket staf dan struk pelanggan; pembayaran meja membuat struk pelanggan; penambahan pesanan meja membuat tiket untuk item baru.
- Modul Expo lokal `expo-pos-printer` menyediakan pengiriman TCP dan Bluetooth SPP langsung di Android.
- Renderer ESC/POS membedakan layout struk pelanggan, tiket staf, dan tes cetak. Perintah potong hanya digunakan untuk profil 80 mm yang mendukung cutter.
- Struk pelanggan mencetak seluruh tender pembayaran campuran, nama provider QRIS/EDC, nominal diterima, dan total kembalian.
- Popup cetak otomatis pada web dihapus agar satu transaksi tidak dicetak dua kali. Tombol cetak manual pada detail transaksi tetap tersedia sebagai fallback.

## Pengaturan perangkat

### Printer pelanggan — RPP02N

1. Pair RPP02N di Pengaturan Bluetooth Android.
2. Buka Pengaturan printer di aplikasi Posmivo Android.
3. Pilih tujuan **Struk pelanggan**, koneksi **Bluetooth**, lalu pilih RPP02N dari perangkat yang sudah dipasangkan.
4. Pilih kertas **58 mm**, jumlah salinan, jalankan **Tes cetak**, lalu simpan.

### Printer staf — Epson TM-T82X

1. Hubungkan tablet dan printer ke jaringan Wi-Fi/LAN yang sama.
2. Pastikan printer memiliki alamat IP tetap atau DHCP reservation.
3. Pilih tujuan **Tiket staf**, koneksi **LAN**, masukkan IP printer dan port **9100**.
4. Pilih kertas **80 mm**, kategori dapur/barista yang diperlukan, jalankan **Tes cetak**, lalu simpan.

## Status verifikasi

- Migration `0014` telah diterapkan **hanya ke PostgreSQL lokal** setelah hostname diverifikasi sebagai localhost.
- Integrasi database membuktikan satu transaksi retry hanya menghasilkan dua tugas idempoten, tablet dapat claim dua tujuan, menyelesaikannya, dan antrean kembali kosong.
- Web Pengaturan diperiksa pada viewport 1058 px. Breakpoint Pengaturan diubah menjadi satu kolom sampai 1180 px; panel cetak melebar dari 423 px menjadi 920 px tanpa overflow dan tanpa error console.
- Saat belum ada aplikasi Android aktif, status tampil **Offline**, kedua tujuan tampil belum dikonfigurasi, dan tombol tes dinonaktifkan.
- Autolinking Expo mengenali modul native printer lokal.
- Test final lulus: 62 test API dengan PostgreSQL lokal, 60 test web, 19 test contracts, dan 2 test renderer printer Android, termasuk tiket item baru serta pembayaran campuran.
- Typecheck, lint, dan build produksi kelima paket lulus. Build mencakup Next.js production build dan Expo Android JS export.
- `git diff --check`, pemeriksaan Prettier pada seluruh berkas yang berubah, dan pemindaian pola secret pada berkas printer baru lulus.

## Batas yang masih memerlukan perangkat fisik

- Komputer pengembangan ini belum memiliki JDK/Android SDK, jadi APK native belum dikompilasi dengan Gradle di mesin ini.
- RPP02N dan Epson TM-T82X fisik belum tersedia di sesi ini; pairing Bluetooth, IP LAN, pemotongan kertas, encoding karakter, dan ketahanan koneksi perlu diuji pada perangkat asli.
- Worker saat ini berjalan di aplikasi Posmivo Android. Agar cetak otomatis andal, aplikasi harus tetap berjalan di foreground/kiosk. Android foreground service belum dibuat.
- Modul native tidak berjalan di Expo Go; gunakan native development/production build.

## Urutan rilis aman

Versi live sengaja tidak diubah pada sesi ini. Sebelum rilis:

1. Siapkan JDK dan Android SDK, lalu build aplikasi Android native.
2. Uji satu transaksi Tunai, QRIS, EDC, pembayaran campuran, penambahan item meja, retry jaringan, dan restart tablet pada dua printer fisik.
3. Terapkan migration `0014` ke database production yang benar.
4. Deploy API, lalu web.
5. Instal aplikasi Android pada tablet dan simpan kedua profil printer.
6. Jalankan tes cetak masing-masing tujuan.
7. Baru aktifkan sakelar otomatis pelanggan dan staf.

Jangan mengaktifkan sakelar otomatis di production sebelum migration, API, dan aplikasi Android terpasang; web manual tetap menjadi fallback.
