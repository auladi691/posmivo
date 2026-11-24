# Audit operasional dan UI tablet — 28 Oktober 2026

## Keputusan sementara

Alur inti sudah dapat dipakai untuk demonstrasi dengan pendampingan. Belum layak diberi status lulus operasional tanpa catatan: tombol kembali Android, pemulihan keranjang, dan panel notifikasi masih membutuhkan perbaikan. Tidak ada perubahan kode aplikasi atau deployment dalam audit ini.

Pengujian memakai APK Android di emulator Android Studio, bukan tablet fisik. Hasil emulator tidak membuktikan koneksi Bluetooth/LAN, hasil kertas, ketahanan baterai, maupun kenyamanan sentuhan tangan di tablet asli.

## Lingkungan dan metode

- Repository `main` pada awal audit: `932f17e`.
- APK terpasang: `com.coffeeshop.pos`, versi 0.2.1, version code 3; UI dari production InstaBox.
- AVD: `Posmivo_POS_Tablet_API_35`, Android 35, landscape 1920 × 1200, density 240 (sekitar 1280 × 800 dp; tinggi web berkurang karena system bars).
- Pemeriksaan tambahan: ukuran layar emulator 1536 × 1152 pada density yang sama, sekitar 1024 × 768 dp. Ukuran sudah dikembalikan ke awal.
- Pengoperasian lewat ADB dan accessibility tree, disertai pemeriksaan screenshot. Node accessibility dapat melaporkan elemen di balik area clipping; keberhasilan tap tidak disimpulkan hanya dari koordinat XML.
- Transaksi uji diberi nama pelanggan dan catatan UAT. Pesanan lama dan shift outlet yang sudah aktif tidak dibatalkan atau ditutup.
- Tanggal tangkapan layar/record transaksi sebagian 27 Oktober. Jam emulator sempat tertinggal hampir delapan jam dari host/server; disinkronkan dengan `cmd alarm set-time`. Teks waktu notifikasi “dalam 8 jam” saat kondisi itu bukan bukti server membuat tanggal transaksi yang salah.
- APK memang dikonfigurasi landscape. Portrait belum didukung dan tidak ditandai lulus.

## Hasil pengujian

Status **GUI lulus** berarti tindakan dan hasil diperiksa di APK. **Preview** berarti input/perhitungan diperiksa tanpa transaksi baru. **Integrasi lulus** berarti pengujian API memakai PostgreSQL uji terpisah, bukan tindakan GUI pada production.

| Cakupan                                     | Hasil                                     | Bukti/batas                                                                                                                                                                                                                                           |
| ------------------------------------------- | ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PIN Pemilik, Manajer, Kasir, Staf, Pelayan  | GUI lulus                                 | Kelima akun dapat masuk; menu berbeda sesuai peran. Nilai PIN tidak dicatat.                                                                                                                                                                          |
| Akses Pelayan                               | GUI lulus                                 | Pesanan baru dan daftar pesanan tersedia; tidak ada menu laporan/administrasi.                                                                                                                                                                        |
| Pesanan makan di sini                       | GUI lulus                                 | Pelayan membuat Meja 25, dua tamu, pelanggan UAT, dua item, catatan pesanan dan catatan Americano.                                                                                                                                                    |
| Pesanan bawa pulang                         | GUI lulus                                 | Delapan item diuji sebagai draft; transaksi terpisah satu Americano dengan diskon 10% dilunasi lewat dua pembayaran tunai.                                                                                                                            |
| Meja dan jumlah tamu                        | GUI lulus dengan catatan UX               | Pilih meja 25 dan dua tamu tanpa mengetik. Meja 1–50 tersedia; bagian akhir membutuhkan scroll.                                                                                                                                                       |
| Keranjang panjang                           | GUI lulus dengan catatan                  | Delapan item; list dapat digulir terpisah dari katalog, item terakhir dapat dicapai, tombol bayar tetap terlihat. Minus dari satu porsi menghapus item dan menghitung ulang diskon.                                                                   |
| Diskon persen                               | GUI + preview lulus                       | Draft delapan item: Rp263.800 − Rp26.380 = Rp237.420. Transaksi takeaway yang disimpan: Rp31.400 − Rp3.140 = Rp28.260.                                                                                                                                |
| Diskon nominal                              | Preview lulus                             | Potongan Rp5.000, bersih Rp258.800; input menampilkan pemisah ribuan.                                                                                                                                                                                 |
| Preset diskon                               | Preview lulus                             | Preset 17% menghasilkan potongan Rp44.846 dan bersih Rp218.954. Perubahan item menghitung ulang diskon.                                                                                                                                               |
| Split per item                              | GUI lulus                                 | Blueberry Milk Rp31.400 dibayar tunai, sisa tagihan Rp31.400.                                                                                                                                                                                         |
| Split per nominal                           | GUI lulus                                 | Rp15.700 dicatat melalui EDC BCA; sisa menjadi Rp15.700.                                                                                                                                                                                              |
| Bagi rata                                   | GUI lulus                                 | Transaksi takeaway Rp28.260 dibayar Rp14.130 pada giliran pertama, lalu Rp14.130 untuk pelunasan. Riwayat dan struk sesuai.                                                                                                                           |
| Tunai                                       | GUI lulus                                 | Nominal diterima dan kembalian nol; pembayaran masuk riwayat split.                                                                                                                                                                                   |
| EDC manual                                  | GUI lulus untuk pencatatan                | Akun BCA tersedia. Tombol bayar ditahan sampai konfirmasi; referensi UAT tersimpan. Tidak ada transaksi pada mesin EDC nyata.                                                                                                                         |
| QRIS manual + campuran                      | GUI lulus untuk pencatatan                | Pelunasan Rp15.700 terdiri dari tunai Rp7.850 dan QRIS Rp7.850. Gambar QRIS tampil, tombol ditahan sebelum konfirmasi. Tidak ada transfer dana nyata.                                                                                                 |
| Total dan struk                             | GUI lulus                                 | Rp31.400 + Rp15.700 + Rp7.850 + Rp7.850 = Rp62.800, kembalian nol; struk memisahkan Kas tunai, EDC BCA dan QRIS utama.                                                                                                                                |
| Tiket staf                                  | GUI lulus untuk tampilan                  | Item, meja, tamu, nama pelanggan dan catatan tampil; harga tidak ditampilkan. Hasil kertas belum diuji.                                                                                                                                               |
| Produksi → penyerahan                       | GUI lulus                                 | Setelah lunas, Staf menekan Siapkan lalu Tandai siap; Pelayan menekan Selesai. Staf tidak memperoleh aksi penyerahan dan Pelayan tidak memperoleh aksi produksi.                                                                                      |
| Notifikasi antarperan                       | Feed GUI lulus                            | Staf menerima pesanan baru dari Pelayan; Pelayan menerima pemberitahuan Meja 25 siap disajikan. Diperiksa dengan pergantian akun, bukan dua tablet bersamaan.                                                                                         |
| Suara/notifikasi sistem                     | Toggle GUI lulus; audio/background belum  | Ikon berubah dari bisu menjadi aktif setelah tap, kemudian dikembalikan ke bisu. Bunyi terdengar dan notifikasi Android background belum dibuktikan. Browser Notification API tidak tersedia pada WebView ini sehingga tombol perangkat tidak tampil. |
| Shift saat ini, riwayat, detail, form tutup | GUI terbaca; integrasi lulus              | Shift aktif lama diperiksa tanpa ditutup. Buka shift, kas, pembayaran, refund, rekonsiliasi dan tutup diuji melalui database uji.                                                                                                                     |
| Laporan                                     | GUI + integrasi lulus untuk cakupan diuji | Manajer/Pemilik dapat membuka laporan dan periode mingguan; ringkasan, grafik dan sumber pembayaran tersedia. CSV/XLSX diverifikasi oleh tes integrasi. Semua kombinasi filter GUI belum dijalankan.                                                  |
| Navigasi sesudah optimasi                   | Berfungsi dengan catatan                  | Modul dapat dibuka, sesi bertahan saat app dibuka kembali. Perubahan status masih menampilkan loading yang mengganti seluruh tabel. Tidak ada klaim angka FPS atau durasi render yang diukur.                                                         |
| Ukuran teks Android 130%                    | Temuan                                    | Teks web tidak membesar dan keranjang draft hilang saat Activity dibuat ulang. Font scale dikembalikan ke 1.0.                                                                                                                                        |
| Dua printer otomatis                        | Integrasi lulus; hardware belum           | Tes antrean menguji dua tujuan, claim, complete dan idempotensi. Tidak ada printer fisik tersambung.                                                                                                                                                  |

## Temuan prioritas

### P1 — selesaikan sebelum operasional

1. **Keranjang draft hilang saat Activity Android dibuat ulang.** Setelah keranjang delapan item dikurangi menjadi tujuh, perubahan pengaturan ukuran teks Android memuat ulang APK; keranjang kembali nol. Simpan draft per pengguna/outlet/perangkat dan pulihkan setelah reload; hapus secara sadar setelah sukses atau keluar akun. Jangan otomatis mengirim draft. Kriteria lulus: item, catatan, pelanggan, meja, tamu dan diskon pulih setelah recreation/kill/relaunch; akun lain tidak melihat draft pengguna sebelumnya. Bukti: [sebelum](uat-tablet-2026-10-27/98-cart-minus.webp), [sesudah](uat-tablet-2026-10-27/100-font-scale-settled.webp).

2. **Tombol kembali Android keluar dari APK ketika dialog web terbuka.** Terlihat ketika membuka detail shift, menggulir lalu menekan Back: foreground berpindah ke launcher. `apps/pos/app/index.tsx` hanya menangani popup printer native dan history WebView; dialog HTML tidak masuk jalur tersebut. Buat urutan Back: tutup keyboard → dialog/picker → drawer → halaman sebelumnya → konfirmasi keluar di root bila diperlukan. Jangan menghentikan agen printer karena pengguna hanya hendak menutup dialog. Uji pula draft dan transaksi sedang diproses. Bukti: [detail tergulir](uat-tablet-2026-10-27/24-reconciliation-scrolled.webp) dan catatan reproduksi native.

3. **Panel notifikasi Pemilik/Manajer terpotong.** Enam filter membuat isi melebar; tombol tutup di sisi kanan terjepit. Tambahkan pembatas lebar anak grid/flex (`min-width: 0`, kolom `minmax(0,1fr)`), scroll hanya pada filter/list, dan pertahankan header/footer. Ada pula kebocoran selector `.topbarMeta time` yang memberi timestamp notifikasi bentuk pill tinggi; batasi selector tanggal topbar dan buat timestamp notifikasi sebagai teks kecil. Kriteria lulus: semua kontrol terlihat pada 1024 dan 1280 dp, dengan teks panjang dan seluruh filter. Bukti: [Pemilik](uat-tablet-2026-10-27/16-owner-notifications.webp), [Staf](uat-tablet-2026-10-27/45-staff-uat-notification.webp). Nama berkas tepat terdapat di indeks bukti.

4. **Alur produksi pesanan meja menunggu pelunasan.** Tiket staf dan notifikasi dikirim saat pesanan belum dibayar, tetapi UI dan endpoint `/sales/:id/fulfillment` hanya mengizinkan pesanan berstatus `paid`. Akibatnya staf menerima instruksi produksi tanpa dapat memperbarui status sebelum pelanggan membayar. Untuk restoran bayar belakangan, pisahkan status produksi dari status pembayaran. Kebijakan bayar-dahulu untuk takeaway dapat tetap terpisah. Ini rekomendasi alur operasional yang perlu diputuskan pemilik, bukan perubahan izin yang sudah diterapkan. Kriteria lulus: Pelayan buat meja → Staf proses/siap → Pelayan serahkan → Kasir lunasi, tanpa membuka akses produksi kepada kasir/pelayan.

### P2 — percepat dan rapikan pekerjaan tablet

5. **Ringkas dialog pembayaran.** Total ditampilkan berulang, lalu split, metode, akun, campuran, gambar QRIS, referensi dan konfirmasi tersusun satu kolom panjang. Header/close hilang di atas dan CTA sempat hanya terlihat sebagian. Gunakan dialog lebar dua bagian: ringkasan item/total di kiri, pembayaran di kanan; header dan footer tetap terlihat. Split menjadi pilihan tambahan, referensi opsional dapat dilipat. Konfirmasi dana wajib dipertahankan. Pada 1024 dp boleh satu kolom dengan area isi saja yang scroll. [Bukti awal](uat-tablet-2026-10-27/49-split-checkout-top.webp), [CTA terpotong](uat-tablet-2026-10-27/57-current.webp), [konfirmasi EDC](uat-tablet-2026-10-27/68-edc-validation.webp).

6. **Pindahkan akses shift ke topbar untuk peran keuangan.** Saat ini ada di Menu → Shift & kas; shift yang terbuka sejak 25 Oktober masih aktif ketika audit berlangsung. Tambahkan satu chip `Shift aktif · sejak 09.00` atau `Buka shift` di dekat lonceng untuk Kasir/Pemilik/Manajer. Tap membuka ringkasan dan tautan kelola/tutup. Shift melewati pergantian hari diberi pengingat ringan. Penutupan tetap melalui hitung kas, selisih dan konfirmasi; jangan satu tap langsung menutup. Pelayan/Staf tidak perlu chip kas. Contoh susunan: `Menu | Kasir · Posmivo | Shift aktif | Lonceng | status koneksi`. Ini penilaian desain, bukan instruksi langsung dari HIG.

7. **Jumlah item terlihat seperti ribuan.** Dua porsi tampil `2.000 item`, satu porsi `1.000 item`. API mengembalikan hasil SUM numeric sebagai string; `sales.tsx` merender `order.item_count` langsung. Normalisasi angka lalu format lokal tanpa pecahan untuk item utuh. Ini kesalahan presentasi, bukan bukti stok berkurang dua ribu. Kriteria lulus: 1/2/10 item dan kuantitas yang sah ditampilkan benar. [Bukti](uat-tablet-2026-10-27/48-cashier-active-tabs.webp).

8. **Kurangi tinggi area yang tidak dipakai untuk bekerja.** Kategori menu berupa card tinggi, banner sukses mengambil sekitar 100 dp lagi, sedangkan keranjang memerlukan ruang. Ubah kategori menjadi chip satu baris yang dapat digeser, banner sukses menjadi toast singkat dengan aksi `Lihat struk`; status cetak tetap ada di pusat notifikasi. Pertahankan subtotal dan CTA di footer. Baris keranjang boleh dipadatkan, tetapi area sentuh minus/plus tetap minimal 44–48 dp; jangan sekadar mengecilkan tombol sampai sulit ditekan. [Keranjang](uat-tablet-2026-10-27/88-long-cart-scrolled.webp), [banner sukses](uat-tablet-2026-10-27/81-paid-result.webp).

9. **Ubah hierarki daftar pesanan menurut pekerjaan.** Utamakan `Meja 25 · UAT Tablet` dan status; nomor transaksi panjang menjadi informasi sekunder. Staf/Pelayan lebih membutuhkan item, catatan, waktu dan tindakan daripada tujuh kolom keuangan. Tampilan daftar/card ringkas lebih sesuai untuk antrean produksi; Pemilik/Kasir tetap dapat membuka rincian pembayaran. Ganti label kolom `Kasir` dengan `Dicatat oleh` bila menyatakan pembuat, dan pisahkan petugas penerima pembayaran bila diperlukan. [Tablet 1024](uat-tablet-2026-10-27/115-tablet-1024-settled.webp).

10. **Nama sumber dana harus konsisten.** Riwayat split menampilkan `BCA`, sementara struk sudah `EDC BCA`. Terapkan formatter sumber dana yang sama di form, riwayat, shift, laporan dan struk. `QRIS utama` berasal dari konfigurasi lama; namanya sebaiknya disesuaikan dengan akun merchant sebenarnya melalui Pengaturan, bukan menebak bank dari gambar QRIS. [Riwayat](uat-tablet-2026-10-27/70-edc-partial-result.webp), [struk](uat-tablet-2026-10-27/83-receipt-payments.webp).

11. **Loading setelah aksi terlalu mengganggu.** Mengubah status pesanan mengosongkan tabel menjadi `Memuat data…` sampai request berikutnya selesai. `changed()` membersihkan seluruh cache; effect `useData` kemudian mengisi `null` saat cache kosong. Pertahankan data terakhir, nonaktifkan hanya baris/tombol yang sedang diproses, lalu revalidate endpoint terkait. Jangan tampilkan sukses sebelum server menerima perubahan dan jangan melakukan retry pembayaran tanpa idempotensi.

12. **Dukungan pembesaran teks belum tersedia.** `textZoom={100}` mengunci ukuran web meskipun Android font scale 1.3. Dukung pembesaran yang terukur dan reflow; uji 130% dan 200% agar label, nominal dan CTA tidak bertumpuk. Token teks tersier `#7b827c` di putih hanya sekitar 3,94:1, di bawah target 4,5:1 untuk teks kecil normal. Teks utama dan sekunder sudah memadai. Tidak perlu mengganti keluarga font dahulu; hierarki, ukuran dan kontras lebih mendesak.

### P3 — penyempurnaan setelah P1/P2

- Laporan: satu bar filter periode/outlet, tiga KPI utama, tren, sumber dana, lalu tabel rincian. Letakkan sumber dana lebih dekat dengan total; jelaskan perbedaan penjualan bersih, penerimaan pembayaran, dan uang tunai di laci. Sediakan detail ketika dibutuhkan, bukan semua metrik sekaligus.
- Picker 50 meja: kurangi pengulangan kata `Meja` pada setiap tile, gunakan grid yang cukup rapat dengan target sentuh tetap nyaman; pertahankan judul/close dan meja dipilih terlihat. Kelompok 1–25/26–50 dapat membantu. Jangan tampilkan state kosong/terisi yang tidak diminta.
- Notifikasi printer: gabungkan peringatan berulang untuk perangkat sama menjadi satu kondisi aktif beserta waktu terakhir. Bedakan sesi printer dan sesi pengguna dalam copy. Suara cukup untuk pesanan baru/siap atau masalah penting.
- Pilihan meja sesudah pesanan sukses harus eksplisit: `Tambah ke Meja 25` atau `Pesanan baru`; jangan membuat pengguna menebak apakah meja sebelumnya masih berlaku.
- Struk pelanggan sudah cukup fokus dan tiket staf menyembunyikan harga. Nama outlet/brand yang sama tampil berulang di header struk dapat dipadatkan jika pemilik setuju; alamat dan informasi pembayaran tetap dipertahankan.

## Bukti transaksi uji dan pengaruh data

- Pesanan meja yang benar-benar dibuat dan dilunasi: `M-400EA15F2481`, Meja 25, pelanggan `UAT Tablet 27Okt`.
- Item: satu Americano Rp31.400 dan satu Blueberry Milk Rp31.400; total Rp62.800.
- Pembayaran: tunai Rp31.400; EDC BCA Rp15.700; pelunasan campuran tunai Rp7.850 dan QRIS Rp7.850. Total tunai uji Rp39.250, EDC Rp15.700, QRIS Rp7.850.
- Status akhir diperiksa `Selesai`, dibuat Pelayan, diproses Staf, diserahkan Pelayan; Kasir mencatat pembayaran.
- Transaksi takeaway terpisah: `S-016A2BBC7336`, pelanggan `UAT-28`, satu Americano Rp31.400 dengan diskon 10% Rp3.140; total Rp28.260, dibayar tunai dua kali Rp14.130. Status pembayaran `paid`, produksi masih `queued`. [Struk takeaway](uat-tablet-2026-10-27/139-takeaway-receipt-totals.webp).
- Total dua transaksi simulasi Rp91.060: tunai Rp67.510, EDC Rp15.700, QRIS Rp7.850. Tidak ada uang nyata dipindahkan. Penjualan, kas shift, konsumsi stok, notifikasi dan antrean cetak terkait bertambah. Jangan menganggap nilainya omzet operasional.
- SELECT read-only production mengonfirmasi kedua total, alokasi pembayaran dan status. Masing-masing pesanan mempunyai tepat satu job staf dan satu job pelanggan, semuanya `queued`, attempts 0. Empat job UAT ini dapat tercetak ketika printer kelak dihubungkan; tinjau antrean demo sebelum uji printer fisik. Tidak ada klaim kertas sudah keluar.
- Keranjang delapan item serta diskon nominal/preset hanya draft. Shift lama tidak ditutup dan pesanan Meja 1 tidak diubah oleh audit. Saldo kas/penjualan shift lama bertambah karena kedua pembayaran UAT tersebut.
- Tidak dilakukan reset, penghapusan log, refund tersembunyi, atau perubahan akun merchant. Sertakan transaksi ini pada prosedur pembersihan data demo yang kelak disetujui pemilik.

## Pengujian integrasi yang benar-benar dijalankan

`apps/api/src/operations.test.ts` (22) dan `apps/api/src/pin.test.ts` (8): **30/30 lulus**, tidak dilewati. Vitest membuat database sementara, menerapkan migrasi, menjalankan pengujian, lalu membersihkannya. Production tidak dipakai untuk pengujian ini. Hasil mesin: [JUnit](uat-tablet-2026-10-27/integration-results.xml).

Cakupan: login seluruh peran dan pembatasan izin, PIN, shift wajib, penolakan pembayaran kurang, stok/resep/expiry, retry konkuren idempoten, refund satu kali, gabungan pembayaran, split sebagian dan diskon kategori, sumber pembayaran di ekspor CSV/XLSX, dua tujuan printer tanpa job ganda, kas masuk/keluar dan penutupan shift dengan audit.

Ini memperluas bukti yang sebelumnya mencatat 30 tes database dilewati. Tes otomatis tidak menggantikan uji sentuhan, hasil kertas atau uji dua tablet bersamaan.

## Acuan desain

Audit menggunakan Apple Design skill sebagai prinsip lintas platform; konvensi Android tetap dipakai. Acuan yang dibaca: `accessibility.md › Vision` (ukuran teks dan kontras), `layout.md` (hierarki/adaptasi), `typography.md` (keterbacaan), `color.md`, `toolbars.md › Actions`, `scroll-views.md › Best practices`, `feedback.md › Best practices`, `notifications.md › Content`, dan `cross-platform.md`. Sumber lokal berada di `.agents/skills/apple-design/references/`.

Contoh prinsip: “Support larger text sizes” mendasari temuan pembesaran teks. Usulan chip shift, kategori chip, dan tabel per peran adalah penilaian desain untuk pekerjaan kedai ini, bukan klaim Apple mewajibkan susunan tersebut.

## Gate yang masih harus lulus

1. Perbaiki P1 dan uji ulang regresi di emulator.
2. Selesaikan UAT GUI shift baru → kas → tutup pada outlet/data uji yang tidak mengganggu shift aktif; jalankan seluruh kombinasi filter laporan yang relevan. Pembayaran bagi-rata sudah berhasil diuji setelah emulator pulih.
3. Uji sound/perizinan notifikasi serta background/foreground pada tablet Android target. APK tidak boleh menjanjikan notifikasi sistem browser di WebView yang tidak mendukungnya.
4. Uji offline/reconnect dan konflik dua tablet secara bersamaan.
5. Uji dua printer fisik: pelanggan Bluetooth 58 mm dan staf LAN 80 mm; termasuk putus koneksi, kertas habis, restart, retry dan hasil kertas.
6. Backup-restore, persetujuan client, keputusan hosting berbayar di akhir, lalu reset demo satu kali dengan persetujuan eksplisit sebelum operasional.

## Kendala lingkungan akhir sesi

Emulator berhenti dan percobaan membuka kembali ditolak ketika disk Mac tinggal sekitar 687 MB. APK signed dicadangkan kembali ke `~/Downloads/Posmivo-POS-0.2.1-web.apk` dengan SHA-256 identik `ae39358d43c7c1ae12cfed867b65854ee2fd30015e3c4c25795142b6daca5bc7`. `gradlew :app:clean --offline` membersihkan output build yang dapat dibuat ulang; source, database, keystore dan APK cadangan dipertahankan. Ruang kosong menjadi sekitar 2,7 GiB. Emulator kemudian berhasil cold boot memakai renderer host, dua core dan RAM efektif 2560 MB; UAT takeaway/bagi-rata dan toggle suara dilanjutkan. Gangguan proses emulator bukan bukti aplikasi crash. Perbandingan performa sebelum/sesudah restart tidak dinyatakan setara karena konfigurasi renderer/RAM berubah.
