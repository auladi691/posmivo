# Catatan menu dan konsistensi kontrol

22 Oktober 2026. Arahan pemilik: ringkaskan tombol jumlah, buat catatan per menu, dan periksa konsistensi desain eBay Evo yang diadaptasi untuk Posmivo. Arah Posmivo dipertahankan, ENERGY 2 / RHYTHM 2 / MOTION 2, Anti Slop DURING.

## Implementasi dan alasan

- Satu kelompok stepper mengurangi jumlah garis/lingkaran, dengan tombol tetap 44×44px untuk tablet.
- Thumbnail 56px dan header nama/total membuat baris lebih ringkas. Harga satuan hanya diperlukan saat jumlah lebih dari satu.
- Catatan item bersifat opsional dan melekat pada semua porsi di baris tersebut. Menu tambahan tidak digabungkan ke baris yang sudah memiliki catatan, sehingga instruksi berbeda tetap terpisah.
- API memvalidasi trim/maksimum 300 karakter dan memakai default kosong bagi klien lama. Catatan disimpan sebagai kolom text pada order_items; modifier dan angka harga tetap memiliki struktur aslinya. Pemilihan tipe mengikuti panduan PostgreSQL yang telah dibaca.
- Detail, struk, dan tiket barista menampilkan catatan tepat di bawah item, menggunakan render teks React.
- Native select dan outlet trigger pill, KPI radius 24px, teks input 8px, panel 16px sesuai peran masing-masing dalam design system. Tidak membuat aset, tema, navigasi, atau library baru.

## Verifikasi

- API: 31 tes lulus, termasuk 19 tes integrasi dalam database PostgreSQL sementara yang dibuat/dihapus oleh suite, bukan database demo. Tes mencakup catatan panjang ditolak, klien lama memperoleh default kosong, trim, quote tidak berubah harganya, penyimpanan penjualan dengan retry idempoten, serta catatan berbeda saat menambah dan membayar tagihan meja.
- Web: 40 tes lulus. Typecheck/build API, web, database berhasil. Diff check lulus.
- Migration 0007 hanya menambah order_items.note text default kosong dan berhasil pada database lokal. Tidak menjalankan migration production.
- Browser: Catatan Blueberry Milk dibuka, disimpan sebagai `Tanpa gula, es sedikit`, langsung terlihat pada item. Menambah menu yang sama membuat baris ketiga tanpa catatan, total 98.400; baris tambahan dihapus kembali. Escape membatalkan edit. Catatan kemudian dikosongkan kembali melalui UI.
- Tombol tambah mengubah 1 menjadi 2 dengan total 62.800 dan harga satuan 31.400/porsi; kurang mengembalikan jumlah 1.
- Pada 1024/834/390/320px, seluruh tombol jumlah 44×44px, tidak ada overflow dokumen maupun horizontal di daftar item. Ponsel 320px diperiksa secara visual.
- Ringkasan, Pesanan, Shift, Menu, Persediaan, Laporan, Tim, Pengaturan, Jejak aktivitas dikunjungi. Dropdown yang tampil memiliki radius 999px. Radius kartu Penerimaan diperiksa langsung di Ringkasan dan Laporan: 24px. Pemicu outlet 52px/radius 999px, dropdown grafik 48px/radius 999px. Komponen bersama memastikan KPI Shift memakai aturan yang sama.
- Console akhir tidak memuat error. Viewport direset. Tidak membuat transaksi, pembayaran, stok atau shift demo; hanya menambah kolom database dan menguji draft keranjang yang dikembalikan ke dua item awal.
- [Stepper ringkas](cashier-compact-stepper-2026-10-22.jpg), [catatan item pada draft uji](cashier-item-notes-2026-10-22.jpg), [dropdown dan kartu](dashboard-rounded-controls-2026-10-22.jpg).

## Delivery Gate

- Hard Gate PASS: R-02 copy baru tanpa em dash; R-03 lebar 320–1024px diuji; R-17/R-18/R-36/R-38 angka aktual dan input uji ditandai, tidak ada klaim/identitas rekaan; R-23 tanpa aset baru; R-24 navigasi tetap; R-25 token merek yang sebelumnya dihitung kontrasnya dipertahankan; R-26 kontrol jumlah/catatan/validasi berfungsi; R-27 keadaan kosong/loading/error terdahulu dipertahankan; R-28 tanpa FAQ; R-32 dialog Escape/fokus bekerja dan kontrol native; R-33 edit dengan apply_patch serta generation migration standar; R-34 tema terang tetap; R-35 build, tes dan click-through tercatat; R-37 arah dan dial ditetapkan.
- Purpose Gate PASS: R-01/R-06 warna dan tipografi Posmivo tetap; R-04/R-07/R-08/R-09/R-10/R-13/R-14/R-22 tidak menambah ikon generik, motif, panah, badge, kaca, glow, kartu fitur atau ilustrasi; R-12 shadow yang ada tidak ditambah; R-19 tidak menambah animasi.
- Liveliness PASS: dial 2/2/2, menu dan total tetap fokus, satu aksi bayar menonjol, warna/Inter Posmivo dan struktur jarak tetap.
- Craftsmanship PASS: C-1/C-3 dan R-31 alasan pengelompokan, catatan serta radius dijelaskan di atas; C-2 operasi nyata; C-4 validasi/kompatibilitas/viewport/keyboard diuji; C-5 tanpa data palsu; R-05 komposisi mengikuti isi menu; R-11 skala radius fungsional; R-15/R-16 CTA spesifik tanpa buzzword; R-20/R-21/R-29/R-30 identitas, tema, palet dan adaptasi yang diminta tetap.

Batas: UI diuji pada browser desktop responsif, bukan tablet fisik atau printer. Native Android belum mendapat editor catatan baru. Belum push/deploy. Terapkan migration production sebelum deploy API agar penulisan kolom baru tersedia.
