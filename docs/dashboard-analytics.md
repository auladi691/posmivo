# Grafik ringkasan

Revisi visual 13 Oktober: kartu angka/unit/growth dipisahkan, grafik kurva tanpa overshoot dengan area lembut, produk terlaris memakai jumlah item dari pesanan paid, toggle grafik memakai Switch bersama. Login baru memakai ilustrasi kopi SVG tanpa dependensi gambar eksternal. Zona waktu, permission, dan cakupan outlet tetap dipertahankan.

Verifikasi UI lokal: login owner berhasil, toggle lewat Space bekerja, periode dan metrik dapat diganti. Lebar DOM/scroll sama pada 390px dan 834px, tanpa horizontal overflow. Preview desktop diperiksa. Kontras growth positif 6,39:1, negatif 5,85:1, teks sekunder 5,03:1. Tablet fisik dan keyboard layar perangkat belum diuji. Gate Anti Slop: PASS untuk cakupan pengujian ini, bukan persetujuan visual final pengguna.

Ringkasan memakai pesanan berstatus paid, zona waktu outlet, dan periode 1, 7, atau 30 hari kalender. Periode pembanding adalah rentang sebelumnya yang sama panjang. Hari ini masih berjalan sehingga pembanding hari penuh tidak dimaksudkan sebagai proyeksi.

Kartu: penerimaan termasuk pajak/layanan, jumlah pesanan dibayar, laba kotor resep sebelum overhead, rata-rata penerimaan per pesanan. Growth nominal tersedia untuk seluruh kartu; persentase hanya ditampilkan jika nilai pembanding positif. Tidak ada angka demo tambahan atau klaim jumlah pelanggan unik.

Grafik dapat dipilih antara penerimaan, pesanan, dan laba kotor. Hari kosong diisi nol. Rincian tabel tersedia melalui disclosure untuk akses angka tanpa mengandalkan visual grafik.

Mengikuti arahan Clean Soft Minimalism pengguna dan Anti Slop: ikon bermakna sesuai metrik, palet identitas tersimpan, growth positif/hijau dan negatif/merah, tanpa animasi dekoratif. Tidak mengubah transaksi atau stok.

Verifikasi: production build dan typecheck lima workspace lulus. API 18 tes lulus, termasuk jumlah bucket 1/7 hari, konsistensi penerimaan hari ini, dan penolakan periode tidak didukung. Pengujian tablet fisik belum dilakukan.
