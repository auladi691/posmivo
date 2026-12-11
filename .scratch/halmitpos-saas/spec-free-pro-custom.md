# Penawaran Posmivo: Free, Pro, Custom

Status: rancangan implementasi lokal. Paket, harga, dan manfaat publik mengikuti [Paket Posmivo](../../docs/PAKET_POSMIVO.md). Dokumen ini menggantikan keputusan penawaran dan tarif untuk pelanggan baru di [spesifikasi versi paket lama](spec-pengaturan-paket.md). Periode berbayar dan Beli putus tetap dilindungi.

## Perilaku

- **Free:** tanpa pembayaran atau tanggal kedaluwarsa; satu Outlet, satu perangkat kasir, Pemilik + satu Kasir, maksimal 50 produk aktif. Kuota menghambat penambahan atau pengaktifan entitas di atas batas, bukan transaksi, pelunasan, riwayat, ekspor, atau replay sah. Pendaftaran tetap lewat undangan Admin Platform yang sudah ada.
- **Pro:** Rp49.000 per Outlet per bulan, maksimal tiga Outlet per Organisasi dan 30 akun aktif berbeda dengan akses per Outlet, termasuk Pemilik. Pengguna yang punya akses ke dua Outlet dihitung sekali pada setiap Outlet itu. Tidak ada biaya akun tambahan dalam kuota dan tidak ada trial. Pertahankan pencatatan pembayaran manual dan periode kalender Jakarta. Tahunan belum dijual sampai margin pilot terbukti.
- **Custom:** harga dasar Pro ditambah harga penawaran khusus. Kuota dan layanan mengikuti kontrak. Pencatatan menyimpan nominal dan versi/aturan periode yang dibayar. Tidak membuka fitur yang belum didukung.
- **Kompatibilitas:** pisahkan identitas Pro baru dari `pro` historis (Custom). Jangan mengartikan ulang kode historis atau mengubah akses, tanggal aktif, kuota, dan pembayaran yang sudah tercatat. Jangan menonaktifkan Outlet otomatis. Saat masa berbayar berakhir, pertahankan penyelesaian tagihan yang sah, sinkronisasi offline sah, dan akses baca/ekspor sesuai aturan yang berlaku. Jangan otomatis mengubah pelanggan lama menjadi Free.
- **Tahap API:** Admin memilih Free secara eksplisit saat membuat undangan; payload lama tanpa paket tetap menunggu pembayaran. Starter/Bisnis dapat pindah ke Pro setelah periode yang sudah dibayar berakhir. Custom dapat dipilih mulai satu Outlet, dengan total penawaran minimal harga dasar Pro untuk kontrak baru. Renewal Custom yang sudah ada tetap mengikuti nominal kontrak. Penjadwalan perubahan paket dan penurunan ke Free menunggu tahap berikutnya.
- **Penerapan kuota:** cek di API saat membuat, mengaktifkan kembali, atau menambah akses ke Outlet, akun, perangkat, dan produk. Operasi bersamaan tidak boleh meloloskan dua perubahan ketika tersisa satu slot. UI menampilkan alasan dan batas saat API menolak. Cek isolasi Organisasi dan Outlet pada jalur yang terkena perubahan.

## Verifikasi

- API dengan PostgreSQL lokal: Admin undang klien Free tanpa penagihan; kasir tetap bisa jual saat batas tercapai; Pro membayar Rp147.000 untuk tiga Outlet dan menolak Outlet keempat atau akun aktif ke-31; histori dan langganan lama tetap utuh.
- Setelah perubahan UI, BrowserOS Neo: Admin melihat nama/harga/kuota yang cocok dengan API; cek alur undangan dan pesan batas. Perubahan APK/offline diuji di perangkat fisik sebelum klaim lebih andal dari Moka.
