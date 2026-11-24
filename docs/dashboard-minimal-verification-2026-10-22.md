# Dashboard minimalis, 22 Oktober 2026

Arahan pemilik: rapikan grid dashboard dan sederhanakan filter periode, hapus switch agar grafik selalu tampil. Design Read: ringkasan operasional Posmivo bagi pemilik kedai, minimalis dan mudah dipindai, ENERGY 2 / RHYTHM 2 / MOTION 2. Anti Slop DURING mengikuti pilihan sesi.

## Hasil dan alasan

- Grid desktop mempertahankan lebar kolom utama dan pendamping dari atas ke bawah. Grafik dan pesanan mengalir bersama; kondisi kedai dan menu terlaris mengalir di sisi lain. Panel tinggi tidak memaksa baris berikutnya menyisakan ruang kosong.
- Tablet memakai area utama penuh lalu dua panel pendamping, ponsel satu kolom. Urutan DOM dan keyboard tetap sama.
- Area periode memakai latar halaman, dua baris tanggal dan satu dropdown. Panel dan switch dihapus sesuai permintaan pemilik, keterangan hari berjalan dipindahkan ke catatan bawah.
- Grafik selalu ditampilkan, dengan empty state yang sudah ada. ResizeObserver menyesuaikan viewBox ke lebar panel agar label tetap 13px.
- Padding, judul panel, dan jarak memakai token Posmivo. Aksi operasional sekunder tampil sebagai tombol teks berukuran minimal 44px agar tidak menyaingi Buka kasir.

## Bukti

- 40 tes web lulus, termasuk perhitungan periode, pembanding nol/negatif, grafik aktual dan kondisi penjualan kosong.
- Typecheck dan build web lulus. Diff check lulus.
- Browser: ganti periode ke 30 hari, grafik tetap terlihat dan jumlah switch nol. Pilih metrik pesanan lalu buka rincian, terdapat 30 baris tanggal. Enter menutup rincian. Dikembalikan ke 7 hari/Penerimaan.
- Lebar 1440, 834, 390, 320px: tidak ada overflow horizontal dokumen. Lebar grafik masing-masing sekitar 835, 696, 324, 254px; label tetap 13px.
- Screenshot tablet penuh diperiksa. Screenshot 320px memperlihatkan tanggal, pembanding, dan dropdown yang membungkus dengan jelas.
- Console akhir tanpa error. Tidak ada data bisnis yang ditulis. Viewport dikembalikan ke ukuran browser normal.
- [Pratinjau lokal](dashboard-minimal-period-2026-10-22.jpg).

## Delivery Gate Anti Slop

Gate terbatas pada perubahan dashboard; laporan lengkap aturan yang sama pada [input nominal](currency-input-verification-2026-10-22.md) tetap berlaku untuk pekerjaan sebelumnya.

- Hard Gate PASS: R-02 tidak ada em dash pada copy baru; R-03 empat lebar tanpa overflow; R-17/R-18/R-36/R-38 metrik tetap data API aktual, tidak ada klaim atau identitas tambahan; R-23 tidak membuat aset ilustrasi/logo; R-24 tujuan navigasi yang ada tetap sama.
- Hard Gate PASS: R-25 memakai token Posmivo yang telah dihitung kontrasnya; R-26 periode, metrik, disclosure bekerja dan switch benar-benar dihapus; R-27 empty/loading/error yang ada dipertahankan; R-28 tidak menambah FAQ; R-32 kontrol native, fokus dan Enter diuji; R-33 apply_patch/Prettier; R-34 tema terang yang disetujui dipertahankan; R-35 build dan browser diuji; R-37 direction dan dial dibaca sebelum perubahan.
- Purpose Gate PASS: R-01/R-06 warna dan Inter tetap untuk identitas/keterbacaan; R-04/R-07/R-08/R-09/R-10/R-13/R-14/R-22 tidak menambah ikon, motif, panah, badge, kaca, glow, kartu fitur, atau ilustrasi; R-12 elevasi panel tetap token tanpa shadow tambahan; R-19 tidak menambah animasi.
- Liveliness PASS: dial 2/2/2, KPI dan grafik menjadi fokus data, Buka kasir aksen utama, whitespace memisahkan kelompok, hijau dan tipografi Posmivo dipertahankan.
- Craftsmanship PASS: C-1/C-3 alasan grid/filter dicatat di atas; C-2 kontrol tersambung; C-4 responsive/empty state/keyboard diverifikasi; C-5 tidak mengarang data; R-05 layout mengikuti pekerjaan; R-11 radius token; R-15/R-16 aksi spesifik tanpa buzzword; R-20/R-21/R-29/R-30 identitas/tema/palet Posmivo tetap; R-31 alasan keputusan tertulis.

Status: lokal, belum commit/push/deploy. Pemeriksaan ini memakai browser desktop dengan viewport responsif, bukan tablet fisik. Data uji hari tanpa penjualan dicakup tes komponen; database tidak diubah untuk merekayasa keadaan kosong atau gagal.
