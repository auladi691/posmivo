# Audit Ringkasan dan top bar per role

Catatan ini merekam kondisi sebelum perbaikan. Enam rekomendasi utama telah dirilis; lihat [hasil implementasi dan pengujian](RELEASE_SUMMARY_TOPBAR_2026-10-29.md).

Tanggal: 29 Oktober 2026. Kode yang diperiksa: `f5a12ff`. Produksi: `https://pos.43.173.41.177.sslip.io/`.

## Kesimpulan

**Masih perlu perbaikan.** Gaya Halmit sudah bersih dan konsisten; warna, ikon ringkasan, radius serta font tidak perlu diganti lagi. Masalah utama adalah urutan informasi pada tablet portrait, arti metrik keuangan, dan konteks akun pada tablet yang dipakai bergantian. Tidak ditemukan kerusakan layout top bar pada ukuran yang diperiksa.

Pekerjaan layar Ringkasan: membantu Pemilik/Manager melihat hasil penjualan periode terpilih serta kondisi outlet yang perlu tindakan. Kasir, Staf dan Pelayan sebaiknya tetap masuk ke layar kerjanya masing-masing, bukan menerima salinan dashboard keuangan.

Ini laporan audit, **bukan rilis perbaikan**. Tidak mengubah aplikasi, akun, izin, pesanan, pembayaran, shift, stok, atau konfigurasi printer. Pergantian akun untuk pemeriksaan hanya menggunakan alur masuk/keluar biasa. Tidak memuat PIN, password atau token.

## Cakupan dan batas bukti

- Pemeriksaan browser dalam aplikasi pada produksi: Pemilik, Manager dan kedua akun Kasir aktif.
- Ringkasan Pemilik diperiksa pada 1024×768, 768×1024 dan 1280×800 CSS px. Manager dan lima menu Kasir diperiksa pada 1024×768; top bar Kasir juga diperiksa pada 768×1024.
- Staf dan Pelayan diperiksa pada lokal dengan source aplikasi yang sama, viewport aktual 1280×720. Hasil lokal **tidak dinyatakan sebagai kelulusan produksi**.
- Total 32 pemeriksaan top bar/menu: 10 Pemilik di lokal, 7 Manager di live, 10 dari dua akun Kasir di live, 3 Staf di lokal, 2 Pelayan di lokal. Ringkasan/top bar Pemilik juga diperiksa langsung di live.
- Akun produksi memiliki 1 Pemilik, 1 Manager, 2 Kasir dan 1 Pelayan aktif. Role Staf tersedia tetapi tidak mempunyai membership di produksi. Kedua akun Kasir aktif kemudian diperiksa secara visual, termasuk akun kedua yang dimasukkan langsung oleh pengguna.
- Satu percobaan akses Pelayan menggunakan akses yang pernah diberikan ditolak. Tidak mengulang atau mereset akses. Pengguna kemudian meminta melewati Pelayan karena role tersebut belum dipakai. Verifikasi Pelayan live ditunda sesuai arahan ini, bukan dibiarkan sebagai persyaratan yang masih menunggu jawaban.
- Uji role bersifat baca/navigasi. Tidak menekan Siapkan, Tandai siap, Selesai, Bayar, Buka/Tutup shift atau Cetak. Tidak menambah transaksi untuk menguji dashboard.
- Ini pengujian viewport web, bukan uji tangan di tablet fisik, TalkBack, keyboard Android atau pembesaran font 200%.
- Bukti gambar dan pengukuran tersimpan di output sesi `summary-topbar-audit-20261029`, di luar Git. `role-audit-evidence.json` mencatat hasil tanpa kredensial.

## Hasil per role

| Role    | Halaman awal | Menu yang terlihat                                                                                                  | Hasil                                                                                                                                                          |
| ------- | ------------ | ------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pemilik | Ringkasan    | Ringkasan, Kasir, Pesanan, Shift & kas, Menu & resep, Persediaan, Laporan, Tim & akses, Pengaturan, Jejak aktivitas | Live terverifikasi; Ringkasan keuangan sesuai peran. Hierarki portrait masih perlu diperbaiki.                                                                 |
| Manager | Ringkasan    | Ringkasan, Kasir, Pesanan, Shift & kas, Menu & resep, Persediaan, Laporan                                           | Live terverifikasi. Tim, Pengaturan dan Jejak aktivitas tidak muncul. Ringkasan memiliki masalah hierarki yang sama.                                           |
| Kasir   | Kasir        | Kasir, Pesanan, Shift & kas, Menu & resep, Persediaan                                                               | Kedua akun live terverifikasi. Ringkasan dan Laporan keuangan tidak muncul. Menu/resep serta persediaan bersifat baca sesuai izin akun.                        |
| Staf    | Pesanan      | Pesanan, Menu & resep, Persediaan                                                                                   | Lokal terverifikasi. Tidak ada dashboard keuangan atau kasir. Akun produksi belum tersedia.                                                                    |
| Pelayan | Pesanan      | Pesanan baru, Pesanan                                                                                               | Lokal terverifikasi. Top bar pembuatan order sudah bernama Pesanan baru, bukan Kasir. Pengujian live dilewati sesuai permintaan pengguna karena belum dipakai. |

Top bar normal tinggi 73 px dan tombol Menu sekitar 99×48 px. Di layar kasir/pesanan baru tingginya 65 px: pemadatan ini mempunyai alasan untuk memberi ruang kerja. Perbedaan 8 px tersebut bukan temuan yang perlu diseragamkan dengan menambah ruang kosong. Nama halaman tetap mengikuti menu dan tidak terjadi overflow horizontal pada route yang diukur.

## Temuan prioritas tinggi

### 1. Kondisi outlet tenggelam pada portrait

**Bukti:** pada 1024×768, judul Kondisi kedai berada sekitar y=440, stok perlu diperiksa y=831, pesanan terbaru y=954 dan menu terlaris y=1043. Pada 768×1024, judul Kondisi kedai bergeser ke y=2037, setelah grafik dan 12 baris pesanan. Dua scroll atau lebih diperlukan untuk melihat kondisi operasional.

**Penyebab:** struktur `.mainColumn` berisi grafik dan pesanan, sedangkan `.sideColumn` berisi kondisi outlet dan produk. Saat grid berubah menjadi satu kolom, seluruh pesanan ditempatkan sebelum kondisi outlet. Empat KPI juga menjadi dua baris dan menghabiskan sekitar 380 px pada portrait.

**Perbaikan:** urutkan kondisi yang memerlukan tindakan sebelum tabel pesanan pada semua ukuran. Ringkas kondisi normal menjadi satu baris, misalnya resep lengkap dan stok aman. Beri prioritas peringatan stok, shift lintas hari yang belum ditutup, dan tagihan meja aktif. Kurangi pesanan terbaru menjadi 5–6 baris dengan Lihat pesanan sebagai kelanjutan. Pertahankan empat KPI dan grafik selalu tampil; jangan menambah deretan KPI baru.

Sumber: `apps/web/app/dashboard.module.css` (`contentGrid`, `mainColumn`, `sideColumn`, breakpoint 1000 px); `apps/web/app/page.tsx` (`Dashboard`). Prinsip: `layout.md › Visual hierarchy`, “Order content by relative importance.”

### 2. Label Penerimaan tidak sesuai dasar waktu perhitungannya

**Bukti kode:** `/dashboard` menjumlahkan `orders.grand_total` dengan `status='paid'` dan mengelompokkan berdasarkan `orders.created_at`. Label Penerimaan dapat dipahami sebagai uang diterima pada tanggal pembayaran. Pemeriksaan baca database produksi menemukan **5 pembayaran dengan tanggal lokal berbeda dari tanggal pembuatan pesanannya**. Tidak ditemukan pembayaran paid pada order yang masih belum lunas saat audit ini.

Untuk dine-in lintas hari dan split bill, nilai tagihan lunas berdasarkan tanggal order bukan pengertian yang sama dengan penerimaan uang berdasarkan `payments.paid_at`. Ini masalah definisi/penamaan; bukan bukti bahwa rumus penjumlahannya salah untuk definisi penjualan berdasarkan tanggal pesanan.

**Perbaikan:** bila mempertahankan rumus, gunakan label **Penjualan lunas** dan jelaskan dasar tanggal pesanan. Bila yang diinginkan benar-benar **Pembayaran diterima**, gunakan waktu serta nominal pembayaran dengan penanganan refund yang konsisten. Jangan mengganti dasar akuntansi diam-diam saat hanya merapikan tampilan. Selaraskan label Pesanan dibayar menjadi Tagihan lunas agar pembayaran sebagian tidak disalahartikan sudah termasuk.

Sumber: `apps/api/src/modules/reports.ts` (`GET /dashboard`, CTE daily); `apps/web/app/dashboard-analytics.tsx` (`metrics`). Prinsip: `writing.md › Getting started`, “Be clear.”

### 3. Akun Staf perlu tersedia sebelum peran ini dioperasikan di live

**Bukti:** query role/membership aktif menunjukkan role Staf mempunyai 0 membership. Lokal mempunyai satu akun Staf dan tampilan antrean yang berfungsi. Akun Pelayan live ada, tetapi akses yang pernah diberikan tidak berhasil dalam satu percobaan.

**Perbaikan:** Pemilik perlu menyediakan akun Staf produksi sebelum Staf menggunakan aplikasi, lalu ulangi pemeriksaan dengan akun yang benar. Pelayan ditunda karena pengguna menyatakan role itu belum dipakai. Tidak membuat/mengaktifkan akun atau mengubah PIN sebagai bagian dari audit ini. Jangan menyimpulkan UI Staf live siap hanya berdasarkan lokal. Ini tidak menghalangi perbaikan visual Pemilik/Manager/Kasir.

Ini temuan kesiapan operasional, bukan permintaan mengganti desain atau memperluas hak akses. Backend tetap memisahkan tindakan produksi Staf dari konfirmasi penyerahan Kasir/Pelayan; tidak menguji perubahan status pada pesanan live.

## Temuan prioritas menengah

### 4. Akun aktif tidak terlihat; outlet disembunyikan pada portrait

Semua role memakai top bar Menu + halaman + outlet + Online. Dalam salah satu serah-terima audit, akun yang dimaksudkan sebagai Pelayan ternyata terbaca sebagai Kasir; role yang tersimpan tidak diubah. Ini contoh konkret pentingnya identitas akun yang mudah terlihat. Nama dan role akun hanya terlihat setelah membuka Menu. Pada viewport 768 px, CSS menyembunyikan outlet lewat `.topbarOutlet { display: none; }`. Pada tablet bersama dan login PIN, pengguna perlu mudah memastikan siapa yang sedang bertugas, terutama sebelum pembayaran atau perubahan status.

**Perbaikan:** sediakan kontrol profil ringkas, misalnya nama pendek dan role, yang membuka menu akun. Pertahankan identitas outlet dalam subteks pendek pada tablet. Jangan menambah logo besar, tanggal, notifikasi atau informasi buka shift ke top bar. Satu avatar tanpa teks tidak cukup karena beberapa akun memiliki inisial yang sama.

Sumber: `apps/web/app/page.tsx:1300` dan `apps/web/app/styles.css:3300`. Prinsip: `toolbars.md › Best practices`, “Choose items deliberately to avoid overcrowding.” Bentuk profil ringkas adalah rekomendasi untuk konteks tablet bersama, bukan kewajiban komponen native Apple.

### 5. Status Online belum membuktikan koneksi ke server sehat

Status mengikuti `navigator.onLine` serta antrean offline lokal. Saat Wi-Fi masih tersambung tetapi API bermasalah, label Online dapat tetap hijau. Ini **risiko yang dikonfirmasi dari kode**, bukan hasil mematikan server produksi. Koneksi server tidak sengaja diganggu untuk audit.

**Perbaikan:** bedakan koneksi internet dengan sinkronisasi server. Gunakan keberhasilan permintaan API/health terakhir dan waktu data terakhir; tampilkan Menghubungkan atau Gangguan koneksi bila sesuai. Tetap tenang ketika normal dan tampilkan tindakan hanya saat dibutuhkan. Jangan menambah polling berat hanya untuk dekorasi status.

Sumber: `apps/web/app/page.tsx:1025`, `page.tsx:1330`, `useData`. Catatan timestamp pembaruan saat ini ada di footer yang jauh di bawah halaman.

### 6. Pilihan periode hilang; penjelasan periode belum kontekstual

**Teruji lokal:** pilih 30 hari, buka Laporan, lalu kembali ke Ringkasan: dropdown kembali ke 7 hari. Filter merupakan state komponen yang dibuat ulang saat navigasi.

**Teruji lokal:** rentang 2–8 Oktober berhasil diterapkan dengan interaksi input native. Footer tetap mengatakan **Hari ini masih berjalan**, walaupun periode lampau telah selesai. Caption tanggal tidak mencantumkan tahun sehingga perbandingan lintas tahun berpotensi ambigu. Pernyataan bahwa hari ini belum lengkap juga terlalu jauh dari grafik saat periode terpilih memang mencakup hari ini.

**Perbaikan:** pertahankan periode selama sesi per pengguna/outlet; buat keterangan sesuai periode. Tampilkan penanda data hari ini belum lengkap dekat grafik hanya bila relevan. Cantumkan tahun ketika diperlukan. Pengujian awal melalui pengisian tanggal otomatis browser tidak mengirim event yang sama dengan input native; itu tidak dijadikan temuan bug aplikasi. Rentang kemudian berhasil diuji memakai event native. Validasi rentang kosong juga tampil.

Sumber: `apps/web/app/page.tsx:1456`; `apps/web/app/dashboard-analytics.tsx` (`shortDate`, `customRange`, `note`).

### 7. Pesanan terbaru lebih menonjolkan kode teknis daripada konteks pelanggan

Kolom pertama memakai nomor panjang seperti M-/K- diikuti karakter acak. API sudah menyediakan jenis pesanan dan nomor meja, tetapi Ringkasan belum memanfaatkannya untuk label yang cepat dibaca. Dua belas baris juga memperpanjang halaman sebelum informasi lain pada portrait.

**Perbaikan:** tampilkan **Meja 1 · nama pelanggan** atau **Bawa pulang · nama pelanggan** sebagai konteks utama. Kode transaksi tetap dapat diakses melalui detail. Tampilkan 5–6 baris terbaru dan pertahankan Lihat pesanan. Penjelasan bahwa daftar ini di luar periode grafik sudah benar dan perlu dipertahankan, atau beri label singkat Aktivitas terbaru agar beda cakupan lebih jelas.

Sumber: `apps/web/app/page.tsx:1600`; `apps/api/src/modules/reports.ts` (`activity limit 12`).

### 8. Staf/Pelayan memerlukan ringkasan pekerjaan, bukan ringkasan finansial

Halaman awal Pesanan sudah sesuai. Namun tab Menunggu/Disiapkan/Siap diambil belum menunjukkan jumlah; pengguna perlu membuka tiap tab untuk mengetahui beban kerja. Kartu menampilkan waktu lengkap, bukan lama menunggu yang lebih mudah dipakai saat pelayanan.

**Perbaikan:** tambahkan jumlah pada tab dan waktu tunggu relatif pada kartu, dengan waktu lengkap tetap tersedia di rincian. Prioritaskan Siap diambil bagi Pelayan dan Menunggu/Disiapkan bagi Staf. Tidak perlu dashboard tambahan atau KPI keuangan untuk kedua role. Pada Kasir, akses Shift & kas sudah tersedia dan shift outlet dipakai bersama; peringatan shift kemarin sebaiknya kontekstual di area kerja kasir, bukan dikembalikan ke top bar.

Sumber: `apps/web/app/sales.tsx:1826`; `packages/contracts/src/order-workflow.ts`. Tidak mengubah atau menguji status produksi pesanan selama audit.

### 9. Perhitungan stok ringkasan belum memakai dasar stok siap pakai

`lowStock` menjumlahkan seluruh ledger bahan. Halaman Persediaan memakai saldo batch yang belum kedaluwarsa untuk bahan yang melacak kedaluwarsa. Bila fitur tersebut digunakan, Ringkasan bisa menyebut stok aman sementara stok siap pakai sudah habis.

**Batas bukti:** seluruh 62 bahan live saat audit belum melacak kedaluwarsa, sehingga ketidaksesuaian ini **belum terjadi pada data live yang diperiksa**. Tidak mengubah bahan untuk membuat skenario palsu di produksi.

**Perbaikan:** gunakan definisi stok siap pakai yang sama di Ringkasan, Persediaan dan validasi penjualan. Ini perbaikan konsistensi data sebelum pelacakan kedaluwarsa digunakan, bukan menambah kartu visual baru.

Sumber: `apps/api/src/modules/reports.ts` (`lowStock`), `apps/api/src/modules/catalog.ts` (`usable_balance`), `apps/web/app/inventory-fields.ts` (`usableStock`).

## Penyempurnaan berikutnya

### 10. Nilai titik grafik belum mudah diakses dengan sentuhan

Titik SVG menggunakan `<title>`, yang terutama membantu hover; titik beradius 3 px bukan target sentuh nyaman. Rincian grafik per hari sudah tersedia sebagai alternatif tabel, jadi data tidak hilang bagi pengguna yang tidak memakai hover.

**Perbaikan:** sediakan sentuh/geser pada area grafik untuk melihat tanggal dan nilai, tanpa memperbesar setiap titik menjadi tombol terpisah. Pertahankan tabel rincian yang bisa dibuka. Jangan menambah animasi/dekorasi pada setiap titik. Judul Grafik penjualan dapat mengikuti metrik ketika yang dipilih laba kotor atau jumlah tagihan.

Sumber: `apps/web/app/dashboard-analytics.tsx` (`circle`, `title`, `details`). Prinsip: `charting-data.md › Designing effective charts`, “Match the size of a chart to its functionality, topic, and level of detail.”

## Yang perlu dipertahankan

- Warna hijau Halmit dan latar terang; tidak perlu mengganti font lagi untuk menyelesaikan masalah hierarki ini.
- Empat kartu ringkasan sudah mempunyai ikon, angka tabular, pembanding periode, arah kenaikan/penurunan serta teks. Pertumbuhan yang sangat besar dari basis kecil bukan otomatis kesalahan rumus.
- Menu utama mengikuti hak akses. Pemilik/Manager boleh Ringkasan; Kasir/Staf/Pelayan masuk ke tugas operasionalnya.
- Top bar tidak lagi ramai oleh tanggal, tombol buka shift dan notifikasi. Jangan mengembalikan semuanya sekaligus.
- Tombol Menu terukur 48 px tinggi. Judul halaman sekitar 20 px, label KPI 14 px, metadata 12–13 px. Penilaian ini dalam CSS px untuk web, bukan menyamakan otomatis dengan ukuran pt native Apple.
- Kontras hasil hitung: teks sekunder `#616862` pada putih **5,73:1**, pertumbuhan hijau `#126652` pada `#EDF9F5` **6,39:1**, merah `#AF3030` pada `#FFF2F2` **5,85:1**. Pasangan tersebut lulus AA teks normal; ini bukan klaim semua kemungkinan warna/tema/layar sudah lulus.
- Grafik selalu tampil, dengan rincian tabel, keadaan kosong, dan filter tanggal. Keadaan belum ada penjualan memiliki petunjuk tindakan.
- Shift & kas sudah menjelaskan shift dipakai bersama dalam satu outlet dan memberi peringatan jika shift hari sebelumnya belum ditutup. Tidak menutup shift selama audit.

## Urutan perbaikan yang disarankan

1. Putuskan dan selaraskan definisi Penerimaan/Penjualan lunas; perbaiki label tanpa mengubah dasar perhitungan diam-diam.
2. Pindahkan kondisi yang perlu tindakan sebelum tabel terbaru pada portrait; ringkas kondisi normal dan jumlah baris pesanan.
3. Pastikan akun Staf produksi tersedia sebelum peran tersebut digunakan, lalu lengkapi uji live. Pelayan ditunda sesuai keputusan pengguna. Tidak memperluas role lain sebagai jalan pintas.
4. Tambahkan identitas akun/outlet yang ringkas dan status koneksi yang akurat, sambil menjaga top bar tetap sederhana.
5. Pertahankan periode antarhalaman, perbaiki copy tanggal/hari berjalan dan konteks nama meja/pelanggan.
6. Samakan stok siap pakai dan tambahkan ringkasan antrean operasional tanpa dashboard keuangan baru.
7. Sempurnakan interaksi sentuh grafik dan uji di tablet fisik. Tidak diperlukan pergantian font atau desain ulang visual menyeluruh.

## Dasar penilaian desain

Panduan Apple dipakai sebagai prinsip hierarki, kejelasan, kontrol sentuh dan aksesibilitas. Ini aplikasi web dalam Android WebView, sehingga audit tidak memaksakan tab bar, menu native atau pola macOS. Referensi yang dibaca: accessibility, layout, typography, color, designing-for-ios, cross-platform, toolbars, charting-data, loading dan writing pada skill Apple Design proyek. Rekomendasi susunan panel/profil adalah pertimbangan desain untuk operasional Halmit.

Tidak ada perubahan aplikasi dalam audit ini, sehingga tidak membuat rilis web/APK atau mengulang build/test yang tidak terkait. Perbaikan dan pengujian setelahnya perlu dilakukan sebagai pekerjaan tersendiri berdasarkan urutan di atas.
