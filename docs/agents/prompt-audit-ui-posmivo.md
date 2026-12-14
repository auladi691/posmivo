# Prompt audit UI dan UX Posmivo

Bertindak sebagai Principal Product Designer, UX Writer, dan QA Engineer. Audit seluruh pengalaman Posmivo secara sistematis. Tujuan utamanya agar pengguna bisa mengenali lokasi, memahami informasi, dan menyelesaikan pekerjaan dengan pola yang konsisten di setiap ukuran layar. Gunakan bahasa Indonesia dalam laporan. Lakukan audit dan buat laporan saja. Simpan temuan tanpa mengubah kode aplikasi, data, konfigurasi, atau desain.

## 1. Tetapkan cakupan dari kode

- Baca AGENTS.md, apps/web/AGENTS.md, DESIGN.md, BRAND_GUIDELINES.md, design-system/ termasuk TONE_OF_VOICE.md, docs/business-rules.md, GLOSSARY.md, docs/PAKET_POSMIVO.md dan quality/. Aktifkan design-system-guardian. Gunakan Velodrome mode Terang dan token apps/web/app/tokens.css. Dahulukan kebijakan Terang yang aktif jika menemukan dokumen lama.
- Catat waktu, revisi, perubahan lokal, lingkungan, dan akun uji yang tersedia tanpa rahasia. Inventarisasi semua route, halaman yang berganti lewat state di page.tsx, navigasi per peran, tautan langsung, tab, langkah formulir, dialog, sheet, popover, toast, dan komponen bersama beserta pemakainya. Cocokkan kode dengan tampilan yang bisa dicapai. Jangan berhenti pada menu utama.
- Cakup autentikasi dan PIN, onboarding, Beranda, Pesanan, Kasir, pembayaran, struk, Shift, katalog, stok dan resep, laporan, tim, akun, profil toko, pengaturan, paket, notifikasi, bantuan, admin platform, undangan, pemesanan pelanggan, halaman kesalahan, offline dan shell Android. Periksa website publik dan katalog komponen secara terpisah bila tersedia. Tambahkan semua permukaan lain yang ditemukan.
- Buat matriks halaman × peran × paket × perangkat × keadaan. Tandai yang tidak relevan disertai alasan. Bedakan pembatasan izin dari penguncian paket. Gunakan akun dan data uji lokal. Dilarang membuat transaksi produksi, mencetak fisik, mengubah paket pelanggan, atau mengirim pesan keluar.

## 2. Periksa setiap layar dan komponen

1. Ukur margin tepi, gutter, padding, gap, baseline ikon dan teks, tinggi baris, lebar konten, jarak antarkelompok, radius, garis dan bayangan. Bandingkan computed style dengan token dan layar sejenis. Catat nilai aktual, nilai target, serta alasan bila perbedaan sesuai konteks.
2. Telaah hierarki judul, harga, angka, total, metadata dan CTA. Cari teks terpotong, angka yang bergeser, wrapping buruk, label ganda, singkatan ambigu, istilah campur bahasa, kapitalisasi, sapaan, format rupiah, tanggal, zona waktu, satuan dan pesan kesalahan. Berikan contoh teks lama dan usulan yang lebih jelas.
3. Cocokkan warna latar, teks, ikon, garis, grafik, status, focus ring dan kondisi nonaktif dengan token semantik. Ukur kontras aktual termasuk di atas ilustrasi. Periksa konsistensi keluarga ikon, ketebalan garis, rasio gambar, pemotongan wajah, logo, dan aset yang dilindungi.
4. Bandingkan tombol, input, pencarian, filter, pemilih tanggal, kartu, tabel, daftar, tabs, badge, grafik, skeleton, dialog, sheet dan navigasi dengan komponen kanonik di apps/web/components/design-system dan /dev/design-system. Telusuri duplikasi dan override hingga sumbernya. Bedakan pola bersama dari pengecualian yang diperlukan.
5. Petakan tujuan setiap menu dan jalur kembali. Periksa tumpang tindih Akun, Profil toko, Kelola toko dan Pengaturan. Uji header dan dock saat scroll, keyboard virtual, tombol kembali, safe area, perubahan orientasi, status aktif dan pemulihan fokus. Telusuri alur dari masuk hingga membuka shift, membuat pesanan uji, pembayaran simulasi dan melihat laporan tanpa menyentuh produksi.
6. Di Beranda periksa ilustrasi sampai tepi atas, keterbacaan dan tumpukan kontrol. Di Akun dan Langganan bandingkan hanya tiga paket yang ditawarkan, yaitu Free, Pro, dan Custom. Uji juga status menunggu pembayaran, masa tenggang, kedaluwarsa, dan data tidak tersedia. Identitas paket, hak akses dan status pembayaran harus dapat dibedakan.
7. Uji keadaan normal, memuat, kosong, gagal, berhasil, offline, terkunci, tanpa izin, disabled, hover, pressed, fokus dan validasi. Gunakan nama outlet dan produk panjang, nilai nol, nominal besar dan daftar padat. Catat kasus yang benar-benar diuji.

## 3. Verifikasi visual dan aksesibilitas

Gunakan BrowserOS Neo di tab milik sendiri pada aplikasi lokal. Ikuti quality/device-matrix.md, quality/theme-verification.md dan quality/browser-verification.md. Uji portrait, landscape, batas breakpoint ±1 px, zoom 200%, reduced motion, OS gelap dan preferensi tema lama saat muat ulang. Aplikasi harus tetap Terang. Periksa overflow horizontal halaman 0 px, target sentuh minimal 44 px, kontras teks 4,5:1, teks besar dan batas kontrol 3:1, urutan Tab, Escape, label aksesibel dan fokus terlihat. Bedakan emulasi dari perangkat fisik. Gunakan pemeriksaan statis untuk menemukan kandidat masalah lalu konfirmasi lewat render dan interaksi. Jangan menyimpulkan semua halaman lulus dari sampel.

## 4. Serahkan hasil yang bisa ditindaklanjuti

Simpan laporan di artifacts/ui-verification/audit-YYYY-MM-DD/ beserta matriks cakupan, tangkapan layar yang sudah bebas data sensitif, dan daftar prioritas. Cantumkan jumlah halaman ditemukan, diperiksa, terblokir dan belum diuji. Gunakan PASS, FAIL, BLOCKED, NOT TESTED atau NOT APPLICABLE per kasus dan gerbang A–H.

Untuk tiap temuan sertakan ID, keparahan, dampak pengguna, halaman dan jalur masuk, peran, paket, ukuran layar, keadaan, langkah reproduksi, bukti, aktual vs target, file dan baris sumber, komponen lain yang terdampak, usulan perbaikan terkecil, dan cara menguji ulang. Bedakan cacat terukur dari saran estetika. Gabungkan temuan yang berakar sama dan daftar seluruh pemakainya.

Prioritaskan P0 untuk risiko transaksi atau data, P1 untuk tugas utama terhambat, P2 untuk kebingungan atau pekerjaan tambahan, P3 untuk detail kosmetik. Urutkan berdasarkan dampak dan jangkauan. Akhiri dengan lima perbaikan terpenting bila ada, urutan perbaikan dari token dan komponen bersama hingga halaman, risiko regresi, dan daftar yang masih perlu diverifikasi. Jangan mengarang bukti atau memulai implementasi.
