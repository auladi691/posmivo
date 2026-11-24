# Pengaturan printer tablet dan status cetak — 29 Oktober 2026

## Permintaan dan hasil implementasi

1. **Popup printer lebih ringkas.** Tiga tab pendek Pelanggan/Bar/Dapur. Sambungan printer dan kertas/salinan berdampingan pada tablet lebar; menjadi satu kolom pada ruang lebih kecil atau ukuran teks besar. Tujuan tiket ditulis sekali. Tes cetak dan Simpan tetap terlihat pada footer. Panduan, label printer dan kalibrasi memakai disclosure, bukan deretan card penuh. Status pencarian memakai informasi netral; kegagalan benar-benar memakai pesan error.
2. **Semua default 58 mm.** Berlaku pada Pelanggan, Bar, Dapur serta profil staf kompatibilitas lama. Profil tersimpan versi lama dimigrasikan sekali ke 58 mm, 30 karakter/baris dan 7 baris akhir; alamat Bluetooth, IP/port, nama, salinan dan kategori tidak dibuang. Versi preferensi dicatat sehingga pilihan 80 mm yang dibuat sesudah pembaruan tetap dihormati.
3. **Nama printer diperjelas.** Field menjadi “Label di aplikasi (opsional)” di Pengaturan lanjutan. Ini hanya label profil yang dilaporkan ke status tablet/halaman pengaturan Posmivo. Tidak mengganti nama perangkat Bluetooth, tidak memengaruhi pencarian, tidak mengganti identitas kedai di struk. Koneksi memakai MAC Bluetooth atau host dan port LAN. Nama hasil pencarian berasal dari Android/mDNS dan bukan dari label ini.
4. **Riwayat tidak memenuhi halaman depan.** Ringkasan memisahkan Antrean, Perlu ditangani, dan Terkirim 24 jam. Kegagalan aktif menghasilkan satu ringkasan tindakan, bukan semua baris sekaligus. Catatan ditahan sebelum pembaruan dan tiket staf gabungan lama masuk Riwayat; tidak dihapus atau dikirim otomatis. Daftar rincian dimuat ketika dialog dibuka, 8 catatan per halaman (API membatasi maksimal 10). Jumlah riwayat dapat bertambah, tetapi tampilan utama tidak memanjang mengikuti jumlahnya.
5. **Dialog rincian dapat ditindaklanjuti.** Tab Perlu ditangani dan Riwayat, nama meja/pelanggan atau Tes printer, tujuan dan tanggal manusiawi; tidak menampilkan ID internal. Gangguan teknis disembunyikan di detail. Retry hasil belum pasti memerlukan konfirmasi pemeriksaan kertas secara inline. “Sudah diperiksa” menyimpan audit dan memindahkan catatan ke riwayat, tanpa mencetak, menghapus, atau mengubah pembayaran. Retry baru menghapus tanda review lama sehingga kegagalan baru kembali terlihat aktif. Notifikasi tidak menganggap riwayat/hasil yang sudah diperiksa sebagai gangguan baru.

## Detail penggunaan

- Pilih tujuan, pilih Bluetooth atau LAN/Wi-Fi, lalu pilih perangkat. IP manual hanya fallback ketika pencarian tidak menemukan printer.
- Satu tujuan boleh disimpan dahulu sementara tujuan lain belum dipilih. Tujuan kosong tidak dianggap siap oleh agen cetak. Printer yang sama pada Pelanggan dan Bar tetap harus menggunakan lebar kertas sama.
- Simpan memakai outlet yang terverifikasi ketika popup dibuka, bukan fallback outlet “default”. Pengambilan katalog yang tidak diperlukan saat membuka popup telah dihapus.
- Tombol Simpan aktif jika ada perubahan. Pencarian tidak mengirim kertas. Setelah Tes cetak, periksa hasil fisik; data terkirim bukan bukti kertas sudah keluar.
- Label “Perlu ditangani” bukan status kesiapan perangkat. Offline/konfigurasi perangkat tetap ditampilkan terpisah.
- Rekap shift dan arus pesanan/pembayaran tidak diubah. Tidak ada perubahan schema tabel; migrasi data 0020 memberi penanda server pada antrean historis yang memang ditahan sebelum cutover. Pesan kegagalan dari perangkat tidak dapat menyembunyikan catatan baru sebagai riwayat. Review menggunakan metadata pekerjaan dan audit log yang sudah tersedia.

## Pemeriksaan

- **79 API**, termasuk **33 integrasi PostgreSQL** pada database uji sementara; **101 web**, **51 mobile**, **38 contracts**. Total **269 tes lulus**.
- Integrasi memeriksa klasifikasi aktif/riwayat, pagination, batas query, akses Kasir ditolak untuk pengelolaan, review idempoten/audit sekali, tidak mengubah delivery_state, retry mengembalikan perhatian aktif, dan riwayat tidak memicu notifikasi cetak baru.
- Tes UI memeriksa ringkasan riwayat tidak merender daftar depan, nama manusia tanpa ID, pemeriksaan sebelum retry belum pasti, review tanpa print, blok tiket lama, pagination delapan, dan kunci idempotensi tetap saat balasan jaringan hilang.
- Tes mobile memeriksa migrasi 58 mm sekali tanpa kehilangan alamat, pilihan 80 mm eksplisit berikutnya, profil parsial, shared printer, dan perubahan label tidak mengubah alamat koneksi.
- Lima typecheck, build produksi web/API, dan APK release berhasil. APK **0.2.4**, versionCode **6**, memakai sertifikat release yang sama.
- Popup native benar-benar dibuka pemilik pada emulator API 35 landscape 1920×1200. Screenshot dan tree aksesibilitas membuktikan panel koneksi/kertas, 58 mm terpilih, input IP/port, serta kedua CTA terlihat tanpa harus menggulir ke bawah. Bukti: `docs/printer-tablet-024-2026-10-29.png`.
- Cetak fisik RPP02N/TM-T82X masih memerlukan perangkat asli. Ukuran kertas yang benar-benar dipasang di printer harus cocok dengan profil.

Prinsip desain: hierarki konten dan pengelompokan fungsional, kontrol sentuh minimal 44 dp, satu scroll utama, serta disclosure untuk pengaturan jarang dipakai. Referensi Apple Design diterapkan sebagai prinsip lintas platform Android, bukan meniru konvensi iOS: `layout.md`, `typography.md`, `sheets.md`, `settings.md`, `scroll-views.md`, dan `buttons.md` pada skill Apple Design.

## Rilis live

API/web telah dirilis ke SumoPod dari `main`. Migrasi data 0020 memberi penanda pada 16 catatan antrean sebelum pembaruan. Status live terverifikasi: **0 perlu ditangani**, **23 catatan riwayat**, **0 antrean aktif**, dan 4 data terkirim dalam 24 jam. Semua catatan tetap tersimpan; tidak ada pekerjaan yang dicetak ulang atau ditandai sudah diperiksa untuk pengujian GUI. Pengujian GUI memakai baca riwayat dan pagination saja.

Jumlah pesanan, pembayaran dan item sebelum/sesudah rilis sama; environment tidak berubah. Backup baru tersedia di server sebelum penerapan. Health HTTPS dan seluruh 11 aset CSS/JavaScript halaman awal lulus. APK final 0.2.4 sudah dipasang sebagai pembaruan di emulator tanpa menghapus data.

APK: `~/Downloads/Posmivo-POS-0.2.4.apk`, SHA-256 `ff498201ebdc5c8bf1072aab562c61b48b908a431827ae4aa6009c745e4b0dc5`. Pemasangan pada tablet fisik tetap dilakukan oleh pemilik ketika perangkat tersedia.
