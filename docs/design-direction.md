> **Status: Arsip Historis (Digantikan).** Dokumen ini merekam arah desain lama sebelum migrasi ke sistem **Velodrome**. Gunakan [DESIGN.md](../DESIGN.md) dan [BRAND_GUIDELINES.md](../BRAND_GUIDELINES.md) sebagai satu-satunya acuan aktif.

# Arah desain antarmuka (Arsip Historis)

Dokumen ini mencatat arah merek dan konteks desain proyek. Terakhir diperbarui 12 November 2026. Acuan implementasi komponen, token, ilustrasi, dan pola interaksi ada di [Posmivo Design System](design-system.md). Acuan resmi: Apple Human Interface Guidelines untuk UX, Astryx sebagai design system UI utama (token dan pola, komponen dibangun sendiri), Lucide untuk ikon, Recharts untuk grafik, Motion untuk transisi, dan Anti Slop sebagai standar kualitas. Identitas Posmivo tetap mengikuti logo, poster hijau gelap, dan tautan Maps dari pemilik.

## Modernisasi 11 November 2026

Keputusan pemilik setelah analisis referensi POS minimal premium:

- Font sistem tetap dipakai.
- Semua kontrol satu baris berbentuk pill.
- Kategori kasir tetap chip pill tanpa ikon.
- Kartu menu memakai tag kategori berwarna dari palet `--tag-1` sampai `--tag-5`.
- CTA Bayar menjadi bar penuh lebar yang menempel di bawah panel keranjang.
- Top bar: tombol menu bulat, judul halaman dengan nama outlet, pill tanggal dan jam (jam perangkat, hanya tampilan), pill status koneksi, dan pill akun. Tidak menambah Open/Close Order atau info shift.
- Fitur, data, nama menu, dan alur dari referensi tidak disalin. Hijau Posmivo tetap menjadi satu-satunya aksen.

Sumber arah ini adalah referensi POS yang diberikan pemilik produk pada 10 Oktober 2026. Referensi dipakai sebagai arah visual, bukan untuk disalin sebagai produk bakery.

Mulai 12 November 2026, acuan visual resmi modernisasi lapisan presentasi adalah 6 mockup yang diberikan pemilik dan tersimpan di `docs/references/posmivo-primary-ui/` (01Kasir, 02Kasir, 03Side Menu, 04BillQueue, 05Oreder-History, 06Ringkasan). Pemetaan tiap mockup ke tahap pengerjaan, aturan pemakaian, dan larangannya tercantum pada bagian “Sumber Referensi Visual” di [rencana modernisasi UI](UI_MODERNIZATION_PLAN_2026-11.md).

Penyesuaian Ringkasan 30 Oktober 2026 mengikuti rancangan terbaru pemilik: pilihan periode dan metrik terlihat langsung, KPI dengan ikon berwarna lembut, grafik biru yang dapat disentuh, aktivitas maksimal lima baris yang membuka popup detail, serta foto dan jumlah porsi pada tiga menu terlaris. Aksi utama tetap hijau Posmivo, font sistem dan panel data solid tetap dipertahankan. Tidak menyalin angka, status siap, menu titik tiga tanpa aksi, atau progress stok yang tidak didukung data. Ini merupakan adaptasi Posmivo yang terinspirasi HIG, bukan klaim seluruh layar setara komponen native Apple. Sudah dirilis dari kode aplikasi 9c05d14f: [rincian dan bukti](SUMMARY_REFERENCE_2026-10-30.md).

## Karakter

Revisi terakhir 25 Oktober 2026: login mengikuti referensi dua kolom terbaru, sambutan dan foto kopi dalam panel hijau di kiri, logo serta keypad bulat pada bidang putih kanan. Ini menggantikan referensi foto penuh sebelumnya. Foto kopi, logo Posmivo, font sistem, dan palet hutan dipertahankan. PIN enam digit mengenali akun otomatis; email/kata sandi tetap tersedia. Ponsel mengutamakan akses satu kolom. Rincian dan bukti ada di [verifikasi login dua kolom](login-split-verification-2026-10-23.md).

Penyempurnaan 13 Oktober: dashboard tetap minimalis. Kartu cukup memuat angka,
perubahan, dan nilai pembanding; penjelasan berulang tidak ditampilkan di setiap
kartu. Grafik berdampingan dengan kondisi operasional saat ini, lalu menu terlaris
dan pesanan terbaru. Rincian harian dibuka melalui disclosure. Login memakai foto
espresso di kiri dan form terpusat di kanan, dengan kontrol tampil/sembunyikan
kata sandi. Revisi Posmivo mengganti identitas, warna utama, dan memakai foto kopi terbaru yang sudah ada di workspace. Foto itu bukan bukti lokasi atau produk Posmivo. Poster asli pemilik disimpan terpisah sebagai referensi; tidak ada foto menu yang direkayasa ulang.

Riwayat revisi awal 13 Oktober 2026 (sudah digantikan penyempurnaan di atas): grafik pernah berdampingan dengan produk terlaris, growth kosong memakai N/A, dan login memakai ilustrasi cangkir SVG. Acuan saat ini adalah grafik dengan kondisi kedai, label "Belum terukur", serta foto kopi terbaru pada login. CSS ringkasan tetap diisolasi dalam `dashboard.module.css` agar aturan kartu halaman lain tidak menimpanya. Pada ponsel, panel foto disembunyikan agar form langsung terlihat.

- POS yang terang, ringan, dan siap dipakai berulang kali di meja kasir.
- Prioritasnya adalah pemindaian cepat terhadap menu, tagihan, status pesanan, dan angka operasional.
- Bahasa tetap Indonesia dan memakai data operasional yang benar-benar ada di sistem.
- Arah Apple Liquid Glass: material kaca terbatas pada navigasi, overlay, dan kontrol mengambang; konten operasional tetap solid.
- Dial: ENERGY 1 / RHYTHM 2 / MOTION 1.

## Sistem visual

- Hijau hutan `#294B38` adalah aksi utama dan fokus aktif. Warna ini adalah interpretasi arah poster Posmivo, bukan klaim kode warna resmi merek.
- Hijau `#1C8370` menyatakan kondisi berhasil atau aman.
- Koral `#FC4A4A` menyatakan tindakan berisiko atau masalah yang perlu perhatian.
- Kanvas abu netral dingin `#F5F6F4` dan panel putih memisahkan area kerja. Teks utama `#1F2420`, teks sekunder `#616862`.
- Font sistem mengikuti perangkat: San Francisco pada macOS/iPadOS, Segoe UI pada Windows, dan Roboto pada Android. Body 400, kontrol 600, serta judul dan angka utama 650 menjaga keterbacaan tanpa memuat font pihak ketiga. Huruf dekoratif poster tidak diterapkan pada formulir atau angka laporan.
- Top bar, drawer, dialog, dropdown, toast, dan mobile cart bar memakai material kaca ringan dengan fallback solid. Kartu data, tabel, formulir, tile produk, dan panel keranjang tidak memakai blur.
- Border tipis memisahkan kartu data dan panel. Shadow digunakan pada elemen mengambang seperti dropdown, dialog, dan snackbar. Kartu data dan tombol biasa tidak memiliki shadow default.

## Keputusan komposisi

- Halaman kasir mengikuti komposisi referensi: kategori berbentuk tile dengan ikon dan jumlah menu nyata, pencarian pill lebar, grid foto produk, panel tagihan kanan, serta tagihan meja aktif di bawah katalog. Tidak ada judul besar tambahan di atas area kerja.
- Foto menu tetap memakai produk yang sudah tersedia, bukan menggantinya dengan aset bakery dari mockup. Kategori dan harga ditampilkan di kartu kasir; SKU tetap tersedia di pengelolaan menu.
- Kartu produk digunakan karena foto, nama, harga, dan aksi tambah perlu terbaca dalam satu tatapan. Kartu data bukan dekorasi.
- Tabel dipakai untuk inventaris, pesanan, laporan, serta tim karena pengguna membandingkan beberapa nilai dalam satu baris.
- Radius 8px untuk detail rapat, 12px untuk kontrol, 18px untuk kartu ringkas, 22px untuk panel dan tagihan, serta 28px untuk foto login. Sejak 11 November 2026 semua kontrol satu baris berbentuk pill (keputusan pemilik); nilai radius terbaru ada di design system. Tombol ikon berbentuk lingkaran.
- Ruang antarblok dibuat lebih lapang pada desktop untuk memisahkan keputusan, lalu dirapatkan secara terukur di ponsel agar konten tidak terasa sesak atau terlalu tinggi.
- Tidak ada animasi berulang. Token motion 120ms untuk tombol, 180ms untuk sakelar/chevron/dropdown, dan 240ms untuk masuknya drawer/dialog. Penutupan tetap langsung agar pengembalian fokus tidak tertunda. Reduced motion mematikan animasi termasuk backdrop dan perpindahan tombol saat ditekan. Reduced transparency mengganti semua kaca dengan putih solid. Kartu KPI tetap diam karena bukan kontrol interaktif.
- Logo memakai gambar asli dengan object-fit contain, bingkai putih tanpa garis berwarna: 88px pada navigasi/pratinjau, 104px pada login. Header navigasi menaruh nama di bawah logo agar tidak berdesakan dengan tombol tutup. Hanya gambar Posmivo bawaan mendapat clipping tepi kiri untuk menyembunyikan garis screenshot; logo kustom tidak dipotong.

## Responsif dan aksesibilitas

- Navigasi menggunakan drawer pada semua ukuran, dibuka dari tombol Menu. Dialog native menangani fokus; Escape menutup dan mengembalikan fokus ke pemicu.
- Desktop dan tablet menempatkan katalog serta tagihan berdampingan, dengan pengguliran terpisah. Ponsel menumpuk katalog dan tagihan; kategori bergulir horizontal tanpa membuat seluruh halaman melebar.
- Semua kontrol mempertahankan target sentuh minimal 44px, fokus keyboard yang jelas, teks berkontras tinggi, serta keadaan memuat, kosong, dan gagal yang dapat dibaca.

## Acuan implementasi bersama

Nilai berikut mengikuti `apps/web/app/design-tokens.css`. Rincian penggunaan berada di [design system](design-system.md).

| Bagian           | Nilai / ketentuan                                                         |
| ---------------- | ------------------------------------------------------------------------- |
| Font utama       | System UI stack; body 16px, line-height 1,5                               |
| Bobot            | 400 untuk body, 600 untuk aksi, 650 untuk judul dan angka utama           |
| Permukaan        | Kanvas `#F5F6F4`, kartu `#FFFFFF`, garis `#DFE3DE`                        |
| Teks             | Utama `#1F2420`, sekunder `#616862`                                       |
| Identitas Posmivo | Aksi `#294B38`, latar aktif `#EDF3EF`, batas terpilih `#B3C2B7`           |
| Hijau            | Referensi `#1C8370`, teks status `#126652`, latar `#EDF9F5`               |
| Merah            | Referensi `#FC4A4A`, teks status `#AF3030`, latar `#FFF2F2`               |
| Radius token     | Thumb 12px / kartu 16px / panel 24px / pill untuk semua kontrol satu baris |
| Bayangan kartu   | `0 1px 2px rgb(31 36 32 / 4%)`                                            |
| Bayangan kontrol | `0 1px 2px rgb(31 36 32 / 5%)`                                            |
| Bayangan overlay | `0 20px 60px rgb(31 36 32 / 16%), 0 2px 8px rgb(31 36 32 / 6%)`           |
| Interaksi        | Kontrol utama 48px, target ringkas minimal 44px, fokus dan reduced motion |

Jarak mengikuti basis 8px dengan langkah 4/12px untuk detail rapat. Kelompok panel berjarak 24px, produk desktop 16px dan ponsel 12px. Pada ponsel, area halaman memakai ruang horizontal 16px, dengan penyesuaian khusus katalog.

## Menjaga konsistensi saat melanjutkan

### Ringkasan dan feedback, 22 Oktober 2026

- KPI cukup berisi ikon, nilai, dan satu baris perbandingan. Persentase tidak dihitung bila pembanding nol atau negatif. Grafik tanpa penjualan diganti penjelasan ringkas dan pilihan periode lain, bukan kurva contoh.
- Sukses penyimpanan rutin memakai toast 6 detik, berhenti sementara saat diarahkan pointer atau menerima fokus. Error tetap terlihat sampai diperbaiki atau ditutup. Ikon centang/tanda perhatian melengkapi teks, sehingga warna bukan satu-satunya petunjuk.
- Kesalahan isian tampil dekat kontrol dan terhubung lewat aria-describedby. Form menahan klik ganda. Bila simpan berhasil tetapi refresh gagal, tombol hanya mengulang refresh, bukan menyimpan ulang.
- Hapus akses, pembatalan tagihan, dan penonaktifan perangkat memakai dialog berjudul dengan konsekuensi dan tombol Batal. Dialog menahan aksi ganda saat memproses. Pembayaran tetap menampilkan bukti hasil persisten; hasil yang belum pasti harus diperiksa sebelum menerima pembayaran lagi.
- Toast menggunakan elevasi overlay agar berbeda dari data halaman. Motion singkat mengikuti token bersama dan preferensi reduced motion.
- Cakupan verifikasi lama dan yang masih tertunda ada di [catatan tipografi dan feedback](feedback-typography-verification-2026-10-22.md). Dokumen itu merekam fase Inter sebelum keputusan font sistem 25 Oktober 2026 dan bukan lagi acuan token aktif.

### Penyempurnaan operasional, 21 Oktober 2026

- Semua kartu KPI pada Ringkasan, Laporan, dan Shift memakai `SummaryCard`: ikon sesuai metrik, angka utama, serta detail/perbandingan jika datanya tersedia. Ikon adalah petunjuk pemindaian, bukan tombol. Jangan menambahkan persentase pertumbuhan tanpa pembanding yang valid.
- Tabel kini memakai padding sel 16px dan teks pendukung 13px. Area sentuh tindakan tetap minimal 44px; tabel lebar bergulir di dalam panel, bukan memperlebar halaman.
- Kategori kasir lebih ringkas dengan ikon di samping nama. Panah sebelumnya/berikutnya menggeser kategori dan nonaktif di ujung daftar. Kategori terpilih tetap terlihat saat ukuran layar berubah.
- Ponsel mendapat ringkasan keranjang tetap di bawah saat ada item. Aksi “Lihat pesanan” menggulir sekaligus memindahkan fokus ke keranjang. Subtotal diberi keterangan sebelum pajak dan layanan.
- Riwayat bahan tetap menjadi tab utama di bagian atas Persediaan. Enam kolom utama memuat waktu/petugas, bahan, jenis, jumlah, pesanan/rincian, dan saldo. Batch, kedaluwarsa, alasan, serta isi pesanan dibuka melalui rincian.
- Satu catatan pemakaian dapat mewakili satu batch. Daftar menu adalah isi pesanan, bukan bukti bahwa setiap bahan dipakai oleh setiap menu. Jangan melabelinya sebagai rincian penggunaan per menu sebelum backend menyimpan pemetaan tersebut.
- Arah tetap clean Posmivo: ENERGY 1, RHYTHM 2, MOTION 1. Keseragaman KPI sengaja dipakai untuk membandingkan angka; kepadatan katalog dan tabel mengikuti pekerjaan kasir, bukan dekorasi.
- Bukti dan batas pengujian: [verifikasi UI Oktober](ui-consistency-verification-2026-10-21.md).

1. Baca [design system](design-system.md), dokumen ini, dan [SESSION.md](../SESSION.md) sebelum perubahan visual. Gunakan Anti Slop sebagai pemeriksaan kualitas di atas arah desain pengguna.
2. Gunakan token `design-tokens.css` serta komponen bersama. Jangan membuat warna, font, atau bentuk tombol berbeda hanya untuk satu halaman tanpa alasan yang dicatat.
3. Pertahankan struktur kasir dari referensi. Halaman data memakai ringkasan angka, analisis yang memang tersedia, lalu tabel detail. Grafik hanya ditambahkan jika ada data dan kebutuhan nyata.
4. Pertahankan aturan resep, stok, kedaluwarsa, meja, pembayaran, dan akses ketika mengubah layout. Perubahan visual tidak memberi izin untuk mengubah aturan bisnis atau data.
5. Periksa screenshot pada desktop, tablet, dan ponsel; uji pencarian, form, drawer, fokus, serta keadaan kosong/memuat/gagal yang terdampak. Build berhasil saja tidak membuktikan kesesuaian visual.
6. Catat hasil dan batas pengujian. Perbarui dokumen ini jika pengguna menyetujui arah desain baru; jangan menyimpan panduan tandingan dengan nilai berbeda.

Mockup pengguna adalah referensi visual. File lampiran awal berada di folder sementara sistem, sehingga belum dapat dianggap arsip permanen proyek. Dokumen ini merangkum arahnya, bukan menggantikan pemeriksaan terhadap gambar asli.

## Catatan pemeriksaan

- Pengaturan warna identitas mengatur aksi utama, pilihan aktif, sakelar, grafik, avatar inisial, dan inisial pengganti logo. Logo gambar tidak diberi bingkai berwarna. Warna terlalu terang digelapkan pada kontrol agar teks terbaca. Default bersama adalah hijau Posmivo, bukan biru atau cokelat lama. Status sukses/peringatan tetap memiliki warna dan label sendiri.

## Identitas dan sumber

- Nama merek: Posmivo Coffee & Resto, dari logo pemilik. Nama lokasi Maps: Posmivo Signature, Cibadak.
- Alamat: Jl. Perintis Kemerdekaan, Cibadak, Kec. Cibadak, Kabupaten Sukabumi, Jawa Barat 43351. Sumber: [Maps dari pemilik](https://share.google/2R2ssGG001D4lqy0Z), diperiksa pada 13 Oktober 2026. Plus code `4Q4M+C43` tidak perlu dicetak sebagai alamat jalan.
- Tidak menambahkan telepon, jam buka, rating, atau klaim pemasaran yang belum terverifikasi.
- Logo asli disalin tanpa menggambar ulang ke `apps/web/public/images/posmivo-logo.png`; poster asli di `posmivo-signature.png`.
- Login memakai foto kiri dan form kanan; pada ponsel foto disembunyikan agar form langsung terlihat. Logo, identitas tim, bantuan akun, dan tautan lokasi tetap terlihat.
- Nama, logo, warna, alamat, pesan struk, dan tautan lokasi disimpan di Pengaturan. Data transaksi, pajak, harga, stok, dan peran tidak diubah oleh rebranding.
- Struk baru mengambil snapshot pengaturan. Snapshot struk lama tidak ditimpa.
- Perubahan ini diverifikasi untuk aplikasi web lokal. Deployment produksi dan aplikasi Android native merupakan verifikasi terpisah.
- Sakelar menggunakan komponen `Switch` bersama: track 48 × 28px dalam area sentuh 48 × 44px, thumb bundar, status teks, dan fokus keyboard. [Hasil uji Pengaturan](settings-verification.md) mencatat bukti dan batasnya.

- [Verifikasi revisi visual](ui-reference-review.md) mencatat tes sesi redesign sebelumnya.
- Penulisan dokumentasi ini tidak mengubah UI. Pemeriksaan dokumentasi PASS: nilai token dibandingkan dengan CSS, status persetujuan dan batas pengujian disebutkan, serta tidak menyimpan kredensial.
