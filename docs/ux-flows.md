# Alur UX mobile dan tablet

Satu aturan bisnis, dua presentasi. Mobile (`<768px`) dan tablet (`768–1279px`) memakai API, izin peran, dan entitlement paket yang sama.

## Beranda → Semua fitur
- Mobile: kartu "Kelola kedai" berisi tepat 7 pintasan (sesuai izin peran) + "Lihat semua", grid 4×2, ikon 2.5D terisi (`mobile-home-icons.tsx`).
- "Lihat semua" membuka **halaman** `Semua fitur` (tab `features`), bukan sheet.
- `Semua fitur` hanya muncul di ponsel. Tablet dan desktop memakai sidebar sesuai izin peran, tanpa pintasan `Lihat semua`. Profil toko (akun, identitas, langganan) terpisah dari Pengaturan (operasional outlet). Identitas pengguna desktop tetap di samping lonceng.
- Menu Pesanan tidak menampilkan jumlah notifikasi. Jumlah belum dibaca tetap tersedia pada lonceng.

## Fitur terkunci → upgrade
- Fitur yang hanya terkunci paket (contoh: Persediaan di Free) tetap tampil dengan gembok + label Pro. Fitur tanpa izin peran tidak ditampilkan.
- Ketuk → popup upgrade (pengecualian popup yang diizinkan di mobile). Pemilik: `Lihat paket Pro` → halaman `Langganan Pro` (tagihan QRIS 24 jam, bukti bayar, verifikasi Super Admin). Peran lain: "Minta pemilik kedai untuk upgrade ke Pro."
- Entitlement ditegakkan backend (`feature(req, ...)`, `hasBasicSales`). Tidak ada pembayaran palsu. Google Play Billing belum ada: APK didistribusikan di luar Play; bila dirilis lewat Play, langganan digital wajib lewat Play Billing.

## Profil toko
- Header inverse (`--primary`), avatar logo/inisial, kartu paket (Pro emas `--tier-pro-*`, Free netral `--tier-free-*`), strip manfaat, 2 kartu ringkasan (outlet, peran), grup pengaturan, Tampilan, Keluar.
- Tablet ≥900px: dua kolom (identitas kiri, pengaturan kanan).

## Coach mark
- Beranda, 3 langkah, sekali per pengguna dan versi panduan (`posmivo:coach:home:v1:<userId>`). Lewati / Escape menyimpan status.

## Aturan popup
- Mobile: alur operasional tidak memakai modal/sheet/toast baru. Pengecualian: popup upgrade, coach mark, dialog OS/penyedia.
- Tablet: dialog tengah untuk tugas singkat.
- Catatan audit: `Modal` lama masih tampil sebagai bottom sheet di ponsel pada alur yang sudah ada (pilih Hot/Ice, detail pesanan mandiri, shift). Migrasi ke halaman penuh belum dikerjakan.
