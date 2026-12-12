# Audit responsif Posmivo

Cakupan: POS dan Admin Toko, fixture pemilik Free. Super Admin SaaS, marketing, dan benchmark tidak disentuh. Acuan eksternal: Apple HIG [Layout](https://developer.apple.com/design/human-interface-guidelines/layout), [Typography](https://developer.apple.com/design/human-interface-guidelines/typography), dan [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility). Arah Velodrome terang: energi 1, ritme 2, gerak 1. Tidak ada aset, warna, font, pola hero, dan grafik baru.

## Perbaikan

- Header ponsel: judul dasar 20 px dan subtitle 14 px; judul dan subtitle boleh membungkus. Aksi tetap berada di sisi tersendiri, bukan mengorbankan label dengan elipsis.
- Input dan pesan form: input 16 px pada ponsel, label dan teks bantuan 14 px memakai skala bersama. Kontrol desktop tidak diubah. Ini menjaga nilai saat fokus tanpa mengurangi ruang baca untuk pesan gagal.
- Filter dan chip: kontrol toolbar, chip aktif, dan reset memakai target minimum 44 px. Chip teks panjang membungkus dalam batas kontainer; ikon hapus tidak mengecil. Riwayat tagihan upgrade juga minimum 44 px, dari 20 px pada fixture.

## Matriks layar

BrowserOS Neo membuka 11 tujuan pada 320 × 568, 360 × 800, 390 × 844, 430 × 932, 820 × 1180, 1024 × 768, dan 1440 × 900: 77 kombinasi, tanpa overflow halaman, tujuan terlewat, atau header terpotong yang terdeteksi. Ini bukan jaminan seluruh data, role, dialog, dan hit area lulus. Favorit kartu Kasir memiliki kotak visual 30 px di ponsel dan hit area tambahan CSS yang tidak diukur ulang. Beberapa kontrol ringkas tablet/desktop masih memiliki box kurang dari 44 px; raw measurements ada di artefak.

| Halaman | Terlihat segera | Satu tindakan / rincian | Status uji |
| --- | --- | --- | --- |
| Akun/PIN/daftar/pemulihan | Judul, field, feedback | Cara masuk alternatif / langkah pemulihan | PASS untuk input akun 16 px pada 320–430 px, fokus, dan validasi kosong. PIN valid, pendaftaran, dan pemulihan server NOT TESTED ulang. |
| Beranda | Identitas, ringkasan, dan aksi kerja | Kasir, Semua fitur / outlet dan analitik | PASS layout awal. Hero dan KPI tidak disentuh. Tidak ada uji beban. |
| Kasir | Produk, jumlah, total | Cari, buka keranjang / review bayar | PASS: nama panjang dan Rp123.456.789 pada DOM simulasi, judul membungkus, tanpa perubahan data katalog. Keranjang dan total bertahan saat rotasi. Tambah kuantitas dari 1 ke 2 memperbarui total Rp18.000 ke Rp36.000. Review pembayaran dapat dibuka dan ditutup tanpa mencatat pembayaran. |
| Pesanan | Identitas, status, kanal | Filter atau rincian / pembatalan | PASS layout fixture. Mutasi tahap, QR, riwayat transaksi dan filter setelah kembali NOT TESTED ulang. |
| Shift & kas | Shift dan status kas | Buka shift / laporan shift | PASS layout. Shift tidak dibuka atau ditutup. |
| Menu & resep | Identitas menu, harga, dan status | Filter / ubah menu dan resep | PASS: Filter & urutkan 44 px di 320 px, overlay terbuka, Escape mengembalikan fokus. Edit dan simpan NOT TESTED ulang. |
| Persediaan | Bahan, satuan, stok | Filter / riwayat dan detail batch | NOT TESTED di Pro. Fitur terkunci muncul pada Semua fitur Free. |
| Laporan | Periode, nominal, grafik | Pilih periode / tabel dan ekspor | PASS layout. Grafis tidak diubah; alur ekspor NOT TESTED ulang. |
| Tim & akses | Anggota, peran, outlet | Filter / akses dan detail | PASS layout. Manajer/staf/pelayan serta mutasi izin NOT TESTED ulang. |
| Pengaturan | Kategori pengaturan | Pilih kategori / form, printer, riwayat | PASS layout. Kontrol riwayat tagihan tidak lagi termasuk target kurang dari 44 px di pemindaian setelah perbaikan. Simpan gagal dan printer NOT TESTED ulang. |
| Jejak aktivitas | Waktu, pelaku, status | Filter / perubahan | PASS layout. Rincian NOT TESTED ulang. |
| Profil dan Semua fitur | Identitas dan paket | Buka fitur / langganan | PASS layout Profil dan navigasi Semua fitur ke tujuan yang diukur. Semua alur paket NOT TESTED ulang. |
| Bantuan | Status laporan bantuan | Buka form / riwayat | PASS layout. Submit dan offline NOT TESTED ulang. |
| Rute struk, pelanggan QR, undangan, offline, 404 | Tujuan rute dan aksi pemulihan | Kembali atau lanjut / rincian sesuai rute | Diinventarisasi pada [audit HIG](hig-pos-audit.md). NOT TESTED ulang lintas seluruh lebar. |

## Bukti dan batas

- `artifacts/ui-verification/hig-responsive/`: matriks, screenshot login 320, validasi, Kasir 320, review bayar 320, serta desktop dengan sidebar terbuka/diciutkan. Kedua kondisi sidebar diverifikasi di Menu & resep.
- Review pembayaran: aksi 44 px dan dapat dijangkau setelah scroll di 320 × 568, simulasi viewport pendek 390 × 340, 568 × 320, dan 844 × 390. Field nominal 16 px di layout ponsel, 15 px di layout lebar. Ini simulasi perubahan tinggi, bukan keyboard Android nyata.
- Verifikasi ekspansi teks panjang menggunakan data sintetis yang diganti hanya pada DOM tab uji. Zoom browser 200% aktual, pembaca layar, notch fisik, pemindai, pembayaran dan replay end-to-end NOT TESTED. MuMu ditunda sampai APK terbaru sesuai arahan pemilik.
- Typecheck, lint, audit design system, dan build PASS. Tes web 282/282 PASS pada pengulangan. Dua tes timeout pada putaran awal lalu lulus sendiri dan di suite ulang.
- Pratinjau http://127.0.0.1:3237/. Perubahan lokal, tanpa commit, push, deploy, transaksi baru atau perubahan API/DB.
