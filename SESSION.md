# Catatan sesi POS

Disimpan: 24 Oktober 2026, zona waktu Asia/Jakarta.

## Pembayaran prioritas 2, 24 Oktober 2026

Tahap pembayaran lokal selesai: Pengaturan dapat menyimpan beberapa profil QRIS/EDC; kasir menerima Tunai, QRIS, EDC, campuran Tunai + QRIS, dan campuran Tunai + EDC pada penjualan langsung maupun tagihan meja. Setiap alokasi disimpan terpisah dengan snapshot penyedia, retry tetap idempoten, struk menampilkan semua tender, dan laporan tidak menggandakan omzet/jumlah pesanan.

Verifikasi akhir: 51 tes API dan 55 tes web lulus; typecheck, lint, dan build lima paket lulus. Browser dalam aplikasi memeriksa alur Tunai, QRIS, EDC, campuran, perhitungan sisa, dan dialog tablet. Tombol yang sempat menutupi input pada dialog pendek diperbaiki. Inspeksi tidak mengirim pembayaran baru. Migration 0012 diterapkan hanya ke PostgreSQL lokal.

Semua perubahan tetap lokal di branch `codex/local-hig-refinement`; belum commit, push, deploy, atau mengubah GitHub/Vercel/database production. Detail ada di [verifikasi pembayaran prioritas 2](docs/payment-priority-2-verification-2026-10-24.md).

## Paket operasional prioritas 1, 24 Oktober 2026

Tahap pertama dari audit operasional selesai di versi lokal: jumlah meja default dan data lokal menjadi 50, nama pelanggan opsional tersimpan bersama pesanan, preset diskon bernama dapat diatur dan dipilih kasir, SKU menu/bahan dibuat otomatis, riwayat bahan menampilkan saldo sebelum/sesudah, serta tagihan meja dapat dicetak sebelum pembayaran sebagai tagihan sementara. Migration 0011 menambah snapshot pelanggan dan diskon pada pesanan; migration hanya diterapkan ke database lokal.

Verifikasi akhir: 41 tes API lulus dengan PostgreSQL uji lokal, 54 tes web lulus, typecheck dan build lima paket lulus. Browser dalam aplikasi memeriksa Pengaturan, preset diskon, Kasir, pilihan Meja 1–50, disclosure pelanggan/diskon, Persediaan, saldo sebelum/sesudah, dan form bahan tanpa input SKU. Satu overflow editor preset pada kartu tablet ditemukan lalu diperbaiki. Tidak membuat transaksi, pembayaran, bahan, atau mutasi stok saat inspeksi; akun inspeksi sementara sudah dihapus. Detail ada di [verifikasi prioritas 1](docs/priority-1-operations-verification-2026-10-24.md).

Perubahan ini tetap lokal pada branch `codex/local-hig-refinement`. Belum commit, push, deploy, atau mengubah GitHub/Vercel/database production. Pembayaran campuran dan EDC/QRIS multi-provider kemudian diselesaikan pada paket prioritas 2 di atas; split bill dan diskon kategori masih belum diimplementasikan. Dua tujuan cetak web kini tersedia secara lokal: struk pelanggan setelah pembayaran dan tiket staf untuk item baru saat pesanan disimpan. Browser membuka dialog masing-masing; pemilihan printer fisik tanpa dialog masih memerlukan kiosk atau print bridge. Rincian ada di [verifikasi cetak dua tujuan](docs/dual-print-verification-2026-10-24.md).

## PIN zero-setup dan akses persisten, 23 Oktober 2026

Atas keputusan pemilik, browser tidak lagi perlu diaktifkan melalui akun Pemilik. Saat halaman login dibuka dan kedai sudah memiliki minimal satu PIN aktif, API menyiapkan akses outlet secara otomatis. Token outlet disimpan sebagai cookie HttpOnly; terminal database memakai `expires_at = infinity`. Batas penyimpanan cookie browser sekitar 400 hari ditangani dengan menerbitkan kembali akses secara otomatis ketika cookie hilang, sehingga tidak ada aktivasi manual atau kedaluwarsa yang terlihat oleh pengguna. Menu dan modal Akses PIN tablet dihapus. Sesi akun tetap 12 jam, PIN tetap diatur dari Tim & akses, dan lima kesalahan tetap memberi jeda 60 detik. Perubahan ini lokal saja; belum push/deploy dan migration 0010 belum diterapkan ke production.

## Tombol Kunci dihapus, 23 Oktober 2026

Atas permintaan pemilik, tombol Kunci pada header, CSS khususnya, dan auto-lock setelah 5 menit dihapus. PIN sekarang dipakai sebagai metode masuk cepat, bukan sebagai fitur penguncian layar; keluar secara sengaja tetap tersedia melalui menu. PIN tidak memiliki kedaluwarsa terjadwal dan sesi login tetap 12 jam. Catatan aktivasi 30 hari pada riwayat lama telah digantikan oleh alur zero-setup di atas.

## Login dua kolom, 23 Oktober 2026

Referensi terbaru diterapkan lokal: sambutan/foto kopi di kiri, logo dan keypad bulat di kanan dengan warna Halmit. Ponsel memakai satu kolom; PIN enam digit dan fallback email tetap. Tidak push/deploy. Detail dan bukti pengujian: [verifikasi login dua kolom](docs/login-split-verification-2026-10-23.md). Arah ini menggantikan komposisi foto penuh pada catatan PIN lama, tanpa mengubah perilaku akses.

## Integrasi lokal PIN dan diskon, 23 Oktober 2026

Branch `codex/local-hig-refinement` menggabungkan backup PIN `ea92c2f` dengan pilihan diskon `b0a3b8c` dan hotfix pembayaran `134ef08`. Pekerjaan ini hanya lokal; tidak push, deploy, atau migrasi database production. Catatan verifikasi di bagian historis berikut berlaku pada sesi masing-masing, bukan hasil uji integrasi terbaru.

Integrasi terbaru: konflik dokumentasi diselesaikan dengan mempertahankan kedua riwayat. Pemulihan draft kasir disesuaikan untuk menyimpan tipe diskon, nominal tetap, dan input persen, bukan hanya hasil perhitungannya; draft lama bernominal Rupiah tetap terbaca. Ini juga menghapus pemanggilan setter lama dan ketergantungan effect ke variabel yang belum diinisialisasi. Lima tes regresi baru mencakup draft lama, nominal baru, persen yang dihitung ulang saat subtotal berubah, validasi persen, dan nilai rusak.

Verifikasi 23 Oktober: 53 tes web lulus; 39 tes API lulus termasuk 27 integrasi pada database uji sementara PostgreSQL lokal; typecheck lima paket dan build workspace lulus (tiga paket build menggunakan cache). Browser dalam aplikasi di localhost:3000 menampilkan login PIN enam digit, keypad, logo, dan fallback email setelah reload. Tidak mengatur PIN baru atau menjalankan pembayaran nyata; alur login akun/draft end-to-end setelah merge belum diulang di browser. Redesign HIG dashboard belum diimplementasikan pada tahap penggabungan ini.

## Fitur pilihan tipe diskon (Fix Rp & Persen %)

23 Oktober 2026. Menambahkan fitur pemilihan tipe diskon pada Kasir Web: pilihan Fix (Rp) dan Persen (%). Diskon persen dihitung secara otomatis dan reaktif terhadap subtotal keranjang, dengan opsi preset cepat (5%, 10%, 15%, 20%, 50%, 100%) dan live preview nominal potongan dalam Rupiah. Nilai diskon yang dikirim ke backend tetap berupa nominal Rupiah yang dihitung di client, menjaga kompatibilitas penuh dengan API dan database live tanpa perlu migrasi schema di production. Komponen dipisahkan secara modular dalam `discount-control.tsx` lengkap dengan unit test vitest. Perubahan lokal sebelumnya diamankan di branch `feat/pin-login-backup`, dan pekerjaan ini berbasis langsung dari branch live `origin/main`.

## Login PIN otomatis dan akses tablet

23 Oktober 2026. Pemilik meminta PIN 6 digit mengenali akun tanpa memilih nama untuk semua role serta visual sesuai referensi foto penuh/panel rounded. Login web sekarang memakai foto kopi yang sudah tersedia sebagai latar, logo asli, panel putih kanan dan caption kiri, satu kolom pada ponsel. Keypad touch 56–60px memproses digit keenam, menampilkan titik tersamarkan, hapus satu/semua, loading, error dan hitung mundur. Email/kata sandi serta eye toggle tetap tersedia.

Owner mengatur/reset/hapus PIN (termasuk miliknya) melalui Tim & akses. PIN unik per kedai, Argon2id serta lookup HMAC ber-secret server; tidak menyimpan PIN mentah pada audit/idempotency. Owner mengaktifkan browser tablet 30 hari untuk satu outlet melalui Menu > Akses PIN tablet, dan dapat mencabutnya. Token tablet serta sesi disimpan oleh proxy Next sebagai HttpOnly SameSite Strict cookies, Secure pada HTTPS. PIN hanya bekerja pada tablet aktif, sesuai akun/anggota/outlet yang masih aktif. Lima kesalahan memberi jeda 60 detik pada row database yang dikunci sehingga berlaku lintas instance/proses. Kata sandi dikonfirmasi ulang untuk perubahan admin sensitif, berlaku 5 menit.

Kunci layar mencabut sesi server dan menghapus cookie; UI dikunci segera saat menunggu koneksi. Auto-lock browser setelah 5 menit tanpa aktivitas memakai aktivitas bersama antartab. Draft keranjang, jenis pesanan, meja, tamu, diskon, dan catatan dipisahkan per pengguna/outlet. Kasir masuk langsung ke Kasir. Perubahan akun mengosongkan cache dan menolak refresh lama yang terlambat. Shift tidak ditutup otomatis. Native Android belum mendapat UI PIN.

Migration 0008 menambah pin_credentials, pin_terminals dan kolom sesi; 0009 mengaktifkan RLS pada dua tabel baru tanpa kebijakan publik. Kedua migration hanya diterapkan lokal. Production belum dimigrasikan/diubah, jangan push/deploy API ini sebelum migration 0007–0009 yang diperlukan diverifikasi dan diterapkan di target production yang benar. HEAD saat pekerjaan dimulai c09047f sudah berada di origin/main; fitur PIN ini belum commit/push.

39 tes API lulus dengan PostgreSQL lokal (27 integrasi termasuk 8 skenario PIN); 42 tes web lulus, typecheck lima paket dan build lulus. Pergantian outlet tidak memperbarui bukti password; sesi email tetap kompatibel dengan operasi admin native lama. Browser membuktikan auto login owner/kasir, hak menu, draft terpisah/pulih dengan Meja 6, PIN salah, jeda 60 detik, fallback email selama jeda, eye toggle, konfirmasi kata sandi salah/batal, dan lebar 320/834/1024. Dua PIN sementara pada akun owner/kasir telah dihapus setelah pengujian; password tidak diubah. Satu aktivasi browser lokal tetap tersedia, satu aktivasi uji sebelumnya dicabut. Tidak membuat transaksi/pembayaran/shift atau mutasi stok. Atur PIN pribadi sendiri di Tim & akses sebelum memakai PIN harian. Bukti dan batas pada [verifikasi PIN](docs/pin-login-verification-2026-10-23.md).

## Status terbaru: kontrol ringkas, rounded dan catatan per item

22 Oktober 2026. Stepper keranjang menjadi satu kelompok dengan target sentuh 44px. Header item memuat nama/total, thumbnail 56px, harga satuan hanya muncul untuk jumlah di atas satu. Catatan per baris menu memiliki dialog opsional maksimal 300 karakter dan tersimpan di order_items.note melalui migration 0007. Tambahan menu yang sama memilih baris tanpa catatan, sehingga pesanan dengan instruksi berbeda tidak tergabung. Catatan diteruskan ke quote, tagihan meja, penjualan langsung, detail, struk dan tiket barista. Catatan umum tetap tersedia untuk seluruh pesanan.

Dropdown native dan pemicu outlet kini pill; SummaryCard memakai radius 24px bersama pada Ringkasan/Laporan/Shift. Input teks tetap 8px, panel 16px. Perubahan sesuai penyederhanaan yang diminta pemilik dan adaptasi Evo, bukan pemasangan library baru.

Migration lokal berhasil setelah pemeriksaan hostname localhost. 31 tes API (termasuk 19 integrasi PostgreSQL dalam database uji sementara) dan 40 tes web lulus. Typecheck/build API, web, database lulus; diff check lulus. Browser memeriksa simpan/batal catatan, pemisahan item sama, jumlah dan harga, 320/390/834/1024px tanpa overflow, tombol 44px, dropdown 48px/pill dan KPI 24px. Sembilan halaman selain kasir dikunjungi untuk pemeriksaan gaya bersama. Tidak menyimpan transaksi atau pembayaran demo; perubahan draft uji dikembalikan sehingga dua item awal tanpa catatan tetap sama. Console akhir tanpa error.

Belum commit/push/deploy. PENTING saat rilis berikutnya: terapkan migration 0007 pada database production sebelum merilis API yang menulis order_items.note. Migration menambah kolom dengan default kosong, sehingga API lama tetap kompatibel. Hanya database lokal yang dimigrasikan pada sesi ini. Bukti dan batas di [verifikasi catatan/komponen](docs/item-notes-consistency-verification-2026-10-22.md).

## Rilis GitHub, 22 Oktober 2026

Pemilik meminta commit dan push revisi meja ke branch `main` pada repository `auladi691/coffee-shop-operating-system`. Paket perubahan mencakup pemilih meja/tamu ringkas, grid Meja 1–10, pengaturan jumlah meja, validasi API, tes schema, dan dokumentasi/pratinjau. Build dan typecheck lima paket berhasil; 35 tes web serta 12 tes API nonintegrasi lulus. Sebanyak 18 tes integrasi database dilewati karena TEST_DATABASE_URL tidak tersedia.

Catatan “masih lokal/belum dipush” di bawah adalah status pengujian sebelum permintaan rilis ini. Status GitHub dan deployment harus dicocokkan dengan commit aktual setelah push; keberhasilan build lokal bukan bukti production sudah diperbarui. Tidak ada migrasi schema database yang diperlukan. Pengaturan lama menggunakan default 10 sampai disimpan melalui Pengaturan.

## Status terbaru: dashboard minimalis

22 Oktober 2026. Grid dashboard memakai dua kolom tetap pada desktop: grafik/pesanan di utama, kondisi/menu terlaris di pendamping. Aliran masing-masing kolom mengurangi ruang kosong ketika panel berbeda tinggi. Tablet menumpuk kolom utama lalu dua panel pendamping, ponsel menjadi satu kolom. Pemilik meminta area periode disederhanakan: panel latar dan switch grafik dihapus, tanggal serta pembanding ringkas di kiri dan dropdown periode di kanan. Grafik selalu tersedia, dengan empty state bila belum ada transaksi. Label SVG tetap 13px karena viewBox menyesuaikan lebar aktual. Tidak mengubah API, metrik, transaksi atau stok.

40 tes web, typecheck, build web dan diff check lulus. Browser memeriksa 1440/834/390/320px tanpa overflow dokumen, nol switch, pergantian 30/7 hari dan metrik, serta disclosure 30 baris rincian. Console akhir tanpa error. Pratinjau dan bukti pada [verifikasi dashboard](docs/dashboard-minimal-verification-2026-10-22.md). Perubahan dashboard dan input nominal masih lokal, belum commit/push/deploy.

## Riwayat: input nominal dengan keypad angka

22 Oktober 2026. Harga menu, tambahan harga, biaya bahan, diskon, uang diterima, serta nominal kas buka/tutup/pergerakan kini memakai komponen rupiah bersama. Kontrol meminta keypad angka dan menambahkan titik ribuan otomatis, sehingga `25000` terbaca sebagai `25.000`, sementara nilai yang dikirim tetap `25000`. Input angka non-uang kini juga memberi browser petunjuk keypad numeric/decimal sesuai langkahnya. Pergerakan kas memakai pilihan Kas masuk/Kas keluar; UI mengirim nominal negatif saat keluar. Biaya bahan tetap menerima empat desimal melalui koma. Format database seperti `31400.00` dibaca dengan benar. Implementasi tidak mengubah API atau data tersimpan.

Verifikasi: 40 tes web, typecheck, build web, serta diff check lulus. Browser lokal membuktikan harga lama 31.400, format 25.000, penghapusan di pemisah, validasi huruf/kosong, kas awal 500.000, dan pembayaran total 67.000 dengan uang 100.000 menghasilkan kembalian 33.000. Uang 50.000 ditolak sebelum submit. Form diperiksa pada 320px dan 834px tanpa overflow, input setinggi 50px, Escape menutup, console tanpa error. Tidak menyimpan menu, shift, transaksi, atau pembayaran; dua item keranjang yang sudah ada dipertahankan. Keypad perangkat fisik belum diuji. Native Android belum diubah. Perubahan nominal masih lokal, belum commit/push/deploy. Bukti dan batas ada di [verifikasi input uang](docs/currency-input-verification-2026-10-22.md).

## Status terbaru: pilihan Meja 1–10 dan pengaturan jumlah meja

22 Oktober 2026. Pemilik menyetujui nomor 1 sampai 10 dan meminta pengaturannya. Dialog meja sekarang berupa grid tanpa kolom ketik atau riwayat pilihan perangkat. `tableCount` disimpan dalam JSON pengaturan kedai melalui endpoint dan izin settings.manage yang sudah ada. Default bersama 10 berlaku untuk konfigurasi lama; validasi API dan form menerima bilangan bulat 1–100. Pengaturan > Meja makan di sini > Jumlah meja berlaku untuk semua outlet. Kasir memakai nilai konteks kedai, sementara tagihan aktif di luar rentang baru tetap dapat dipilih sampai selesai.

Penyimpanan lokal diuji dari 10 ke 12, grid menjadi 12 pilihan; dikembalikan dan disimpan ke 10. Reload halaman tetap memuat 10. Uji jumlah 0 menampilkan error inline. Dialog kasir memuat tepat 10 tombol dan nol input. Build dan typecheck lima paket lulus, 35 tes web lulus, dan 12 tes API nonintegrasi lulus; 18 tes database dilewati karena TEST_DATABASE_URL tidak tersedia. Tidak membuat pesanan atau pembayaran. Dua penyimpanan pengaturan uji dicatat oleh audit lokal; jumlah akhir 10.

Perubahan meja tetap lokal, belum commit/push/deploy pada sesi ini. Native Android belum diubah ke pemilih nomor, meskipun export Android ikut berhasil dalam build monorepo. Bukti dan batas ada di [verifikasi meja bernomor](docs/cashier-numbered-tables-verification-2026-10-22.md).

## Riwayat: pratinjau pemilih meja dan tamu

22 Oktober 2026. Pemilik meminta mencoba dua pemilih ringkas di atas daftar pesanan. Implementasi lokal di `dine-in-picker.tsx`, dihubungkan melalui `sales.tsx`, mengganti form meja/tamu di footer. Dialog meja memuat input nomor/nama, tagihan aktif, dan pilihan terakhir per outlet pada sesi perangkat. Dialog tamu memuat stepper, pilihan cepat, dan validasi total 1–99 tamu. Batal/Escape tidak mengubah draft yang sudah dipilih. Memilih meja aktif yang berbeda mengambil jumlah tamu tagihan tersebut; backend tidak diubah.

Footer subtotal dirapatkan dan baris opsi kosong di item dihilangkan. Tampilan tablet 1024 × 768 dan 834 × 1112 serta ponsel 320/390 dan desktop 1440 diperiksa. Typecheck/build web dan 35 tes web lulus. Uji browser memeriksa pemilihan, validasi, Batal, keyboard, disclosure, dan pergantian jenis pesanan. Tidak membuat pesanan, pembayaran, atau mutasi stok. Keranjang uji dikosongkan dan tab uji diganti pratinjau bersih.

Perubahan ini masih lokal untuk ditinjau pemilik; belum commit/push/deploy pada sesi pemilih meja ini. Acuan dan bukti ada di [design system](docs/design-system.md) dan [verifikasi pemilih](docs/cashier-picker-verification-2026-10-22.md). Catatan setelah bagian ini adalah riwayat.

## Status terbaru: direct upload gambar QRIS dan integrasi QRIS CILA STORE

22 Oktober 2026. Fitur input URL teks QRIS telah ditingkatkan menjadi **Direct Upload** gambar langsung dari komputer/perangkat tanpa memerlukan URL eksternal:

- **Kontrak & Keamanan**: `isQrisImageUrl` di `@pos/contracts` mengizinkan format Base64 Data URL (`data:image/png|jpeg|jpg|webp`), aset statis bawaan (`/images/qris.png`), dan URL HTTPS, sambil memblokir format berbahaya (skrip `javascript:`, SVG dengan XSS, atau payload besar melebihi 5MB).
- **API Fastify**: `settingsSchema` di `apps/api/src/core.ts` telah disesuaikan dengan `isQrisImageUrl`, dan `bodyLimit` Fastify ditingkatkan menjadi 5MB untuk menerima payload upload gambar Base64 secara aman.
- **UI Pengaturan**: `apps/web/app/settings.tsx` menyediakan tombol "Unggah Berkas QRIS" langsung (file picker PNG/JPG/WebP), kompresi/optimasi kanvas otomatis di sisi klien (maksimal 1200px agar tetap tajam saat di-scan kamera pelanggan namun ringan <250KB), pratinjau instan, tombol "Ganti Gambar", dan tombol "Hapus QRIS".
- **Aset & Data Aktual**: Gambar QRIS GoPay Merchant resmi milik pemilik ("CILA STORE" - NMID ID1026621847387) telah diarsipkan ke `apps/web/public/images/qris.png`, disimpan ke database lokal `organizations.settings.qrisImageUrl`, dan feature flag `payments.qris_static` telah diaktifkan.
- **Penyederhanaan UI Login**: Teks bantuan akun ("Butuh bantuan masuk? Hubungi pemilik kedai...") dan garis pemisahnya telah dihilangkan dari form login agar tampilan lebih ringkas dan bersih.
- **Referensi QRIS Opsional**: Field "Referensi dari aplikasi merchant" pada alur pembayaran QRIS statis kini bersifat opsional di antarmuka web (`apps/web/app/sales.tsx`), aplikasi kasir Android (`apps/pos/app/index.tsx`), dan validasi API (`apps/api/src/modules/sales.ts`). Kasir dapat langsung menyelesaikan transaksi setelah mencentang konfirmasi dana masuk tanpa diwajibkan mengetik nomor referensi.
- **Kerapian Input Meja & Tamu**: Kolom `dineInFields` di keranjang kasir web diperlebar untuk jumlah tamu (`116px`) dengan `white-space: nowrap` agar label "Jumlah tamu" tidak terlipat menjadi dua baris, sehingga input "Nomor meja" dan "Jumlah tamu" sejajar dan rata sempurna.
- **Pengujian**: Semua typecheck (5/5 paket), 35 unit test web, 17 test contracts, 19 test API integration, dan build produksi monorepo lulus 100%.

## Status sebelumnya: adaptasi eBay Evo dan ilustrasi Halmit

22 Oktober 2026. Permintaan pemilik untuk menerapkan fondasi eBay Evo sudah diimplementasikan dengan identitas Halmit tetap dipertahankan. Acuan utama sekarang [design-system.md](docs/design-system.md), dengan token bersama di `apps/web/app/design-tokens.css`. Radius 8/16/24px, tombol pill, kontrol 48px, ikon bersama, panel tanpa shadow, tabel netral, dan snackbar bawah tengah diterapkan melalui komponen/CSS bersama. Lima varian ilustrasi SVG asli tersedia untuk setup, pesanan, inventaris, pencarian, dan periode penjualan kosong. Bukan integrasi paket resmi eBay.

Akses browser lokal sudah berhasil setelah pengguna membuka ulang tab. Pemeriksaan memakai browser dalam aplikasi, bukan Chrome eksternal. Sepuluh halaman pemilik diperiksa pada lebar 320px tanpa overflow dokumen; Ringkasan, kasir, Persediaan, dan login juga diperiksa pada ukuran tablet/desktop. Form kosong menampilkan validasi inline; dialog menjaga siklus Tab, dapat ditutup dengan Escape, dan mengembalikan fokus ke tombol asal. Keranjang uji dikosongkan kembali. Tidak membuat transaksi, pembayaran, mutasi stok, akun, atau perubahan pengaturan bisnis.

Typecheck web, 35 tes dalam enam file, dan build produksi berhasil. Log browser hanya memuat peringatan Fast Refresh selama penyuntingan, tidak ada entri error pada pemeriksaan akhir. Pengujian perangkat tablet fisik, printer, pembayaran nyata, dan kegagalan jaringan bukan cakupan sesi visual ini. Bukti, batas pengujian, dan Delivery Gate Anti Slop ada di [verifikasi Evo](docs/evo-verification-2026-10-22.md). Status Git/deployment dicatat setelah hasil aktual tersedia.

Server lokal berjalan pada web port 3000 dan API port 4000. Catatan setelah bagian ini adalah riwayat, bukan status kode terbaru. Jangan menyimpan password, cookie, token, atau isi `.env` dalam dokumentasi.

## Riwayat: persiapan commit dan push

Permintaan pemilik: lanjutkan dan commit/push perubahan tertunda. Inter, peringkasan dashboard, feedback bersama, validasi inline, konfirmasi tindakan, dan pengaman pengiriman ulang telah diimplementasikan. Perubahan UI/motion/logo dari sesi sebelumnya ikut dipertahankan.

Verifikasi ulang 22 Oktober: 35 tes web, typecheck web, dan build produksi Next berhasil. Browser 21 Oktober membuktikan Inter termuat, login 390px tanpa overflow, eye toggle dan validasi kosong bekerja, login owner berhasil, serta Ringkasan memuat data aktual. Screenshot login desktop tersimpan di docs/login-inter-2026-10-21.png. Akses tab lokal pada 22 Oktober ditolak kebijakan browser; tidak dicoba jalur lain. Pemeriksaan responsif dashboard dengan font baru dan dialog native secara visual masih perlu dilanjutkan.

Tidak mengubah transaksi, stok, akun, atau database demo. Status push harus dibuktikan dari hasil Git; build lokal bukan bukti deployment Vercel selesai. Lihat [verifikasi terbaru](docs/feedback-typography-verification-2026-10-22.md). Catatan setelah bagian ini adalah riwayat, bukan status kode terbaru.

## Tambahan terbaru: motion dan logo

Motion CSS ringan diterapkan pada tombol, sakelar, chevron, dropdown, serta pembukaan drawer/dialog. Logo asli ditampilkan tanpa bingkai berwarna, dengan ukuran konsisten dan nama di bawah logo navigasi. Reduced motion mencakup backdrop. Tidak ada library tambahan atau perubahan data bisnis. Tes web menjadi 25 lulus; typecheck dan diff check lulus. Lihat [verifikasi motion/logo](docs/motion-logo-verification-2026-10-21.md). Perubahan tetap lokal, belum di-commit/push/deploy.

Permintaan berikutnya adalah penilaian dashboard, font, dan feedback sukses/gagal. Belum mengganti font atau mengimplementasikan sistem notifikasi baru. Temuan: Urbanist kecil terlihat tipis; metadata dashboard berulang; feedback mencampur banner, pesan form, dan alert/confirm browser. Usulan perlu persetujuan implementasi berikutnya.

## Status terbaru: penyempurnaan UI 18–21 Oktober

Empat prioritas yang disetujui sudah diimplementasikan: branding Halmit, tabel lebih terbaca, kasir tablet/ponsel, dan riwayat bahan yang tidak menyamakan isi pesanan dengan pemakaian per menu. `SummaryCard` dipakai bersama oleh Ringkasan, Laporan, dan Shift, semuanya dengan ikon relevan. Tidak ada perubahan aturan penjualan, stok, pembayaran, atau hak akses.

Pengaturan merek online sudah disimpan dan diverifikasi pada 18 Oktober: Halmit Coffee & Resto, logo asli, hijau #294b38, alamat/Maps yang telah disetujui, serta outlet Halmit Signature Cibadak. Pajak, layanan, dan kebijakan stok tidak diubah. Ini berbeda dengan perubahan kode layout yang masih lokal, belum di-commit/push/deploy pada sesi ini.

Web: 21 tes lulus, typecheck dan build produksi lulus. Pengujian browser memakai browser dalam aplikasi, bukan Chrome eksternal. Lihat [laporan verifikasi](docs/ui-consistency-verification-2026-10-21.md) untuk cakupan dan batasnya. Tidak membuat transaksi, pembayaran, mutasi stok, atau shift baru saat pemeriksaan. Keranjang uji telah dikosongkan kembali.

Jalankan `pnpm dev` di `/Users/definiteuxd/Documents/POS` bila server lokal berhenti. Pratinjau web di http://localhost:3000, API di 127.0.0.1:4000. `next-env.d.ts` adalah keluaran Next dan sudah berubah ke jalur `.next/dev/types` sebelum pekerjaan UI ini; jangan campurkan perubahan otomatisnya ke commit fitur tanpa memeriksa diff.

Catatan di bawah adalah riwayat sesi terdahulu, bukan status deployment terbaru.

Dokumen ini adalah ringkasan untuk melanjutkan pekerjaan, bukan transkrip lengkap, sesi login, atau backup kode/database. Tidak ada password, token, cookie, atau isi `.env` yang disimpan di sini.

## Lokasi dan konteks

Revisi Halmit 14 Oktober: identitas lokal memakai Halmit Coffee & Resto,
logo asli pemilik, hijau hutan #294B38, kanvas putih hangat, dan alamat serta tautan
Maps Cibadak. Nama outlet lokal juga sudah Halmit Coffee & Resto saat dilanjutkan.
Foto login terbaru yang sudah ada di workspace dipertahankan, tidak diklaim sebagai
foto produk Halmit. Kontrol input/tombol memakai radius 12px, status tetap pill.
Logo bawaan kini valid pada API, form pengaturan, login, dan navigasi. Pemilik
dapat mengubah nama outlet tanpa mengubah kode atau ID. Struk lama tidak ditimpa.
Perubahan belum di-commit/push/deploy; jangan menganggap tampilan Vercel sudah baru.
Panduan utama diperbarui di docs/design-direction.md.
Penyempurnaan login pagi 14 Oktober: gambar login diperbarui memakai foto
kopi dingin bersusu dari Unsplash (login-coffee.webp) yang relevan dan rapi,
CTA tautan Google Maps pada form login dihapus, dan framing visual diuji pada
desktop, tablet 834px, dan mobile. Seluruh tes dan build lokal lulus.
Sesi ini siap di-commit dan di-push ke repository remote.

Revisi copy login 13 Oktober: petunjuk huruf besar/kecil dihapus. Judul cukup
"Masuk", instruksi cukup satu kalimat, dan bantuan akun dipersingkat. Petunjuk
minimal 8 karakter hanya muncul saat membuat akun pemilik pertama, bukan saat
login. Tombol mata dan peringatan Caps Lock tetap tersedia.

Penyempurnaan terbaru: dashboard diringkas sesuai arahan pengguna agar tetap clean,
kondisi kedai dipindahkan ke samping grafik, dan form login memperoleh eye toggle,
petunjuk kata sandi, serta bantuan akun. Lihat
[catatan verifikasi](docs/dashboard-login-refinement.md). Perubahan ini belum
di-commit/push. Pemeriksaan lanjutan selesai: server lokal kembali berjalan,
login pemilik berhasil, eye toggle bekerja lewat klik dan keyboard, serta layout
dashboard/login diperiksa pada desktop, tablet 834 px, dan ponsel 390 px tanpa
overflow horizontal. Screenshot final dan batas uji tersimpan pada catatan verifikasi.
Peringatan Caps Lock baru diperiksa pada kode; simulasi tombol di browser tidak
mengaktifkan status lock sistem. Tidak ada data transaksi yang diubah.

Pembaruan 13 Oktober: login memakai foto mesin espresso di kiri dan form di kanan,
copy antarmuka disederhanakan, dan Riwayat bahan baku menjadi pilihan utama di atas
Persediaan. Pedoman ada di [bahasa antarmuka](docs/ui-copy.md), bukti dan batas uji
ada di [verifikasi login dan riwayat](docs/login-inventory-verification.md).
Pengguna meminta commit dan push perubahan sesi ini ke `origin/main`.
Status deployment perlu diverifikasi setelah push. Tidak ada perubahan
database, password, pembayaran, atau persediaan.

Pembaruan terbaru: perbaikan Pengaturan (toggle bersama, warna identitas pada seluruh kontrol utama, invalidasi cache, status resep sesuai dependensi) sudah diuji lokal. Bukti dan batas ada di [pemeriksaan Pengaturan](docs/settings-verification.md). Test API kini dijalankan dengan database test terpisah: 18 lulus, tidak dilewati. Tidak ada kredensial dalam catatan ini. Deployment yang lebih lama di bawah adalah riwayat; periksa Git/Vercel untuk commit produksi terkini.

- Root proyek: `/Users/definiteuxd/Documents/POS`. Pengguna meminta semua pekerjaan tetap di sini, tanpa membuat proyek lain.
- Folder mirror ChatGPT di `.codex/.chatgpt-projects/` bukan root aplikasi; `sources/` di sana adalah referensi read-only.
- Aplikasi lokal terakhir diperiksa di `http://localhost:3000/`. README mencatat API di port 4000. Periksa proses saat melanjutkan, jangan menganggap server selalu hidup.
- Proyek merupakan monorepo Coffee Shop Operating System. Fokus sesi terakhir adalah UI web Next.js, bukan implementasi ulang backend.

## Deployment demo produksi

- Repository GitHub private: `https://github.com/auladi691/coffee-shop-operating-system`, branch produksi `main`.
- Aplikasi web: `https://coffee-shop-pos-demo.vercel.app/`.
- API: `https://coffee-shop-pos-api.vercel.app`.
- Web dan API memakai Vercel Hobby. Supabase memakai Free Plan.
- Supabase berada di organisasi terpisah `coffee-shop-pos-demo`, bukan organisasi lama. Project ref: `fnfurogufsnrpmwygjxv`, region Singapore.
- Migrasi database 0000 sampai 0007 dan data demo lokal sudah dipindahkan. Data yang diverifikasi mencakup 49 produk, 49 resep aktif, 313 komponen resep, 62 bahan, serta akun dan data operasional demo.
- API memakai akun database khusus `pos_app` melalui transaction pooler Supabase. Kredensial hanya tersimpan sebagai secret Vercel dan tidak dicatat di repository atau dokumen ini.
- Semua 26 tabel aplikasi memiliki izin baca dan tulis yang diperlukan. Akun tersebut bukan superuser, tidak dapat membuat database, dan tidak dapat membuat role baru.
- Deployment API produksi terbaru memakai commit `89a6d24` dan berstatus Ready setelah variabel database diperbarui.

## Verifikasi produksi 12 Oktober 2026

- `GET /v1/health` pada API dan `/api/health` pada web mengembalikan HTTP 200.
- Status setup auth pada API dan proxy web mengembalikan `initialized: true`.
- Login owner berhasil dan membuka halaman Ringkasan.
- Ringkasan memuat data aktual, satu shift terbuka, 49 dari 49 menu siap dijual, pesanan terbaru, dan status persediaan.
- Halaman Kasir memuat 49 menu dalam 6 kategori. Americano dapat ditambahkan dan dikurangi kembali tanpa membuat transaksi.
- Semua 49 gambar produk selesai dimuat tanpa gambar rusak.
- Viewport tablet 834 x 1112 tidak mengalami horizontal overflow. Lebar dokumen sama dengan lebar viewport.
- Console browser produksi tidak mencatat error selama pengujian.
- Keranjang dikembalikan kosong setelah pengujian. Tidak ada transaksi, pembayaran, atau mutasi stok baru yang dibuat.
- Pemeriksaan lokal lulus: format, TypeScript 5 paket, build 5 paket, dan 7 tugas test. Tiga test dijalankan dan lulus; 17 test operasi database dilewati karena tidak ada `TEST_DATABASE_URL` khusus pada sesi ini.

## Permintaan pengguna yang sedang dikerjakan

Pengguna meminta audit dan redesign berdasarkan 14 mockup POS Bakehouse, kemudian menegaskan bahwa hasil sebelumnya belum sesuai. Gaya yang diminta adalah Clean Soft Minimalism: Urbanist, ruang lapang, permukaan putih/abu muda, bayangan halus, bentuk rounded/pill, dan warna untuk fungsi.

Pengguna mewajibkan Anti Slop. Pilihan mode pada percakapan ini adalah DURING. Ini mencatat pilihan sesi, bukan perubahan preferensi global.

Permintaan paling baru: simpan panduan agar desain konsisten dan simpan konteks sesi ke file Markdown. Pada langkah dokumentasi ini tidak ada perubahan aplikasi atau database.

## Sumber acuan

- [Panduan desain utama](docs/design-direction.md): arah, token, komposisi, dan cara menjaga konsistensi.
- [Catatan verifikasi visual](docs/ui-reference-review.md): bukti pengujian redesign sebelumnya dan batasnya.
- [PRD](docs/PRD.md), [status proyek](docs/STATUS.md), dan [arsitektur](docs/architecture.md): konteks fitur. Baca serta cocokkan dengan kode sebelum menganggap seluruhnya terkini.
- Mockup asli ada di lampiran percakapan. Path clipboard awal memakai folder sementara macOS, belum diarsipkan permanen dalam proyek.

## Revisi visual yang sudah dikerjakan

- Navigasi drawer menggantikan sidebar permanen; tombol Menu membuka dialog, Escape menutup dan mengembalikan fokus.
- Header ringkas menampilkan halaman, outlet, tanggal, dan koneksi. Judul besar tambahan pada kasir dihilangkan secara visual.
- Kategori kasir berbentuk tile berikon dengan jumlah menu aktual, lalu pencarian pill dan grid foto produk.
- Panel tagihan berada di kanan pada desktop/tablet; katalog dan tagihan ditumpuk pada ponsel.
- Baris keranjang memiliki thumbnail, harga, kontrol jumlah, dan total. Catatan/diskon berada di bagian yang bisa dibuka.
- Pilihan makan di tempat mempertahankan nomor meja, jumlah tamu, dan aksi simpan tagihan. Tagihan meja aktif berada di bawah katalog.
- Urbanist lebih ringan, permukaan netral, radius konsisten, dan bayangan tipis diterapkan melalui stylesheet bersama.
- Tabel metode pembayaran diperbaiki agar tidak memaksakan lebar minimum tabel besar pada panel kecil.
- Foto dan data produk yang sudah ada dipertahankan. Foto tersebut bukan aset bakery cutout pada referensi.

## File yang terlibat

| File                          | Peran                                                  |
| ----------------------------- | ------------------------------------------------------ |
| `apps/web/app/page.tsx`       | Shell, header, drawer, navigasi dan ringkasan          |
| `apps/web/app/sales.tsx`      | Kasir, kategori, pencarian, keranjang dan tagihan meja |
| `apps/web/app/styles.css`     | Token, komponen visual bersama dan breakpoint          |
| `apps/web/app/settings.tsx`   | Penyesuaian panel tabel metode pembayaran              |
| `apps/web/app/components.tsx` | Referensi komponen form, dialog dan tabel bersama      |

Worktree bersih sebelum pembaruan catatan deployment ini. Commit aplikasi yang aktif di Vercel adalah `89a6d24`.

## Hasil verifikasi sebelumnya

- Build produksi web dan TypeScript berhasil. Ini hasil sesi redesign sebelumnya, bukan pengujian baru saat menyimpan dokumen.
- Kategori Tea menampilkan 2 produk; pencarian Americano menampilkan 1; kata tanpa hasil menampilkan empty state.
- Uji jumlah Americano: 1 menjadi 2 lalu kembali ke 1, dengan subtotal Rp31.400 menjadi Rp62.800 lalu kembali Rp31.400.
- Pilihan makan di tempat, catatan/diskon, dan panel tagihan meja diuji tanpa menyimpan order baru.
- Seluruh 10 tujuan drawer terbuka. Escape dan pengembalian fokus diuji.
- Viewport kasir 1440, 834, 390, dan 320px tidak membuat root halaman melebar. Kategori/tabel dapat bergulir di dalam areanya.
- Kontras pasangan putih/biru aksi 5,66:1; teks sekunder/kanvas 5,03:1. Ini bukan sertifikasi aksesibilitas seluruh aplikasi.
- Pemeriksaan console terakhir tidak melaporkan error.
- Halaman browser terakhir: Kasir, ukuran viewport dikembalikan ke default. Draft semula tetap Americano 1 item, Rp31.400. Keadaan ini dapat berubah setelah pengguna memakai aplikasi.

Tidak membuat pembayaran, transaksi, atau mutasi stok saat verifikasi visual. Tidak menguji ulang seluruh role, refund, kegagalan jaringan, printer, Android, atau seluruh skenario bisnis.

## Konteks bisnis yang harus dipertahankan

Percakapan sebelumnya mencakup hubungan menu dengan resep aktif, stok dan kedaluwarsa, riwayat penggunaan bahan, shift kasir, tambahan pesanan pada meja yang sama, jumlah tamu, status sudah/belum bayar, serta pembatasan penghapusan pengguna untuk owner. Ini adalah konteks kebutuhan pengguna, bukan klaim bahwa semuanya diverifikasi ulang pada sesi visual.

## Status dan langkah berikutnya

Versi demo produksi sudah online dan alur login owner, Ringkasan, data menu, foto produk, keranjang lokal, serta layout kasir tablet telah diverifikasi. Ini belum berarti semua skenario bisnis dan semua role telah diuji penuh.

1. Lakukan uji penerimaan bersama pengguna atau client pada URL produksi.
2. Uji satu transaksi demo lengkap dengan role cashier bila pengguna mengizinkan pembuatan transaksi baru.
3. Audit mendalam halaman selain Kasir tetap dilakukan per fitur agar hasil dan batas pengujiannya jelas.
4. Siapkan database test terpisah bila 17 test operasi database perlu dijalankan di CI tanpa menyentuh data demo.
5. Perbarui catatan sesi setelah perubahan berikutnya. Jangan menyimpan password, token, cookie, atau isi secret Vercel.

## Pemeriksaan dokumentasi

- Akurasi PASS: ringkasan membedakan implementasi, hasil pengujian terdahulu, kebutuhan historis, dan pekerjaan tersisa.
- Konsistensi PASS: hanya `docs/design-direction.md` menjadi acuan desain utama; nilai token dibandingkan dengan stylesheet.
- Keamanan PASS: dokumen tidak menyalin password, cookie, token, atau konfigurasi rahasia.
- Lingkup PASS: hanya dokumentasi yang berubah pada langkah penyimpanan ini; tidak mengklaim backup atau pemulihan sesi login otomatis.

# 13 Oktober 2026: revisi dashboard dan login

User meminta style lebih dekat referensi. Dashboard dipindahkan ke CSS Module agar tidak tertimpa style `.metrics` global. Kartu lebih ringkas dengan unit di kanan dan growth sejajar; grafik kurva tanpa overshoot, ringkasan grafik, produk terlaris berdasarkan paid orders, dan toggle grafik. Login memakai ilustrasi kopi SVG ringan di panel kiri, form putih kanan; ponsel memakai intro compact.

Build web, typecheck seluruh workspace, 18 tes API dan 8 tes web lulus. Lokal: login owner berhasil, toggle Space bekerja, periode/metrik berfungsi. Tidak ada horizontal overflow pada viewport 390 dan 834. Tampilan desktop telah diperiksa; tablet fisik belum diuji. Warna identitas tersimpan tetap dipakai, bukan diubah menjadi biru secara diam-diam. Preview: `docs/dashboard-redesign-preview.png` dan `docs/login-redesign-preview.png`.
