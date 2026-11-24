# Cetak tiga tujuan: pelanggan, bar, dapur

Pembaruan: 29 Oktober 2026, Asia/Jakarta.

Status terbaru dan batas uji perangkat ada pada [laporan keandalan printer](PRINTER_RELIABILITY_2026-10-29.md). Catatan pengujian bertanggal di bawah merupakan riwayat pengerjaan. Hasil belum pasti sekarang memerlukan pemeriksaan kertas; tidak diulang otomatis. Rekap shift tetap as-is.

Klarifikasi terbaru pemilik: satu printer Bluetooth boleh melayani pelanggan dan bar; printer dapur tetap LAN/Wi-Fi. Tetap ada tiga jenis dokumen meskipun perangkat fisiknya hanya dua.

## Permintaan dan perilaku

| Tujuan    | Perangkat                                      | Isi                                                                                                         | Pemicu otomatis                                              |
| --------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Pelanggan | Bluetooth kasir                                | Seluruh menu, harga, diskon, pajak/layanan bila ada, pembayaran dan kembalian                               | Pembayaran lunas berhasil                                    |
| Bar       | Bluetooth yang sama dengan kasir atau terpisah | Hanya item kategori minuman yang ditetapkan; meja, nama pelanggan dan catatan, tanpa harga/pembayaran       | Pesanan berhasil tersimpan, termasuk tambahan item pada meja |
| Dapur     | LAN atau Wi-Fi, ESC/POS TCP                    | Hanya item kategori makanan/snack yang ditetapkan; meja, nama pelanggan dan catatan, tanpa harga/pembayaran | Pesanan berhasil tersimpan, termasuk tambahan item pada meja |

Pesanan yang hanya berisi minuman tidak menghasilkan tiket dapur kosong, dan sebaliknya. Tagihan meja dapat mencetak tiket produksi sebelum dibayar; struk pelanggan mengikuti pelunasan. Tidak mencetak ulang seluruh putaran sebelumnya ketika ada tambahan menu.

Aturan ini berlaku **sama untuk dine-in dan takeaway**, termasuk bayar langsung, simpan dulu lalu bayar, dan pembayaran sebagian. Tiket produksi dibuat saat pesanan berhasil tersimpan. Pembayaran sebagian tidak membuat struk pelunasan; setelah lunas hanya struk pelanggan yang ditambahkan. Manual tetap tersedia melalui tombol Cetak dengan tujuan yang memiliki item. Keluaran kertas memerlukan agen APK aktif, koneksi printer serta profil perangkat yang sudah disimpan; antrean server bukan bukti kertas telah keluar.

Kategori memakai daftar yang sudah tersedia pada Menu & resep. Contoh pemetaan dari katalog lokal yang diperiksa: Ice/Hot Coffee, Ice/Hot Non-Coffee, Cold Drink dan Tea ke Bar; Main Cours dan Snack ke Dapur. Ini contoh pratinjau, belum disimpan sebagai pengaturan live. Semua penugasan dapat diubah pemilik/manager. Satu kategori hanya boleh berada pada satu area; kategori tidak dipilih tidak dicetak pada tiket produksi.

## Implementasi lokal

- Kontrak bersama: target `customer`, `bar`, `kitchen`, dan `staff` untuk kompatibilitas pekerjaan cetak lama.
- API membagi item berdasarkan kategori ketika membuat antrean. ID item hasil pemetaan tersimpan pada payload job sehingga antrean tetap konsisten setelah kategori diubah.
- Setiap tujuan mempunyai kunci idempotensi, claim, status, retry, dan notifikasi sendiri. Kegagalan dapur tidak membatalkan pembayaran atau mengulang cetak pelanggan/bar yang sudah berhasil.
- Halaman Pengaturan kedai menyediakan mode pemisahan, tiga sakelar otomatis, dan pilihan tujuan per kategori. Bar/dapur dapat dinonaktifkan sendiri.
- APK menyediakan tiga profil: pelanggan Bluetooth 58 mm, bar Bluetooth 58 mm dan dapur LAN 80 mm secara bawaan. Lebar kertas/koneksi dapat disesuaikan. Pelanggan dan bar boleh memakai alamat Bluetooth yang sama. Dokumen dikirim bergantian melalui antrean per perangkat; lebar kertas untuk profil yang berbagi perangkat harus sama. Kategori diatur di web sebagai sumber tunggal, bukan daftar lokal yang berbeda pada setiap tablet.
- Pengaturan printer staf lama dipulihkan sebagai profil dapur, sedangkan bar dimulai tanpa alamat perangkat. Job `staff` lama tetap bisa diproses melalui profil dapur; tidak direplikasi menjadi tiga job baru.
- Cetak ulang manual dan halaman struk mengenali tujuan bar/dapur serta menyaring kategori terkini; snapshot harga/identitas struk lama tidak diubah. Jika kategori untuk tujuan tidak tersedia, APK menolak cetak manual tersebut, bukan mengirim seluruh menu ke area yang salah.
- Mode lama tetap aktif untuk pengaturan lama sampai pemilik sengaja mengaktifkan pemisahan. Native bridge tetap mempertahankan perubahan URL/versi dari sesi migrasi lain.

## Pemeriksaan yang sudah dilakukan

### Semua tipe: otomatis dan manual

Integrasi tambahan membuat 13 pesanan pada database uji sementara: dua orderType (dine-in/takeaway), tiga komposisi (minuman, makanan, campuran), dan dua jalur (bayar langsung/simpan lalu bayar sebagian dan lunas), ditambah pesanan meja dua putaran. Semua simpan/bayar diulang dengan key yang sama. Job kategori dan ID item diverifikasi; belum lunas tidak membuat customer receipt otomatis; pelunasan tidak mengulang tiket produksi. Cetak manual untuk masing-masing tujuan pada 12 pesanan memakai job otomatis yang masih queued, tanpa menambah duplikat. Hasil terbaru **78 API**, termasuk **32 integrasi PostgreSQL**, dan typecheck API lulus. Web/contracts/mobile tidak berubah pada langkah verifikasi ini. Seluruh data skenario berada di DB uji yang dibersihkan runner, bukan data outlet nyata; tidak ada cetak kertas atau rilis live/APK baru.

### Opsi cetak mengikuti isi pesanan

- Satu fungsi contracts `availablePrintTargets` menentukan area berdasarkan ID kategori menu aktual dan pemetaan tersimpan. Tidak menebak dari nama minuman/makanan.
- API `/sales` dan `/table-orders` mengirim `printTargets` per pesanan. Pengaturan otomatis on/off tidak menghilangkan akses cetak manual untuk area yang memiliki item.
- Halaman struk, daftar Pesanan dan Tagihan meja aktif menyembunyikan area tanpa item. Minuman saja: pelanggan + Bar; makanan/snack saja: pelanggan + Dapur; campuran: ketiganya; semua kategori tak dipetakan: pelanggan saja. Berlaku pada dine-in dan bawa pulang.
- Pilihan pratinjau dengan parameter item mengikuti item terpilih. Tautan lama ke area kosong tidak lagi menampilkan tiket kosong atau mencetak area lain otomatis. Job lama tetap dipertahankan.
- Verifikasi terbaru: **77 API**, **94 web**, **38 contracts**, **36 mobile**, typecheck lima paket dan build web lulus. Integrasi mencakup enam kombinasi jenis pesanan/isi, kesesuaian dua endpoint daftar dan penolakan cetak tujuan kosong. GUI Kasir mengonfirmasi Meja 2 hanya pelanggan + Bar, dan pesanan M-3CD83E795398 hanya menampilkan pilihan Tiket Bar. Bukti `docs/print-targets-dine-in-local-2026-10-28.png` dan `docs/print-targets-drinks-local-2026-10-28.png`.
- Masih lokal; deploy API/web dari source yang sama. Tidak mengubah pengaturan live, transaksi GUI, atau memicu printer fisik saat audit.

### Koreksi tiket gabungan pada pengaturan lokal

Pada 28 Oktober malam, database lokal masih memakai mode `combined` dan belum memiliki pemetaan kategori. Karena itu tampilan Tiket staf lama memang menggabungkan makanan/minuman. Setelah Pemilik menyelesaikan konfirmasi kata sandi langsung pada dialog, pengaturan lokal berhasil disimpan: mode stations, empat kategori minuman ke Bar, Main Cours/Snack ke Dapur, tiga auto-print aktif. Kondisi tersimpan diverifikasi lewat query baca pada database localhost. Tidak melewati reautentikasi atau mengubah settings lewat SQL.

Pratinjau sudah diperketat agar kategori Bar/Dapur tetap menyaring daftar item eksplisit pada URL. Permintaan cetak memakai item yang terlihat; tiket kosong tidak dicetak. Label beralih ke Tiket bar / dapur pada mode stations. Verifikasi kode terbaru: **90 tes web**, typecheck dan build production lulus; lima tes tambahan memeriksa pemisahan isi dan kompatibilitas mode lama. UAT pesanan campuran M-B1854C52F4A8 di browser membuktikan Tiket Bar hanya Blue Lemonade dan Tiket Dapur hanya Dimsum Goreng/Kukus. Bukti `docs/ticket-bar-local-2026-10-28.png` dan `docs/ticket-kitchen-local-2026-10-28.png`. Belum mencetak kertas atau mengaktifkan konfigurasi di live; sesuaikan setelah API/web/APK tiga printer dirilis.

### Cetak manual langsung, tanpa dialog browser

Pengaturan koneksi perangkat hanya dapat diubah Pemilik/Manager. Setelah disimpan pada tablet/outlet yang sama, Kasir bisa menjalankan cetak otomatis/manual tanpa membuka Pengaturan atau mengisi profil lagi. Pesan kegagalan mengikuti izin: Kasir meminta bantuan Pemilik/Manager; pengguna dengan izin pengaturan diarahkan memeriksa koneksi melalui Pengaturan.

- Dari Pesanan atau tagihan meja aktif, pilih **Cetak > Struk / tagihan pelanggan, Tiket bar, atau Tiket dapur**. Mode lama masih menawarkan Tiket staf. Halaman pratinjau struk juga menyediakan **Cetak langsung**.
- Kontrol tersebut memanggil `POST /sales/:id/print`, bukan `window.print()` dan bukan tab otomatis dengan dialog A4/Save as PDF. Permintaan masuk antrean tujuan yang sama dengan cetak otomatis. Agen Posmivo Android yang aktif mengambil pekerjaan dan menggunakan profil koneksi, lebar 58/80 mm, serta jumlah salinan yang tersimpan pada tablet.
- Browser biasa tidak menyambung langsung ke Bluetooth SPP. Tablet Posmivo Android harus login dengan akses cetak dan menjalankan agen di foreground/kiosk. Jika tidak ada agen aktif dengan printer tujuan yang dikonfigurasi, API menolak dengan pesan koneksi; tidak beralih ke PDF/dialog sistem. Native receipt bridge juga tidak lagi memakai fallback dialog sistem saat profil belum siap. Cetak laporan generik di luar struk tetap terpisah.
- Request diulang dengan kunci idempotensi yang sama saat hasil jaringan belum pasti. Job tujuan/item yang masih queued/processing digunakan kembali. Job gagal yang cocok diantrekan kembali tanpa mengulang tujuan lain. Cetak ulang setelah job sebelumnya sudah printed membuat job baru. Ini bukan jaminan exactly-once secara fisik ketika printer menerima data tetapi balasan koneksi hilang; periksa kertas sebelum mengulang pada kondisi tersebut.
- API memeriksa akses kasir, organisasi/outlet, kategori tujuan dan ID item. Tidak mengubah pesanan, pembayaran atau stok. Manual bar/dapur memakai pemetaan kategori terkini; job otomatis yang sudah tersimpan mempertahankan item hasil routing awal.
- Pengujian terbaru: **77 API**, termasuk **31 integrasi PostgreSQL**; **85 web**; **36 mobile** lulus. Typecheck lima paket dan build production Next.js lulus. Integrasi memeriksa kasir aktif, penolakan sesi tak sah/pesanan asing/item kategori salah, printer tidak aktif, reuse job queued/processing, retry failed, dan cetak ulang idempoten tanpa pembayaran ganda. Empat tes UI memeriksa tidak ada `window.print`/tab baru, penguncian saat mengirim, feedback koneksi, retry key dan pilihan mode.
- UAT browser dalam aplikasi: tombol Cetak langsung pada struk localhost menampilkan pesan printer belum terhubung tanpa membuka dialog cetak. Tidak ada heartbeat palsu atau koneksi printer nyata dibuat untuk pengujian GUI. Hasil kertas tetap belum diuji.
- Masih source lokal. Sesi migrasi/APK perlu mengambil perubahan API, web dan native ini bersama source tiga printer sebelum build/deploy berikutnya.

### Baseline tiga printer

- API: **77 tes lulus**, termasuk **31 integrasi PostgreSQL nyata** pada database uji sementara. Skenario baru membuktikan tiga job tepat satu kali walau pembayaran dikirim ulang, isi item terpisah, validasi kategori/organisasi, claim tiga tujuan, kegagalan dapur, dan retry tujuan itu saja.
- Mobile: **36 tes lulus**, termasuk pemulihan profil lama, Bluetooth bersama maupun terpisah, serialisasi penulisan, pemulihan antrean setelah gagal, dispatch LAN independen, cetak ulang sesuai kategori, bridge tiga target, serta tiket bar/dapur tanpa harga atau item tujuan lain.
- Web baseline: **81 tes lulus**, sekarang 85 setelah pengujian cetak manual langsung di atas.
- Typecheck seluruh lima paket lulus. Build production Next.js lokal lulus.
- GUI lokal: login owner, buka Pengaturan, aktifkan mode pemisahan sebagai pratinjau, ubah keenam kategori ke Bar/Dapur dan aktifkan tiga sakelar. Kontrol dan tata letak diperiksa; tidak menyimpan pengaturan uji tersebut ke production.
- Tes kertas, printer Bluetooth bersama/terpisah pada tablet asli dan printer dapur nyata **belum dilakukan**. Unit/integrasi bukan bukti printer fisik sudah siap.

Migrasi `0018_station_printers` juga sudah diterapkan pada PostgreSQL lokal setelah hostname koneksi diverifikasi loopback. Tidak ada migrasi baru dijalankan sesi ini pada VPS/production.

## Handoff untuk sesi VPS/APK

Perubahan ini masih working tree lokal; sesi ini tidak mendorong commit campuran atau menimpa deployment yang sedang dikerjakan sesi lain. Berkas versi Android dan URL yang diubah sesi lain tetap dipertahankan.

1. Pastikan source tiga printer ini sudah lengkap sebelum mengambil arsip/build APK. Periksa diff bersama agar perubahan versi/URL tidak hilang.
2. Backup database tujuan terlebih dahulu. Terapkan migrasi baru `0018_station_printers.sql` melalui runner migrasi workspace pada environment database yang benar. Migrasi hanya memperluas constraint target dan tidak mengganti/menghapus job lama. Jangan sekadar menyalin berkas SQL tanpa menjalankan runner.
3. Build contracts, database, API dan web; deploy API/web yang mendukung tiga tujuan. Mode tiga tujuan tidak dapat disimpan jika constraint database masih hanya menerima pelanggan/staf lama; API memberi 409 yang menjelaskan migrasi tertinggal.
4. Build APK release dari source yang sama, pertahankan URL HTTPS tujuan dan signing key yang dipakai sesi migrasi. Versi Android dinaikkan dari APK terakhir yang sudah dibagikan: bila 0.2.2/code 4 sudah dirilis, gunakan versi lebih tinggi untuk build tiga printer. Jangan mengganti signing key atau menyebut APK lama otomatis mendapat perubahan native.
5. Pasangkan printer Bluetooth pada Android. Untuk satu perangkat yang dipakai bersama, pilih alamat Bluetooth yang sama pada profil Pelanggan dan Bar serta lebar kertas yang sama. Jika memakai dua printer, pilih alamat berbeda. Isi LAN/Wi-Fi dapur dengan IP statis/reservasi dan port yang benar, simpan ketiga profil, lalu tes masing-masing. Gunakan printer ESC/POS yang mendukung driver Bluetooth Classic SPP/TCP; kecocokan model bar tetap perlu dikonfirmasi lewat perangkat nyata.
6. Setelah APK baru tersedia, aktifkan pemisahan bar/dapur di Pengaturan kedai, pilih kategori, aktifkan tujuan yang digunakan, lalu simpan. Jangan mengaktifkan mode baru jika tablet cetak masih memakai APK dua profil.
7. Uji satu pesanan campuran makanan/minuman dengan catatan. Periksa satu struk pelanggan, satu tiket bar berisi minuman saja, dan satu tiket dapur berisi makanan/snack saja. Lanjutkan tambahan item meja, pesanan satu area saja, kertas habis, reconnect Bluetooth/LAN, dan retry tanpa duplikasi.
8. Tinjau antrean UAT lama sebelum menghubungkan perangkat fisik. Jangan menghapus atau mencetak seluruh antrean historis tanpa pemeriksaan.

## Pemeriksaan desain untuk lingkup perubahan

- Konsistensi PASS: memakai Switch, fieldset, select, token warna/radius dan komponen yang sudah ada; tidak menambah aset/warna dekoratif.
- Hierarki PASS: tiga fungsi printer dijelaskan singkat, pemetaan kategori berada pada satu daftar; kontrol 48 px dan label kategori diperiksa pada browser lokal.
- Fungsi PASS: sakelar dan pilihan kategori mengubah pratinjau; aturan penyimpanan, routing dan retry diuji dengan PostgreSQL. Tidak ada kontrol pura-pura.
- Batas rilis: GUI native APK tiga profil dan hasil printer fisik masih menunggu build/UAT sesi perangkat. Tidak mengklaim seluruh desain/perangkat lulus sebelum pemeriksaan itu.
