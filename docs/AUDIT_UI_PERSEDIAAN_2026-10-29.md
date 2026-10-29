# Audit UI/UX Persediaan — 29 Oktober 2026

## Kesimpulan

**Masih perlu perapihan untuk operasional tablet.** Identitas visual Halmit sudah konsisten dan kontrol utama cukup besar. Hambatan terbesar ada pada penempatan tindakan penerimaan bahan, ruang daftar yang tersita toolbar, dan kepadatan riwayat. Mengganti font atau menambah dekorasi bukan prioritas.

Halaman ini seharusnya membantu tim menjawab tiga hal: bahan apa yang perlu diisi, bagaimana mencatat bahan masuk, dan mengapa stok berubah. Rekomendasi tata letak di bawah adalah penilaian desain untuk kebutuhan tersebut, bukan kewajiban mengikuti komponen native Apple.

## Cakupan dan cara pemeriksaan

- Rilis kode: main `24345c5`, halaman produksi `https://pos.43.173.41.177.sslip.io/`.
- Browser dalam aplikasi, sesi Pemilik; viewport tablet 1024×768, 768×1024, serta 1280×800 CSS px.
- Pemeriksaan Stok bahan, Riwayat bahan baku, filter Bar, Tambah bahan dan Edit bahan. Semua dialog ditutup tanpa menyimpan; tidak menambah atau mengoreksi stok operasional.
- Pengukuran langsung DOM: ukuran kontrol, lebar tabel, ukuran teks, warna dan posisi header tabel.
- Ini pemeriksaan viewport web tablet, bukan uji kenyamanan tangan pada perangkat fisik. Keyboard layar Android, TalkBack, pembesaran font sistem, dan zoom 200% belum diuji pada audit ini.

## Yang sudah baik

- Hijau identitas, permukaan terang, rounded controls dan treatment tombol konsisten dengan bagian lain Halmit. Karakter utilitas yang tenang sesuai alat kerja stok.
- Tambah bahan jelas sebagai tombol utama; Excel dibedakan sebagai aksi sekunder.
- Tab Stok bahan dan Riwayat bahan baku mudah ditemukan tanpa membuka menu halaman lain.
- Kontrol utama yang diukur tinggi 44–50 CSS px; tombol Edit 55×44, pencarian 380×50, tab 44, area 180×50. Disclosure riwayat juga 44 px.
- Teks isi tabel 14 px dan label/teks sekunder 13 px. Tidak perlu mengganti keluarga font untuk memperbaiki masalah tata letak.
- Kontras sampel teks memenuhi 4,5:1: #1F2420 pada putih 15,77:1; #616862 pada putih 5,73:1; #616862 pada #F0F2EF 5,09:1. Ini bukan verifikasi seluruh pasangan warna aplikasi.
- Pada landscape 1024 px, tujuh kolom stok masih muat: kontainer dan isi 986 px. Halaman tidak bocor bergulir horizontal.
- Footer Simpan pada formulir tetap terlihat, dialog mempunyai tombol tutup, area Bar/Dapur dan tanggal masuk tersedia.

## Temuan menurut prioritas

### 1. Tinggi — Penerimaan bahan tersembunyi di Edit

**Bukti:** tindakan baris hanya Edit. Dialog Edit mencampur nama, area, SKU, satuan, biaya, batas minimum, stok tambahan, tanggal, batch dan status. Koreksi/terbuang berada di bawah formulir yang sama.

**Dampak:** petugas yang hanya menerima kopi harus masuk ke penyuntingan master dan melewati banyak bidang yang tidak terkait. Orang baru bisa mengira Edit hanya untuk mengganti nama.

**Rekomendasi:** pisahkan tindakan **Stok masuk**, **Ubah bahan**, dan **Koreksi stok**. Stok masuk cukup memilih bahan, jumlah, tanggal diterima, serta kedaluwarsa/batch bila diperlukan. Tanggal hari ini diisi otomatis. Jangan menjadikan SKU input utama penerimaan.

**Dasar:** entering-data.md › Best practices: “When possible, offer choices instead of requiring text entry.” Modality › Best practices: “Aim to keep modal tasks simple, short, and streamlined.”

### 2. Tinggi — Toolbar mengambil terlalu banyak tinggi layar

**Bukti:** pada 1024×768, tabel stok mulai sekitar y=380, sedangkan tabel riwayat y=496. Judul, area bahan, tab, judul riwayat, uraian dan pencarian terpecah menjadi baris-baris terpisah. Riwayat hanya menyisakan ruang untuk sekitar dua baris penuh pada layar awal.

**Dampak:** banyak gulir sebelum petugas bisa memeriksa beberapa bahan sekaligus.

**Rekomendasi:** tempatkan tab di bawah judul, lalu satu toolbar berisi pencarian + Area + status/jenis. Uraian panjang riwayat dipendekkan menjadi satu kalimat dengan bantuan tambahan bila perlu. Template Excel tetap sekunder dan bisa diberi label singkat **Template Excel**. Tidak perlu menambah card KPI besar.

**Dasar:** layout.md › Visual hierarchy: “Group related items to clearly express related information or functions.” Search fields › Best practices menganjurkan scope/filter di sekitar pencarian.

### 3. Tinggi — Kolom penting terdorong keluar layar portrait

**Bukti:** stok di 768 px mempunyai kontainer 730 px dan isi 823 px; tindakan Edit berada di kanan di luar tampilan awal. Riwayat di 1024 px mempunyai isi 1070 px pada kontainer 986 px; Saldo setelah tidak terlihat penuh. Riwayat memiliki delapan kolom. Scroll tetap tersedia, tetapi pengguna perlu menemukannya dan menggeser bolak-balik.

**Rekomendasi:** pada tablet sempit, pertahankan kolom utama **Bahan · Stok · Kondisi · Tindakan**. Minimum, biaya dan tanggal terakhir bisa dibuka pada detail. Riwayat cukup **Waktu · Bahan · Aktivitas · Perubahan · Saldo akhir**; petugas, batch dan saldo sebelumnya di detail. Gunakan nama bahan yang tetap terlihat bila scroll mendatar tetap diperlukan.

**Dasar:** lists-and-tables.md › Content: “Keep item text succinct so row content is comfortable to read.” Layout › Adaptability mengutamakan layout yang tetap dikenali saat ukuran berubah.

### 4. Sedang — Daftar panjang kehilangan konteks dan riwayat hanya 200 catatan

**Bukti:** tabel stok menampilkan 62 bahan, riwayat 200 baris tanpa paginasi. Header kolom berposisi static, bukan sticky. API mengirim maksimal 200 catatan terbaru, lalu pencarian/filter dilakukan pada hasil tersebut.

**Dampak:** setelah menggulir lama, pengguna kehilangan judul kolom. Pencarian riwayat lama bisa tampak tidak ada karena belum dimuat, bukan karena tidak pernah terjadi.

**Rekomendasi:** header tabel menetap dalam area gulir yang jelas. Riwayat memakai periode, pilihan jenis lengkap dan paginasi server. Jumlah hasil dan cakupan periode harus terlihat; jangan hanya memfilter 200 baris pertama dan menyebutnya pencarian seluruh riwayat.

**Dasar:** layout.md › Visual hierarchy dan lists-and-tables.md › Content; pilihan pagination/periode adalah penilaian kebutuhan operasional Halmit.

### 5. Sedang — Pesan kosong filter riwayat memberi kesan data belum ada

**Bukti:** memilih area Bar pada Riwayat menghasilkan “Belum ada perubahan stok” dan “Riwayat muncul setelah penerimaan bahan atau penjualan”, meskipun riwayat tersedia saat Semua area dipilih. Empty state memeriksa pencarian/jenis tetapi tidak area.

**Rekomendasi:** tulis **Tidak ada riwayat untuk area Bar** dan beri tombol **Reset filter**. Pisahkan kondisi benar-benar belum ada riwayat dari hasil filter kosong.

**Dasar:** accessibility.md › Cognitive: “Keep actions simple and intuitive.” Kejelasan pesan spesifik merupakan penilaian copy dan alur audit ini.

### 6. Sedang — Formulir belum mengelompokkan identitas dan penerimaan

**Bukti:** pesan SKU otomatis mengambil satu sel pada grid dua kolom; tanggal kedaluwarsa tampil sebelum tanggal masuk. Tanggal masuk dan uraian panjang berada pada baris sesudah stok awal/kedaluwarsa, sehingga pasangan yang berkaitan terpisah.

**Rekomendasi:** kelompok **Informasi bahan** (nama, area, satuan, biaya, minimum) lalu **Stok awal** (jumlah, tanggal masuk, kedaluwarsa, batch). Penerimaan stok harian menggunakan dialog terpisah sesuai temuan 1. Catatan SKU menjadi teks bantuan kecil, bukan pengisi satu posisi bidang. Bidang kedaluwarsa/batch tetap opsional dan hanya ditonjolkan bila dipakai.

**Dasar:** layout.md › Visual hierarchy: “Align elements to make them easier to scan, and use indentation to convey hierarchy.”

### 7. Sedang — Area bahan lama belum diatur dan tidak ada bantuan pengelompokan cepat

**Bukti:** 62 dari 62 baris bahan pada sesi audit menunjukkan Belum diatur. Filter Bar/Dapur dapat terlihat kosong sampai area dipilih.

**Rekomendasi:** tampilkan pemberitahuan ringkas **62 bahan belum memiliki area**, dengan jalan langsung ke pengaturan area. Sediakan pemilihan beberapa bahan untuk menetapkan Bar/Dapur/Bersama agar tidak perlu membuka 62 dialog satu per satu. Klasifikasi nama otomatis tidak disarankan tanpa persetujuan petugas.

**Dasar:** entering-data.md › Best practices; solusi batch adalah rekomendasi alur kerja Halmit.

### 8. Sedang — Bahan yang perlu diisi belum mudah diprioritaskan

**Bukti:** tersedia pencarian nama dan filter area, tetapi tidak ada filter Stok menipis/Habis. Jumlah stok dan batas minimum dipisah dua kolom; petugas harus membandingkan sendiri. Peringatan kedaluwarsa sudah tersedia ketika ada batch yang relevan, sehingga bukan berarti seluruh peringatan hilang.

**Rekomendasi:** tambahkan pilihan kondisi **Semua · Menipis · Habis · Kedaluwarsa**, dengan label teks yang jelas. Gunakan ringkasan kecil yang sekaligus menjadi filter, bukan card dekoratif. Stok, status dan kebutuhan isi ulang lebih penting daripada biaya per satuan pada tampilan awal.

**Dasar:** layout.md › Visual hierarchy: “Order content by relative importance.” Color › Inclusive color menganjurkan alternatif teks untuk status berwarna.

### 9. Rendah — Format angka belum mendukung pemindaian dan pecahan biaya

**Bukti:** angka stok/biaya rata kiri. Air Mineral di tabel ditampilkan Rp 2, sedangkan Edit memperlihatkan biaya satuan 1,5.

**Rekomendasi:** angka rata kanan dengan tabular numerals; satuan tampil konsisten. Biaya per g/ml mempertahankan presisi yang dibutuhkan, misalnya Rp 1,5/ml. Pindahkan biaya rinci ke detail bila ruang tabel terbatas. Ini perubahan format tampilan, bukan mengubah biaya tersimpan.

**Dasar:** typography.md › Conveying hierarchy; alignment numerik dan presisi adalah penilaian desain data pada Halmit.

## Tata letak yang direkomendasikan

1. Judul Persediaan, tindakan Stok masuk, lalu Tambah bahan/Template sebagai tindakan sekunder.
2. Tab Stok bahan / Riwayat.
3. Toolbar ringkas: Cari + Area + Kondisi (stok) atau Periode/Jenis (riwayat).
4. Daftar fokus pada nama, jumlah stok/perubahan, kondisi dan tindakan. Rincian yang jarang dipakai dibuka saat dibutuhkan.
5. Formulir penerimaan pendek dengan tanggal hari ini serta footer Simpan penerimaan yang jelas.

Urutan implementasi: temuan 1–3 → 4–6 → 7–9. Identitas visual, kontrol rounded dan footer yang sudah baik tetap dipertahankan.

## Kriteria selesai untuk iterasi berikutnya

- Tindakan stok masuk dapat ditemukan tanpa memahami arti Edit master.
- Pada portrait, pengguna dapat membuka tindakan bahan tanpa perlu mencari kolom tersembunyi.
- Riwayat mempunyai cakupan tanggal yang jelas dan dapat menampilkan data di luar 200 catatan awal.
- Filter kosong dibedakan dari database kosong dan dapat direset sekali sentuh.
- Formulir membedakan master bahan dari pergerakan stok.
- Header tabel tetap terbaca setelah menggulir daftar panjang.
- Tetap lolos pemeriksaan viewport 768×1024, 1024×768 dan 1280×800; uji keyboard/touch fisik dilakukan sebelum menyebutnya lulus UAT tablet.

## Referensi dan bukti

Prinsip HIG digunakan sebagai fondasi keterbacaan dan hierarki, bukan kewajiban mengganti Android/web dengan komponen iOS.

- Apple HIG Layout › Visual hierarchy / Adaptability — https://developer.apple.com/design/human-interface-guidelines/layout
- Apple HIG Accessibility › Vision / Mobility / Cognitive — https://developer.apple.com/design/human-interface-guidelines/accessibility
- Apple HIG Lists and tables › Content — https://developer.apple.com/design/human-interface-guidelines/lists-and-tables
- Apple HIG Entering data › Best practices — https://developer.apple.com/design/human-interface-guidelines/entering-data
- Apple HIG Modality › Best practices — https://developer.apple.com/design/human-interface-guidelines/modality
- Apple HIG Typography › Ensuring legibility / Conveying hierarchy — https://developer.apple.com/design/human-interface-guidelines/typography
- Apple HIG Color › Inclusive color — https://developer.apple.com/design/human-interface-guidelines/color
- Apple HIG Search fields › Best practices / Scope bars and tokens — https://developer.apple.com/design/human-interface-guidelines/search-fields
- Source UI: `apps/web/app/stock.tsx` (Inventory, form, filter kosong); styles tabel `apps/web/app/styles.css`; batas riwayat `apps/api/src/modules/catalog.ts:298`.
- Screenshot privat: workspace proyek `outputs/inventory-audit-20261029/`: stock-1024x768, stock-768x1024, stock-1280x800, history-1024x768, history-768x1024, history-filter-empty, form-1024x768.

Audit ini hanya menambah dokumen hasil pemeriksaan. Kode aplikasi, data persediaan, pemetaan area dan konfigurasi produksi tidak diubah.

## Tindak lanjut

Perbaikan yang diizinkan pengguna dan keputusan hanya dua area dijelaskan dalam [catatan implementasi](INVENTORY_REDESIGN_2026-10-29.md). Penilaian di atas merekam kondisi sebelum perbaikan, bukan kondisi rilis baru.
