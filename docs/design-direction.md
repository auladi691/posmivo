# Arah desain antarmuka

Dokumen ini adalah acuan utama desain proyek. Terakhir diperbarui 13 Oktober 2026. Status: arah visual berasal dari pengguna; revisi implementasi terakhir masih menunggu penilaian visual pengguna, bukan persetujuan final.

Sumber arah ini adalah referensi POS yang diberikan pemilik produk pada 10 Oktober 2026. Referensi dipakai sebagai arah visual, bukan untuk disalin sebagai produk bakery.

## Karakter

Penyempurnaan 13 Oktober: dashboard tetap minimalis. Kartu cukup memuat angka,
perubahan, dan nilai pembanding; penjelasan berulang tidak ditampilkan di setiap
kartu. Grafik berdampingan dengan kondisi operasional saat ini, lalu menu terlaris
dan pesanan terbaru. Rincian harian dibuka melalui disclosure. Login memakai foto
espresso di kiri dan form terpusat di kanan, dengan kontrol tampil/sembunyikan
kata sandi. Ini memperbarui deskripsi ilustrasi login pada catatan revisi awal di bawah.

Riwayat revisi awal 13 Oktober 2026 (sudah digantikan penyempurnaan di atas): grafik pernah berdampingan dengan produk terlaris, growth kosong memakai N/A, dan login memakai ilustrasi cangkir SVG. Acuan saat ini adalah grafik dengan kondisi kedai, label "Belum terukur", serta foto espresso pada login. CSS ringkasan tetap diisolasi dalam `dashboard.module.css` agar aturan kartu halaman lain tidak menimpanya. Pada ponsel, panel pengantar dipadatkan agar form lebih cepat terlihat.

- POS yang terang, ringan, dan siap dipakai berulang kali di meja kasir.
- Prioritasnya adalah pemindaian cepat terhadap menu, tagihan, status pesanan, dan angka operasional.
- Bahasa tetap Indonesia dan memakai data operasional yang benar-benar ada di sistem.
- Clean Soft Minimalism: ruang lega, permukaan putih lembut, dan bentuk membulat yang terasa ramah tanpa membuat kerja operasional terlihat main-main.
- Dial: ENERGY 2 / RHYTHM 2 / MOTION 1.

## Sistem visual

- Biru royal `#2D71F8` adalah aksi utama dan fokus aktif.
- Hijau `#1C8370` menyatakan kondisi berhasil atau aman.
- Koral `#FC4A4A` menyatakan tindakan berisiko atau masalah yang perlu perhatian.
- Putih dan abu netral sangat muda membedakan kanvas, panel kerja, serta permukaan data tanpa efek kaca atau glow. Kanvas `#F8F8F8`, teks `#202124`, teks sekunder `#686B72`.
- Urbanist regular 400 dan medium 500 mendominasi. Judul ringkas, bukan headline besar dan tebal. Biru aksi `#205FDA` dipakai ketika ada teks putih agar lebih terbaca daripada warna swatch referensi.
- Bayangan beropasitas rendah memisahkan kartu data dan kontrol yang dapat disentuh dari kanvas nyaris putih. Bayangan lebih dalam hanya dipakai untuk checkout dan dialog, karena keduanya membutuhkan fokus tertinggi.

## Keputusan komposisi

- Halaman kasir mengikuti komposisi referensi: kategori berbentuk tile dengan ikon dan jumlah menu nyata, pencarian pill lebar, grid foto produk, panel tagihan kanan, serta tagihan meja aktif di bawah katalog. Tidak ada judul besar tambahan di atas area kerja.
- Foto menu tetap memakai produk yang sudah tersedia, bukan menggantinya dengan aset bakery dari mockup. Kategori dan harga ditampilkan di kartu kasir; SKU tetap tersedia di pengelolaan menu.
- Kartu produk digunakan karena foto, nama, harga, dan aksi tambah perlu terbaca dalam satu tatapan. Kartu data bukan dekorasi.
- Tabel dipakai untuk inventaris, pesanan, laporan, serta tim karena pengguna membandingkan beberapa nilai dalam satu baris.
- Radius 18–26px digunakan pada kartu dan permukaan utama. Input, tombol, pencarian, dan status memakai pill sesuai arahan eksplisit pemilik produk. Bayangan tipis membantu pemisahan tanpa bingkai gelap.
- Ruang antarblok dibuat lebih lapang pada desktop untuk memisahkan keputusan, lalu dirapatkan secara terukur di ponsel agar konten tidak terasa sesak atau terlalu tinggi.
- Tidak ada animasi berulang. Transisi singkat hanya digunakan untuk umpan balik fokus dan perubahan status.

## Responsif dan aksesibilitas

- Navigasi menggunakan drawer pada semua ukuran, dibuka dari tombol Menu. Dialog native menangani fokus; Escape menutup dan mengembalikan fokus ke pemicu.
- Desktop dan tablet menempatkan katalog serta tagihan berdampingan, dengan pengguliran terpisah. Ponsel menumpuk katalog dan tagihan; kategori bergulir horizontal tanpa membuat seluruh halaman melebar.
- Semua kontrol mempertahankan target sentuh minimal 44px, fokus keyboard yang jelas, teks berkontras tinggi, serta keadaan memuat, kosong, dan gagal yang dapat dibaca.

## Acuan implementasi bersama

Nilai berikut mencatat token yang ada di `apps/web/app/styles.css`, bukan tema baru.

| Bagian           | Nilai / ketentuan                                                              |
| ---------------- | ------------------------------------------------------------------------------ |
| Font utama       | Urbanist, fallback Arial / sans-serif; body 15px, line-height 1,5              |
| Bobot            | 400 untuk body, 500 untuk judul dan aksi; 600 untuk penekanan terbatas         |
| Permukaan        | Kanvas `#F8F8F8`, kartu `#FFFFFF`, garis `#E9EAEC`                             |
| Teks             | Utama `#202124`, sekunder `#686B72`                                            |
| Biru             | Referensi `#2D71F8`, aksi dengan teks putih `#205FDA`, latar aktif `#F1F6FF`   |
| Hijau            | Referensi `#1C8370`, teks status `#126652`, latar `#EDF9F5`                    |
| Merah            | Referensi `#FC4A4A`, teks status `#AF3030`, latar `#FFF2F2`                    |
| Radius token     | 16px / 20px / 26px; kartu produk 18px; kontrol pill 999px                      |
| Bayangan kartu   | `0 3px 16px rgba(30,35,45,0.025)`                                              |
| Bayangan kontrol | `0 2px 8px rgba(30,35,45,0.045)`                                               |
| Bayangan overlay | `0 16px 50px rgba(30,35,45,0.12)`                                              |
| Interaksi        | Target sentuh minimal 44px, fokus terlihat, animasi singkat dan reduced motion |

Jarak mengikuti hierarki konten: kategori dan produk memakai gap 12px; kelompok panel lebih lapang sekitar 22–24px. Tidak semua elemen diberi padding yang sama. Pada ponsel, area halaman memakai ruang horizontal 16px, dengan penyesuaian khusus katalog.

## Menjaga konsistensi saat melanjutkan

1. Baca dokumen ini dan [SESSION.md](../SESSION.md) sebelum perubahan visual. Gunakan Anti Slop sebagai pemeriksaan kualitas, bukan pengganti arah desain pengguna.
2. Gunakan token dan komponen bersama di `styles.css` serta `components.tsx`. Jangan membuat warna, font, atau bentuk tombol berbeda hanya untuk satu halaman tanpa alasan yang dicatat.
3. Pertahankan struktur kasir dari referensi. Halaman data memakai ringkasan angka, analisis yang memang tersedia, lalu tabel detail. Grafik hanya ditambahkan jika ada data dan kebutuhan nyata.
4. Pertahankan aturan resep, stok, kedaluwarsa, meja, pembayaran, dan akses ketika mengubah layout. Perubahan visual tidak memberi izin untuk mengubah aturan bisnis atau data.
5. Periksa screenshot pada desktop, tablet, dan ponsel; uji pencarian, form, drawer, fokus, serta keadaan kosong/memuat/gagal yang terdampak. Build berhasil saja tidak membuktikan kesesuaian visual.
6. Catat hasil dan batas pengujian. Perbarui dokumen ini jika pengguna menyetujui arah desain baru; jangan menyimpan panduan tandingan dengan nilai berbeda.

Mockup pengguna adalah referensi visual. File lampiran awal berada di folder sementara sistem, sehingga belum dapat dianggap arsip permanen proyek. Dokumen ini merangkum arahnya, bukan menggantikan pemeriksaan terhadap gambar asli.

## Catatan pemeriksaan

- Pengaturan warna identitas kini mengatur aksi utama, pilihan aktif, sakelar, dan bingkai logo. Warna kontrol yang terlalu terang digelapkan secara terukur agar teks terbaca. Biru di tabel token tetap palet default; identitas yang disimpan pemilik dapat menggantikannya. Warna status sukses/peringatan tidak ikut diganti.
- Sakelar menggunakan komponen `Switch` bersama: track 48 × 28px dalam area sentuh 48 × 44px, thumb bundar, status teks, dan fokus keyboard. [Hasil uji Pengaturan](settings-verification.md) mencatat bukti dan batasnya.

- [Verifikasi revisi visual](ui-reference-review.md) mencatat tes sesi redesign sebelumnya.
- Penulisan dokumentasi ini tidak mengubah UI. Pemeriksaan dokumentasi PASS: nilai token dibandingkan dengan CSS, status persetujuan dan batas pengujian disebutkan, serta tidak menyimpan kredensial.
