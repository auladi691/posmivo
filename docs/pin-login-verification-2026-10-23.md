# Verifikasi login PIN Posmivo

23 Oktober 2026. Cakupan: aplikasi web dan API lokal, belum commit/push/deploy.

> Catatan historis: aktivasi owner 30 hari, tombol kunci, dan auto-lock yang dijelaskan di bawah sudah digantikan pada 23 Oktober 2026. Alur terbaru menyiapkan akses outlet otomatis tanpa aktivasi Pemilik, memakai terminal database tanpa kedaluwarsa, tidak menampilkan menu aktivasi, dan tidak mengunci layar otomatis. Bukti lama dipertahankan agar riwayat keputusan tetap dapat ditelusuri.

## Hasil dan keputusan

- Alur yang diminta: input enam angka, akun dikenali server, role dan izin tetap berasal dari membership aktif. Tidak ada daftar nama atau pemilihan role di layar publik.
- Tablet harus diaktifkan owner untuk satu outlet, berlaku 30 hari dan dapat dicabut. PIN akun unik per kedai, berupa Argon2id; lookup unik memakai HMAC dengan JWT_SECRET server dan konteks organisasi. Rotasi secret memerlukan pengaturan ulang PIN serta aktivasi/sesi terkait, bukan mengandalkan hash PIN lama sebagai lookup.
- Cookie terminal/sesi HttpOnly, Strict dan Secure pada HTTPS. Proxy membuang token dari respons browser. PIN tidak dimasukkan pada audit maupun idempotency_records. Tabel baru memakai RLS tanpa kebijakan akses publik; API memakai koneksi PostgreSQL server.
- Lima percobaan gagal memblokir tablet 60 detik. Penghitung tersimpan di PostgreSQL dan dilindungi row lock, bukan memori instance. Pembatasan IP tambahan 60 permintaan/menit. Tidak ada login PIN offline.
- Dari sesi PIN, perubahan admin (akses tim, pengaturan, fitur, outlet, perangkat) meminta konfirmasi kata sandi dengan masa 5 menit. Pengelolaan PIN dan aktivasi/pencabutan tablet selalu memerlukan konfirmasi yang masih berlaku, termasuk dari sesi email. Sesi email untuk operasi admin lama tetap kompatibel, termasuk klien native. Pergantian outlet tidak memperbarui waktu bukti password. Aksi semula dilanjutkan hanya sesudah konfirmasi, memakai idempotency key yang sama bila ada. Batal tidak mengirim ulang perubahan.
- Kunci manual membersihkan UI/cache segera, mencabut sesi, dan menghapus cookie. Auto-lock setelah 5 menit memakai aktivitas bersama antartab. Draft per pengguna/outlet menyimpan keranjang beserta konteks meja/tamu/catatan. Shift tetap terpisah dari penguncian.

Visual mengikuti referensi terbaru yang diminta pemilik: foto penuh, panel putih rounded, transparansi ringan pada identitas. Foto kopi dan logo asli digunakan kembali. Panel kanan menjadi fokus tunggal; caption kiri memberikan konteks tanpa kartu statistik dekoratif. Inter untuk angka dan label, hijau hutan untuk identitas/status terisi, radius 16px untuk tombol angka dan 24px untuk panel. ENERGY 2 / RHYTHM 2 / MOTION 2. Tidak membuat aset bitmap atau identitas baru.

## Bukti pengujian

- API: 39 tes lulus, termasuk 27 integrasi PostgreSQL. Delapan skenario PIN membuktikan empat role, izin, PIN unik/format, tablet wajib, penolakan nonowner, salah paralel, batas percobaan sesudah app dibangun ulang, konfirmasi kata sandi dan kedaluwarsanya, terminal expired/revoked, reset/hapus PIN, akun nonaktif, pembatasan outlet dan organisasi, bukti password saat berganti outlet, kompatibilitas sesi email, RLS, serta audit tanpa PIN.
- Web: 42 tes lulus. Dua tes baru membuktikan auto-submit tepat enam digit, hapus, masking, penahanan submit ganda, reset, keyboard angka/Escape, dan disabled saat memproses.
- Typecheck lima paket dan build produksi berhasil. Pemeriksaan diff berhasil.
- Browser: aktivasi lokal memicu konfirmasi kata sandi, sukses sesudah konfirmasi. Owner login PIN membuka akun Aldi Owner/Pemilik. Kasir login PIN langsung membuka Kasir, hanya menu yang diizinkan dan keranjang kosong miliknya.
- Browser: satu draft Blueberry Milk pada Meja 6 kembali setelah lock dan login owner. Beralih ke kasir tidak menampilkan draft owner. Draft uji dikembalikan kosong dan Bawa pulang.
- Browser: PIN salah mengosongkan indikator dengan pesan; lima kesalahan menampilkan hitung mundur dan menonaktifkan keypad. Fallback email tetap berfungsi selama jeda. Email kosong menampilkan validasi; eye toggle mengganti password/text. Tidak mengganti password.
- Browser: pengaturan PIN terbuka dan ditutup Escape, fokus kembali ke pemicu. Perubahan aktivasi dari sesi PIN meminta password; password salah ditolak; Escape membatalkan dan daftar tablet tetap sama.
- Responsif: PIN 320×700 dan 1024×768 sama tinggi/lebar dengan viewport; 834×1112 tanpa overflow. Tombol angka minimum 56px dan tautan email 44px. Halaman Tim/header 320px juga tanpa overflow setelah akses tablet dipindah ke drawer.
- Kontras: teks #656B62 pada latar komposit terburuk #F2F2F2 = 4,89:1; angka #252923 pada #F1F3ED = 13,23:1; batas #7A8176 pada #F1F3ED = 3,59:1 untuk nonteks. Fokus/warna utama memakai token hutan yang kontras dengan putih.
- PIN owner dan kasir sementara telah dihapus melalui API lokal. Password akun tetap. Aktivasi browser lokal tetap tersedia untuk pemilik mengatur PIN pribadi. Tidak membuat transaksi, pembayaran, mutasi stok, atau shift. Pengaturan PIN/terminal menghasilkan audit lokal sesuai implementasi.

## Delivery Gate Anti Slop

R-01 PASS: hijau dan kanvas dari Posmivo; scrim hanya menjaga fokus foto.
R-02 PASS: copy baru memakai kalimat pendek Indonesia tanpa em dash.
R-03 PASS: ukuran viewport dan target sentuh diukur di atas.
R-04 PASS: ikon hapus, tablet, dan kunci sesuai tindakan; logo asli dipertahankan.
R-05 PASS: satu keputusan masuk, tanpa grid kartu rapat dari referensi.
R-06 PASS: Inter mempertahankan keterbacaan angka operasional.
R-07 PASS: foto kopi yang sudah ada; tanpa pola dekoratif baru.
R-08 PASS: tombol angka dan aksi baru tanpa panah dekoratif.
R-09 PASS: titik hanya menunjukkan jumlah digit, tanpa badge pemasaran.
R-10 PASS: blur hanya pada blok identitas; panel akses putih solid.
R-11 PASS: radius 16/24/full mengikuti fungsi komponen.
R-12 PASS: shadow hanya mengangkat panel login di atas latar foto.
R-13 PASS: tidak menambahkan glow.
R-14 PASS: tidak menambahkan kartu fitur yang seragam.
R-15 PASS: Masuk, Kunci, Atur PIN dan Cabut akses menyebut tindakan.
R-16 PASS: copy baru tidak memakai klaim pemasaran.
R-17 PASS: outlet, akun dan role dari API; waktu jeda dari server.
R-18 PASS: tanpa testimonial atau avatar rekaan.
R-19 PASS: transisi indikator singkat; reduced motion mematikannya.
R-20 PASS: logo, foto kopi dan palet Posmivo dipertahankan.
R-21 PASS: tema terang untuk penggunaan kasir sesuai arah pemilik.
R-22 PASS: tidak menambahkan ilustrasi dekoratif baru.
R-23 PASS: komposisi dan alur PIN diminta eksplisit; memakai aset lama.
R-24 PASS: menu akses tablet membuka dialog nyata, Team membuka pengaturan PIN.
R-25 PASS: pasangan kontras dihitung, teks tidak diletakkan langsung pada foto.
R-26 PASS: keypad, hapus, login, fallback, kunci dan dialog diuji.
R-27 PASS: memuat akses, PIN belum diatur, gagal, proses dan jeda tersedia.
R-28 PASS: tidak menambahkan FAQ.
R-29 PASS: warna utama hijau, netral, dan merah error semantik.
R-30 PASS: referensi dipakai atas permintaan pemilik dengan konten Posmivo.
R-31 PASS: alasan layout/warna/tipografi/spacing/radius/elevasi dicatat di atas.
R-32 PASS: angka/Backspace/Escape, tombol native, fokus dan dialog diuji.
R-33 PASS: implementasi langsung dengan apply_patch; migration melalui Drizzle.
R-34 PASS: tidak menambahkan tema kedua atau toggle yang belum berfungsi.
R-35 PASS: tes, build dan urutan click-through di atas tercatat.
R-36 PASS: tanpa klaim keamanan sertifikasi atau kinerja yang dibuat-buat.
R-37 PASS: arah pemilik dan dials ditetapkan sebelum implementasi.
R-38 PASS: angka/akun aktual; foto lama bukan klaim foto produk/lokasi Posmivo.
Liveliness PASS: keypad fokus tunggal, ruang memisahkan identitas/akses, hijau menandai progres, motif kopi dan logo Posmivo, dials 2/2/2 dipertahankan.
C-1 PASS: alasan keputusan visual dicatat.
C-2 PASS: kontrol baru memiliki tindakan dan verifikasi.
C-3 PASS: komposisi mengikuti pekerjaan masuk ke kedai.
C-4 PASS: viewport, keyboard, loading/error, dan reauth dibuktikan dalam cakupan.
C-5 PASS: hasil dan batas dibedakan, tanpa klaim fiktif.

## Batas dan rilis

Tablet fisik, zoom browser 200%, printer, dan perilaku background OS belum diuji. Timer idle ditinjau pada kode, tidak diuji menunggu lima menit pada perangkat fisik. Pembayaran nyata tidak dilakukan. Native Android belum mendapatkan keypad/login PIN. Produksi belum diubah.

Terapkan dan verifikasi migration 0007 yang diperlukan dari rilis sebelumnya serta 0008–0009 pada database production yang benar sebelum deploy API/web ini. Akses Supabase production pada sesi rilis sebelumnya belum tersedia, sehingga status production tidak diasumsikan dari build lokal.

Pratinjau: [tablet](pin-login-tablet-2026-10-23.jpg), [ponsel](pin-login-mobile-2026-10-23.jpg). Gambar diambil saat PIN sementara uji aktif, sebelum PIN tersebut dihapus; pengguna perlu mengatur PIN pribadinya melalui Tim & akses.
