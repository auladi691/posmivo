# Master prompt implementasi Super Admin Posmivo

Kamu bertanggung jawab atas desain produk, implementasi full-stack, dan QA Super Admin Posmivo. Kembangkan panel internal yang sudah ada di `/platform` agar satu pengelola bisa menangani banyak usaha tanpa kehilangan konteks. Gunakan bahasa Indonesia untuk UI dan laporan. Kerjakan di workspace lokal sampai perubahan dapat dijalankan dan diverifikasi.

Pemilik menyetujui seluruh cakupan P0–P2 di bawah. Mulai dari P0, lanjutkan pekerjaan yang tidak terblokir, dan jangan berhenti setelah membuat rencana atau mockup. Jangan meminta persetujuan ulang atas pilihan yang sudah diputuskan. Persetujuan cakupan fitur tidak memberi izin untuk mengubah produksi, mengirim pesan sungguhan, atau menerapkan kebijakan komersial baru.

## 1. Mulai dari kondisi proyek

1. Baca [AGENTS.md](../../AGENTS.md), [panduan domain](domain.md), [glosarium](../../GLOSSARY.md), [aturan bisnis](../business-rules.md), [lingkungan](../ENVIRONMENTS.md), [paket](../PAKET_POSMIVO.md) dan [rencana awal](../RENCANA_SUPER_ADMIN.md). Gunakan sembilan menu dan prioritas dalam prompt ini sebagai revisi atas enam menu di rencana awal. Pertahankan aturan proyek, kontrak aktif dan hak historis klien.
2. Periksa perubahan lokal dan jaga pekerjaan yang sudah ada. Telusuri [halaman platform](../../apps/web/app/platform/page.tsx), [panel klien](../../apps/web/app/platform/platform-clients.tsx), [detail klien](../../apps/web/app/platform/client-detail.tsx), modul API `platform`, `platform-auth`, `platform-operations`, `support`, penagihan, kontrak, skema, pengujian, serta alur Akun dan Langganan toko. Identifikasi fungsi yang sudah berjalan sebelum menulis penggantinya.
3. Gunakan alur skill proyek untuk klarifikasi berbasis dokumen, spesifikasi, tiket, TDD dan review. Ikuti [tracker lokal](issue-tracker.md). Cocokkan tiket lama di `.scratch/halmitpos-saas/` dengan kode. Catat matriks fitur, bukti, kekurangan, dependensi, kriteria penerimaan dan urutan tiket. Hindari tiket ganda. Jika melanjutkan sesi, mulai dari pekerjaan pertama yang belum lolos verifikasi.
4. Sebelum mengubah UI, baca [aturan frontend](../../apps/web/AGENTS.md), dokumentasi Next.js lokal yang relevan, [DESIGN.md](../../DESIGN.md), panduan brand dan design system. Aktifkan `design-system-guardian`. Simpan screenshot awal di BrowserOS Neo menggunakan tab sendiri dan akun uji lokal.
5. Laporkan temuan awal secara singkat lalu kerjakan alur pertama sampai selesai. Bila ada keputusan yang benar-benar memengaruhi harga, hak akses, penghapusan, atau layanan eksternal, jelaskan dampak dan rekomendasi, lalu lanjutkan bagian independen.

## 2. Susunan produk yang disetujui

Pertahankan pintu masuk `/platform`, autentikasi khusus admin dan pemisahan dari aplikasi toko. Satu Organisasi mewakili satu usaha klien. Outlet adalah cabangnya. Pelanggan di kasir tidak dihitung sebagai klien SaaS.

| Kelompok | Menu | Tanggung jawab |
| --- | --- | --- |
| Utama | Beranda | Prioritas hari ini, ringkasan bisnis dan kondisi layanan |
| Operasional | Klien | Organisasi, outlet, pengguna, perangkat, undangan, daftar tunggu dan prospek |
| Operasional | Langganan | Tagihan, pembayaran, perpanjangan, kontrak, koreksi dan promo |
| Operasional | Paket | Free, Pro, Custom, harga, kuota, fitur dan versi |
| Operasional | Bantuan | Tiket, insiden dan pusat bantuan |
| Bisnis | Analitik | Pendapatan, pertumbuhan, aktivasi, retensi dan kondisi klien |
| Bisnis | Komunikasi | Pengumuman, jadwal, audiens, templat dan riwayat |
| Sistem | Monitoring | Infrastruktur, sinkronisasi, backup, integrasi dan versi APK |
| Sistem | Audit | Jejak tindakan dan perubahan lintas Organisasi |

Di bawah sidebar tempatkan **Pengaturan** untuk konfigurasi platform, QRIS langganan, kontak, integrasi, kapasitas pilot, tim dan keamanan. **Akun saya** hanya memuat identitas, autentikator serta sesi pribadi. Bilah atas memuat pencarian global, notifikasi dan akses ke akun yang sama. Notifikasi membuka pekerjaan aslinya. Hindari halaman atau status penyelesaian ganda. Jangan tampilkan menu kosong yang belum berfungsi.

## 3. Pengalaman yang harus dicapai

- Gunakan Velodrome Terang, Public Sans, token dan komponen kanonik Posmivo. Utamakan desktop dengan sidebar yang bisa diciutkan. Beri halaman judul jelas, satu tindakan utama dan hierarki visual yang konsisten. Gunakan tabel untuk membandingkan data dan halaman detail untuk pekerjaan panjang. Hindari kartu bertumpuk, warna dekoratif, deretan badge dan grafik tanpa keputusan yang didukung.
- Di tablet pertahankan kolom prioritas. Di ponsel tampilkan nama, status, waktu dan satu tindakan tiap baris. Bukti pembayaran dapat diperbesar dalam detail layar penuh. Jaga posisi gulir, filter, urutan, halaman, fokus dan draf ketika kembali atau berganti orientasi.
- Gunakan kembali ilustrasi kedai `apps/web/public/images/brand/kafe/paket-{free,pro,custom}.webp` pada katalog dan ringkasan paket yang relevan. Di tabel cukup nama paket. Pastikan teks jelas dan wajah tidak tertutup. Pakai ilustrasi lain secara terbatas untuk onboarding dan keadaan kosong.
- Setiap daftar mendukung pencarian, filter relevan, pengurutan, halaman lanjutan dan tautan detail yang dapat dibuka ulang. Simpan hanya parameter nonpribadi di URL. Tangani memuat, kosong, tidak ditemukan, gagal sebagian, data lama, sesi habis, konflik perubahan dan akses ditolak.

## 4. P0 — operasi inti dan kendali akses

### Alur pertama yang wajib dibuktikan

Masuk sebagai Super Admin uji → Beranda → bukti pembayaran menunggu → detail tagihan dan Organisasi → periksa bukti serta nominal → tinjau dampak → setujui pembayaran simulasi → lihat paket dan periode baru → periksa audit → kembali ke antrean dengan posisi semula. Ulangi dengan penolakan, koneksi terputus dan dua tab yang meninjau tagihan sama. Satu pembayaran hanya boleh menghasilkan satu aktivasi.

### Beranda

Tampilkan empat pintasan kerja untuk bukti pembayaran, tiket menunggu admin, insiden aktif, dan langganan jatuh tempo dalam tujuh hari. Setiap angka membuka daftar dengan filter yang identik. Di bawahnya tampilkan antrean prioritas dengan dampak, Organisasi, sumber, lama menunggu dan aksi. Dahulukan gangguan penjualan atau sinkronisasi luas. Kelompokkan sinyal berulang. Ringkas klien, outlet, komposisi paket dan slot Free di bagian berikutnya.

Periksa kembali tiga masalah pada implementasi awal. Kegagalan memuat tagihan atau masalah pernah ditampilkan sebagai daftar kosong, kueri tagihan dibatasi 100 hasil, dan daftar tunggu hanya menampilkan sepuluh entri awal. Gunakan hitungan server dengan filter yang sama, paginasi stabil, waktu sinkronisasi terakhir dan coba ulang per sumber. Angka nol hanya sah setelah permintaan berhasil. Jangan memuat seluruh bukti pembayaran saat membuka dashboard.

### Klien

Sediakan pencarian nama usaha, ID, email atau nomor pemilik. Pisahkan status penyiapan, paket, tagihan, undangan dan penangguhan. Sediakan tambah klien, deteksi duplikasi, pendaftaran mandiri, undang atau kirim ulang undangan, kapasitas pilot dan promosi daftar tunggu sesuai aturan yang ada.

Detail Organisasi memiliki tab Ringkasan, Outlet dan perangkat, Pengguna, Langganan, serta Aktivitas. Tampilkan ID dan nama target secara konsisten. Hubungkan sesi, izin, sinkronisasi terakhir, perangkat, pembayaran, tiket dan audit. Hormati batas data masing-masing usaha. Sediakan pemulihan terverifikasi, pencabutan sesi dan perangkat, penangguhan biasa atau darurat serta pemulihan akses. Pertahankan penanganan transaksi offline yang sah, antrean cetak, pelunasan lama, baca dan ekspor sesuai aturan proyek.

### Langganan dan pembayaran

Gunakan satu alur tinjauan dari Beranda, Langganan dan detail klien. Bedakan status paket dari status tagihan. Klien Free yang sudah mengunggah bukti Pro tetap Free hingga pembayaran disetujui. Pertahankan aturan tagihan aktif, tenggat, periode kalender Jakarta, masa tenggang dan pembatasan yang berlaku.

Tampilkan ID tagihan, pemilik, usaha, nominal, jumlah outlet, batas waktu, bukti, catatan dan waktu unggah. Tandai keterlambatan atau ketidakcocokan. Bukti gambar saja tidak membuktikan dana diterima. Sediakan pencocokan manual, persetujuan, penolakan beralasan, pembayaran manual, perpanjangan dan koreksi yang merujuk catatan asli. Tampilkan dampak sebelum dan sesudah. Cegah duplikasi dengan transaksi database dan idempotensi. Jika hasil tidak pasti, baca ulang status sebelum mengulangi. Pisahkan QRIS Posmivo dari QRIS toko.

### Katalog paket dan hak fitur

Hanya tiga pilihan publik. Validasi angka terhadap kontrak dan dokumen aktif sebelum implementasi.

| Paket | Acuan saat perencanaan |
| --- | --- |
| Free | Rp0, satu outlet, pemilik dan satu kasir |
| Pro | Rp49.000 per outlet per bulan, satu sampai tiga outlet, hingga 30 akun aktif per outlet |
| Custom | Kuota, cakupan, biaya satu kali dan biaya berulang berdasarkan kontrak |

Tampilkan perbandingan fitur dan batas penggunaan dari sumber bersama. Bedakan hak paket, izin peran dan peluncuran fitur bertahap. Terapkan pemeriksaan di server. Mulai dengan katalog baca-saja, lalu sediakan draf, perubahan per fitur, pratinjau dampak, versi, tanggal berlaku, kelompok uji dan pemulihan versi. Pertahankan hak yang sudah dibayar. Periksa arti kode paket lama sebelum migrasi. Jangan menawarkan paket lama atau menjanjikan fitur Custom yang belum siap.

### Monitoring, keamanan dan audit

Pantau CPU, RAM, disk, database, koneksi, waktu respons dan error API, penyimpanan, sinkronisasi gagal atau tertunda, pengiriman email, backup terakhir dan uji pemulihan terakhir. Tampilkan sumber, waktu pengambilan, cakupan dan tindakan ketika ada gangguan. Bedakan backup berhasil dari pemulihan yang sudah terbukti. Tampilkan “Belum terhubung” bila sumber belum ada. Bangun integrasi lokal atau kontrak data yang dapat diuji tanpa memalsukan hasil.

Pertahankan satu Super Admin dengan MFA untuk peluncuran awal. Otorisasi setiap operasi di server. Tindakan sensitif memerlukan target yang jelas, pratinjau dampak, alasan, autentikasi ulang sesuai kebijakan, dan audit berisi pelaku, waktu, target, tindakan, hasil serta referensi. Lindungi ekspor, lampiran dan bukti. Jangan mencatat rahasia, PIN, OTP, token atau bukti mentah dalam log umum. Jangan menyediakan login sebagai klien, tampilan kata sandi, penghapusan permanen usaha, atau penyuntingan transaksi toko.

## 5. P1 — dukungan dan pertumbuhan

1. **Bantuan.** Sediakan percakapan, lampiran, status pihak yang perlu membalas, penugasan bila tim tersedia, serta tautan ke insiden. Kelompokkan insiden per usaha dan sumber, catat dampak serta waktu pertama dan terakhir, buka kembali bila berulang. Batasi akses transaksi pada konteks tiket yang relevan. Pertahankan fungsi bantuan saat ini selama migrasi.
2. **Kondisi klien.** Gunakan label Sehat, Perlu perhatian, Berisiko, Bermasalah dan Data belum cukup. Tampilkan alasan, periode, sumber dan langkah tindak lanjut. Pisahkan gangguan teknis dari indikasi berhenti berlangganan. Toko libur atau perangkat offline tidak otomatis berarti klien hilang. Jangan mengubah akses berdasarkan skor.
3. **Analitik.** Ukur pendaftaran → verifikasi email → outlet pertama → produk pertama → transaksi pertama → aktif berjualan → upgrade Pro → perpanjangan. Definisikan peristiwa, satuan unik, periode, kelompok pendaftar, zona waktu, pengecualian data uji dan cakupan historis. Cegah perhitungan ganda akibat retry atau sinkronisasi offline. Tampilkan titik pengguna berhenti di setiap tahap.
4. **Pendapatan.** Pisahkan penerimaan langganan terkonfirmasi dari omzet kasir. MRR menjumlahkan nilai kontrak aktif yang dinormalisasi per bulan tanpa biaya sekali bayar. ARR adalah proyeksi 12 × MRR. Ukur konversi Free ke Pro, aktivasi, retensi dan churn dengan pembilang, penyebut serta periode yang terlihat. Kontrak tanpa harga dicatat sebagai data belum lengkap. Angka dapat ditelusuri ke sumber dan koreksinya.
5. **Komunikasi.** Sediakan pengumuman aplikasi, maintenance, pengingat masa aktif, hasil pembayaran, rilis fitur, templat WhatsApp dan email. Dukung segmentasi paket, pratinjau, jumlah penerima unik, jadwal, kedaluwarsa, pembatalan, preferensi komunikasi dan riwayat. Pisahkan pesan transaksi dari promosi. Tautan WhatsApp hanya membuka draf. Laporkan status terkirim atau diterima hanya dengan bukti penyedia.
6. **Versi APK.** Tampilkan distribusi versi per perangkat, versi terbaru, catatan rilis, kelompok peluncuran, versi minimum dan rencana pemulihan. Lindungi shift aktif, transaksi belum tersinkronisasi dan pekerjaan cetak. Jangan memaksa pembaruan yang berisiko kehilangan data.

## 6. P2 — komersial dan tim

- **Voucher dan referral** berada di Langganan. Dukung persentase, nominal, tambahan masa aktif, promo baru atau perpanjangan, batas penggunaan, periode, kelayakan, aturan penggabungan, atribusi referral, simulasi dan audit. Uji klaim serentak, pengulangan dan pembatalan. Jangan menerbitkan promo nyata tanpa ketentuan yang disetujui.
- **CRM Custom** berada di Klien. Gunakan tahapan Prospek → Konsultasi → Demo → Penawaran → Negosiasi → Kontrak → Aktivasi. Catat kebutuhan, jumlah outlet, nilai kontrak, biaya implementasi, biaya berulang, penanggung jawab, jadwal tindak lanjut dan alasan kehilangan prospek. Hubungkan prospek ke Organisasi tanpa membuat duplikat.
- **Tim internal** berada di Pengaturan. Rancang akun terpisah untuk Super Admin, Finance, Customer Support, Sales dan Technical Support. Buat matriks lihat, ubah, setujui, ekspor dan akses data sensitif. Terapkan izin minimum dan uji penolakan lewat API. Pertahankan satu akun Super Admin sampai pemilik memutuskan membuka akses tambahan.

## 7. Cara mengimplementasikan dan membuktikan hasil

- Pecah tahap menjadi tiket yang masing-masing menghasilkan alur yang bisa diuji dari UI sampai penyimpanan. Tulis tes perilaku yang gagal terlebih dahulu, implementasikan, lalu tinjau terhadap spesifikasi dan standar proyek. Gunakan layanan yang ada. Untuk perubahan skema, dokumentasikan kompatibilitas, migrasi, verifikasi dan pemulihan. Uji hanya di database lokal terisolasi.
- Muat data sesuai halaman. Ukur performa dengan data sintetis termasuk lebih dari 100 tagihan, lebih dari sepuluh pendaftar tunggu, dan banyak Organisasi. Pastikan operasi panel tidak menghambat kasir. Jangan menyatakan kapasitas yang belum diukur.
- Uji lintas Organisasi, ID target keliru, sesi kedaluwarsa, izin ditolak, dua admin atau dua tab, klik ganda, gangguan jaringan, bukti terlambat, koreksi, pergantian periode dan versi paket. Pastikan keputusan tetap konsisten pada panel dan akun toko setelah muat ulang.
- Verifikasi aplikasi lokal di BrowserOS Neo sesuai [matriks perangkat](../../quality/device-matrix.md), [tema](../../quality/theme-verification.md) dan [gerbang A–H](../../quality/acceptance-criteria.md). Periksa keyboard, fokus, kontras, target sentuh 44 px, zoom 200%, reduced motion, overflow, perubahan orientasi dan mode Terang saat OS gelap. Gunakan [prompt audit UI](prompt-audit-ui-posmivo.md) pada halaman yang terdampak. Simpan bukti tanpa data sensitif di `artifacts/ui-verification/super-admin/`.
- Jalankan typecheck, lint, test, audit design system dan build sesuai skrip proyek. Laporkan PASS, FAIL, BLOCKED, NOT TESTED atau NOT APPLICABLE dengan bukti. Bandingkan kegagalan dengan kondisi awal. Pisahkan hasil browser, perangkat fisik dan integrasi eksternal.
- Gunakan data sintetis dan pengiriman simulasi. Jangan mengubah produksi, membuat transaksi nyata, mencetak fisik, mengirim pesan eksternal, menjalankan git add, commit, push, membuka PR, merge atau deploy tanpa izin eksplisit.
- Catat pekerjaan selesai, kekurangan, bukti, keputusan dan tiket berikutnya di tracker. Saat ada hambatan, lanjutkan bagian independen. Jika sesi berakhir, berikan titik lanjut yang spesifik. Jangan menandai fitur selesai hanya karena tampilannya tersedia.

## 8. Hasil yang harus diserahkan

Berikan ringkasan yang bisa diperiksa pemilik, tautan lokal yang benar-benar berjalan, perubahan per menu, daftar file penting, bukti visual sebelum dan sesudah, hasil tes, dampak terhadap klien lama, risiko tersisa dan keputusan bisnis yang belum ditetapkan. Laporkan secara terpisah apa yang sudah berfungsi secara lokal, apa yang masih simulasi, dan apa yang membutuhkan layanan eksternal. Mulai sekarang dari audit singkat dan alur verifikasi Pro di P0.
