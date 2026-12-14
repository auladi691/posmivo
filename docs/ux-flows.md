# Alur UX mobile dan tablet

Ponsel, tablet, dan desktop memakai API, izin peran, dan batas paket yang sama. Lihat [kontrak navigasi](../design-system/navigation.md).

## Beranda → Semua menu
- **Lihat semua menu** membuka bottom sheet **Semua menu**. Saat ringkasan belum tersedia, tombol tetap ada di header Beranda. Kasir membukanya dari **Lainnya** di dock. Pilih **Akun** untuk membuka profil atau **Keluar** di bagian bawah sheet.
- Menu Pesanan tidak menampilkan jumlah notifikasi. Jumlah belum dibaca tetap tersedia pada lonceng.

## Fitur terkunci → upgrade
- Fitur yang hanya terkunci paket (contoh: Persediaan di Free) tetap tampil dengan gembok + label Pro. Fitur tanpa izin peran tidak ditampilkan.
- Ketuk → popup upgrade (pengecualian popup yang diizinkan di mobile). Pemilik: `Lihat paket Pro` → halaman `Langganan Pro` (tagihan QRIS 24 jam, bukti bayar, verifikasi Super Admin). Peran lain: "Minta pemilik kedai untuk upgrade ke Pro."
- Entitlement ditegakkan backend (`feature(req, ...)`, `hasBasicSales`). Tidak ada pembayaran palsu. Google Play Billing belum ada: APK didistribusikan di luar Play; bila dirilis lewat Play, langganan digital wajib lewat Play Billing.

## Akun dan langganan
- Akun menangani profil pengguna dan Keluar. Kartu paket memakai token `--tier-pro-*` atau `--tier-free-*`.
- Pemilik mengelola pembayaran paket di **Kelola toko → Langganan**. QRIS untuk transaksi pelanggan tetap di **Pembayaran, pajak & diskon**.

## Coach mark
- Beranda, 3 langkah, sekali per pengguna dan versi panduan (`posmivo:coach:home:v1:<userId>`). Lewati / Escape menyimpan status.

## Aturan popup
- Mobile: alur operasional tidak memakai modal/sheet/toast baru. Pengecualian: popup upgrade, coach mark, dialog OS/penyedia.
- Tablet: dialog tengah untuk tugas singkat.
- Catatan audit: `Modal` lama masih tampil sebagai bottom sheet di ponsel pada alur yang sudah ada (pilih Hot/Ice, detail pesanan mandiri, shift). Migrasi ke halaman penuh belum dikerjakan.
