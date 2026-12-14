# Sistem Layout — HalmitPOS

Dokumen ini mendefinisikan struktur grid, kontainer, spacing, dan ritme halaman HalmitPOS di seluruh rute.

## 1. Struktur Shell Utama

- **Tablet dan desktop (`>= 768px`)**: CSS Grid dua kolom (`var(--vd-sidebar-w) minmax(0, 1fr)`), sidebar mengambang `264px` (atau `80px` saat diciutkan) di kiri, area kerja kanan bergulir vertikal normal.
- **Ponsel (`< 768px`)**: Satu kolom penuh lebar dengan dock bawah pada tujuan utama. Dengan dock, halaman menyediakan ruang bawah termasuk `env(safe-area-inset-bottom)` agar item terakhir atau CTA tetap dapat dijangkau.

## 2. Header Halaman

- **Beranda (`dashboard`)**: Hero foto fluted-glass full-bleed (`/images/velodrome/hero-pos.webp`) yang melebur mulus ke `var(--vd-canvas)` di mode Terang. Kartu ringkasan pertama naik sedikit di atas gradien transisi dasar hero.
- **Halaman operasional lain** (Kasir, Pesanan, Shift & kas, Menu & resep, Persediaan, Laporan, Tim & akses, Pengaturan, Jejak aktivitas): Topbar polos `.vdTopbar` dengan judul halaman jelas dan paling banyak dua grup kontrol kanan yang relevan (status koneksi/notifikasi/shift atau aksi primer halaman).

## 3. Grid Kartu & Tabel

- **Kartu KPI & ringkasan**: Menggunakan CSS Grid cair (`repeat(auto-fit, ...)` atau 2/3 kolom terstruktur) dengan jarak konsisten `12px`–`16px` (`--space-3` / `--space-4`) antar kartu sehingga kartu terpisah rapi dan tidak menempel.
- **Katalog produk Kasir**: `grid-template-columns: repeat(auto-fill, minmax(min(100%, 170px), 1fr))` agar kartu tetap proporsional dari ponsel hingga monitor lebar.
- **Split View Kasir (`>= 960px`)**: Panel katalog/tagihan di kiri bergulir independen, panel keranjang di kanan tetap terlihat bersama ringkasan subtotal dan tombol bayar.
- **Tabel operasional**: Pada layar lebar tampil sebagai tabel dalam `.tableWrap` dengan header kapsul sticky dan padding sel lapang; pada layar sempit (`< 900px`) otomatis berubah menjadi grid kartu dua kolom tanpa overflow horizontal.

## 4. Safe Area & Viewport

### Kontrak Beranda

- Di ponsel, hero menampilkan tanggal hari ini dan sapaan dengan nama pengguna. Dua kartu kontrol sejajar, **Outlet** di kiri dan **Periode** di kanan, menumpuk di tepi bawah ilustrasi dan berada tepat di atas **Penjualan lunas**.

- Kartu utilitas: padding empat sisi `--space-5` (24 px), atau `--space-4` (16 px) di ponsel. Judul, angka, dan area plot memakai garis tepi dalam yang sama.
- Jarak dari baris kontrol terakhir header ke grid: `--space-5`. Saat kontrol membungkus, ukur dari kontrol paling bawah.
- Label nilai grafik harus muat di kedua ujung skala, termasuk teks pembanding panjang. Tempatkan keterangannya dalam alur layout; jangan menyembunyikan bagian yang meluber.
- Tinggi kartu ringkasan mengikuti isi, termasuk saat kosong. Jangan meregangkan kartu hanya karena grafik sebelah lebih tinggi.
- Saat dock tampil, area gulir Beranda berakhir sebelum baris dock. Periksa grafik saat menggulir dan saat mencapai akhir halaman; padding setelah konten terakhir saja tidak cukup.

- Viewport meta menggunakan `viewportFit: 'cover'` dan `interactiveWidget: 'resizes-content'`.
- Jangan gunakan `100vh` keras pada konten bergulir; gunakan `100dvh` atau tinggi konten otomatis (`auto`).
- Seluruh halaman wajib mempertahankan `document.documentElement.scrollWidth <= document.documentElement.clientWidth` (`0px` overflow horizontal) pada semua lebar uji.
