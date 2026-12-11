# Super Admin dan pendaftaran mandiri Posmivo

Status: disetujui untuk spesifikasi dan tiket lokal. Dasar penawaran: [Free, Pro, Custom](../../docs/PAKET_POSMIVO.md). Gunakan checkout Posmivo saat ini sebagai acuan implementasi.

## Pendaftaran dan pemulihan

- Tombol **Daftar** di web dan APK membuka alur web yang sama saat online. Pemilik memasukkan email, menyalin kode enam digit, lalu membuat kata sandi. Login berikutnya memakai email dan kata sandi. PIN kasir tetap terpisah. Jika mulai dari browser, pemilik bisa masuk di APK dengan kredensial yang sama dan melanjutkan.
- Kode berlaku 10 menit, maksimal lima percobaan per kode. Kirim ulang paling cepat setelah 60 detik; hanya kode terbaru yang berlaku. Gunakan kode sekali pakai, batas pengiriman dan verifikasi per tujuan serta sumber permintaan, dan respons yang tidak membocorkan keberadaan akun. Pengguna dapat memperbaiki email sebelum verifikasi.
- Gunakan provisioning Organisasi/Outlet dan sesi yang ada. Setelah email terverifikasi dan slot tersedia, buat satu Organisasi Free dan satu Outlet pertama secara atomik; retry meneruskan proses yang sama. Email akun yang sudah ada diarahkan ke login/pemulihan. Undangan Admin dan akses klien lama tetap berfungsi.
- Pemulihan memakai kode ke email terverifikasi. Setelah ganti kata sandi, cabut sesi online lama tanpa menghapus antrean offline; pengguna masuk ulang untuk melanjutkan sinkronisasi yang sah. Jika email tidak bisa diakses, Super Admin hanya memproses perubahan setelah verifikasi bukti kepemilikan secara privat dan tercatat. Tanpa bukti cukup, tolak. Admin tidak menetapkan kata sandi pemilik.

## Kapasitas pilot dan setup

- Maksimal 40 Outlet Free, menghitung Outlet Free terdaftar dan reservasi aktif, termasuk undangan Free dari Admin. Periksa dan ambil slot secara atomik. Jika penuh, antrekan email terverifikasi berdasarkan waktu antre. Saat slot tersedia, tawarkan klaim 24 jam; kirim ulang pemberitahuan yang gagal tanpa membuat reservasi ganda. Klaim kedaluwarsa diteruskan ke antrean berikutnya; calon pemilik boleh mendaftar ulang ke antrean.
- Outlet Free yang belum selesai setup tetap memakai slot. Slot kembali ketika upgrade sudah aktif atau usaha ditutup atas permintaan pemilik. Jangan hapus data otomatis. Tanpa trial atau persetujuan admin per pendaftaran.
- Simpan progres di server agar bisa dilanjutkan setelah keluar atau pindah perangkat. Sebelum masuk Kasir, pemilik konfirmasi nama Outlet, zona waktu, pajak dan biaya layanan (termasuk pilihan tanpa keduanya), serta membuat atau mengimpor minimal satu produk aktif berharga. Tunai tersedia. QRIS, printer, akun staf, dan stok awal boleh dilewati. Setelah setup selesai, arahkan ke buka shift dan transaksi pertama. Gerbang setup hanya berlaku untuk pendaftaran baru dan tidak menghambat transaksi atau replay klien lama.

## Super Admin

- Satu peran dengan akun pribadi terpisah dari akun toko. Bootstrap akun pertama lewat akses server pemilik platform. Login memakai sandi dan aplikasi autentikator, dengan kode cadangan sekali pakai. Cabut sesi di server saat akses dihapus atau autentikator dipulihkan. Jika kode habis, pemulihan melalui prosedur server yang diaudit dan enrolmen ulang; tanpa reset admin publik.
- Layar awal mengutamakan setup macet, kegagalan sync berulang, masalah perangkat, tagihan/jatuh tempo, dan tiket terbuka. Kelompokkan sinyal per Organisasi dan masalah, tampilkan waktu/sumber/dampak, tautkan detail klien, simpan status ditangani/selesai, dan buka kembali bila masalah berulang.
- Panel mengelola Organisasi, paket dan pembayaran, Outlet, akun, perangkat, tiket, kondisi sync, serta audit. Pisahkan status setup, langganan, dan penangguhan. Tampilkan data secukupnya untuk bantuan. Operasional toko tetap milik Pemilik; tanpa masuk sebagai klien atau hapus permanen dari panel.
- Aksi sensitif (akses admin/klien, pemulihan, koreksi tagihan, penangguhan, dan cabut perangkat) menampilkan dampak, meminta alasan dan MFA ulang, lalu menyimpan pelaku, target, tindakan, waktu, dan hasil. Pertahankan pengaman sync/cetak sebelum mencabut perangkat. Penangguhan biasa diberitahukan dan berlaku setelah 24 jam; insiden keamanan bisa langsung. Tolak transaksi baru di server setelah berlaku; lindungi baca/ekspor, pelunasan lama, dan replay sah. Panel menjelaskan bahwa tablet offline belum menerima status terbaru. Penangguhan bisa dicabut.

## Upgrade manual

- Pemilik pilih 1–3 Outlet Pro, melihat total Rp49.000 per Outlet/bulan, lalu mendapat satu tagihan aktif 24 jam per Organisasi. Setelah transfer, masukkan referensi. Sebelum bukti dikirim, tagihan bisa dibatalkan atau kedaluwarsa. Transfer terlambat atau nominal tidak cocok ditinjau manual.
- Super Admin mencocokkan mutasi, lalu mencatat pembayaran sekali dan mengaktifkan periode kalender Jakarta. Retry tidak menggandakan pembayaran. Free tetap dapat digunakan sampai aktivasi. Koreksi menambah catatan yang merujuk pembayaran asli; jangan menimpa riwayat atau mengurangi akses yang sudah dibayar tanpa peninjauan. Custom mulai dari konsultasi dan penawaran terpisah.

## Sebelum pilot

Uji integrasi dengan PostgreSQL lokal, pengiriman email nyata, pemulihan akun, antrean dan retry serentak, isolasi antar-Organisasi, transaksi pertama di web/APK, serta replay sah setelah reset atau penangguhan. Verifikasi UI di BrowserOS Neo, APK di tablet, kapasitas VPS, dan pemulihan backup terpisah sebelum membuka pendaftaran pilot. Pemilihan layanan pengirim email dan penerapan ke hosting dilakukan terpisah.
