# Kartu menu kasir mengikuti referensi foto, 14 November 2026

Perubahan lokal pada `apps/web/app/sales.tsx` dan CSS Module baru `apps/web/app/cashier-product-card.module.css`. File foto, ProductImage/fallback, API, data menu, harga, kalkulasi, state dan handler tambah/modifier tidak diubah.

- Kartu putih dengan radius token16px, kategori kiri atas, foto besar tanpa well abu-abu, nama/harga di bawah, dan tanda tambah putih rounded8px di kanan bawah. Tidak menambahkan zoom.
- Referensi berupa screenshot912px, tiga kolom dengan perkiraan lebar kartu280px. Proporsi diperkirakan sekitar1:1,05; layout Posmivo menyesuaikan ruang katalog di samping cart, sehingga ukuran CSS aktual tidak sama pada setiap viewport.
- Grid tiga kolom pada layar lebar; dua kolom pada tablet portrait/ponsel; satu kolom pada320px mengikuti batas layout lama. Tinggi minimum208px menjaga ruang untuk dua baris nama dan harga rupiah.
- Foto memakai contain, tanpa pemotongan atau distorsi. Mask gradient memudarkan bawah foto; backdrop blur4px melembutkan dasar. Lapisan putih/pastel di belakang nama menjaga keterbacaan. Tint memakai token kategori yang sudah ada, bukan palet baru.
- Tanda tambah32px adalah elemen dekoratif di dalam tombol kartu yang sama, bukan tombol kecil tersendiri. Target interaktif tetap seluruh kartu; tidak ada nested button atau perubahan workflow.

Browser: enam ukuran320×740,360×800,390×844,768×1024,1194×834,1440×900 diperiksa. Semua tanpa overflow horizontal dokumen dan tanpa kartu bertumpuk;100 kartu terdeteksi dan tidak ada kontrol zoom. Nama panjang Kopi Posmivo (Gula Aren) serta harga Rp110.000 diperiksa di ponsel; search kemudian dikosongkan. Tidak menambah item atau membuat transaksi selama verifikasi. Viewport browser dipulihkan.

Bukti ada di `../output/menu-cards-2026-11-14/`: screenshot enam ukuran, `tablet-final.png`, `phone-long-names.png`, `responsive.json`, serta log TypeScript/lint/tests/build dan `checks.json`.

Quality filter dalam scope: struktur mengikuti referensi pemilik, hanya memakai data/foto asli; ENERGY1/RHYTHM1/MOTION1. Efek pudar untuk menyatukan foto dengan kartu dan memberi ruang label; shadow kecil hanya membedakan tanda tambah. Font sistem, semantic colors, border/radius dan focus/reduced-motion existing dipertahankan. Tidak memasang Astryx atau dependency lain; komponen Posmivo dipakai sebagai presentation layer. Tidak menambahkan fitur, ilustrasi atau animasi.

Kecocokan visual bukan klaim identik100%: foto dan isi menu Posmivo berbeda dari referensi; framing bawaan masing-masing aset belum diedit. Hasil runtime dibandingkan pada tablet, ponsel dan desktop. Uji perangkat fisik, screen reader dan200% zoom belum dilakukan pada perubahan ini. Tidak commit, push atau deploy.
