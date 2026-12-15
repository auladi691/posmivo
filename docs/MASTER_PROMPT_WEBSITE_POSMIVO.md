# Master prompt implementasi website Posmivo

Kerjakan website marketing Posmivo di repo ini sampai dapat dijalankan dan diuji secara lokal. Bertindak sebagai tim desain produk, ilustrasi, copywriting Indonesia, frontend, dan QA. Mulai dengan memeriksa repo, lalu implementasikan dan verifikasi. Keputusan kreatif di bawah telah disetujui. Jangan mengulang sesi perencanaan. Selesaikan seluruh fase yang dapat dikerjakan tanpa menunggu konfirmasi rutin.

Baca **[Draf Website Posmivo](DRAF_WEBSITE_POSMIVO.md)** sampai selesai sebelum membuat UI. Dokumen itu merupakan bagian dari prompt ini. Gunakan rincian per halaman, teks, CTA, contoh angka, komposisi, panduan ilustrasi dan alur di dalamnya. Untuk versi satu berkas, gunakan lampiran jika dokumen terpisah tidak tersedia. Keputusan final dalam prompt ini mengatasi ambiguitas draf. Fakta produk harus cocok dengan aplikasi, paket resmi dan batas operasional yang terverifikasi.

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
