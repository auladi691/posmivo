# Audit HIG Posmivo

Putaran pertama. Hanya POS dan Admin Toko. Super Admin SaaS, website pemasaran, dan benchmark tidak disentuh. Acuan eksternal: Apple HIG untuk [layout](https://developer.apple.com/design/human-interface-guidelines/layout), [tipografi](https://developer.apple.com/design/human-interface-guidelines/typography), [sidebar](https://developer.apple.com/design/human-interface-guidelines/sidebars), [tombol](https://developer.apple.com/design/human-interface-guidelines/buttons), [aksesibilitas](https://developer.apple.com/design/human-interface-guidelines/accessibility), [warna](https://developer.apple.com/design/human-interface-guidelines/color), [gerak](https://developer.apple.com/design/human-interface-guidelines/motion), dan [umpan balik](https://developer.apple.com/design/human-interface-guidelines/feedback). Pertahankan Velodrome Terang, Public Sans, dan Blue Ribbon. Arah: energi 1, ritme 2, gerak 1 untuk alur yang diubah. Jarak memisahkan petunjuk dari aksi, aksen menandai langkah utama, dan label membawa konteks tanpa mengandalkan warna.

## Inventaris dan status

Navigasi `/` mengikuti peran, fitur, paket, dan kondisi offline. Matriks awal memakai sesi pemilik Free yang sudah ada di fixture lokal. Nol overflow halaman pada 11 layar yang dibuka di 1440 × 900, 820 × 1180, dan 844 × 390; empat layar utama juga di 390 × 844. Itu pemeriksaan tata letak awal, bukan kelulusan semua alur.

| Layar atau alur | Tugas dan konteks sebelum bertindak | Status dan tindak lanjut |
| --- | --- | --- |
| Panduan, PIN, akun, Daftar Free, pemulihan | Kenali Posmivo, pilih cara masuk, tahu langkah atau hasil | PASS untuk perpindahan panel, fokus ke judul, dan reload sesudah panduan. Registrasi, pemulihan dengan kode, dan setup outlet NOT TESTED pada putaran ini. |
| Beranda dan coach mark | Pahami periode, indikator outlet, pekerjaan aktif, dan akses Kasir | Hero dan grafik tidak diubah. Layout awal diperiksa; beberapa kontrol ringkas di desktop kurang dari 44 px berdasarkan kotak elemen. Kelengkapan interaksi NOT TESTED. |
| Kasir dan pembayaran | Temukan menu, cek isi keranjang, total, dan hasil transaksi | PASS untuk pencarian tanpa hasil dan Hapus pencarian yang mengembalikan produk. Tombol favorit memiliki area tekan tambahan lewat pseudo-element; ukuran kotak visual bukan ukuran hit area. Scanner, transaksi, dan status lokal/sinkron NOT TESTED. |
| Pesanan dan tagihan | Kenali nomor, pelanggan, meja, status, dan tindakan berikutnya | Keadaan kosong dibuka. Aksi kosong minimum 44 px. Rincian, pesanan QR, tagihan, filter dan koreksi transaksi NOT TESTED di fixture ini. |
| Shift & kas | Periksa shift aktif, kas awal, dan konsekuensi menutup shift | PASS untuk tombol Buka shift 44 px, dialog, Escape, dan fokus kembali. Tidak membuka atau menutup shift. |
| Menu & resep | Kenali menu, harga, status, resep, dan dampak penyimpanan | PASS untuk deskripsi dialog Tambah menu pada empat viewport dan penutupan tanpa simpan. Simpan gagal, resep dan opsi NOT TESTED. |
| Persediaan | Bandingkan bahan, satuan, stok, area, dan riwayat | NOT TESTED pada paket Pro. Paket Free menyembunyikan akses operasional persediaan. |
| Laporan | Pilih periode, pahami metode dan angka sebelum ekspor | PASS untuk preset 7 hari: tanggal berubah dan tombol menandai `aria-pressed=true`. Tombol preset terukur 36 px. Filter tambahan, ekspor, dan rekonsiliasi angka NOT TESTED. |
| Tim & akses | Kenali anggota, peran, outlet, dan dampak perubahan akses | Halaman dibuka; Tambah anggota terukur 40 px. Mutasi peran dan pembatasan peran NOT TESTED. |
| Pengaturan, outlet, impor/ekspor | Temukan pengaturan, tahu cakupannya, dan pastikan tersimpan | Halaman dibuka; simpan gagal, ganti outlet, konfirmasi sandi, data transfer, dan printer NOT TESTED. |
| Jejak aktivitas | Telusuri waktu, pelaku, tindakan, dan detail perubahan | Halaman dibuka; filter dan rincian NOT TESTED. |
| Profil toko, Semua fitur, Langganan Pro | Temukan status paket, peran, fitur yang tersedia, dan cara keluar | Profil Free dibuka. Semua fitur mobile, fitur terkunci, dan alur langganan NOT TESTED ulang. |
| Bantuan | Cari bantuan atau buat laporan tanpa kehilangan draf | Halaman dibuka; kirim laporan, gagal, dan antrean offline NOT TESTED. |
| `/offline`, `/receipt/[id]`, `/pesan/[outletId]`, `/undangan-pemilik`, 404 | Pulihkan koneksi, lihat struk, pesan dari QR, terima undangan, atau kembali ke aplikasi | Rute diinventarisasi. Render, cetak, dan interaksi NOT TESTED pada putaran ini. `/dev/design-system` alat internal, NOT APPLICABLE sebagai layar pengguna. |
| Android Posmivo | Akses alur WebView, status koneksi, dan cetak sesuai kemampuan perangkat | BLOCKED untuk verifikasi versi ini: MuMu terhubung tetapi berisi paket UAT lama, bukan `com.posmivo.pos`. Tidak menginstal atau menimpa APK. |

## Temuan yang ditangani

1. Panduan awal menahan autentikasi di dialog modal. Pindah ke `AuthFrame` dan fokus judul per langkah, dengan Kembali, Lanjut, Ke layar masuk, dan Lewati. Pertahankan ilustrasi, kunci penyimpanan, dan coach mark sesudah masuk. HIG: hierarki dan umpan balik.
2. `Modal` hilang konteks subtitle di luar layar penuh ponsel. Tampilkan dan hubungkan lewat `aria-describedby` di kedua presentasi. HIG: aksesibilitas dan konteks sebelum bertindak.
3. Aksi keadaan kosong Pesanan dan Shift memakai tinggi 42 px. Tetapkan minimum 44 px pada aturan bersama. HIG: kontrol yang mudah disentuh.

## Bukti dan batas

- Pratinjau fixture: http://127.0.0.1:3237/. Tidak ada transaksi, akun, atau perubahan produksi yang dibuat.
- Bukti lokal: `artifacts/ui-verification/hig-pos/`, berisi baseline dan hasil onboarding, dialog, dan Shift, serta `shell-matrix.txt`, `intro-matrix.txt`, dan `dialog-matrix.txt`.
- Mode OS gelap dan reduced motion disimulasikan pada matriks. Ukuran ekuivalen reflow 720 × 450 diperiksa untuk panduan, bukan zoom browser 200% aktual. Pembaca layar, kondisi offline, transaksi, printer, dan perangkat fisik NOT TESTED.
- Cakupan putaran ini belum cukup untuk menandai gerbang D, F, dan G seluruh aplikasi PASS. Lanjutkan dengan fixture Pro, peran terbatas, pengujian formulir gagal dan alur pembayaran sintetis, lalu bandingkan Android setelah APK versi ini tersedia.
