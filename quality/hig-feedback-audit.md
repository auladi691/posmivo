# Feedback dan ilustrasi Posmivo

Lanjutan [audit HIG POS](hig-pos-audit.md). Apple HIG [Feedback](https://developer.apple.com/design/human-interface-guidelines/feedback) dan [Motion](https://developer.apple.com/design/human-interface-guidelines/motion) menjadi acuan eksternal. Pakai aset lokal dari [registri](../design-system/ASSETS.md) dan [prompt ilustrasi](../design-system/PROMPT_ILUSTRASI.md). Tidak ada aset baru. Aksen tetap pada tindakan utama; ilustrasi membantu mengenali kendala, bukan menghias setiap respons. Gerak yang sudah disetujui dipertahankan, tidak ada animasi per baris baru.

## Matriks kerja

`PASS` di bawah berlaku hanya pada langkah yang disebut. Inventaris ini mengelompokkan kontrol sejenis; bukan bukti bahwa setiap tombol di setiap peran sudah dicoba.

| Halaman dan peran | Tindakan / pemicu | Feedback dan ilustrasi | Motion dan hasil uji |
| --- | --- | --- | --- |
| Autentikasi, pemilik/staf | PIN, akun, daftar, pemulihan, validasi | Judul panel dan fokus, galat inline; gambar tidak diperlukan untuk validasi | Instan. PASS untuk perpindahan panel di putaran sebelumnya. Submit dan validasi server NOT TESTED ulang. |
| Onboarding, sebelum masuk | Lanjut, kembali, lewati | Langkah dan judul, `onboarding`, `print-receipt`, `offline-saved` | Instan agar posisi panel stabil. PASS untuk navigasi dan fokus di putaran sebelumnya. |
| Beranda, pemilik/manajer | Navigasi, periode, grafik, scroll dan carousel outlet | Pilihan aktif, batas carousel, indikator angka; daftar tugas tetap langsung terlihat | Pertahankan parallax, scroll snap manual dan posisi per konteks. Pengukuran gerak dan rekaman lintas outlet NOT TESTED ulang. |
| Kasir, peran berizin | Cari, filter, sortir, pindai, tambah/hapus/ubah jumlah, keranjang | Hasil dan total berubah langsung; `search-no-results` untuk pencarian nol; tidak ada ilustrasi tiap penekanan | PASS pencarian dan reset sebelumnya. Scanner, urutan fokus input berulang, dan pengukuran frame NOT TESTED ulang. |
| Kasir, peran penjualan | Bayar, respons belum pasti, periksa lagi | Saat menunggu: status teks. Setelah hasil belum pasti: nominal, `payment-pending-review`, dan aksi periksa permintaan yang sama. Modal hanya saat Kasir aktif | PASS simulasi 503, empat viewport, reduced motion, tidak ada transaksi dibuat, satu retry dengan idempotency key semula. Bayar lunas nyata di DB fixture NOT TESTED. |
| Kasir, peran penjualan | Pembayaran tersimpan lokal, antre sinkronisasi | `offline-saved` dan teks belum tersinkron; tidak memakai nada sukses server atau mengklaim cetak otomatis | Tidak mengubah ledger, antrean, kalkulasi, atau state sinkronisasi. Replay offline menyeluruh NOT TESTED. |
| Struk/Pesanan, peran berizin | Pilih tujuan cetak, tunggu, hasil kirim, gagal | `print-receipt` saat masuk antrean/diproses, `printer-error` saat permintaan gagal. Tidak mengklaim kertas keluar. Hasil tak pasti wajib cek kertas sebelum cetak ulang | PASS tes simulasi API, pengiriman ganda dicegah dan key dipertahankan. Verifikasi struk pada kertas/MuMu NOT TESTED. |
| Pengaturan printer, pemilik | Buka masalah, riwayat, paginasi, periksa atau coba lagi | `printer-error` hanya pada daftar aktif berisi gangguan; proses dan hasil inline, galat stabil. Membaca riwayat tidak mencetak | PASS simulasi respons status di tiga viewport. Konfirmasi cek kertas terbuka, Batal tanpa kirim. Tes retry dan review terpisah PASS. |
| Rute `/offline` | Gangguan dan sambung ulang | `connection-lost` saat terhalang; status proses pada tombol; teks dan ikon saat server siap | PASS buka fallback dan cek ulang sampai server siap. Tidak membuktikan replay transaksi. |
| Pesanan/QR dan Shift & kas, peran operasional | Riwayat, filter, tahap, detail, batal, jumlah tamu, buka/tutup shift | Status eksplisit, `no-orders` untuk antrean kosong dan `search-no-results` untuk filter nol; konfirmasi untuk aksi berdampak | Modal dan kontrol memakai pola yang ada. Eksplorasi shift dan Escape PASS sebelumnya. Perubahan tahap, QR, pembayaran dan tutup shift NOT TESTED ulang. |
| Menu & resep, Persediaan, Tim, pemilik/manajer berizin | Cari, sortir, halaman, pilih semua, edit, simpan gagal, hapus | Empty/filter berbeda; dialog memakai konteks subtitle; feedback kecil saat kontrol berubah. `stock-empty` untuk daftar stok belum berisi bahan | PASS dialog Tambah menu sebelumnya. Mutasi, aksi massal dan pembatasan peran NOT TESTED ulang. |
| Laporan, Jejak aktivitas, Pengaturan, Profil, Bantuan | Periode, filter, ekspor, simpan, izin, link, status paket | Label periode, status simpan; `no-activity` untuk jejak kosong. Tidak ada perayaan untuk simpan rutin yang bisa diselesaikan inline | PASS preset 7 hari sebelumnya. Ekspor, formulir gagal, kelola outlet, dan kirim laporan NOT TESTED ulang. |

## Pemetaan 16 aset

| Ilustrasi | Pemicu di aplikasi | Bukti putaran ini |
| --- | --- | --- |
| `action-success` | Feedback transaksi yang sudah berhasil, bukan hanya tersimpan lokal | Sumber kode; alur sukses NOT TESTED. |
| `action-warning` | Peringatan atau konfirmasi nondestruktif | Sumber kode; NOT TESTED. |
| `confirm-delete` | Konfirmasi aksi destruktif | Sumber kode; NOT TESTED. |
| `connection-lost` | Fallback koneksi belum siap | PASS, tangkapan sebelum/sesudah sambung ulang. |
| `empty-data` | `DataTable` kosong atau tidak ada menu yang bisa diakses | Sumber kode; NOT TESTED ulang. |
| `general-error` | Feedback kegagalan generik | Sumber kode; NOT TESTED secara khusus. |
| `information` | Feedback informasional tanpa makna lebih spesifik | Sumber kode; NOT TESTED. |
| `no-activity` | Jejak aktivitas atau notifikasi kosong | Sumber kode; NOT TESTED ulang. |
| `no-orders` | Antrean pesanan kosong | Diperiksa sebelumnya; NOT TESTED ulang. |
| `offline-saved` | Transaksi tersimpan di perangkat; panel panduan offline | Panduan diuji sebelumnya; transaksi lokal NOT TESTED. |
| `onboarding` | Panduan sebelum masuk | PASS pada putaran sebelumnya. |
| `payment-pending-review` | Upaya pembayaran dipulihkan atau hasil belum pasti setelah respons gagal; bukan saat request masih berjalan | PASS BrowserOS dengan respons 503 simulasi. |
| `print-receipt` | Permintaan cetak diterima/diproses, serta panduan awal | PASS tes komponen cetak; render aksi cetak di BrowserOS NOT TESTED. |
| `printer-error` | Permintaan cetak gagal, atau daftar aktif berisi gangguan | PASS tes komponen dan panel BrowserOS simulasi. |
| `search-no-results` | Filter/pencarian tanpa hasil | PASS pencarian Kasir sebelumnya. |
| `stock-empty` | Daftar bahan belum terisi atau resep tanpa bahan | Sumber kode; Pro NOT TESTED. |

Bukti: `artifacts/ui-verification/hig-feedback/`. Pratinjau: http://127.0.0.1:3237/. Semua gambar status dekoratif. Splash aktif dipertahankan: Web memutar MP4 melalui pengatur waktu, Android memakai metadata JSON dan WebP. Poster cadangan tetap. Tidak mengubah media splash berdasarkan catatan historis yang berbeda dengan runtime. Rekaman gerak penuh BLOCKED: Cua Driver tidak aktif; screenshot dan matriks tidak dianggap video. MuMu terhubung tetapi masih memakai APK UAT lama. Tidak ada commit, deploy, perubahan API, atau cetak fisik.
