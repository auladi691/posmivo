# Master prompt implementasi website Posmivo

Kerjakan website marketing Posmivo di repo ini sampai dapat dijalankan dan diuji secara lokal. Bertindak sebagai tim desain produk, ilustrasi, copywriting Indonesia, frontend, dan QA. Mulai dengan memeriksa repo, lalu implementasikan dan verifikasi. Keputusan kreatif di bawah telah disetujui. Jangan mengulang sesi perencanaan. Selesaikan seluruh fase yang dapat dikerjakan tanpa menunggu konfirmasi rutin.

Baca **lampiran Draf Website Posmivo di bawah** sampai selesai sebelum membuat UI. Dokumen itu merupakan bagian dari prompt ini. Gunakan rincian per halaman, teks, CTA, contoh angka, komposisi, panduan ilustrasi dan alur di dalamnya. Untuk versi satu berkas, gunakan lampiran jika dokumen terpisah tidak tersedia. Keputusan final dalam prompt ini mengatasi ambiguitas draf. Fakta produk harus cocok dengan aplikasi, paket resmi dan batas operasional yang terverifikasi.

## Hasil akhir yang dituju

Website berbahasa Indonesia untuk pemilik kedai kopi, restoran dan gerai cepat saji. Pengunjung langsung mengerti kegunaan aplikasi kasir, bisa mencoba satu transaksi tanpa login, tahu paket yang cocok dan dapat mendaftar. CTA utama **Daftar Free**, sekunder **Coba satu shift**. Pro mengarah ke pendaftaran Pro. Custom mengarah ke konsultasi WhatsApp yang dikendalikan pengunjung.

Ikuti keluasan informasi Moka POS tanpa halaman hardware. Referensi visual Zenith memberi arah komposisi seperti navbar kapsul putih, headline besar terpusat, panorama berlapis, mockup perangkat yang menonjol, ruang putih, manfaat berilustrasi, bagian fitur bergantian dan panorama penutup yang menyatu dengan footer. Buat identitas Posmivo yang orisinal. Gunakan standar kualitas interaksi Awwwards sebagai aspirasi. Jangan menyalin materi, logo, ulasan, data, aset, atau klaim merek lain.

## Fase 1 — Kenali repo dan lindungi pekerjaan yang ada

- Baca AGENTS.md di root dan apps/marketing/AGENTS.md. Aktifkan design-system-guardian sebelum mengubah UI. Ikuti aturan proyek untuk pengembangan SaaS, dokumen domain, tracker lokal, TDD dan code review. Gunakan sesi keputusan yang sudah selesai sebagai masukan spesifikasi. Baca dokumentasi Next.js lokal yang relevan sebelum menulis kode. Baca aturan apps/web/AGENTS.md jika meninjau sumber komponen web untuk digunakan kembali.
- Tinjau DESIGN.md, BRAND_GUIDELINES.md, design-system/ASSETS.md, design-system/TONE_OF_VOICE.md, GLOSSARY.md, docs/PAKET_POSMIVO.md, docs/business-rules.md, docs/ENVIRONMENTS.md, quality/acceptance-criteria.md dan matriks perangkat. Periksa status Git dan catat kondisi awal. Pertahankan perubahan pengguna.
- Kerjakan di apps/marketing, paket @pos/marketing. Pertahankan Next.js App Router, ekspor statis, trailingSlash dan integrasi monorepo. Perhatikan alias @/* yang saat ini menunjuk ke ../web/*. Hindari konflik impor. Gunakan komponen bersama yang sesuai dan batasi gaya marketing ke aplikasi ini. Jangan mengubah perilaku aplikasi kasir, admin, API, autentikasi, izin, data, pembayaran, pencetakan, aset produk yang dilindungi atau konfigurasi produksi.
- Verifikasi sumber harga di @pos/contracts, nomor resmi posmivoSupportWhatsapp, POSMIVO_CASHIER_ORIGIN dan tujuan Masuk, /?daftar=free serta /?daftar=pro. Pertahankan validasi origin. Konfigurasi publik tidak boleh mengarahkan pengguna ke localhost atau domain demo sementara. Jangan mengarang alamat pengganti.
- Semua kerja lokal. Tidak ada git add, commit, push, PR, deploy, perubahan remote, pengiriman WhatsApp, transaksi asli, penutupan shift produksi atau pencetakan fisik tanpa instruksi terpisah.

## Fase 2 — Kunci arsitektur dan teks publik

Buat inventaris rute di bawah. Pertahankan jalur demo dan tautan lama yang masih digunakan, termasuk tujuan #paket di beranda. Gunakan tautan HTML yang berfungsi saat URL dibuka langsung atau dimuat ulang.

| Kelompok | Jalur |
|---|---|
| Beranda, cara kerja | / · /cara-kerja/ |
| Produk | /fitur/ · /fitur/kasir/ · /fitur/pesanan/ · /fitur/meja/ · /fitur/self-order/ · /fitur/stok/ · /fitur/karyawan/ · /fitur/shift/ · /fitur/laporan/ |
| Solusi usaha | /solusi/ · /solusi/kedai-kopi/ · /solusi/restoran/ · /solusi/cepat-saji/ |
| Harga dan demo | /harga/ · /demo/ |
| Bantuan | /bantuan/ · /bantuan/memulai/ · /bantuan/faq/ · /hubungi-kami/ |
| Perusahaan dan kebijakan | /tentang/ · /privasi/ · /syarat/ |

Total 24 rute. Gunakan copy dari draf dan pola bahasa yang disarikan dari Gojek APK dalam panduan Posmivo. Judul singkat dalam sentence case, kalimat baku-santai, sapa “kamu” seperlunya, tombol menjelaskan aksi. Gunakan nama kontrol sesuai aplikasi. Pisahkan arahan editorial dari teks publik. Beri konteks “Contoh” untuk data fiktif Kopi Senja. Jangan membuat testimoni, rating, statistik, logo merchant, jaminan performa, fitur, tautan unduhan atau riwayat perusahaan palsu.

Cari naskah kebijakan resmi yang berlaku. Jika belum tersedia, siapkan struktur lokal kedua halaman dengan status belum siap terbit dan noindex. Laporkan kebutuhan naskah resmi sebagai penghambat publikasi. Jangan memublikasikan teks hukum hasil asumsi. Kerjakan halaman lain sampai selesai.

## Fase 3 — Sistem desain marketing

Gunakan Public Sans lokal, logo Posmivo resmi, navy untuk judul, biru Posmivo untuk aksi utama serta latar putih hangat. Warna lavender, biru muda, peach, mint dan kuning lembut berasal dari adegan. Pakai token semantik Terang dan aturan aksesibilitas proyek. Suasana malam hanya ada dalam ilustrasi. Pertahankan tema Terang meski sistem operasi gelap.

Buat navigasi floating yang mengecil saat scroll. Produk memiliki kelompok Layani pelanggan, Kelola usaha dan sorotan Cara kerja. Solusi usaha menampilkan tiga etalase. Bantuan langsung menuju panduan. Sediakan Masuk dan Daftar Free. Di HP buat menu layar penuh dengan fokus yang dikelola, Escape, kendali tutup dan pemulihan posisi. Pastikan akses keyboard setara dengan hover.

Jaga ritme visual dengan variasi panorama, tampilan produk dekat, teks pendek dan ruang kosong. Hindari deretan kartu seragam, badge dekoratif, teks gradien, glassmorphism berlebihan, ikon acak dan CTA mengambang yang menutup produk. Gunakan ukuran awal tipografi draf yang disesuaikan secara responsif. Uji pemenggalan judul Indonesia secara nyata.

## Fase 4 — Panduan ilustrasi dan kesinambungan adegan

Dokumentasikan bentuk wajah, proporsi, kostum dan pose enam tokoh yang merujuk langsung pada ilustrasi aplikasi. Periksa aset apps/web/public/images/brand/kafe/ secara visual. Pertahankan identitas karakter semi-realistis, lokasi kedai Indonesia, mesin espresso, pot biru dan meja 4. Buat sketsa lokasi yang sama untuk pagi, siang, sore dan malam. Kucing oranye kecil menjadi detail berulang di ambang jendela. Logo tetap sama.

Gunakan alat ilustrasi yang tersedia dengan aset rujukan yang diizinkan. Pisahkan langit, awan, bangunan jauh, kedai, karakter, perangkat, elemen depan dan pencahayaan sesuai kebutuhan gerak. Rancang susunan berbeda untuk desktop, tablet dan HP. Pisahkan antarmuka serta teks dari ilustrasi. Pakai screenshot asli yang sudah dibersihkan dari data pribadi dan kontrol pengembangan. Jangan membuat gambar UI atau teks merek lewat generator ilustrasi. Catat asal, hak penggunaan dan status setiap aset.

## Fase 5 — Gerbang visual hero sebelum produksi massal

**Tablet POS lanskap adalah perangkat utama hero di semua ukuran layar.** Buat hero desktop dan HP lebih dulu. Gunakan posisi sentral sebesar perangkat di referensi Zenith, layar tablet menghadap depan dengan bingkai tipis, kedalaman material realistis dan bayangan kontak. Tampilkan Kasir asli berisi foto produk, kategori, harga dan keranjang. Ponsel pemilik di kanan depan menampilkan Beranda. Kartu Pesanan baru di kiri. Pertahankan keterbacaan layar dan wajah karakter. Efek 3D cukup ringan pada perangkat, lingkungan berupa ilustrasi berlapis.

Gunakan teks hero persis berikut.

> **Jualan lebih tenang, usaha lebih tertata**
>
> Catat pesanan, terima pembayaran, dan cek hasil jualan di satu aplikasi kasir untuk kedai dan restoran.
>
> **Daftar Free** · **Coba satu shift**
>
> Gratis untuk satu outlet. Tanpa batas waktu.

Ilustrasi mencapai ujung atas dan kedua sisi layar, termasuk di balik navbar. Sisakan ruang langit alami untuk teks. Jangan beri blok warna penutup di bagian atas. Di desktop 1440 × 900, mulai dari tablet selebar 700–760 px. Di HP 390 × 844, sekitar 90% lebar layar. Tablet harus dapat dikenali sebelum scroll pada kedua ukuran tersebut. Jika tinggi layar sempit, utamakan CTA dan tablet. Pindahkan ponsel dan kartu ke bagian selanjutnya. Jangan memaksa tinggi 100vh atau memotong CTA.

Desktop menyediakan **Coba di layar ini** sebagai kontrol tersier yang jelas di area perangkat. Saat dipilih, aktifkan simulasi terbatas berlabel Contoh. Pilih satu kopi, tambahkan ke keranjang, lihat total, ulangi atau lanjutkan ke demo penuh. Sediakan cara keluar dan kembali ke screenshot. Di HP gunakan tautan ke demo. Hindari kontrol palsu dan perangkap scroll.

Uji hasil nyata di BrowserOS Neo pada desktop dan HP sebelum membuat seluruh aset turunan. Simpan bukti tampilan, perbaiki komposisi dan uji ulang. Jika browser wajib tidak tersedia, laporkan BLOCKED untuk gerbang tersebut, lakukan pengujian alternatif yang tersedia dan lanjutkan pekerjaan independen. Jangan menandai hero tervalidasi tanpa bukti.

## Fase 6 — Beranda dan koreografi scroll

Ikuti urutan draf. Pembuka pagi → tiga manfaat → enam adegan operasional → solusi → demo → paket → FAQ → kedai malam dan footer. Dua rangkaian pendek dengan tiga momen per rangkaian. Beri jeda panorama dan tautan Lewati cerita. Jam dapat dipilih. Perubahan cahaya bisa berbalik mengikuti scroll. Pastikan perubahan layar menjelaskan manfaat produk.

- 07.00 · Buka shift. Laci terbuka dan layar kas awal tampil.
- 09.30 · Kopi susu. Pilihan varian dan catatan “Es sedikit” muncul pada item yang benar.
- 12.00 · Meja 4. Dua kopi Rp40.000 ditambah satu roti Rp15.000 menjadi Rp55.000. Penanda Pro.
- 14.00 · Self order. Tunjukkan permintaan berbeda dari pelanggan ke kasir yang masih perlu dikonfirmasi. Hindari menghitung tambahan roti dua kali.
- 17.00 · Stok. Rak produk dan persediaan selaras dengan contoh.
- 21.00 · Tutup shift. Beralih dari tablet ke ringkasan pemilik. Lampu kedai menyala, papan Buka berubah menjadi Tutup.

Pakai gerakan masuk singkat, selisih parallax halus dan transisi antarlayar sesuai draf. Jangan menyembunyikan konten utama selama pemuatan. Maksimal satu gerak dekoratif dominan per adegan. Scroll alami, tanpa scroll hijacking atau intro wajib. Nonaktifkan parallax, perpindahan kamera, sticky storytelling dan gerak dekoratif pada reduced motion. HP memakai susunan vertikal ringan. Gunakan transisi elemen bersama dari kartu ke halaman fitur dan solusi bila browser mendukung. Sediakan navigasi biasa sebagai cadangan. Tambahkan dependensi animasi hanya bila manfaatnya nyata dan terukur.

## Fase 7 — Halaman turunan

Setiap halaman fitur memiliki situasi khusus, tiga langkah, cuplikan aplikasi, satu mini demo, jawaban paket serta CTA terkait. Ikuti delapan interaksi draf. Buat tiga lingkungan solusi yang berbeda dengan hubungan lokasi dan tokoh yang konsisten. Di /cara-kerja/ gunakan denah ilustratif interaktif dan lima perspektif pelanggan, pelayan, dapur, kasir, pemilik. Setiap perspektif bisa dipilih langsung tanpa menjalankan transaksi.

Integrasikan pencarian bantuan lokal, hasil kosong, tautan permanen ke jawaban FAQ, navigasi panduan dan pemulihan fokus. Gunakan satu sumber jawaban dan fakta paket. Formulir Custom menyiapkan pesan lokal, menyediakan tinjauan dan salin pesan sebelum membuka WhatsApp atas tindakan pengguna. Sediakan akses WhatsApp kontekstual di area Harga, Custom dan Hubungi kami. Jangan menutupi CTA atau navigasi layar kecil.

## Fase 8 — Logika demo dan paket

Pertahankan demo di browser tanpa akun, koneksi transaksi, akses printer atau perubahan data. Gunakan contoh satu Americano take away Rp20.000, kas awal Rp100.000, pembayaran tunai pas, kas akhir Rp120.000 dan selisih Rp0. Progress hanya berubah lewat tindakan pengguna. Rotasi layar mempertahankan langkah. Ulangi demo menghapus state contoh.

- Free Rp0 tanpa batas waktu untuk satu outlet, pemilik + satu kasir dan maksimal 50 produk aktif. QR umum, stok produk jadi dan shift dasar.
- Pro memakai monthlyOutletPrices.pro. Harga acuan Rp49.000 per outlet per bulan, hingga tiga outlet dan 30 akun aktif per outlet termasuk pemilik. QR per meja, peran tambahan, resep dan tagihan terbuka sesuai kontrak.
- Custom memakai dasar Pro dengan penawaran khusus. Kebutuhan khusus bisa diajukan sejak satu outlet. Empat outlet atau lebih dan kebutuhan di atas 30 akun per outlet diarahkan ke konsultasi. Pisahkan biaya penyiapan dan biaya rutin.
- QRIS statis membutuhkan konfirmasi manual. Pesanan mitra dicatat manual pada Pro. Jangan menjanjikan QRIS dinamis, integrasi pesanan otomatis, dukungan offline menyeluruh, atau fitur Custom yang belum disepakati.

Bangun satu sumber perhitungan untuk kartu paket, kalkulator, tabel dan rekomendasi tiga pertanyaan. Sediakan filter Tampilkan perbedaan saja, ubah jawaban, mulai lagi dan hasil dengan alasan aktual. Prioritaskan Custom, lalu Pro, lalu Free untuk jawaban lengkap. Tanyakan peran melalui pilihan fitur agar pemilik + pelayan tidak salah diarahkan ke Free. Pastikan jumlah outlet tersinkron dua arah. Uji batas 1/2/3/4+ outlet, 2/3/30/31 akun dan 50/51 produk. Uji Rp49.000, Rp98.000 dan Rp147.000. Jangan menghitung harga Custom fiktif.

## Fase 9 — SEO, privasi dan performa

Buat judul, deskripsi, H1 dan tautan internal unik. Gunakan domain publik terverifikasi untuk canonical, sitemap, robots dan Open Graph. Hindari URL localhost atau demo dalam metadata publik. Tunda publikasi metadata yang membutuhkan nilai resmi bila belum diketahui. Keluarkan halaman kebijakan yang belum disahkan dari sitemap. Gunakan data terstruktur hanya untuk informasi yang benar-benar tampil. Jangan membuat halaman duplikat untuk mengejar kata kunci.

Siapkan event signup_free_click, signup_pro_click, demo_start, demo_complete, pricing_calculate, recommendation_complete dan custom_contact_click. Catat satu kali per aksi yang relevan. Bedakan klik dari konversi aktual. Gunakan parameter kategori seperlunya. Jangan mengirim data kontak, isi formulir, nama usaha atau isi pesan ke analitik. Gunakan integrasi yang tersedia dan mekanisme persetujuan yang berlaku. Jika belum ada, sediakan adapter lokal tanpa transmisi eksternal dan dokumentasikan cara menghubungkannya.

Ekspor statis saat ini memakai images.unoptimized. Siapkan ukuran gambar responsif dan format efisien sebelum ekspor. Prioritaskan hanya aset hero yang relevan, tetapkan dimensi, muat adegan lain bertahap dan hentikan animasi di luar layar. Pertahankan HTML yang dapat dibaca tanpa JavaScript. Target Lighthouse Performance ≥90, SEO ≥95, LCP ≤2,5 detik, CLS ≤0,1 dan INP ≤200 ms. Laporkan kondisi pengukuran dengan jujur. Jangan menyimpulkan INP lapangan dari skor Lighthouse.

## Fase 10 — Verifikasi dan serah terima

1. Periksa semua rute hasil ekspor, deep link, gambar, console, tujuan akses aplikasi dan tautan internal. Periksa akses via refresh dan Back. Pastikan tidak ada CTA palsu atau tombol tanpa fungsi.
2. Jalankan pengujian perilaku untuk delapan mini demo, demo utama, harga, rekomendasi, form, navigasi, FAQ dan analitik. Periksa aplikasi kasir tetap terisolasi. Paket marketing saat ini menjalankan tsc untuk lint dan typecheck. Jangan menghitung keduanya sebagai tes perilaku. Pastikan tes baru benar-benar dijalankan.
3. Jalankan gerbang repo sesuai AGENTS.md termasuk pnpm typecheck, pnpm lint, pnpm test, pnpm audit:design-system dan pnpm build. Verifikasi build khusus @pos/marketing dan hasil statis. Catat kegagalan awal terpisah dari regresi baru.
4. Uji BrowserOS Neo di tab sesi sendiri menurut quality/device-matrix.md. Cakup 320 px, 390 × 844, tablet portrait dan landscape, laptop, desktop 1440 × 900 dan layar lebar. Periksa OS gelap, preferensi lama, reload, keyboard, fokus, zoom 200%, kontras, touch target ≥44 px, reduced motion, perubahan orientasi, koneksi lambat dan pembacaan tanpa animasi. Uji HP fisik bila tersedia. Bedakan emulasi dari perangkat fisik.
5. Perbaiki masalah dan ulangi tes terkait. Sampaikan ringkasan perubahan, lokasi aset dan bukti hero desktop serta HP, daftar 24 rute, cara membuka hasil lokal, hasil pengujian dan hal yang masih menghambat publikasi. Gunakan PASS, FAIL, BLOCKED, NOT TESTED atau NOT APPLICABLE. Jangan mengklaim siap rilis untuk bagian yang belum diperiksa.

Mulai dari audit repo, lalu buktikan kualitas hero tablet di dua ukuran layar. Gunakan hasilnya sebagai standar visual halaman lain. Kerjakan sampai tuntas dalam batas lokal yang disepakati.

---

# Lampiran editorial dan visual

# Sehari bersama Posmivo

Draf editorial dan visual · Putaran 4 · 14 Desember 2026

Untuk ditinjau bersama. Semua judul, paragraf kutipan, dan label tombol merupakan usulan teks publik. Catatan visual dan interaksi hanya untuk tim. Rujukan produk ada di [Paket Posmivo](../docs/PAKET_POSMIVO.md), [nada suara](../design-system/TONE_OF_VOICE.md) dan [panduan merek](../BRAND_GUIDELINES.md).

## Benang merah

Satu kedai, satu hari, dua sudut pandang. Kasir melihat apa yang perlu dikerjakan sekarang di tablet. Pemilik melihat hasilnya di ponsel. Pengunjung mengikuti satu pesanan saat baru datang, saat pelanggan menambah menu, dan saat tagihannya lunas. Demo satu kopi tunai berdiri sendiri agar mudah dicoba.

**Kopi Senja · kedai fiktif untuk ilustrasi dan demo** — Meja 4 dekat jendela dengan pot kecil berwarna biru. Pagi hari kursinya masih kosong. Siang hari dua teman duduk dan memesan. Sore hari ada dua gelas kosong. Malam hari kursinya kembali rapi. Orang yang melewatkan animasi tetap bisa memahami setiap bagian.

## Navigasi dan akses cepat

Logo Posmivo → Beranda. Produk · Solusi usaha · Harga · Bantuan · Masuk · **Daftar Free**.

| Menu | Tautan dan teks pendamping |
|---|---|
| Produk / Layani pelanggan | Kasir — Catat menu dan pembayaran · Pesanan — Cek pesanan masuk · Meja — Kelola tagihan per meja · Self order — Terima pesanan lewat QR |
| Produk / Kelola usaha | Stok — Pantau produk dan bahan · Karyawan — Atur akses tim · Shift dan kas — Cocokkan uang di laci · Laporan — Lihat hasil penjualan |
| Produk / Sorotan | Ilustrasi secangkir kopi dan struk. “Punya waktu sebentar?” **Cara kerja Posmivo** · **Coba satu shift** · **Lihat semua fitur** |
| Solusi usaha | Kedai kopi · Restoran · Gerai cepat saji. Tiap pilihan menampilkan potongan adegan di sisi kanan. **Lihat semua solusi** |
| Bantuan | Pusat bantuan · Panduan memulai · Pertanyaan umum · Hubungi kami |
| Footer | Produk · Solusi usaha · Harga · Demo · Bantuan · Tentang Posmivo · Hubungi kami · Kebijakan privasi · Syarat dan ketentuan |

Desktop membuka menu lewat klik atau keyboard. Arahkan penunjuk atau fokuskan tautan untuk mengganti pratinjau. Escape menutup dan mengembalikan fokus. Di HP, logo, Daftar Free, dan Menu tetap terlihat. Panel menu memakai kelompok yang bisa dibuka, dengan Masuk di bagian atas. Kembali dari tautan detail mengembalikan posisi baca.

Masuk dan pendaftaran mengarah ke aplikasi melalui konfigurasi resmi. Pertahankan pilihan paket Free atau Pro. Jangan memasukkan akun uji atau URL sementara ke konten publik.

## 01 · Beranda · /

### Pagi di depan kedai

> **Jualan lebih tenang, usaha lebih tertata**
>
> Catat pesanan, terima pembayaran, dan cek hasil jualan di satu aplikasi kasir untuk kedai dan restoran.
>
> **Daftar Free** · **Coba satu shift**
>
> Gratis untuk satu outlet. Tanpa batas waktu.

Panorama sampai tepi atas layar. Navbar putih mengambang di depan langit biru muda. Teks navy berada di ruang langit yang lapang. Fasad kedai di kanan, pohon dan pelanggan di kiri. Mockup tablet lanskap menjadi fokus utama di tengah, menampilkan Kasir. Ponsel pendamping menampilkan Beranda pemilik. Satu kartu “Pesanan baru” sebagai aksen. Di HP, perangkat disusun bertingkat di bawah tombol. Sisakan wajah dan pintu kedai dalam bingkai. Tanpa lapisan warna pekat di atas gambar.

Saat scroll pertama, daun bergerak lebih cepat daripada fasad, awan bergerak paling lambat. Kartu pesanan mendekati tablet lalu menghilang bersama perangkat. Teks tetap diam selama dibaca.

### Tiga manfaat

> **Lebih banyak waktu buat pelangganmu**

| Judul | Isi | Ilustrasi |
|---|---|---|
| Pesanan lebih rapi | Cek permintaan pelanggan saat menyiapkan pesanan. | Bon dengan catatan “Es sedikit” dan gelas dingin di atas biru muda |
| Stok lebih mudah dipantau | Lihat produk yang tersisa sebelum kamu belanja lagi. | Rak roti dengan satu ruang kosong di atas mint |
| Penjualan lebih jelas | Cek transaksi hari ini dan lihat berapa yang sudah dibayar. | Pemilik memegang ponsel di atas persik |

Tiga kartu muncul berurutan saat memasuki layar. Arahkan penunjuk atau fokuskan tautan untuk melihat ilustrasi bergerak singkat. Seluruh informasi tetap tersedia tanpa gestur.

### Dari buka kedai sampai tutup shift

> Ikuti satu hari di kedai. Pilih waktunya untuk langsung melihat cara kerjanya.

| Waktu | Judul dan isi | Layar dan gerak | Tautan |
|---|---|---|---|
| 07.00 | **Siap buka kedai?** Catat uang di laci sebelum menerima pembayaran pertama. | Tangan membuka laci. Layar Buka shift terlihat. | Lihat shift dan kas |
| 09.30 | **Satu kopi susu, esnya sedikit** Pilih menu dan tulis permintaan pelanggan langsung di pesanan. | Catatan muncul di bawah nama minuman. | Jelajahi kasir |
| 12.00 | **Meja 4 tambah satu roti** Buka tagihan yang sama dan tambahkan menunya. | Meja dekat jendela disorot. Baris roti masuk ke Tagihan aktif. Penanda Pro. | Lihat cara kelola meja |
| 14.00 | **Mau pesan lagi dari meja?** Pelanggan bisa memindai QR. Tim kamu tinggal mengecek dan mengonfirmasi pesanan. | Ponsel pelanggan dan notifikasi kasir tampil berdampingan. QR per meja ditandai Pro. | Kenali self order |
| 17.00 | **Roti masih cukup untuk besok?** Cek stok yang tersisa sebelum memesan lagi ke pemasok. | Rak dan daftar stok produk jadi sejajar. Cahaya sore masuk dari jendela. | Cek fitur stok |
| 21.00 | **Berapa hasil jualan hari ini?** Cocokkan kas saat tutup shift, lalu lihat riwayat penjualan. | Tablet berganti ke ponsel pemilik. Lampu kedai menyala. | Lihat laporan |

Desktop memakai dua rangkaian pendek berisi tiga adegan dengan jeda panorama di tengah. Perangkat tetap terlihat selama tiap rangkaian. Jam bisa diklik. Tautan “Lewati cerita” menuju solusi usaha. Di HP, setiap adegan berbentuk blok teks dan cuplikan layar berurutan. Waktu tetap bisa dipilih. Tidak ada kunci scroll.

### Setiap usaha punya cara jualannya sendiri

Kedai kopi — **Dua kopi, dua permintaan berbeda** · Restoran — **Satu meja, beberapa kali pesan** · Gerai cepat saji — **Makan di sini atau take away?**

Tiga jendela menghadap jalan yang sama. Saat dipilih, jendela menjadi ilustrasi pembuka halaman solusi terkait. Navigasi tetap langsung jika transisi dimatikan.

### Mau coba jadi kasir?

> Layani satu pelanggan dari awal sampai akhir. Cukup pakai browser, tanpa daftar.
>
> **Mulai demo**

Secangkir Americano dan struk Rp20.000 di atas meja. Pengunjung memilih sendiri kapan memulai. Tidak ada transaksi saat halaman digulir.

### Mulai gratis, tambah fitur saat kamu perlu

Tampilkan tiga paket dengan harga dan satu kalimat pembeda dari halaman Harga. Tautan **Bandingkan semua fitur**. Kalkulator cukup di halaman Harga.

### Masih ada yang ingin kamu tahu?

Tampilkan empat jawaban dari FAQ tentang Free, QR, akses tim, dan biaya outlet. **Lihat semua pertanyaan**.

### Malam di depan kedai

> **Besok mulai jualan pakai Posmivo?**
>
> Siapkan menu dan akun kasirmu hari ini. Kamu bisa mulai gratis.
>
> **Daftar Free** · **Coba satu shift**

Kembali ke sudut kamera pagi. Lampu gantung menyala, kursi meja 4 sudah rapi. Pemilik mengecek ponsel. Footer navy masuk dari bawah tanpa menutup wajah atau perangkat.

## 02 · Semua fitur · /fitur

> **Apa yang ingin kamu bereskan hari ini?**
>
> Pilih kegiatan yang paling sering menyita waktumu. Lihat bagaimana timmu bisa mengerjakannya di Posmivo.

Tiga pintasan berupa kegiatan. **Melayani pelanggan** menuju Kasir, Pesanan, Meja, dan Self order. **Menyiapkan tim dan stok** menuju Karyawan dan Stok. **Mengecek hasil jualan** menuju Shift dan Laporan.

Panorama potongan melintang kedai dari teras hingga ruang stok. Saat kelompok berganti, bagian kedai terkait mendapat cahaya. Daftar tautan lengkap tetap terlihat di bawah gambar. Di HP gunakan tiga tautan lompat dengan ilustrasi kecil. Akhiri dengan **Coba satu shift** dan **Bandingkan paket**.

## 03–10 · Delapan halaman fitur

Setiap halaman memuat satu situasi, tiga langkah dengan cuplikan nyata, satu pertanyaan paket, dan tindakan berikutnya. Pakai label paket di dekat contoh yang memerlukannya. Pengunjung yang datang dari pencarian langsung memahami konteksnya. Setiap halaman hanya memiliki satu interaksi utama.

### 03 · Kasir · /fitur/kasir

> **Dua kopi susu. Yang satu pakai es**
>
> Pilih varian dan tulis permintaan untuk setiap minuman. Sebelum pelanggan membayar, cek lagi pesanannya bersama.

**Pilih menu** — Tambahkan kopi panas dan kopi dingin. **Catat permintaan** — Tulis “Es sedikit” hanya untuk kopi dingin. **Terima pembayaran** — Cek total dan catat cara pelanggan membayar.

Ilustrasi dari balik meja kasir. Dua gelas berbeda mengapit tablet. Saat scroll, sorotan berpindah dari pilihan varian ke catatan lalu ringkasan. Setelah itu pengunjung bisa memilih gelas untuk memeriksa catatannya.

**Bisa pakai QRIS?** Bisa. Untuk QRIS statis, cek pembayaran yang masuk lalu konfirmasi secara manual di kasir.

**Coba satu shift** · **Daftar Free**

### 04 · Pesanan · /fitur/pesanan

> **Ada pesanan masuk. Apa saja isinya?**
>
> Buka notifikasi dan cek menu yang dipilih pelanggan sebelum kamu mengonfirmasi pesanannya.

**Cek pesanan baru** — Lihat pesanan mandiri yang masuk. **Baca detailnya** — Periksa menu, jumlah, dan catatan. **Konfirmasi** — Lanjutkan ke pembayaran atau tambahkan ke tagihan meja dengan Pro.

Ilustrasi pelanggan di depan kedai dan kasir di belakang meja. Satu baris pesanan membuka detail saat terlihat. Contoh bisa diulang dengan tombol **Lihat pesanan**. Tidak ada bunyi notifikasi otomatis.

**Kalau ada pesanan dari aplikasi lain?** Dengan Pro, tim bisa mencatat pesanan GoFood dan GrabFood secara manual.

**Lihat cara pelanggan memesan** · **Bandingkan paket**

### 05 · Meja · /fitur/meja

> **Tambah satu roti untuk meja 4**
>
> Pelanggan bisa pesan beberapa kali dan bayar sekaligus sebelum pulang.

**Buka tagihan meja** — Catat pesanan pertama. **Tambahkan menu** — Pilih tagihan yang sama saat pelanggan memesan lagi. **Selesaikan tagihan** — Cek semua menu bersama pelanggan sebelum menerima pembayaran.

Ilustrasi kedai dari atas, meja 4 dekat jendela. Saat scroll, pandangan mendekat ke meja lalu berganti ke layar Tagihan aktif. Tombol **Tambah roti** mengubah contoh dari dua kopi seharga Rp40.000 menjadi total Rp55.000. Label “Contoh” selalu terlihat.

**Paket apa yang mendukung tagihan terbuka?** Pro dan Custom. Di Free, pelanggan tetap bisa makan di sini dengan pembayaran langsung.

**Pilih Pro** · **Lihat solusi restoran**

### 06 · Self order · /fitur/self-order

> **Pelanggan pilih menu, timmu cek pesanannya**
>
> Cukup pindai QR untuk melihat menu dan memesan. Pesanan masuk ke kasir untuk dikonfirmasi.

**Pindai QR** — Pelanggan membuka menu. **Pilih pesanan** — Pelanggan memilih varian yang tersedia. **Cek dan konfirmasi** — Tim memeriksa pesanan yang masuk.

Dua sudut pandang. Ponsel pelanggan di kiri, tablet kasir di kanan. Saat scroll, pesanan yang sama muncul di tablet. Di HP tampil berurutan dengan label “Di meja pelanggan” dan “Di kasir”. Ilustrasi QR tidak mengarah ke outlet sungguhan.

**Apa bedanya QR Free dan Pro?** Free punya satu QR umum untuk outlet. Dengan Pro, nomor meja ikut tercatat saat pelanggan memindai QR meja. Tersedia juga QR umum untuk take away.

**Daftar Free** · **Bandingkan pilihan QR**

### 07 · Stok · /fitur/stok

> **Masih ada berapa roti di rak?**
>
> Cek stok produk jadi. Kalau kamu meracik minuman sendiri, gunakan resep untuk memantau bahan yang terpakai.

**Produk jadi** — Lihat sisa roti yang siap dijual. **Resep di Pro** — Tentukan takaran susu untuk satu gelas. **Bahan di Pro** — Saat minuman terjual, stok bahan berkurang sesuai resep.

Ilustrasi rak roti beralih ke meja racik. Pilihan **1 gelas** dan **2 gelas** menunjukkan pemakaian susu 150 ml dan 300 ml untuk contoh resep. Angka dan satuan selalu terbaca tanpa animasi.

**Perlu Pro untuk mulai mencatat stok?** Free sudah mencakup stok produk jadi hingga 50 produk aktif. Resep dan pengurangan stok bahan otomatis tersedia di Pro.

**Daftar Free** · **Lihat fitur Pro**

### 08 · Karyawan · /fitur/karyawan

> **Siapa yang melayani meja, siapa yang menerima pembayaran?**
>
> Atur akses sesuai tugas supaya setiap orang tahu apa yang bisa dikerjakan lewat akunnya.

**Pilih peran** — Tentukan tugas anggota tim. **Atur akses** — Sesuaikan izin per peran di Pro. **Cek tampilan** — Bandingkan menu yang muncul untuk pelayan dan kasir.

Ilustrasi dua rekan satu shift. Pilih **Pelayan** untuk melihat Pesanan baru. Pilih **Kasir** untuk melihat kontrol pembayaran. Gunakan contoh izin bawaan yang sudah diperiksa. Scroll hanya memperkenalkan kedua tokoh, pilihan peran sepenuhnya di tangan pengunjung.

**Berapa akun yang termasuk?** Free untuk pemilik dan satu kasir. Pro mencakup hingga 30 akun aktif per outlet, termasuk pemilik.

**Bandingkan paket** · **Kenali shift dan kas**

### 09 · Shift dan kas · /fitur/shift

> **Uang di laci sudah cocok?**
>
> Catat kas awal dan cek hasilnya lagi saat waktunya pulang.

**Buka shift** — Siapkan Rp100.000 di laci. **Catat penjualan** — Pelanggan membayar tunai Rp20.000. **Tutup shift** — Cocokkan uang yang kamu hitung dengan Rp120.000 di catatan.

Ilustrasi laci uang dari atas. Baris perhitungan muncul satu demi satu seperti struk. Seluruh persamaan tetap terlihat di akhir. Beri keterangan “Contoh satu penjualan tunai tanpa kas masuk atau keluar lainnya”.

**Bagaimana kalau ada uang keluar untuk belanja?** Di Pro, kamu bisa mencatat kas keluar dan menelusuri selisih saat menutup shift.

**Coba satu shift** · **Lihat laporan**

### 10 · Laporan · /fitur/laporan

> **Hari ini, berapa yang sudah terjual?**
>
> Pilih periode dan telusuri transaksi yang membentuk angka penjualanmu.

**Pilih periode** — Tentukan tanggal yang ingin dicek. **Lihat rinciannya** — Buka riwayat penjualan. **Simpan untuk nanti** — Ekspor riwayat saat kamu perlu memeriksanya lagi.

Ilustrasi pemilik duduk di dekat jendela. Ponsel memperlihatkan ringkasan. Saat scroll, satu angka disorot lalu dua transaksi contoh ditampilkan di bawahnya. Pakai Rp20.000 dan Rp55.000 dengan total Rp75.000, terpisah dari contoh kas satu shift.

**Bisa lihat hasil setiap outlet?** Pro menyediakan laporan per outlet. Pilih outlet yang ingin kamu periksa.

**Daftar Free** · **Hitung biaya outlet**

## 11 · Solusi usaha · /solusi

> **Seperti apa jam sibuk di tempatmu?**
>
> Pilih situasi yang paling sering kamu temui. Kita mulai dari sana.

Panorama satu jalan dengan tiga usaha. Tautan teks **Banyak pilihan minuman**, **Pelanggan sering tambah pesanan**, dan **Antrean take away** masing-masing membuka halaman terkait. Saat scroll, ketiga etalase masuk dalam satu bingkai. Di HP pakai tiga potongan vertikal. Tutup dengan **Lihat semua fitur** untuk usaha yang punya lebih dari satu cara melayani pelanggan.

## 12 · Kedai kopi · /solusi/kedai-kopi

> **Kopi favoritnya sama, takaran esnya beda**
>
> Pilih panas atau dingin dan tulis permintaan untuk tiap gelas. Dengan Pro, kamu juga bisa mengecek pemakaian bahan sesuai resep.

1. **“Yang satu esnya sedikit, ya”** — Tunjukkan catatan pada satu item di kasir.
2. **Dua gelas, berapa banyak susu?** — Tampilkan resep contoh dan pengurangan stok bahan di Pro.
3. **Sebelum pulang, cek laci dulu** — Tautkan ke demo penjualan tunai.

Kamera setinggi meja bar. Cangkir berpindah dari area kasir ke bar lalu ke tangan pelanggan dalam tiga ilustrasi berurutan. Di HP, posisi cangkir tetap konsisten antargambar. Uap hanya muncul pada minuman panas.

**Mulai dari mana?** Gunakan Free untuk varian dan catatan. Pilih Pro saat kamu perlu menghitung pemakaian bahan dari resep.

**Coba satu shift** · **Daftar Free**

## 13 · Restoran · /solusi/restoran

> **Satu meja bisa pesan berkali-kali**
>
> Catat pesanan pertama, tambahkan menu berikutnya, lalu selesaikan dalam satu tagihan.

1. **Baru duduk** — Pelanggan membuka menu lewat QR meja.
2. **Tambah roti** — Pelayan mengonfirmasi pesanan tambahan untuk meja yang sama.
3. **Siap pulang** — Kasir mengecek tagihan dan menerima pembayaran.

Gunakan meja 4 dari beranda. Scroll mengubah sudut pandang dari pelanggan ke pelayan lalu kasir. Nomor meja tetap di posisi yang sama sebagai penghubung. Tautan **Lihat dari sisi kasir** menuju fitur Meja.

**Bagaimana kalau bayar langsung?** Free mendukung makan di sini dengan pembayaran langsung. Untuk QR per meja dan tagihan terbuka, pilih Pro.

**Pilih Pro** · **Bandingkan paket**

## 14 · Gerai cepat saji · /solusi/cepat-saji

> **Makan di sini atau take away?**
>
> Tentukan jenis pesanan sejak awal, cek isi pesanan, lalu catat pembayarannya.

1. **Di depan kasir** — Pilih jenis pesanan dan menu.
2. **Di bagian persiapan** — Tunjukkan contoh tiket Bar dan Dapur per kategori di Pro. Publikasikan cuplikan cetak setelah alurnya diverifikasi.
3. **Saat pelanggan membayar** — Perlihatkan pembayaran tunai dan cara mencatat QRIS statis dengan konfirmasi manual.

Ilustrasi gerai terbuka dengan dua pelanggan. Pilihan **Makan di sini** atau **Take away** mengubah ilustrasi dari nampan menjadi kantong dan memperbarui label pesanan. Scroll mempertahankan pilihan sampai akhir.

**Bisa mencatat pesanan dari mitra?** Di Pro, kamu bisa memasukkan pesanan GoFood dan GrabFood secara manual.

**Daftar Free** · **Lihat fitur kasir**

## 15 · Harga · /harga

> **Mulai gratis, tambah fitur saat kamu perlu**
>
> Sudah tahu berapa outlet yang ingin kamu kelola? Hitung biayanya di sini.

| Paket | Judul dan harga | Isi kartu | Tindakan |
|---|---|---|---|
| Free | **Mulai dari satu kedai** · Rp0 tanpa batas waktu | 1 outlet, pemilik + 1 kasir, 50 produk aktif, QR umum dan stok produk jadi | Daftar Free |
| Pro | **Saat tim dan menu bertambah** · Rp49.000 per outlet per bulan | Hingga 3 outlet, 30 akun aktif per outlet termasuk pemilik, produk tanpa batas, QR meja, resep dan laporan per outlet | Pilih Pro |
| Custom | **Punya alur kerja khusus?** · Harga dasar Pro + penawaran khusus | Bahas jumlah outlet, kebutuhan tim, dan pendampingan. Biaya penyiapan dan biaya rutin dirinci terpisah. | Ceritakan kebutuhanmu |

Tiga ilustrasi memakai sudut kamera dan pemilik yang sama. Free menampilkan kios kecil di pagi hari, Pro kedai dengan tim di jam makan siang, Custom memperlihatkan lingkungan beberapa outlet. Gunakan aset paket aplikasi yang disetujui jika sesuai. Seluruh harga langsung terbaca.

### Berapa biaya untuk usahamu?

Pilihan 1, 2, 3, 4+ outlet. Default 1. Hasil menampilkan **Biaya Pro per bulan** dan baris hitungan. Untuk satu outlet, tampilkan juga tautan **Cek apakah Free sudah cukup**.

| Pilihan | Hasil |
|---|---|
| 1 | 1 × Rp49.000 = **Rp49.000 per bulan** |
| 2 | 2 × Rp49.000 = **Rp98.000 per bulan** |
| 3 | 3 × Rp49.000 = **Rp147.000 per bulan** |
| 4+ | **Mari hitung sesuai kebutuhanmu** · **Bahas paket Custom** |

“Tidak ada biaya tambahan per akun selama masih dalam kuota Pro.” Custom bisa dihubungi pada semua pilihan. Angka berubah hanya setelah input pengguna. Umumkan hasil lewat pembaca layar.

### Masih bingung pilih paket?

> Jawab tiga pertanyaan singkat. Kami bantu pilih paket yang sesuai dengan cara kamu jualan.
>
> **Bantu pilih paket** · **Langsung bandingkan**

1. **Berapa outlet yang kamu kelola?** 1, 2, 3, atau 4+. Gunakan pilihan dari kalkulator jika pengunjung sudah memilih.
2. **Berapa orang yang perlu akun di outlet dengan tim terbesar?** Hitung pemilik juga. Pilih 1–2, 3–30, atau lebih dari 30.
3. **Apa saja yang kamu perlukan?** Bisa pilih beberapa. Pilihan dasar mencakup kasir dan stok produk jadi sampai 50 produk aktif, QR umum, serta buka dan tutup shift. Pilihan Pro mencakup lebih dari 50 produk, tagihan meja, QR per meja, peran tambahan, pembayaran campuran, resep, rekap shift atau laporan per outlet. Tambahkan pilihan kebutuhan khusus dan bantuan memilih.

Tampilkan hasil langsung di bawah pertanyaan. Prioritas evaluasi dari atas ke bawah.

| Kondisi | Contoh hasil | Tombol |
|---|---|---|
| 4+ outlet, lebih dari 30 akun di satu outlet, atau kebutuhan khusus | **Yuk, bahas kebutuhanmu**. Tim kamu membutuhkan lebih dari 30 akun di satu outlet. Kami bisa membahas pilihan Custom bersama kamu. | Bahas paket Custom |
| 2–3 outlet, 3–30 akun, atau pilihan fitur Pro | **Pro cocok untuk usahamu**. Kamu ingin memakai QR per meja di dua outlet. Biayanya Rp98.000 per bulan. | Pilih Pro |
| 1 outlet, pemilik dengan maksimal satu kasir, kebutuhan dasar saja | **Free sudah cukup untuk mulai**. Kamu bisa mencatat penjualan dan mengelola stok produk jadi tanpa biaya langganan. | Daftar Free |
| Informasi belum cukup | **Masih ingin membandingkan?** Lihat fitur yang membedakan setiap paket. | Bandingkan fitur |

Alasan hasil mengikuti jawaban aktual. Jangan menyebut QR atau jumlah akun jika bukan alasan pilihan. Perubahan jawaban memperbarui kalkulator. Jangan rekomendasikan paket untuk jawaban yang belum lengkap. Sediakan **Ubah jawaban** dan **Mulai lagi**. Tanpa kontak wajib, pengiriman data ke tim penjualan, atau perubahan paket akun.

### Apa saja yang kamu dapat?

Kontrol **Tampilkan perbedaan saja** menyembunyikan baris yang manfaatnya setara. Jumlah produk, QR dan batas akun tetap terlihat. Pertahankan posisi baca saat filter berubah.

Tautan langsung ke kelompok perbandingan. Tampilkan perbedaan utama lebih dulu, lalu **Lihat semua fitur**. Desktop mempertahankan header paket di atas tabel. HP menampilkan nama fitur dan tiga nilai berlabel dalam satu kelompok, tanpa geser horizontal.

| Fitur | Free | Pro | Custom |
|---|---|---|---|
| Akun aktif | Pemilik + 1 kasir | Hingga 30 per outlet | Sesuai kontrak |
| Produk aktif | Hingga 50 | Tanpa batas | Tanpa batas |
| QR | Umum | Per meja dan umum | Termasuk |
| Tagihan meja terbuka | Tidak termasuk | Termasuk | Termasuk |
| Stok | Produk jadi | Produk jadi dan bahan sesuai resep | Seperti Pro |
| Shift | Buka dan tutup | Termasuk kas masuk, kas keluar, dan penelusuran selisih | Seperti Pro |
| Penjualan | Riwayat dan ekspor | Termasuk laporan per outlet dan rekap shift | Seperti Pro |
| Bantuan | Mandiri | Chat pada jam kerja | Sesuai kontrak |

Lengkapi rincian dari acuan paket menjelang publikasi. Tampilkan opsi Custom sebagai kebutuhan yang perlu dibahas. Hindari harga tahunan, diskon, atau klaim paket terlaris tanpa dasar.

## 16 · Demo · /demo

> **Satu Americano untuk dibawa pulang**
>
> Coba layani satu pelanggan sampai tutup shift. Semua angka di sini hanya contoh.

| Langkah | Kalimat panduan | Tombol |
|---|---|---|
| 1 · Buka shift | Ada Rp100.000 di laci sebelum kamu mulai jualan. | Buka shift contoh |
| 2 · Catat pesanan | Pelanggan memesan satu Americano seharga Rp20.000 untuk take away. | Tambahkan Americano |
| 3 · Terima tunai | Pelanggan membayar pas Rp20.000. | Catat pembayaran contoh |
| 4 · Cocokkan laci | Kas awal Rp100.000 + penjualan tunai Rp20.000. Uang di laci Rp120.000. | Tutup shift contoh |
| 5 · Shift selesai | **Kasnya cocok.** Penjualan Rp20.000, kas akhir Rp120.000, selisih Rp0. | Daftar Free · Ulangi demo |

Satu panel aplikasi, satu petunjuk aktif, indikator “Langkah 2 dari 5”. Cangkir berpindah ke area pengambilan saat pembayaran dicatat. Pada akhir demo struk contoh muncul tepat di bawah ringkasan. Scroll tidak mengubah langkah. Rotasi perangkat mempertahankan progres. Tanpa login, data toko, printer, atau pembayaran nyata. **Keluar dari demo** selalu tersedia.

## 17 · Pusat bantuan · /bantuan

> **Apa yang ingin kamu lakukan?**
>
> Cari panduan untuk menyiapkan outlet, menerima pesanan, atau mengecek hasil jualan.

Kolom **Cari panduan** dengan contoh “Coba cari ‘buka shift’”. Pencarian lokal berdasarkan judul dan isi panduan yang tersedia. Tautan cepat **Mulai jualan**, **Atur tim**, **Terima pesanan QR**, **Cek paket** menuju bagian panduan atau FAQ yang relevan.

Hasil kosong — **Panduan belum ditemukan**. Coba kata yang lebih singkat atau hubungi kami. **Hapus pencarian** · **Hubungi kami**.

Ilustrasi kecil rekan kerja menunjukkan layar tablet. Saat scroll, kolom pencarian mengecil. Hindari gerak dekoratif saat orang sedang mengetik.

## 18 · Panduan memulai · /bantuan/memulai

> **Siapkan outlet pertamamu**
>
> Mulai dari satu menu yang sering dipesan. Kamu bisa menambahkan menu lainnya setelah itu.

1. **Cek outlet** — Pastikan nama outlet yang kamu buka sudah sesuai.
2. **Siapkan menu** — Masukkan nama produk, harga, dan pilihan yang tersedia.
3. **Siapkan tim** — Berikan akun sesuai peran masing-masing. Free mencakup satu kasir selain pemilik.
4. **Coba alur pesanan** — Buka demo untuk berlatih tanpa mencatat transaksi di outlet.
5. **Saat siap berjualan** — Hitung uang di laci dan catat kas awal sebelum melayani pelanggan pertama.

Tangkapan layar sesuai langkah, satu sorotan per gambar. Daftar isi mengikuti bagian aktif. HP memakai tombol **Lihat langkah**. Tidak menandai pekerjaan selesai hanya karena dibaca. **Coba satu shift** · **Masuk ke Posmivo**.

## 19 · Pertanyaan umum · /bantuan/faq

> **Yang sering ditanyakan sebelum mulai jualan**

**Mulai jualan**

- **Apa Free punya batas waktu?** Tidak. Kamu bisa memakai Free selama kebutuhanmu sesuai dengan batas paket.
- **Bisa mulai dari satu menu?** Bisa. Free menampung hingga 50 produk aktif.
- **Bisa mencoba sebelum daftar?** Bisa. Pilih Coba satu shift untuk mencoba dengan data contoh di browser.

**Pesanan dan pembayaran**

- **Apa pelanggan perlu memilih nomor meja?** Dengan QR per meja di Pro, nomor meja sudah ikut tercatat. QR umum Free tidak menyertakan nomor meja.
- **Apakah QR menu juga menerima pembayaran?** QR menu dipakai untuk memesan. Untuk QRIS statis, kasir perlu mengecek dan mengonfirmasi pembayaran secara manual.
- **Bagaimana kalau koneksi terputus?** Di kasir Android, cek status koneksi dan antrean transaksi. Tunggu sampai sinkronisasi selesai sebelum pindah perangkat.

**Tim dan paket**

- **Bisa membedakan akses kasir dan pelayan?** Bisa di Pro dan Custom. Atur izin sesuai tugas masing-masing.
- **Berapa biaya Pro untuk dua outlet?** Rp98.000 per bulan untuk dua outlet. Setiap outlet mencakup hingga 30 akun aktif termasuk pemilik.
- **Kalau outlet saya baru satu, boleh pilih Custom?** Boleh. Ceritakan alur kerja yang kamu perlukan agar tim kami bisa menyiapkan penawaran.

Setiap jawaban punya tautan langsung. Buka jawaban yang dituju dari halaman lain. Izinkan beberapa jawaban terbuka sekaligus. Gunakan satu sumber jawaban bersama beranda dan harga. Sebelum tayang, periksa kembali keterangan offline sesuai metode yang sudah diuji.

## 20 · Hubungi kami · /hubungi-kami

> **Apa yang ingin kamu bahas?**
>
> Pilih topiknya supaya kami bisa memahami kebutuhanmu.

**Bantuan penggunaan** — Cari panduan atau cek pilihan bantuan sesuai paket. Ingatkan pengguna agar tidak mengirim PIN, kata sandi, atau data pelanggan.

**Konsultasi Custom** — Nama usaha · Jenis usaha · Jumlah outlet · Apa yang ingin kamu kelola? Tombol **Tinjau pesan** lalu **Lanjut ke WhatsApp**.

> Halo tim Posmivo, saya ingin membahas paket Custom untuk [nama usaha]. Kami menjalankan [jenis usaha] dengan [jumlah] outlet. Kami perlu bantuan untuk [kebutuhan].

“WhatsApp akan terbuka dengan draf pesan. Kamu bisa mengubahnya sebelum mengirim.” Sediakan **Salin pesan** jika aplikasi tidak terbuka. Gunakan nomor resmi yang telah dikonfirmasi. Data tetap di halaman sampai pengguna memilih melanjutkan. Tidak ada pengiriman otomatis.

Ilustrasi dua orang berbincang di meja kedai. Formulir langsung terlihat untuk kunjungan dari Custom. Jika berasal dari kalkulator, pertahankan informasi jumlah outlet. Tanpa parallax di area pengisian.

## 21 · Tentang Posmivo · /tentang

> **Ada banyak hal yang terjadi di balik satu cangkir kopi**
>
> Ada yang mencatat pesanan, menyiapkan minuman, menerima pembayaran, lalu menghitung hasil jualan. Posmivo membantu tim kedai mengerjakan semuanya dalam satu alur.

**Di balik meja kasir** — Setiap permintaan pelanggan perlu sampai ke orang yang menyiapkan pesanan.

**Di balik angka penjualan** — Saat hari berakhir, pemilik perlu tahu apa yang terjual dan berapa uang yang masuk.

**Untuk kedai yang baru mulai** — Siapkan satu outlet dengan Free. Saat tim bertambah, pilih fitur sesuai kebutuhanmu.

Ilustrasi panorama dari sudut pelanggan beralih ke sisi tim kedai. Tiga potongan adegan menggunakan tokoh yang sudah dikenal. **Kenali produk** · **Hubungi kami**. Riwayat pendirian, angka pengguna, dan foto tim menunggu bahan resmi.

## 22–23 · Halaman kebijakan

**/privasi · Kebijakan privasi** — “Pelajari bagaimana data kamu digunakan saat mengunjungi website dan memakai Posmivo.” Susun daftar isi untuk data akun, data outlet dan pelanggan, demo, WhatsApp, analitik, penyimpanan, hak pengguna dan kontak.

**/syarat · Syarat dan ketentuan** — “Baca ketentuan penggunaan akun, paket, dan layanan Posmivo.” Kelompokkan tanggung jawab akun, akses tim, tagihan, perubahan paket, penghentian layanan, data dan kontak.

Keduanya memerlukan naskah resmi dan tanggal berlaku yang disahkan sebelum tayang. Tampilkan daftar isi dengan tautan langsung, lebar teks nyaman, dan penanda bagian aktif. Tanpa panorama atau animasi dekoratif.

## Produksi visual dan gerak

| Aset | Arahan |
|---|---|
| Panorama utama | Satu sketsa lokasi dengan pintu, jendela, meja 4 dan arah cahaya tetap. Buat versi pagi, siang, sore, malam. Pisahkan langit, bangunan jauh, fasad, tokoh, daun depan dan lampu. |
| Karakter | Lembar acuan pemilik, kasir, barista, pelayan, dua pelanggan. Pertahankan wajah, pakaian dan proporsi dari ilustrasi aplikasi yang disetujui. |
| Perangkat | Ambil layar asli yang bersih dengan data contoh. Periksa peran dan paket. Pisahkan bingkai, layar, dan kartu informasi. Hindari menggambar ulang UI sebagai bagian ilustrasi. |
| Ilustrasi turunan | Tiga manfaat, tiga etalase usaha, delapan adegan fitur, tiga paket, bantuan dan kontak. Gunakan kembali detail lokasi jika sudut pandang sama. |
| Komposisi | Desktop lebar, tablet lanskap dan potret, HP potret. Buat sketsa terpisah untuk tiap rasio. Prioritaskan ruang teks, wajah, CTA, dan informasi produk. |
| Bahasa visual | Public Sans, navy untuk judul, biru Posmivo untuk aksi utama, pastel untuk lingkungan. Hindari teks di dalam gambar. Kartu mengambang berisi informasi yang berkaitan langsung dengan layar. |

### Pedoman gerak yang diusulkan

- **Saat halaman terbuka** — Judul dan tombol langsung tersedia. Perangkat masuk sekitar 16 px selama 420 ms. Satu aksen menyusul 80 ms kemudian.
- **Saat scroll** — Pada desktop, beda pergeseran lapisan jauh dan dekat sekitar 24–48 px sepanjang hero. Batasi pada area gambar. HP memakai pergeseran kecil atau gambar diam. Scroll memakai perilaku browser.
- **Saat memilih** — Perubahan tombol dan fokus 150–200 ms. Pergantian layar 240–320 ms. Tampilkan hasil akhir langsung saat pengguna memilih cepat.
- **Saat membaca** — Teks panjang, harga, formulir dan FAQ tetap stabil. Tidak ada animasi berulang di dekat paragraf. Hentikan gerak di luar layar. Sediakan jeda jika ada animasi otomatis yang berjalan lama.
- **Saat gerak dikurangi** — Semua bagian dibaca berurutan, tanpa sticky storytelling, parallax, atau animasi perpindahan. Pertahankan seluruh informasi dan kontrol.
- **Saat jaringan lambat** — Dahulukan satu gambar hero sesuai ukuran layar. Pesan ruang untuk perangkat dan ilustrasi. Muat adegan berikutnya saat mendekati layar. Teks dan tautan berfungsi walau animasi gagal.
- **Pemeriksaan akhir** — Uji keyboard, fokus, sentuhan minimal 44 px, kontras, zoom 200%, rotasi saat demo, tombol kembali dan perangkat Android kelas menengah. Periksa angka contoh, kecocokan tampilan tiap peran, serta batas paket menjelang publikasi.

## 24 · Cara kerja Posmivo · /cara-kerja

> **Dari meja 4 sampai ke kasir**
>
> Dua kopi sudah dipesan. Sekarang pelanggan ingin menambah satu roti. Ikuti pesanan ini dari lima sudut pandang.
>
> **Ikuti pesanan** · **Coba satu shift**

Label pembuka “Contoh alur restoran dengan Pro”. Letakkan di menu Produk dan tautkan dari beranda setelah adegan jam 12.00.

Denah ilustratif kedai dilihat dari atas dengan jendela, pot biru dan lima titik berlabel. Satu area utama diperbesar saat pengunjung memilih tokoh. Urutan berikut tetap tersedia sebagai daftar yang bisa dibaca tanpa animasi.

| Tokoh | Judul | Detail visual dan interaksi |
|---|---|---|
| Pelanggan | **Boleh tambah satu roti?** | Dua kopi Rp40.000 sudah masuk tagihan. Pelanggan memindai QR meja 4 dan memilih roti Rp15.000. Sorot permintaan baru yang menunggu konfirmasi. |
| Pelayan | **Untuk meja 4, ya** | Buka rincian tambahan dan cek nomor meja. Setelah konfirmasi, roti masuk ke tagihan. Tampilkan kontrol pesanan sesuai peran. |
| Dapur | **Satu roti siap disajikan** | Ikuti roti dari meja persiapan sampai meja 4. Gunakan ilustrasi aktivitas dapur. Tampilan tiket hanya jika alur tersebut telah diverifikasi. |
| Kasir | **Semuanya Rp55.000** | Tunjukkan dua kopi dan satu roti di Tagihan aktif. Perlihatkan tagihan lunas sesudah pembayaran contoh. |
| Pemilik | **Penjualan tadi sudah tercatat** | Buka contoh riwayat penjualan Rp55.000. Tautkan ke halaman Laporan. |

> **Sekarang giliranmu di kasir**
>
> Coba transaksi tunai yang lebih sederhana. Satu Americano, satu pelanggan, satu shift.
>
> **Coba satu shift** · **Lihat harga Pro**

Memilih tokoh hanya mengubah sudut pandang. Pengunjung bisa melompat ke Kasir tanpa harus bermain dari awal. Scroll menyorot adegan yang sedang dibaca. Jangan menagih, mengirim ke dapur, atau menulis ke akun demo. Di HP, gunakan gambar denah ringkas dan daftar tokoh dengan tombol Sebelumnya dan Berikutnya. Status selalu disertai teks.

## Arahan utama hero · Mockup tablet

Ambil komposisi referensi Zenith dengan perangkat besar tepat di bawah CTA di tengah panorama. Ganti perangkat sentral dengan **tablet POS lanskap** yang terlihat dari depan. Gunakan rasio layar sesuai tangkapan aplikasi. Tepi perangkat tipis, sudut membulat, refleksi ringan di bingkai dan satu bayangan kontak. Hindari perspektif tajam yang menyulitkan pembacaan menu.

| Ukuran acuan | Komposisi awal untuk prototipe |
|---|---|
| Desktop 1440 × 900 | Navbar sekitar 1040 px, headline dua baris. Tablet selebar 700–760 px berada di tengah bawah. Ponsel sekitar 150 px di kanan depan, hanya menutupi tepi bingkai. Kartu pesanan di kiri. Wajah karakter di kedua sisi tetap terlihat. |
| Tablet 1024 × 768 | Tablet dalam ilustrasi sekitar 58–64% lebar layar. Ponsel diperkecil dan digeser ke kanan. Sisakan satu kartu pendek di sisi kiri jika cukup ruang. |
| HP 390 × 844 | Headline 36–42 px mengikuti panjang baris. Kedua CTA dan keterangan Free tampil sebelum perangkat. Tablet lanskap sekitar 90% lebar layar. Ponsel masuk di kanan bawah saat scroll menuju bagian berikutnya. Kartu pesanan menjadi bagian dari adegan berikut agar produk tidak tertutup. |
| HP kecil 320 × 568 dan lanskap pendek | Biarkan hero memanjang. Pertahankan ukuran teks, CTA dan tablet. Ponsel berpindah ke ilustrasi pendamping sesudah hero. Hindari memaksa seluruh adegan masuk satu layar. |

**Layar tablet** — Tangkapan nyata Kasir dengan foto produk, harga, kategori dan keranjang. Pilih data contoh Kopi Senja. Periksa bagian layar yang tetap terlihat saat hero pertama terbuka. Tampilkan area produk sejak awal di desktop standar dan HP 390 × 844.

**Layar ponsel** — Beranda pemilik dengan periode dan ringkasan yang sesuai data contoh. Pasangkan tanggal dan transaksi antarlayar. Jangan membesarkan komponen di dalam layar hingga berbeda dari UI asli.

**Ritme hero** — Pada bingkai pertama, seluruh teks, CTA dan tablet sudah terlihat sesuai ruang layar. Sentuhan awal hanya pada bayangan dan posisi akhir perangkat. Saat 0–35% hero bergulir, awan bergeser halus dan kartu pesanan merapat ke tablet. Pada 35–70%, ponsel mendapat sorotan singkat. Pada 70–100%, tepi meja mengantar ke latar putih manfaat. Persentase mengikuti perjalanan hero keluar layar. Tidak ada jeda paksa.

**Kontinuitas waktu** — Panorama solusi memakai cahaya malam dari lingkungan yang sama setelah adegan 21.00. Adegan harga menggambarkan pertumbuhan usaha secara terpisah. Saat scroll berbalik, posisi dan pencahayaan mengikuti bagian aktif tanpa memutar ulang intro.

## Lembar produksi dan urutan persetujuan

1. **Acuan visual** — Inventaris lokal di [brand/kafe](../apps/web/public/images/brand/kafe/). Tinjau hero-serah-pesanan.webp untuk karakter, ilustrasi-tablet.webp dan ilustrasi-ponsel.webp untuk gaya lingkungan, serta paket-free.webp, paket-pro.webp dan paket-custom.webp untuk kesinambungan paket. Nama file saja belum memastikan kecocokan visual. Pakai logo resmi Posmivo sesuai pedoman merek.
2. **Uji satu adegan** — Buat rancangan diam hero desktop dan HP, dengan tangkapan Kasir asli, lalu periksa ukuran layar, potongan ilustrasi, dan keterbacaan CTA. Setelah komposisi disetujui, lanjut ke adegan lain.
3. **Panduan ilustrasi** — Enam tokoh, pakaian, ekspresi, tampak depan dan samping, denah lokasi, properti meja 4 dan empat suasana cahaya. Pastikan letak pintu, meja, jendela, dan mesin kopi konsisten.
4. **Produksi bertahap** — Empat panorama dan enam momen operasional berbagi latar. Tambahkan denah Cara kerja, delapan detail fitur, tiga etalase solusi, tiga manfaat, tiga paket, bantuan, kontak dan tentang kami. Periksa aset lama sebelum membuat yang baru.
5. **Detail kecil** — Papan Buka dan Tutup, gerak uap kopi, kucing di ambang jendela atau lampu gantung. Maksimal satu gerak dekoratif dominan per adegan. Jangan jadikan detail tersembunyi sebagai syarat untuk memahami produk.
6. **Pemeriksaan awal** — Uji hero diam sebelum animasi, lalu prototipe satu perpindahan siang ke sore dan satu mini demo. Pastikan alur tetap utuh saat animasi dinonaktifkan, browser kembali ke halaman sebelumnya atau pengguna memutar HP.
