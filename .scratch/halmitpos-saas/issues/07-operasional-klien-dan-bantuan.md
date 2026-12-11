# Detail klien dan tiket bantuan

Status: in-progress
Blocked by: -

## Kriteria penerimaan

- [x] Daftar menampilkan tanggal organisasi dibuat, aktivasi undangan Pemilik jika diketahui, akun aktif unik, Outlet, dan penjualan terakhir.
- [x] Filter akses dan undangan terpisah, ringkasan menerapkan filter, dan ekspor mengikuti daftar tampil.
- [x] Detail berisi anggota, Outlet, perangkat, riwayat pembayaran, jejak admin, dan tiket klien.
- [x] Pengguna membuat tiket dari POS. API menolak akses lintas Organisasi; catatan internal hanya untuk Admin Platform.
- [x] Uji PostgreSQL: Kasir bisa membuat tiket dan tidak bisa membuka tiket rekan; Pemilik bisa membuka tiket Organisasi; Manajer hanya bisa membuka tiket Outlet yang ditugaskan, termasuk penugasan tambahan.
- [x] Admin membalas, menetapkan status dan prioritas, mencatat penanggung jawab, serta mengelompokkan tiket lewat kode insiden.
- [x] Antrean Android disimpan di IndexedDB per akun, Organisasi, dan Outlet. Emulator memutus Wi-Fi dan jalur ADB, menyimpan laporan bergambar, lalu menutup dan membuka APK. Setelah koneksi pulih, database sintetis mencatat tepat satu tiket dan satu gambar; Admin Platform bisa membuka gambar dan membatalkan tiket itu.
- [x] Tabel dan kontrol pencarian/filter memakai komponen Velodrome. Laporan menerima satu lampiran gambar privat dan menampilkan status Terkirim, Diproses, Menunggu balasan, Selesai, atau Dibatalkan.
- [x] Tautan WhatsApp muncul jika nomor resmi dikonfigurasi melalui `SUPPORT_WHATSAPP_NUMBER`.
- [x] Admin Platform menampilkan insiden aktif terdeteksi dari tiga pelapor berbeda pada Organisasi yang sama dalam 30 menit (sinkronisasi atau pembayaran berkode referensi). Insiden dapat difilter; prioritas naik dan pengelompokan tercatat di audit.
- [x] Deteksi tanpa tiket: tiga operasi berbeda dalam 30 menit per Organisasi dan kategori. PostgreSQL menguji pembayaran 5xx, konflik replay, retry, kedaluwarsa, dan cakupan Admin; BrowserOS menampilkan insiden saat daftar tiket kosong. `464916b` aktif hanya di `baru.` dan migrasi `0032` diterapkan ke `halmitpos_fresh` pada 6 Desember.
- [x] Pemulihan akses Pemilik dan pencabutan sesi atau perangkat dari Admin Platform, dengan konfirmasi, alasan, dan audit, lulus tes API sintetis.
- [x] Commit `6283a55` dipush ke `main`, backup dipulihkan terpisah, migrasi `0030`–`0031` diterapkan, dan web/API dirilis hanya ke `baru.`.
- [x] Tema Sistem mengikuti Terang/Gelap dan bertahan setelah reload. BrowserOS memeriksa dialog pada lebar 320, 768, 1024 dan 1440 px, nama kontrol, fokus keyboard, dan Escape.
- [x] TalkBack 15.0.0.639625893 pada emulator Android 15: keluaran TTS mengonfirmasi konteks baris dan kolom tabel klien, filter akses Admin, label/nilai filter laporan, struktur daftar insiden dan jumlah aktif, serta pemulihan fokus ke Bantuan dan Laporkan masalah saat dialog ditutup. Label filter laporan diperbaiki agar pilihan tidak dibaca dua kali. Setelah insiden fixture kedaluwarsa dan tiket dimuat ulang, TalkBack mengumumkan bahwa tidak ada insiden aktif.
- [x] TalkBack mengumumkan insiden kedaluwarsa lewat penyegaran otomatis tanpa tombol muat ulang. Setelah perubahan tiket fixture dari Diproses ke Selesai, TalkBack mengucapkan `Perubahan tiket tersimpan. Status tiket: Selesai.`
- [ ] Konfirmasi ucapan rincian per butir insiden: nama organisasi, kategori, jumlah operasi, dan waktu terakhir.
- [ ] Uji kegagalan pembayaran/cetak ulang pada APK dan printer fisik.
- [x] Rilis `f9b9c45` aktif hanya di `baru.` tanpa migrasi. `SUPPORT_WHATSAPP_NUMBER=6285174355322` terverifikasi di proses API produksi; tombol pada APK fixture membuka chat untuk nomor tersebut.
