# Navigasi Posmivo

Shell di [`apps/web/app/page.tsx`](../apps/web/app/page.tsx) mengatur tujuan dan izin. Semua tampilan memakai Velodrome Terang.

- **Tablet dan desktop (`≥768px`)**: sidebar kiri yang bisa diciutkan. Tidak ada dock tablet atau pemilih tata letak. Saat sidebar terbuka, tombol ciutkan berada di kanan logo Posmivo pada baris yang sama. Saat diciutkan, pemilih outlet hilang dari tampilan dan urutan Tab, termasuk untuk pengguna dengan beberapa outlet. Buka kembali sidebar untuk mengganti outlet. Pilihan terbuka atau diciutkan tersimpan di browser. Akun tetap tersedia; Bantuan dan Keluar ada di Akun.
- **Ponsel (`<768px`)**: dock berisi tujuan operasional sesuai izin. Hanya peran Kasir mendapat `Lainnya` di dock. `Lainnya`, `Lihat semua menu` di Beranda, dan tombol `Semua menu` di header kerja (peran lain tanpa Beranda) membuka bottom sheet **Semua menu**, dengan aksi **Keluar** di footer. Saat ringkasan Beranda belum siap, tombol tetap tersedia di header. **Akun** membuka halaman profil; status paket tampil di atas kartu profil.
- **Halaman turunan ponsel**: tujuan di luar dock, termasuk Notifikasi, Akun, dan fitur pengelolaan toko, tidak menampilkan dock. Header menyediakan tombol Kembali. Lainnya tetap menjadi pintasan pada halaman utama peran Kasir.
- **Kembali**: semua bagian administrasi mengarah kembali ke `Kelola toko` pada ponsel, tablet, dan desktop.
- **Pesanan**: jika outlet punya akses pesanan mandiri, ponsel memisahkan tab utama **Status pesanan** dan **Pesanan mandiri**. Antrean mandiri tampil vertikal; tahapan, tagihan, dan riwayat tetap di tab Status pesanan.
- **Notifikasi**: lonceng ponsel membuka halaman dengan filter, riwayat aktivitas, dan tombol kembali. Tablet dan desktop tetap memakai popover. Aksi baca dan tujuan notifikasi sama di kedua tampilan.
- **Akun**: ikon kartu identitas memakai keluarga ikon layanan. Badge paket membedakan tingkat langganan dengan nama, warna, dan bentuk; status aktif, masa tenggang, dan pembatasan penjualan tetap terpisah.
- **Kelola toko**: satu pintu di sidebar dan `Semua menu`. Bagian pengaturan outlet, pembayaran, printer dan struk, pesanan, perangkat outlet, tim, langganan, dan jejak aktivitas tampil sesuai izin. Akun, Bantuan, dan Keluar tetap dapat diakses tanpa `Kelola toko`.
- **Outlet dan perangkat**: `Ganti outlet` mengganti konteks kerja. `Data perangkat ini` menampilkan koneksi dan antrean offline perangkat lokal. `Perangkat outlet` mengelola perangkat yang terdaftar untuk outlet. Pemulihan cetak tetap tersedia dari kontrol operasional yang sudah ada.
- **Izin dan paket**: tujuan tanpa izin tidak muncul. Fitur Pro yang boleh ditemukan oleh pengguna berizin bisa ditampilkan terkunci. API tetap menegakkan izin dan batas paket. Pemilihan tujuan tidak mereset draf Kasir ketika ukuran layar berubah.

Item aktif memakai indikator primer dan `aria-current`. Pada layar pendek, sidebar dapat digulir. `SegmentedTabs` dipakai untuk pilihan di dalam halaman, bukan untuk menggandakan navigasi utama.
