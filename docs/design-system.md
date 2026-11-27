> **Status: Arsip Historis (Digantikan).** Dokumen ini merekam fondasi lama sebelum migrasi ke sistem **Velodrome** (Light, Dark, dan System). Gunakan [DESIGN.md](../DESIGN.md), [design-system/foundations.md](../design-system/foundations.md), [design-system/design-tokens.md](../design-system/design-tokens.md), dan [design-system/components.md](../design-system/components.md) sebagai satu-satunya acuan aktif.

# Posmivo Design System (Arsip Historis 12 Nov 2026)

Status: fondasi resmi 12 November 2026. Menggantikan acuan sebelumnya; penyesuaian halaman lama di bawah tetap berlaku sampai tahap modernisasi halaman tersebut selesai.

Identitas: Minimal Premium POS. Permukaan netral bertingkat tone, satu aksen hijau Posmivo, font sistem, elevasi halus, komponen membulat, ramah sentuh, dan bahasa Indonesia yang ringkas.

Anti Slop mode during (keputusan pemilik 12 November 2026), dial ENERGY 1 / RHYTHM 2 / MOTION 1. Motif identitas: sumur foto `#F2F4F1` pada kartu menu, kontrol pil netral berjarak rapi, dan tanpa titik dekoratif di depan judul kartu atau seksi.

Dokumen ini menjadi acuan komponen dan token. [Arah desain](design-direction.md) menjelaskan konteks merek dan keputusan sebelumnya. Nilai sumber berada di `apps/web/app/design-tokens.css`; perilaku komponen bersama berada di `components.tsx`, `feedback.tsx`, dan `ui-illustration.tsx`. Jangan membuat nilai tandingan per halaman.

## Acuan resmi

| Peran | Acuan | Cara dipakai |
| --- | --- | --- |
| Fondasi UX | Apple Human Interface Guidelines | Hierarki, adaptivitas, target sentuh 44px, fokus, kontras, reduced motion dan transparency |
| Design system UI utama | [Astryx](https://astryx.atmeta.com/) | Nama token semantik, skala bentuk, elevasi, jarak, motion, dan anatomi komponen. Paket Astryx tidak dipasang; komponen dibangun sendiri dengan CSS Posmivo agar elemen native, tes, bridge Android, dan cache offline aman |
| Ikon | [Lucide](https://lucide.dev/) (`lucide-react`) | Ikon fungsional saja |
| Grafik | [Recharts](https://recharts.org/) | Grafik Ringkasan dan Laporan, dimuat dinamis |
| Motion | [Motion](https://motion.dev/) (`motion/react`) | Perpindahan lapisan, dengan `MotionConfig reducedMotion="user"` |
| Standar kualitas | [Anti Slop](https://github.com/miqdadbadjuber/anti-slop) | Hard Gate, Purpose-Gate, dan Delivery Gate PASS/FAIL di setiap tahap |

Tidak ada acuan sekunder lain. Referensi tampilan POS pemilik 11 November 2026 dipakai sebagai acuan kualitas visual, bukan fitur atau data.

## Sumber Apple

- [Layout](../.agents/skills/apple-design/references/hig/layout.md) dan [Designing for iPadOS](../.agents/skills/apple-design/references/hig/designing-for-ipados.md): adaptasi berdasarkan ruang, orientasi, sentuhan, keyboard, dan trackpad.
- [Materials](../.agents/skills/apple-design/references/hig/materials.md), [Sidebars](../.agents/skills/apple-design/references/hig/sidebars.md), dan [Toolbars](../.agents/skills/apple-design/references/hig/toolbars.md): pemisahan lapisan fungsional dari konten.
- [Typography](../.agents/skills/apple-design/references/hig/typography.md), [Color](../.agents/skills/apple-design/references/hig/color.md), dan [Accessibility](../.agents/skills/apple-design/references/hig/accessibility.md): keterbacaan, kontras, dan target interaksi.
- [Motion](../.agents/skills/apple-design/references/hig/motion.md): animasi singkat, bermakna, dan menghormati reduced motion.

## Aturan pemakaian pustaka

- Astryx: nama token di `design-tokens.css` (`--color-accent`, `--color-background-card`, `--color-success-muted`, dan sejenisnya) adalah alias ke nilai Posmivo. Komponen ditulis memakai alias ini. Tidak memasang `@astryxdesign/*`, `reset.css`, atau StyleX.
- Lucide: ukuran 20px, garis 1,75. Setiap ikon mendampingi label atau memiliki `aria-label`; ikon dekoratif tanpa fungsi tidak dipakai (alasan tertulis untuk R-04 Anti Slop). Impor per ikon.
- Recharts: hanya di Ringkasan dan Laporan melalui import dinamis. Satu garis aksen, area gradien 12% ke 0%, grid tipis. Kontrol keyboard dan output nilai yang sudah ada tetap dipertahankan.
- Motion: hover dan tekan memakai CSS transition. Motion untuk drawer, sheet, toast, dan masuk/keluar item keranjang. Durasi 120 sampai 240ms. Animasi tidak mengatur kapan `<dialog>` terbuka atau tertutup.
- Elemen native (`button`, `select`, `input`, `dialog`, `table`) tidak diganti; class dan atribut yang dipakai bridge Android (`dialog[open]`, `[data-print-target]`, `.printerBridgeHeading`, `.badge`) tidak diubah.

## Warna menurut fungsi

| Fungsi                   | Token / nilai                          | Penggunaan                                    |
| ------------------------ | -------------------------------------- | --------------------------------------------- |
| Aksi merek               | `--primary`, default `#294B38`         | Aksi utama, pilihan aktif, garis grafik       |
| Aksi di atas warna merek | Putih                                  | Teks tombol utama                             |
| Pilihan halus            | `--primary-soft`, default `#EDF3EF`    | Pilihan kategori, tab, dan navigasi           |
| Kanvas                   | `--color-background-page`, `#F4F5F3`   | Latar halaman                                 |
| Area kerja               | `--color-background-workspace`, `#F8F9F7` | Kolom kerja di belakang kartu putih        |
| Sumur                    | `--color-background-well`, `#F2F4F1`   | Latar foto, kontrol di panel putih, stepper   |
| Permukaan                | `--color-background-surface`, putih    | Panel, form, tagihan                          |
| Permukaan sekunder       | `--color-background-subtle`, `#F0F2EF` | Header tabel dan kelompok pilihan             |
| Teks utama               | `--color-text-primary`, `#1F2420`      | Judul, angka, label penting                   |
| Teks sekunder            | `--color-text-secondary`, `#616862`    | Penjelasan dan metadata                       |
| Border dekoratif         | `--color-border-subtle`, `#E9ECE8`     | Pemisahan baris; panel dipisah oleh tone      |
| Border kontrol           | `--color-border-control`, `#858D86`    | Input dan kontrol yang memerlukan batas jelas |
| Sukses                   | `#126652` di atas `#EDF9F5`            | Pesanan dibayar, penyimpanan berhasil         |
| Kritis                   | `#AF3030` di atas `#FFF2F2`            | Gagal, hapus, dibatalkan                      |
| Perhatian                | `#775013` di atas `#FFF5DF`            | Pesanan disiapkan atau perhatian stok         |
| Netral aktif             | `#3B4540` di atas `#EEF0ED`            | Status berjalan/aktif agar tidak terbaca Lunas |
| Tag kategori             | `--tag-1` sampai `--tag-5`             | Tag kategori di kartu menu, warna tetap per nama |
| Aksen ilustrasi          | `#E9DFC9`                              | Kertas/kemasan pada ilustrasi dekoratif       |

Warna merek dari Pengaturan tetap mengalir melalui `brandTheme`. Nilai aksi yang terlalu terang digelapkan agar label putih terbaca. Warna status tidak mengikuti perubahan merek. Status selalu memiliki teks; warna saja tidak cukup.

## Tipografi

Stack font sistem digunakan agar antarmuka terasa native dan memuat tanpa unduhan font. macOS dan iPadOS memakai San Francisco melalui `-apple-system`; Windows memakai Segoe UI; Android memakai Roboto. Posmivo tidak menyematkan atau mendistribusikan font milik Apple.

| Gaya          | Ukuran            | Bobot | Pemakaian                            |
| ------------- | ----------------- | ----- | ------------------------------------ |
| Heading       | 24–28px responsif | 500   | Judul halaman                        |
| Section title | 20px              | 500   | Grafik, tagihan, kelompok pengaturan |
| Body          | 16px              | 400   | Isi dan input                        |
| Action        | 15–16px           | 500   | Tombol dan pilihan                   |
| Small         | 14px              | 400   | Label, baris tabel                   |
| Caption       | 13px              | 400   | Metadata yang tetap perlu dibaca     |
| Badge         | 12px              | 500   | Badge status dan tag kategori        |
| Metric        | 28–38px           | 400   | Angka utama dengan tabular numerals  |

Bobot hanya 400 dan 500; kesan ringan datang dari ukuran dan tone, bukan huruf tebal. Label tidak memakai huruf kapital penuh atau tracking lebar. Nominal dan jumlah rata kanan bila dibandingkan dalam kolom; metadata tidak bersaing dengan angka utama. Struk cetak memiliki skala khusus yang disesuaikan lebar kertas, bukan dipaksa mengikuti layar.

## Spacing dan bentuk

Skala jarak: 4, 8, 12, 16, 24, 32, 48px. Basisnya 8px; 4/12px digunakan untuk relasi rapat seperti ikon dan teks. Gunakan 16px untuk elemen dalam kelompok dan 24px untuk memisahkan kelompok keputusan.

| Bentuk  | Radius | Pemakaian                                                     |
| ------- | ------ | ------------------------------------------------------------- |
| Thumb   | 12px   | Foto di dalam kartu, thumbnail keranjang                      |
| Card    | 16px   | Kartu menu, kartu KPI, kartu tagihan                          |
| Panel   | 24px   | Panel keranjang, panel data, dialog                           |
| Control | 999px  | Semua kontrol satu baris: input, select, filter, tombol, header tabel, badge |
| Circle  | 50%    | Avatar dan tombol ikon                                        |

Keputusan pemilik 11 November 2026: semua kontrol satu baris berbentuk pill. Variasi radius tetap dijaga pada kartu (16px) dan panel (24px), sehingga keputusan ini tidak melanggar R-11 Anti Slop.

Bidang dipisahkan oleh tone, bukan garis. Kartu tanpa bayangan atau `--shadow-card`. Bayangan `--shadow-float` hanya untuk drawer, dialog, dropdown, dan toast. Material kaca hanya untuk satu sampai dua lapisan mengambang dengan fallback solid saat reduced transparency. Tombol tidak diberi bayangan.

## Komponen dan state

- Tombol utama memakai isi warna merek. Tombol sekunder memakai batas dan label jelas. Satu aksi paling penting dalam konteks kerja mendapatkan penekanan tertinggi, seperti Bayar pada tagihan atau Simpan di form. Semua tombol satu baris berbentuk pill; bar CTA Bayar penuh lebar mengikuti sudut bawah panel keranjang.
- Tombol default setinggi minimal 48px. Tombol ikon dan aksi tabel minimal 44 × 44px. Kontrol jumlah tidak diperkecil hanya karena berada dalam keranjang.
- Hover memberi perubahan permukaan, press memberi respons singkat, selected memiliki batas tegas, focus menggunakan outline 3px. Disabled tetap tidak dapat diaktifkan. Tablet tidak bergantung pada hover untuk menemukan tindakan.
- Input memakai label tetap, border kontrol, tinggi 48px, dan font 16px. Placeholder memberi contoh format, bukan menggantikan label. Error terhubung ke isian dan muncul dekat sumber masalah.
- Input uang memakai petunjuk keypad angka pada tablet/ponsel. Kasir cukup mengetik digit, lalu titik pemisah ribuan ditambahkan otomatis, misalnya `25000` tampil sebagai `25.000`. Nilai yang dikirim tetap `25000`. Biaya per satuan bahan menerima koma desimal sampai empat angka, sesuai presisi penyimpanan. Pergerakan kas memakai pilihan Kas masuk/Kas keluar, sehingga nominal selalu diisi positif dan sistem menentukan tandanya. Pilihan ini menghindari kebutuhan tombol minus pada keypad tablet. Kontrol memakai token input yang sama dan tidak menambahkan panel atau teks bantuan berulang.
- Switch, dropdown outlet, tab, dan pilihan jenis pesanan mengikuti token yang sama di semua halaman. Tab dan kategori aktif tetap terbaca saat hover/focus terjadi bersamaan.
- `SummaryCard` adalah metrik pasif: ikon relevan, label, angka, dan satu keterangan/perbandingan. Laporan dan Shift memakai radius medium 18px. Ringkasan mengikuti referensi pemilik 30 Oktober dengan radius panel 22px dan ikon berwarna lembut; konten serta komponen dasarnya tetap sama. Jangan menambahkan hover atau menu titik tiga yang menyiratkan aksi yang tidak tersedia.
- Dropdown native memakai radius kontrol pill (`--radius-control`); pemicu outlet dan pemilih jenis pesanan juga pill karena berfungsi sebagai kontrol satu baris. Semua kontrol menyisakan ruang chevron 18px dari kanan dan tinggi minimal 48px. Kartu dan item memakai `--radius-card` 16px, thumbnail/well foto `--radius-thumb` 12px, panel dan dialog `--radius-panel` 24px. Pembulatan mengikuti fungsi, bukan memaksa semua elemen menjadi bentuk yang sama.
- Stepper jumlah keranjang berupa satu kelompok pill dengan tombol tambah/kurang 44×44px, tanpa dua lingkaran berbingkai terpisah. Thumbnail 56px, nama dan total berada pada satu header; harga satuan hanya muncul jika jumlah lebih dari satu.
- Setiap baris menu memiliki aksi Catatan. Catatan berlaku untuk semua porsi pada baris itu, maksimal 300 karakter. Tambahan menu yang sama tidak bergabung otomatis ke baris yang sudah memiliki catatan. Catatan seluruh pesanan tetap terpisah untuk instruksi kemasan/pesanan umum. Catatan per item tersimpan, terlihat pada detail, serta struk dan tiket barista.
- Ikon antarmuka memakai bidang 24px dan kontur 1,75px. Ikon metrik ringkas boleh 16px pada ponsel, sementara area sentuh tombol tetap minimal 44px. Ikon penjualan, struk, rata-rata, dan kantong biaya membedakan empat metrik tanpa dekorasi tambahan.
- Tile menu memakai well foto 4:3 dengan `--radius-thumb` 12px, nama yang jelas, harga `tabular-nums`, dan tag kategori berwarna dari pasangan `--tag-1`..`--tag-5`. Warna dipetakan dari urutan kategori sehingga tiap kategori selalu mendapat warna yang sama. Nama boleh membungkus dua baris. Foto bukan ilustrasi placeholder yang menyerupai produk nyata.
- Halaman Kasir: pencarian berupa pill berikon `Search` di depan; kategori berupa deret chip pill tanpa ikon; tombol tambah pada kartu berupa lingkaran `--primary-soft` 32px sebagai penanda visual (area sentuh kartu tetap seluruh kartu 44px+). Panel keranjang beradius 24px, daftar item berada dalam well lembut dengan kartu putih per baris, subtotal memakai garis putus-putus, dan CTA bayar berupa bar penuh yang menempel di bawah panel dengan tinggi 52px.
- Tabel memakai header netral, pembatas baris, padding sel 16px, dan tindakan yang mudah disentuh. Tabel lebar bergulir di dalam panel. Riwayat bahan tetap berada pada tab utama Persediaan.
- Detail sekunder dibuka melalui disclosure atau dialog. Informasi yang dibutuhkan untuk memesan atau membayar tetap langsung terlihat.

## Grid ringkasan kedai

- Filter periode berada di samping tombol grafik dan ekspor CSV, dengan pemicu `DateRangePicker` tunggal (preset Hari ini / 7 hari / 30 hari serta rentang khusus hingga 90 hari) dan chip pembanding di sebelahnya.
- Grafik selalu tersedia secara default dan dapat disembunyikan sementara melalui switch `Tampilkan grafik` sesuai [06Ringkasan.webp](references/posmivo-primary-ui/06Ringkasan.webp). Panel kosong menjelaskan belum adanya penjualan sesuai data. Metrik Penjualan / Tagihan / Laba dipilih melalui combobox grafik. Ketuk atau keyboard menampilkan tanggal, titik sorot, dan nilai asli; rincian harian tetap tersedia sebagai tabel rata kanan.
- Desktop dan tablet landscape di atas 900px memakai grafik di kiri dan menu terlaris di kanan, diikuti aktivitas dan kondisi kedai. Pada 900px ke bawah, urutan visual memprioritaskan kondisi kedai, grafik, aktivitas, lalu menu terlaris. Setiap panel memakai grid area tersendiri. KPI empat kolom berubah menjadi dua kolom pada ukuran ini.
- KPI tetap memakai SummaryCard, kini radius 16px tanpa bayangan. Semua ikon metrik memakai satu identitas: well bulat `--primary-soft` dengan garis `--primary-deep`, karena hanya ada satu aksen. Status naik/turun tetap hijau/merah dan disertai teks/panah. Grafik memakai `--primary` untuk kurva dan `--color-border-subtle` untuk grid; tidak ada warna grafik lokal lagi. Aksi utama tetap hijau Posmivo.
- Jarak judul–deskripsi panel 4px; keduanya dalam satu kelompok agar tinggi kontrol kanan tidak menambah jarak. Keterangan Hari ini belum lengkap tidak ditampilkan. Jarak antarpanel 24px, panel solid, radius 24px (`--radius-panel`) tanpa bayangan, tanpa titik dekoratif di kiri judul kartu atau seksi. Pada tablet landscape sempit, growth dan pembanding ditumpuk seragam. Aktivitas maksimal lima baris dengan ikon jenis pesanan, meja/pelanggan/waktu, status dan total. Setiap aktivitas membuka dialog rincian pesanan, bukan tab struk. Menu terlaris hanya tiga teratas, dengan peringkat, foto, kategori dan jumlah porsi; tanpa progress bar dan tanpa input pencarian internal kartu.
- Kondisi kedai mengikuti data aktual. Shift lama/belum dibuka, stok menipis dan menu belum siap tidak boleh diberi label semua sistem siap. Tiga bagian memakai ikon, judul, tindakan dan deskripsi yang seragam; dot hanya pada label Perlu perhatian, dengan pulse halus yang dinonaktifkan saat reduced motion. Pil status shift (`ShiftStatusPill`) tetap tampil ringkas di top bar sesuai [06Ringkasan.webp](references/posmivo-primary-ui/06Ringkasan.webp), sementara rincian shift dan aksi kas tetap berada di panel kondisi kedai. Jangan membuat progress stok buatan dari data yang hanya menyatakan ada/tidaknya peringatan. Ikon tiga bagian memakai Lucide `Clock`, `Boxes`, dan `ClipboardList` (`stroke-width` 1.75).

Implementasi dan bukti tablet: [Ringkasan sesuai referensi 30 Oktober](SUMMARY_REFERENCE_2026-10-30.md).

## Meja dan tamu di kasir

Penyesuaian lokal 30 Oktober: Daftar menu dan Tagihan aktif memakai pemilih tampilan di atas katalog, dengan jumlah tagihan selalu terlihat. Daftar tagihan menggantikan katalog dalam panel kiri; keranjang tetap di kanan dan tidak dibersihkan ketika berpindah. Daftar tagihan bergulir mandiri. Kartu memuat meja/pelanggan, durasi sejak created_at asli, jumlah item, total/sisa dan tindakan. Durasi diperbarui setiap menit tanpa request API tambahan; perubahan item tidak mereset durasi. Tambah menu dan Bayar berada pada baris utama, Diskon/Cetak/Batalkan pada baris kedua, target minimal 44px. Belum dirilis; [rincian dan bukti](OPEN_BILLS_2026-10-30.md).

- Untuk makan di sini, dua pemicu ringkas berada di atas daftar pesanan: meja dan jumlah tamu. Ikon meja/orang membedakan dua konteks, chevron menandai dialog pemilihan. Tinggi kontrol 48px menjaga penggunaan tablet tanpa menaruh dua form besar di footer.
- Dialog meja sepenuhnya berupa grid pilihan, tanpa input ketik. Nomor 1 sampai jumlah meja berasal dari Pengaturan, dengan nilai awal 50 sesuai keputusan operasional terbaru. Grid memakai lima kolom di tablet/desktop dan tiga kolom di layar kecil. Status tagihan aktif berasal dari API; jangan menyamakannya dengan status meja fisik kosong/terisi.
- Pemilihan meja aktif mengambil jumlah tamunya ketika berganti meja. Memilih kembali meja yang sama mempertahankan jumlah tamu yang sedang disunting. Backend tetap menerima total tamu, bukan angka tambahan.
- Dialog tamu memakai stepper, pilihan cepat 1/2/3/4/6/8, dan input 1–99. Batal, tombol tutup, dan Escape membuang perubahan yang belum disimpan. Pembaruan pilihan hanya mengubah draft; pesanan baru tersimpan saat aksi simpan tagihan dijalankan.
- Pengaturan > Meja makan di sini > Jumlah meja menerima 1–100 bilangan bulat dan berlaku untuk semua outlet. Menyimpan jumlah mengubah grid kasir setelah konteks dimuat ulang. Tagihan lama dengan nomor/nama di luar daftar tetap ditampilkan dalam kelompok tersendiri agar dapat dilanjutkan.
- Nama meja lama yang panjang memakai ellipsis hanya pada ringkasan tombol, dengan nama lengkap pada label aksesibel, tooltip desktop, dan pilihan tagihan lama dalam dialog.
- Subtotal mengelompokkan keterangan sebelum pajak/layanan tepat di bawah label. Catatan/diskon tetap disclosure, dan daftar item mendapat sisa tinggi panel yang dapat digulir.
- Bukti lokal dan batas pengujian terbaru: [verifikasi meja bernomor](cashier-numbered-tables-verification-2026-10-22.md). [Pratinjau pertama](cashier-picker-verification-2026-10-22.md) adalah riwayat sebelum pilihan nomor tetap.

## Paket operasional prioritas 1

- Nama pelanggan bersifat opsional dan berada dalam disclosure bersama catatan serta diskon. Nilai disimpan pada pesanan supaya terlihat kembali di tagihan, daftar pesanan, detail, dan struk.
- Pengaturan dapat menyimpan maksimal 20 preset diskon bernama. Setiap preset memakai nominal Rupiah atau persen 1–100; kasir memilih preset untuk menghindari input berulang, tetapi kontrol manual tetap tersedia.
- SKU menu dan bahan dibuat otomatis ketika isian SKU kosong. SKU tetap terlihat dan dapat diubah saat penyuntingan agar migrasi katalog lama tidak terganggu.
- Riwayat bahan menampilkan saldo sebelum dan saldo setelah perubahan. Nilai dihitung menurut urutan mutasi database, bukan perkiraan di antarmuka.
- Tagihan meja aktif dapat dicetak sebelum pembayaran. Dokumen diberi judul `TAGIHAN SEMENTARA`, tidak menampilkan kembalian, dan menjelaskan bahwa tagihan belum dibayar.
- Bukti lokal dan batas pengujian: [verifikasi prioritas 1](priority-1-operations-verification-2026-10-24.md).

## Pembayaran manual dan campuran

- Kasir memilih satu dari tiga metode utama: Tunai, QRIS, atau EDC. Nama penyedia hanya muncul setelah QRIS/EDC dipilih, sehingga layar awal tetap ringkas.
- Pengaturan menyimpan maksimal delapan profil pembayaran. Profil QRIS memiliki nama dan gambar kode; profil EDC memiliki nama mesin/bank. Kasir tidak mengetik nama penyedia setiap transaksi.
- Pembayaran campuran selalu terdiri dari satu porsi tunai dan satu porsi QRIS/EDC. Kasir mengisi porsi tunai; sistem menghitung sisa non-tunai dan menyamakan nilai awal uang diterima dengan porsi tersebut. Ini mencegah kembalian semu saat kontrol baru diaktifkan.
- QRIS statis tidak mengklaim nominal otomatis. Layar menampilkan nominal yang perlu dibayar dan meminta konfirmasi dana masuk. EDC meminta konfirmasi hasil mesin. Nomor referensi keduanya opsional.
- Tombol pencatatan berada setelah seluruh konfirmasi, tidak mengambang di atas isian. Dialog dapat bergulir pada tablet pendek tanpa menutupi nominal, kode QR, atau checkbox.
- Setiap alokasi disimpan sebagai baris pembayaran terpisah dengan snapshot nama penyedia. Laporan menjumlah nilai alokasi, sementara jumlah pesanan dan omzet tetap dihitung sekali per pesanan. Struk menampilkan semua alokasi.
- Warna, input 48px, target sentuh 44px, radius, notice, fokus, dan keadaan disabled mengikuti komponen bersama. Tidak ada warna khusus bank atau logo dekoratif yang mengalahkan identitas Posmivo.
- Bukti lokal dan batas pengujian: [verifikasi pembayaran prioritas 2](payment-priority-2-verification-2026-10-24.md).

## Cetak dua tujuan

- Struk pelanggan dan tiket staf adalah dua keluaran berbeda. Struk pelanggan dibuka setelah pembayaran berhasil; tiket staf dibuka ketika pesanan baru disimpan.
- Penambahan pada tagihan meja hanya mencetak item yang baru dikirim. Item lama tidak dimasukkan lagi agar dapur atau barista tidak membuat pesanan dua kali.
- Judul tiket staf dapat diatur sesuai operasi kedai. Nilai awal `TIKET DAPUR / BARISTA` mencakup kebutuhan coffee dan resto tanpa mengunci nama perangkat.
- Pengaturan otomatis tidak menggantikan akses manual. Hasil pembayaran menyediakan Cetak struk dan Cetak tiket staf; daftar tagihan meja menyediakan Cetak tagihan dan Tiket staf.
- Browser tablet dapat membuka dialog cetak secara otomatis, tetapi tidak diizinkan memilih dua printer fisik secara diam-diam. Pemilihan printer tetap dilakukan pada dialog perangkat. Cetak langsung ke printer tertentu membutuhkan mode kiosk atau penghubung printer yang sesuai dengan merek dan koneksi perangkat.
- Setiap tombol dan sakelar mengikuti target sentuh minimum 44px, fokus keyboard, warna status, radius, dan feedback bersama. Jika popup diblokir, transaksi tetap berhasil dan pengguna diarahkan ke tombol cetak manual.
- Bukti lokal dan batas pengujian: [verifikasi cetak dua tujuan](dual-print-verification-2026-10-24.md).

## Feedback

- Sukses rutin: snackbar ringkas di bawah tengah, hilang setelah 6 detik. Hover/focus menghentikan timer sementara. Tombol tutup tetap tersedia.
- Snackbar pada ponsel berada di atas ringkasan keranjang ketika bar tersebut muncul, dengan safe-area inset. Jangan menutupi aksi bayar atau pesanan terakhir.
- Error isian: pesan inline. Error halaman/section: notice persisten pada konteks terkait. Jangan mengganti kegagalan mengambil data dengan klaim bahwa data kosong.
- Saat tablet offline, hanya pembuatan pesanan atau tagihan **belum dibayar** yang dapat disimpan secara lokal. Pembayaran, refund, kas, dan stok tetap ditahan sampai koneksi kembali. Status top bar menjelaskan apakah perangkat offline, sedang mengirim pesanan yang tersimpan, atau membutuhkan tinjauan. Konflik tidak dikirim ulang diam-diam; kasir meninjaunya lebih dulu.
- Konfirmasi tindakan berisiko: judul, konsekuensi, Batal, dan label tindakan spesifik. Saat proses berjalan, aksi ganda ditahan.
- Pembayaran: hasil berhasil tetap memiliki nomor pesanan dan akses struk. Hasil belum pasti meminta pemeriksaan daftar pesanan sebelum menerima pembayaran lagi. Idempotency dan aturan backend tetap berlaku.

## Ilustrasi Posmivo

Ilustrasi Modern Soft 3D milik Posmivo (`public/images/illustrations`) dan SVG di `ui-illustration.tsx` hanya dipakai untuk keadaan kosong, gagal, offline, dan konfirmasi yang terkait fitur nyata. Tidak memakai ilustrasi orang, angka statistik, teks di dalam gambar, atau klaim produk.

| Varian      | Objek                          | Konteks                                       |
| ----------- | ------------------------------ | --------------------------------------------- |
| `welcome`   | Kopi dan daun                  | Setup kedai pertama, katalog yang belum diisi |
| `orders`    | Cangkir dan kertas pesanan     | Keranjang kosong dan daftar pesanan kosong    |
| `inventory` | Stoples kopi dan botol         | Bahan dan riwayat stok yang belum ada         |
| `search`    | Lembar menu dan kaca pembesar  | Pencarian/filter tanpa hasil                  |
| `sales`     | Lembar ringkasan dan biji kopi | Periode tanpa penjualan                       |

Bahasa visual: bidang warna datar, kontur 2px, hijau hutan, sage, dan aksen kertas hangat. Ukuran normal 160 × 112px; ringkas 112 × 78px. SVG responsif, tidak bergerak, dan `aria-hidden` karena judul serta penjelasan sudah menyampaikan maknanya.

Ilustrasi membantu pengguna mengenali konteks; teks menjelaskan penyebab dan langkah berikutnya. Tidak semua panel perlu ilustrasi. Empty state kecil pada produk terlaris tetap berupa teks. Error dan kondisi stok berbahaya memakai notice, bukan gambar lucu. Foto login biasa dan foto produk dipertahankan.

Untuk kebutuhan berikutnya, pilih varian terdekat dari komponen ini. Penambahan ilustrasi harus menjelaskan konteks baru yang belum tercakup dan mengikuti palet, ukuran, serta gaya yang sama.

## Penerapan per halaman

### Login PIN, 23 Oktober 2026

Referensi terakhir pemilik memakai dua kolom: sambutan dan foto dalam panel hijau Posmivo di kiri, logo asli serta akses pada bidang putih kanan. Ini menggantikan foto penuh sebelumnya. Tidak menyalin bingkai perangkat, carousel, warna merah atau identitas restoran pada referensi. Dial sistem tetap ENERGY 1 / RHYTHM 2 / MOTION 1.

Keypad 3 kolom memakai tombol bulat 64–76px, gap vertikal 10–12px dan horizontal 16–20px. Enam indikator tersamarkan menunjukkan progres; angka keenam memproses login tanpa memilih nama. Hapus satu/semua, keyboard fisik, feedback sedang masuk, error, dan hitung mundur tersedia. Panel/foto tidak bergerak. Tidak ada shadow atau blur dekoratif. Teks sambutan putih pada hijau solid; foto terpisah dari teks.

Pada lebar 700px ke bawah, panel sambutan/foto disembunyikan dan akses menjadi satu kolom. Ukuran 1024×768 muat penuh; layar kecil dapat scroll vertikal tanpa memotong kontrol. Email/kata sandi serta eye toggle tetap menjadi akses cadangan. Pemilik mengatur PIN melalui Tim & akses; browser menyiapkan akses outlet otomatis ketika minimal satu PIN aktif, tanpa aktivasi tablet manual. Bukti tampilan terbaru: [login dua kolom](login-split-verification-2026-10-23.md).

PIN mengikuti akun, bukan pemilihan role. Semua peran yang tersedia (pemilik, manajer, kasir, staf) memakai alur yang sama dengan izin masing-masing. PIN unik per kedai, akses browser dipulihkan otomatis untuk outlet, dan perubahan akses/pengaturan sensitif meminta kata sandi. Bukti lama tentang aktivasi tablet pada [verifikasi login PIN](pin-login-verification-2026-10-23.md) telah digantikan oleh keputusan zero-setup 23 Oktober 2026.

| Halaman         | Fondasi/komponen utama                                                                           |
| --------------- | ------------------------------------------------------------------------------------------------ |
| Login dan setup | System UI, foto kiri, label/input 48px, tombol utama; ilustrasi welcome hanya saat setup pertama |
| Ringkasan       | KPI bersama, panel netral, grafik data nyata, ilustrasi periode kosong, disclosure rincian       |
| Kasir           | Tile menu, kategori terpilih, pencarian, keranjang, stepper jumlah, ilustrasi pesanan kosong     |
| Pesanan         | Filter chip, tabel, badge, ilustrasi pesanan/pencarian kosong                                    |
| Shift & kas     | SummaryCard dengan ikon, tabel dan form bersama                                                  |
| Menu & resep    | Tabel, pencarian, form, dialog, ilustrasi katalog/pencarian kosong                               |
| Persediaan      | Tab utama bahan/riwayat, tabel, notice kedaluwarsa, ilustrasi inventaris/pencarian               |
| Laporan         | SummaryCard, filter tanggal, tabel, state data                                                   |
| Tim & akses     | Tabel, form, konfirmasi hapus, notice                                                            |
| Pengaturan      | Panel 16px, form, switch, dropdown, feedback simpan                                              |
| Jejak aktivitas | Tabel dan state data bersama                                                                     |

## Responsif dan motion

Kasir menampilkan katalog dan tagihan berdampingan selama lebarnya cukup, lalu menumpuk pada ponsel. Desktop memperbanyak kolom produk; tablet memakai kepadatan yang masih menyisakan target sentuh. Nomor meja dan jenis pesanan tetap dekat tagihan.

Grid produk Kasir memakai `repeat(auto-fill, minmax(min(100%, 170px), 1fr))` sehingga jumlah kolom mengikuti lebar panel tanpa lompatan breakpoint: 4 kolom pada 1384px, 3 kolom pada 1024px dan 600px, 2 kolom pada 768px dan 390px. Ukuran ini menjaga kartu tidak pernah lebih sempit dari 170px.

Periksa lebar 320, 390, 834, 1024, dan 1440px, termasuk potret dan lanskap tablet. Lebar dokumen harus sama dengan viewport; kategori dan tabel boleh bergulir di area sendiri. Label panjang perlu membungkus. Ruang bawah disediakan untuk bar keranjang dan safe area.

Motion 120ms untuk feedback tombol, 180ms untuk switch/chevron/snackbar, 240ms untuk toggle panel grafik (`Tampilkan grafik`), serta 420–520ms untuk sapuan klip dan kurva grafik area (`cubic-bezier(0.2, 0, 0, 1)`). Pembukaan dan perpindahan halaman serta kemunculan kartu/panel KPI dan tab tampil langsung tanpa motion agar navigasi terasa instan, tanpa `<AnimatePresence initial={false}>` yang menutupi animasi grafik di dalamnya. Token motion menjadi 0ms saat reduced motion aktif, dan preset `motion/react` jatuh ke pudar opacity tanpa sapuan klip. `prefers-reduced-motion` mematikan animasi dan perpindahan. Di React, `MotionConfig reducedMotion="user"` membungkus aplikasi untuk animasi grafik (`Ringkasan` & `Laporan`), toggle grafik, serta item keranjang Kasir (`y: 6 → 0`, keluar `x: 0 → −8`); dialog tetap dikendalikan DOM native.

## Aturan pemeliharaan

1. Ubah token lebih dahulu untuk keputusan sistem, kemudian komponen bersama. Jangan menambahkan override per halaman untuk nilai yang sama.
2. Astryx dipakai untuk token dan pola; Apple HIG untuk perilaku. Kebutuhan kerja kasir menentukan ukuran, kepadatan, dan prioritas.
3. Setiap tahap ditutup dengan laporan Delivery Gate Anti Slop. Sebelum mengirim: periksa kontras, keyboard, state loading/kosong/gagal, responsif, dan build produksi. Catat batas pengujian dengan jelas.
4. Perbarui dokumen ini dan `SESSION.md` bila keputusan sistem berubah. Jangan menyimpan password, token, cookie, atau isi konfigurasi rahasia di dokumentasi.
