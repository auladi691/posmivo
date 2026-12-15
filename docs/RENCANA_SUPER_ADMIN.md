# Rencana Super Admin Posmivo

Draf perencanaan • 14 Desember 2026 • Ruang kerja internal di `/platform`

## Status pengerjaan

| Tahap | Status | Catatan |
| --- | --- | --- |
| Fondasi: login + MFA, panel tunggal, API dasar | Selesai | Sudah di `origin/main` (`4178c28`). |
| Navigasi per menu: Beranda, Klien, Masalah, Upgrade, Analitik, Pengaturan | Selesai | Sidebar platform; gate login terpisah dari shell toko. |
| Beranda: indikator, antrean, waktu Diperbarui per sumber | Selesai | Error per sumber tidak lagi ditampilkan sebagai daftar kosong. |
| Perbaikan cacat tampilan: waitlist 10 entri, error jadi kosong, paginasi tagihan | Selesai | Waitlist memakai semua entri; tagihan memakai paginasi server; error menampilkan status dan tombol coba lagi. |
| Menu Paket, Bantuan, Audit | Belum | Tahap berikut; tiket #31, #32. |
| Detail klien sebagai halaman penuh | Belum | Masih dialog; tiket #30. |
| Verifikasi BrowserOS Neo pada fixture lokal | Belum | Fixture tidak tersedia; perlu fixture baru. |

## Batas yang tersisa

- Pengukuran beban dengan banyak organisasi belum dilakukan (NOT TESTED).
- Gambar bukti dibuka melalui detail. API daftar masih memilih proof_image_url. Verifikasi payload sebelum menyimpulkan bukti hanya dimuat sesuai permintaan.

## Tujuan dan batas

Super Admin perlu bisa menjawab tiga pertanyaan dalam satu kunjungan. Pekerjaan apa yang perlu ditangani lebih dulu? Organisasi mana yang terdampak? Apakah tindakan terakhir berhasil?

Gunakan satu akun Super Admin dengan autentikator sesuai rancangan awal. Pisahkan ruang kerja ini dari aplikasi toko. Organisasi adalah satu usaha, Outlet adalah cabangnya. Gunakan label **Klien** untuk daftar Organisasi. Pelanggan yang berbelanja di kasir tidak masuk daftar ini. Hak operasional tetap milik toko. Panel tidak menyediakan masuk sebagai pemilik, melihat kata sandi atau PIN, mengubah transaksi toko, atau menghapus permanen data klien.

## Kondisi yang ditemukan di kode

| Area | Sudah tersedia | Perubahan yang diusulkan |
| --- | --- | --- |
| [Panel utama](../apps/web/app/platform/page.tsx) | Login, ringkasan, daftar klien, CSV, undangan, antrean masalah, QRIS, upgrade dan pilot Free | Pisahkan halaman menurut tugas. Simpan filter saat kembali dari detail. |
| [Detail klien](../apps/web/app/platform/client-detail.tsx) | Akses, sesi, perangkat, penangguhan, pembayaran, upgrade, audit | Satu halaman per Organisasi dengan tautan langsung ke objek terkait. Gunakan satu komponen pemeriksaan tagihan dari semua jalur masuk. |
| [Operasi platform](../apps/api/src/modules/platform-operations.ts) | Tinjauan tagihan, koreksi, kapasitas Free, pengaturan pembayaran dan masalah | Daftar tagihan dibatasi 100. Sediakan paginasi dan hitungan seluruh hasil di server. Muat bukti ketika detail dibuka. |
| [Bantuan](../apps/api/src/modules/support.ts) | Daftar tiket, percakapan, lampiran, perubahan status | Jadikan halaman khusus dengan tautan ke klien dan insiden. |
| [Autentikasi](../apps/api/src/modules/platform-auth.ts) | Masuk dan keluar khusus admin | Pertahankan MFA. Petakan kembali tindakan yang sudah dan belum meminta verifikasi ulang. |

Temuan penting dari pembacaan kode, belum merupakan pengujian operasional. Saat permintaan masalah atau tagihan gagal, panel dapat menggantinya dengan daftar kosong. Daftar tunggu hanya merender sepuluh entri pertama. Jangan menjadikan panjang daftar di layar sebagai jumlah total. Ringkasan harus membedakan data kosong, gagal dimuat dan data lama.

## Peta navigasi

Usulan enam menu utama. Bilah atas memuat pencarian lintas halaman, notifikasi, dan menu sesi admin. Notifikasi membuka objek asli. Pengguna tidak perlu menandai pekerjaan selesai dua kali.

| Menu | Isi | Tindakan utama |
| --- | --- | --- |
| Beranda | Antrean prioritas, indikator operasional dan waktu pembaruan | Buka pekerjaan berikutnya |
| Klien | Organisasi, undangan pemilik, daftar tunggu Free | Cari klien atau tambah klien |
| Langganan | Tagihan, perpanjangan, pembayaran, penawaran Custom | Verifikasi pembayaran |
| Paket | Free, Pro, Custom, perbandingan manfaat, harga dan kuota | Tinjau ketentuan paket |
| Bantuan | Tiket dari usaha dan insiden dari sistem | Buka kasus dan tindak lanjuti |
| Audit | Riwayat tindakan lintas Organisasi dan perubahan konfigurasi | Telusuri peristiwa |

**Pengaturan platform** berada di bagian bawah sidebar. Isinya QRIS langganan Posmivo, kontak konsultasi, kapasitas pilot, konfigurasi pemberitahuan dan keamanan admin. QRIS penerimaan langganan harus jelas terpisah dari QRIS milik toko. Pengelolaan sesi pribadi cukup dari menu akun.

## Rancangan Beranda

Sketsa struktur desktop. Semua angka berasal dari data aktual. Tanda — berarti belum tersedia.

```text
Posmivo   Super Admin        Cari usaha, email pemilik, ID tagihan…     Notifikasi   Akun

Beranda       Hari ini                                 Diperbarui — WIB    Muat ulang
Klien
Langganan     Bukti bayar          Tiket menunggu      Insiden aktif       Jatuh tempo
Paket              —                     —                    —                 —
Bantuan
Audit         Perlu ditangani                           Semua jenis    Prioritas
              Urgensi   Organisasi   Pekerjaan   Menunggu sejak   Status   Tindakan
              …         …            …           …                …        Tinjau

              Kondisi usaha                             Lihat semua klien
              Organisasi aktif   Outlet aktif   Free / Pro / Custom   Slot Free tersisa
Pengaturan
```

- Empat indikator membuka daftar dengan filter yang sama. Tagihan tanpa bukti tidak masuk angka bukti menunggu. Tiket menunggu pemilik tidak dihitung sebagai menunggu admin. Definisi jatuh tempo awal yang diusulkan adalah tujuh hari ke depan, diselaraskan dengan aturan server sebelum rilis.
- Dahulukan gangguan yang menghambat penjualan atau sinkronisasi banyak outlet, lalu bukti pembayaran dan tiket yang lama menunggu, kemudian undangan dan perpanjangan. Urutkan berdasarkan waktu masuk dalam prioritas yang sama. Satu sumber dan satu peristiwa hanya menghasilkan satu baris kerja.
- Setelah membuka detail, kembali ke posisi, pencarian, halaman dan filter sebelumnya. Bila suatu sumber gagal, tampilkan sumber yang gagal, waktu sukses terakhir, dan tombol coba lagi. Sumber lain tetap bisa digunakan.
- Beranda berfokus pada kerja harian. Ringkasan pertumbuhan, konversi, dan pendapatan ditempatkan di tab laporan dalam Langganan setelah datanya cukup.

## Alur kerja inti

### 1. Klien dan aktivasi

Daftar dapat dicari melalui nama usaha, ID Organisasi, email atau nomor pemilik. Filter paket, tahap penyiapan, status akses, undangan, jatuh tempo dan masalah aktif secara terpisah. Tampilkan satu baris per Organisasi, jumlah outlet terpakai terhadap kuota, dan waktu aktivitas terakhir yang benar-benar tercatat.

Halaman detail mempertahankan nama dan ID Organisasi di bagian atas. Sediakan tab berikut.

- **Ringkasan** menampilkan kontak pemilik, progres penyiapan, paket, tagihan terkini dan masalah aktif.
- **Outlet dan perangkat** menampilkan cabang, perangkat, versi aplikasi jika tersedia, sinkronisasi terakhir, dan risiko antrean lokal sebelum pencabutan perangkat.
- **Pengguna** menampilkan peran, keanggotaan outlet, sesi dan jalur pemulihan akun setelah verifikasi kepemilikan.
- **Langganan** menampilkan paket, kuota, periode, penawaran, tagihan, pembayaran dan koreksi. Buka pemeriksaan tagihan yang sama dengan menu Langganan.
- **Aktivitas** menampilkan riwayat kejadian, tiket, dan audit yang sudah difilter untuk Organisasi tersebut.

Untuk pendaftaran mandiri, ikuti alur verifikasi email, cek kapasitas Free, pembuatan Organisasi dan Outlet pertama, lalu penyiapan toko. Untuk pendaftaran dibantu admin, cek duplikasi, buat undangan pemilik, pantau klaim dan kirim ulang bila perlu. Jangan membuat akun kedua saat undangan kedaluwarsa. Tampilkan batas waktu klaim daftar tunggu dan urutan penerima slot.

### 2. Langganan dan verifikasi pembayaran

Pisahkan empat informasi yang bisa berlaku bersamaan. Contoh yang sah adalah paket Free, tagihan Pro menunggu verifikasi, penyiapan selesai, dan akses usaha aktif. Jangan mengubah banner ke Pro sebelum pembayaran berhasil disetujui.

| Tahap | Tampilan dan keputusan |
| --- | --- |
| Menunggu pembayaran | ID tagihan, Organisasi, jumlah outlet, nominal, waktu dibuat, batas bayar dan sisa waktu. |
| Bukti masuk | Tampilkan bukti, catatan, waktu unggah dan nominal berdampingan. Tandai bukti terlambat. Cocokkan dengan mutasi penerimaan yang sah. |
| Peninjauan | Tampilkan paket dan periode sebelum serta sesudah. Bila tidak cocok, catat alasan dan langkah berikutnya. Hindari persetujuan massal. |
| Disetujui | Catat pembayaran dan aktivasi hanya sekali. Muat ulang status dari server. Pengulangan permintaan tidak menambah periode lagi. |
| Ditolak, dibatalkan, kedaluwarsa | Pertahankan jejak, alasan dan status akses yang berlaku. Tampilkan opsi berikut sesuai aturan server. |
| Koreksi | Kaitkan ke catatan awal, tampilkan dampak dan minta alasan serta autentikasi ulang. Pertahankan catatan awal. |

Bila tagihan sudah diproses dari tab lain, tampilkan hasil terbaru dan hentikan pengiriman ulang. Bila koneksi terputus setelah konfirmasi, periksa status sebelum mencoba lagi. Tautan WhatsApp hanya membuka draf. Jangan menandai pesan terkirim atau diterima tanpa bukti dari penyedia.

### 3. Paket dan kontrak

Gunakan tiga ilustrasi yang sama dengan aplikasi toko pada halaman Paket. Di tabel operasional cukup gunakan nama paket. Data dan label mengikuti [acuan paket](PAKET_POSMIVO.md) dan kontrak bersama.

| Paket | Ketentuan acuan | Kebutuhan admin |
| --- | --- | --- |
| Free | Rp0, satu outlet, pemilik dan satu kasir | Pantau kapasitas, antrean, aktivasi dan batas penggunaan. |
| Pro | Rp49.000 per outlet per bulan, 1–3 outlet, hingga 30 akun aktif per outlet | Verifikasi QRIS, cek kuota, perpanjangan, masa tenggang dan pembatasan. |
| Custom | Harga dan cakupan sesuai kesepakatan | Catat kebutuhan, penawaran, biaya sekali bayar, biaya berulang, kuota, periode dan persetujuan. |

Mulai dengan katalog hanya-baca. Pada tahap berikutnya, perubahan ketentuan melewati draf, perbandingan, daftar klien terdampak, tanggal berlaku dan riwayat versi. Jangan mengubah hak klien aktif secara surut. Jangan tampilkan paket lama sebagai pilihan baru. Pertahankan hak historis dan periksa pemetaan kode lama sebelum migrasi. Untuk Custom, hanya aktifkan kemampuan yang sudah tersedia dan disepakati.

### 4. Bantuan dan insiden

- Tiket memuat percakapan, lampiran, outlet, waktu tunggu, dan langkah berikut. Pisahkan tiket yang perlu balasan admin dari tiket yang menunggu pemilik.
- Insiden memuat sumber, cakupan, kejadian pertama dan terakhir, jumlah pengulangan serta dampak. Gabungkan sinyal yang sama. Buka kembali bila berulang setelah selesai.
- Hubungkan tiket dan insiden tanpa menggabungkan percakapan antarusaha. Hanya tampilkan konteks transaksi yang diperlukan untuk tiket terkait. Jangan membuka seluruh riwayat penjualan toko.
- Status perangkat yang lama tidak mengirim data harus ditandai belum diketahui. Jangan menyimpulkan perangkat sehat atau antrean lokal kosong.

### 5. Audit, keamanan dan pengaturan

Setiap tindakan sensitif memperlihatkan target, dampak, waktu berlaku dan alasan. Lakukan verifikasi ulang sesuai kebijakan admin di server. Simpan pelaku, waktu, tindakan, target, hasil, dan referensi perubahan. Sembunyikan rahasia, token, kode autentikator, dan gambar bukti dari log maupun ekspor umum.

Penangguhan biasa dan darurat harus memiliki jalur berbeda. Pertahankan kebijakan pemberitahuan, waktu efektif, pelunasan lama, akses baca, ekspor, serta sinkronisasi sah. Tampilkan keterbatasan perangkat offline. Sediakan pemulihan akses yang diaudit. Penggantian QRIS perlu pratinjau gambar dan identitas penerima, konfirmasi, serta riwayat perubahan. Hindari aksi berisiko langsung dari baris tabel.

## Definisi laporan

| Metrik | Cara menghitung |
| --- | --- |
| Klien terdaftar | Organisasi unik. Pisahkan data uji, undangan dan daftar tunggu. Jika penanda data uji belum ada, ungkapkan keterbatasannya. |
| Outlet berlangganan | Hitung outlet aktual dalam periode berbayar dan tampilkan kuota kontrak secara terpisah. |
| Penerimaan langganan | Jumlah pembayaran terkonfirmasi sesuai periode pencatatan dan koreksi yang berlaku. Pisahkan dari omzet kasir. |
| Pendapatan berulang bulanan | Nilai bulanan kontrak aktif yang dapat dihitung, tanpa biaya satu kali. Tampilkan kontrak tanpa data harga secara terpisah. |
| Konversi Free ke Pro | Organisasi yang pertama kali menjadi Pro dalam jendela pengamatan dibagi kelompok pendaftar Free yang sama. Tetapkan jendela sebelum membandingkan. |

Gunakan zona waktu Jakarta untuk penagihan. Beri definisi dan waktu pembaruan pada laporan. Jangan menjumlahkan angka dari daftar yang baru dimuat sebagian.

## Desain dan teknis

Gunakan Velodrome Terang, Public Sans, token dan komponen bersama. Desktop memakai sidebar dan tabel dengan detail khusus. Tablet merapatkan navigasi dan mempertahankan kolom prioritas. Ponsel memakai baris ringkas berisi nama, status, waktu dan satu aksi. Detail verifikasi ponsel membuka halaman penuh dengan bukti yang bisa diperbesar. Jaga fokus keyboard, target 44 px, kontras, zoom 200%, safe area dan posisi gulir.

Pertahankan alamat awal `/platform`. Beri URL yang dapat dibuka ulang untuk bagian, filter nonpribadi dan detail. Jangan menyimpan kontak, kredensial atau bukti dalam URL. Pindahkan pengambilan data per halaman. Tambahkan hitungan server, paginasi stabil, filter dan status gagal per sumber. Gunakan ulang layanan yang sudah ada. Penawaran Custom terstruktur, audit global, ringkasan agregat dan versi paket memerlukan verifikasi atau pengembangan API tersendiri.

## Urutan implementasi yang disarankan

| Tahap | Hasil | Syarat selesai |
| --- | --- | --- |
| 1. Operasi harian | Navigasi, Beranda, Klien, detail, verifikasi tagihan tunggal dan katalog tiga paket | Total benar untuk lebih dari 100 tagihan, kegagalan tidak tampil sebagai nol, filter kembali utuh dan persetujuan ganda tidak memperpanjang akses dua kali. |
| 2. Dukungan dan kontrol | Bantuan, insiden, audit lintas klien, daftar tunggu lengkap, pengaturan QRIS dan sesi | Kasus berulang terbuka kembali, tindakan sensitif tercatat, akses antarorganisasi terisolasi dan data lokal terlindungi. |
| 3. Pengembangan bisnis | Penawaran Custom, versi paket, pengingat, metrik dan laporan | Riwayat harga dapat ditelusuri, periode aktif terlindungi dan angka laporan dapat direkonsiliasi ke catatan sumber. |

Jangan menghilangkan fungsi yang sudah berjalan selama transisi. Sediakan jalur lama sampai penggantinya terverifikasi. Setiap tahap diuji dengan data sintetis, BrowserOS Neo sesuai matriks proyek, tes izin dan integrasi PostgreSQL lokal. Hindari pengiriman pesan atau pembayaran nyata saat QA.

## Keputusan yang masih terbuka

1. Apakah penawaran Custom cukup dicatat manual atau perlu dokumen penawaran yang dibuat di aplikasi? Mulai dengan pencatatan manual.
2. Apakah harga baru hanya berlaku bagi pendaftaran baru atau juga perpanjangan? Pertahankan tarif berjalan sampai kebijakan disetujui.
3. Apakah tim akan bertambah? Pertahankan satu Super Admin untuk versi awal. Jika ada staf tambahan, rancang akun terpisah dengan izin keuangan, bantuan dan audit sebelum memberi akses.

## Rujukan

[Glosarium](../GLOSSARY.md) · [Aturan bisnis](business-rules.md) · [Paket](PAKET_POSMIVO.md) · [Super Admin dan pendaftaran](../.scratch/halmitpos-saas/spec-super-admin-pendaftaran.md) · [Tiket panel](../.scratch/halmitpos-saas/issues/24-panel-super-admin.md) · [API klien](../apps/api/src/modules/platform.ts)
