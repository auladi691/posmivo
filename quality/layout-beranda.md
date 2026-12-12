# Layout Beranda dan Kasir

| Section yang ditinjau | Pilihan layout dan alasan |
|---|---|
| Beranda: hero, periode, KPI dan pintasan | Grid ringkas tetap. Nilai dibandingkan bersamaan; pintasan sesuai peran tidak perlu digeser. |
| Ringkasan outlet | Carousel hanya jika ada beberapa outlet berizin dari API. Total gabungan selalu terlihat. Satu outlet statis; tanpa outlet tampil pesan kosong. Lihat semua outlet membuka tabel pembanding. |
| Pesanan aktif | Daftar vertikal setelah analitik dan aktivitas terbaru, tepat sebelum footer pajak/laba. Pesanan paling lama dahulu. Maksimal lima dari feed `/sales` yang sama dengan Pesanan; daftar penuh melalui Lihat semua pesanan. Tidak mengikuti filter periode penjualan. |
| Penjualan lunas, tren dan pola jam | Grafik serta KPI tetap. Perbandingan antarwaktu memerlukan sumbu yang sama. |
| Menu terlaris, cara bayar dan tipe pesanan | Peringkat/menu tetap berupa daftar; distribusi tetap tampil bersama untuk dibandingkan. |
| Tagihan terbuka dan aktivitas terbaru | Daftar vertikal, detail tetap dapat dibuka. Tidak memakai carousel. |
| Kondisi kedai: shift, stok, kesiapan menu | Status dan aksi tetap terlihat; nama bahan menipis serta saldo ditampilkan per baris. |
| Kasir: katalog dan tagihan aktif | Foto menu tetap dalam grid; pratinjau lima tagihan terbesar berubah dari strip horizontal menjadi daftar vertikal. Urutan, total, detail, pembayaran, dan akses Lihat semua dipertahankan. |
| Profil toko dan pengelolaan data | Ringkasan paket/outlet pendek tetap dapat dibandingkan; grup pengaturan berupa daftar. Tabel pengelolaan dan laporan tidak diubah. |

Ringkasan lintas outlet tetap khusus pemilik paket Custom dengan data yang dikirim server. Posisi carousel berlaku per pengguna, outlet aktif, dan periode di tab browser yang sama. Tidak ada autoplay atau pergantian outlet otomatis.

BrowserOS Neo: contoh lima outlet di galeri diuji pada lebar 390, 820 dan 1440 px. Enter pada Berikutnya menggeser kartu tanpa memindahkan fokus. Posisi 284 px bertahan setelah melihat tabel lengkap, menutup dengan Escape, rotasi ke 844×390, dan memuat ulang. Tes komponen mengubah jumlah kartu 2/5/1 dan memeriksa kontrol hanya muncul bila konten meluap.
