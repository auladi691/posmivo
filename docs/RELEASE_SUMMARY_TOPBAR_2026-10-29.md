# Ringkasan dan top bar tablet — 29 Oktober 2026

Tindak lanjut [audit Ringkasan dan top bar](AUDIT_RINGKASAN_TOPBAR_2026-10-29.md). Urutan pekerjaan: identitas akun/outlet dan koneksi server terlebih dahulu, lalu empat perbaikan Ringkasan. Implementasi, pengujian, push main dan rilis produksi selesai.

## Enam rekomendasi yang diterapkan

| Perbaikan | Perilaku akhir |
| --- | --- |
| Identitas top bar | Nama akun dan role terlihat, outlet menjadi subteks pada tablet. Ketuk akun untuk melihat nama lengkap, role, outlet dan Keluar. Keluar memakai pemeriksaan draft yang sudah ada. Tidak menambah tanggal, notifikasi atau informasi shift ke top bar. |
| Koneksi server | Status mengikuti keberhasilan API dan kesiapan server/database, bukan hanya Wi-Fi perangkat. Membedakan Memeriksa, Terhubung, Offline, Server terputus serta antrean sinkronisasi. Pemeriksaan idle ringan, berhenti ketika tab tersembunyi/offline, dan tidak mengirim ulang pembayaran. |
| Hierarki Ringkasan | Landscape mulai 901 px memakai grafik di kiri dan kondisi kedai di kanan. Portrait meletakkan kondisi kedai sebelum grafik dan daftar pesanan. Informasi resep sehat dapat dibuka bila dibutuhkan; peringatan shift sebelumnya berada di panel kondisi. |
| Makna angka | Penjualan lunas, Tagihan lunas, Rata-rata tagihan, Laba kotor. Caption menjelaskan basis tanggal pesanan yang sudah lunas; penjualan termasuk pajak/layanan, laba belum dikurangi biaya operasional. Rumus dan basis tanggal akuntansi tidak diubah. |
| Periode dan tanggal | Hari ini/7/30 hari atau tanggal khusus tersimpan selama sesi per akun dan outlet. Keterangan hari ini belum lengkap hanya muncul bila rentang mencakup hari ini; tahun dicantumkan saat lintas tahun. Waktu pembaruan dekat pilihan periode. |
| Aktivitas terbaru | Maksimal enam pesanan berlabel Meja atau Bawa pulang dengan kolom pelanggan; kode teknis tersedia di detail. Daftar dijelaskan berada di luar filter periode grafik. |

Stok perlu diperiksa di Ringkasan disamakan dengan Persediaan: bahan dengan pelacakan kedaluwarsa memakai saldo batch yang masih bisa digunakan dan tanggal lokal outlet. Ledger, saldo master, resep, area bahan, pembayaran dan pengaturan printer tidak diubah.

## Pemeriksaan

- 121 tes web lulus: kegagalan/pemulihan API, 403 yang bukan gangguan koneksi, hasil permintaan lama, pemeriksaan idle tanpa polling berlebih, akun, persistensi periode dan copy tanggal.
- 86 tes API lulus pada database pengujian terpisah. Kasus baru memastikan ledger 100 dengan batch kedaluwarsa menjadi stok siap pakai 0 tanpa mengubah ledger, serta aktivitas dibatasi enam.
- Lima typecheck workspace, build API dan build produksi Next.js lulus.
- Browser dalam aplikasi: 768×1024, 960×600 dan 1024×768 tanpa overflow halaman. Pada portrait, judul Kondisi kedai berpindah dari sekitar y2037 ke y637, sebelum daftar panjang. Kontrol akun sekitar 48 px.
- Pilih 30 hari → Laporan → Ringkasan mempertahankan 30 hari. Rentang 2–8 Oktober tidak menampilkan keterangan hari ini belum lengkap. Data bisnis tidak diubah untuk uji UI.
- API lokal dihentikan lalu dijalankan kembali: Server terputus → Terhubung terkonfirmasi. Server live tidak dimatikan untuk simulasi ini.
- Bukti visual: `outputs/summary-topbar-release-20261029/` pada workspace percakapan, di luar repository. Audit sebelumnya memiliki bukti per role; Pelayan live tetap dilewati sesuai instruksi pengguna, Staf produksi tidak diaktifkan.

## APK dan batas cakupan

APK tetap **0.2.5**. Rilis ini mengubah web/API yang dimuat WebView; setelah live diperbarui, tutup dan buka kembali aplikasi untuk mengambil aset web terbaru. Tidak ada pemasangan ulang atau perubahan driver printer, ukuran kertas, routing Bar/Dapur maupun rekap shift.

Tambahan lanjutan di luar enam rekomendasi ini: penghitung beban kerja Staf/Pelayan dan pilihan titik grafik khusus sentuhan. Grafik sudah menyediakan rincian angka harian yang dapat dibuka. Uji hasil kertas dan tablet fisik tetap merupakan UAT perangkat; ukuran browser tidak diklaim sebagai pengujian hardware.

## Status rilis

- Kode aplikasi `feece7c2` sudah di-push ke GitHub main dan dirilis di SumoPod: `https://pos.43.173.41.177.sslip.io/`.
- Backup privat server sebelum rilis: `/home/ubuntu/backups/operations-feece7c2`. Environment tidak berubah; PM2 menjalankan build produksi baru.
- HTTPS `/api/health`, `/api/ready`, HTML dan 11 aset web merespons 200. Tidak ada error console pada tab uji live. Seluruh source yang dilacak cocok dengan commit rilis setelah file hasil generate build dinormalisasi.
- Sebelum/sesudah deployment: 30 pesanan, 34 pembayaran, 63 item pesanan, 62 bahan, 261 pergerakan persediaan, 50 resep dan 314 item resep. Tidak ada migrasi schema baru atau reset database.
- Sesi Pemilik pulih di tab live tanpa mengubah akun. Ringkasan produksi diuji 768×1024 dan 1024×768 tanpa overflow; periode 30 hari tetap tersimpan setelah membuka Laporan. Persediaan selesai dimuat tanpa error, memakai query stok yang sama. Bukti tambahan `live-owner-summary*.png` tersimpan di folder bukti percakapan.
- Pengujian role produksi yang sudah dilaksanakan pada audit awal tetap berlaku untuk cakupan navigasinya; tidak mengklaim pengujian baru semua role atau hardware pada rilis ini.
