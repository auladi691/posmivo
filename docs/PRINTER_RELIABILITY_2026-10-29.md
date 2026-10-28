# Rilis printer Halmit — 29 Oktober 2026

Status: implementasi dan pemeriksaan lokal selesai; rilis server sedang disiapkan. Hasil kertas pada RPP02N dan TM-T82X belum diuji karena perangkat fisik tidak tersambung ke Mac.

## Perilaku yang dipertahankan

- Ada tiga tujuan: struk pelanggan, tiket Bar, tiket Dapur. Pelanggan dan Bar boleh menggunakan satu alamat Bluetooth; dokumennya tetap terpisah dan dikirim bergantian. Dapur dapat memakai LAN/Wi-Fi.
- Kategori berasal dari ID kategori menu yang dipetakan Pemilik/Manager pada Pengaturan kedai. Kategori tidak ditebak dari nama produk. Satu kategori tidak boleh dimiliki dua area sekaligus.
- Dine-in dan bawa pulang: tiket produksi ketika pesanan tersimpan, hanya item untuk tujuan itu. Tambahan pesanan meja mencetak item tambahan saja. Struk pelanggan otomatis setelah pembayaran lunas; pembayaran sebagian tidak membuat struk lunas.
- Cetak manual di Pesanan, tagihan meja aktif, dan pratinjau menggunakan antrean server yang sama. Opsi produksi kosong disembunyikan. Tidak membuka dialog A4/PDF.
- Rekap shift, arus pembayaran, dan laci kas tidak diubah.
- Pengaturan perangkat disimpan per outlet pada tablet. Kasir memakai profil tersimpan tanpa harus memiliki izin mengubah pengaturan. Perubahan profil/pemetaan tetap untuk Pemilik/Manager.

## Format dan pengiriman

- Nama menu panjang dan nominal penuh dibungkus ke baris berikutnya; tidak dipangkas agar muat dalam satu baris.
- Awal dokumen hanya satu init. Tidak ada form feed atau cut di tengah dokumen. Format 58 mm tidak mengirim cut; format 80 mm mengirim satu cut di akhir.
- Pengaturan awal konservatif: 58 mm = 30 karakter/baris dan 7 baris akhir; 80 mm = 42 karakter/baris dan 3 baris akhir. Penyesuaian pada tablet tersedia dalam batas 24–32 / 24–48 karakter serta 3–10 baris akhir. Ini parameter Halmit untuk diuji, bukan klaim konstanta format Moka.
- Bluetooth dikirim dalam potongan kecil dengan jeda, satu koneksi per dokumen, dan batas waktu koneksi/pengiriman. LAN juga memiliki batas waktu. Kedua profil pada alamat fisik yang sama masuk antrean serial.
- Tidak menyalin source atau SDK privat Moka. Driver saat ini tetap ESC/POS Halmit. Kesamaan hasil Moka harus dinilai lewat cetak nyata pada perangkat yang sama, terutama struk panjang, huruf ganda dan jarak sobek.

## Perlindungan saat koneksi terputus

`delivery_state` membedakan `not_sent`, `sending`, `sent`, dan `unknown`. Status lama tetap dipertahankan untuk kompatibilitas.

1. Tablet menyimpan catatan pekerjaan sebelum menulis byte printer.
2. Jika data sudah dikirim tetapi balasan server hilang, tablet hanya mengulang konfirmasi ke server, bukan mencetak lagi. Kunci konfirmasinya tetap sama dan catatan dipertahankan ketika jaringan/login terputus.
3. Jika aplikasi tertutup di tengah pengiriman atau penulisan printer gagal setelah dimulai, hasil dianggap belum pasti. Server tidak otomatis mengambil ulang pekerjaan tersebut.
4. Lease pekerjaan yang kedaluwarsa juga ditahan sebagai hasil belum pasti. Konfirmasi tablet yang terlambat masih dapat menyelesaikannya tanpa cetak ulang.
5. Coba ulang otomatis hanya untuk kegagalan yang diketahui terjadi sebelum data terkirim, dengan batas percobaan dan jeda.
6. Hasil belum pasti memerlukan pemeriksaan kertas dan konfirmasi eksplisit sebelum antre ulang. Jika beberapa salinan diminta dan salah satunya sudah terkirim, kegagalan salinan selanjutnya juga dianggap belum pasti.
7. Label **Data terkirim** berarti socket menerima data; belum membuktikan kertas benar-benar tercetak. Tidak ada jaminan exactly-once secara fisik pada printer ESC/POS generik tanpa acknowledgment pekerjaan.

## Pencarian LAN

Pada APK, pilih Pengaturan printer → Dapur → LAN / Wi-Fi → **Cari printer LAN**. Pencarian memakai Android NSD/mDNS dan pemeriksaan port lokal terbatas pada segmen /24 tablet (maksimal 254 alamat; 16 probe bersamaan). Socket diikat ke jaringan Wi-Fi/Ethernet yang dipilih. Pencarian tidak mengirim data struk.

Pilih perangkat yang ditemukan, simpan, lalu **Tes cetak**. Port terbuka hanya menunjukkan kandidat perangkat; nama model belum tentu tersedia. Input IP/port manual tetap disediakan jika mDNS tidak tersedia, jaringan dipisahkan VLAN, atau printer berada di luar segmen yang diperiksa. Tidak mengklaim memakai Epson ePOS SDK atau menjamin penemuan setiap printer.

Untuk alamat stabil, gunakan reservasi DHCP pada router. Tablet dan printer harus dapat saling terhubung. Bluetooth dipasangkan sekali melalui Android, lalu dipilih pada profil Pelanggan dan Bar.

Referensi: [Android NSD](https://developer.android.com/develop/connectivity/wifi/use-nsd), [NsdManager](https://developer.android.com/reference/android/net/nsd/NsdManager).

## Verifikasi lokal

- 78 tes API lulus, termasuk 32 integrasi PostgreSQL pada database uji sementara. Mencakup dua tipe pesanan, tiga kombinasi kategori, pembayaran sebagian/lunas, idempotensi, manual retry, lease kedaluwarsa, blok hasil belum pasti dan konfirmasi terlambat.
- 95 tes web, 48 mobile dan 38 kontrak lulus. Total 259 tes.
- Typecheck lima paket, build API/kontrak/database, build produksi Next.js dan kompilasi/build APK release lulus.
- APK 0.2.3, versionCode 5, ditandatangani dengan sertifikat yang sama seperti APK lama. Tidak mengganti kunci atau menurunkan proteksi release signing.
- APK berhasil dipasang sebagai pembaruan dan diluncurkan pada emulator API 35. Ini pemeriksaan startup, bukan bukti pengujian printer fisik atau seluruh interaksi GUI native.
- Browser lokal: pesanan campuran menampilkan tiket Bar hanya dua minuman; tiket Dapur hanya Cheese Roll. Pemisahan tidak mengubah isi struk pelanggan.
- Migrasi 0018 dan 0019 telah diterapkan pada localhost. Tidak mengubah pesanan, pembayaran, stok atau PIN operasional lokal.

## Pemeriksaan perangkat yang masih wajib

1. Pasang APK baru sebagai pembaruan, tanpa uninstall agar profil tablet tetap tersimpan. Halaman web dapat mengikuti server; driver dan pencarian LAN memerlukan pembaruan APK.
2. Tinjau antrean historis sebelum menghubungkan printer. Jangan mengirim ulang seluruh riwayat otomatis.
3. Isi kategori Bar/Dapur di Pengaturan produksi dan simpan dengan hak Pemilik/Manager. Aktifkan tiga auto-print setelah profil perangkat dan kertas benar.
4. Cetak pelanggan pendek/panjang (termasuk 50 item), Bar saja, Dapur saja, dan campuran. Pastikan akhir struk berada di kertas yang sama, harga tidak hilang, dan area lain tidak menerima menu salah.
5. Matikan Bluetooth sebelum kirim; putus jaringan di tengah pengiriman; tutup/buka APK setelah data terkirim sebelum konfirmasi. Periksa hasil belum pasti dan konfirmasi ulang tanpa cetak otomatis ganda.
6. Pastikan printer tidak lagi digunakan Moka secara bersamaan ketika menguji Halmit. Jadikan hasil cetak nyata dan model perangkat sebagai dasar kalibrasi.

Tidak memuat password, PIN, token akses atau private key. QRIS dinamis dan migrasi format rekap shift tetap di luar cakupan.
