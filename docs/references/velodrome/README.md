# Velodrome Posmivo: referensi dan checkpoint

**Keputusan:** palet, tipografi, logo, dan pola komponen Velodrome dikunci untuk seluruh Posmivo. Ringkasan desktop dan tablet adalah acuan pertama. Gunakan [DESIGN.md](../../../DESIGN.md) untuk aturan UI, [BRAND_GUIDELINES.md](../../../BRAND_GUIDELINES.md) untuk logo, dan [Tone of voice](../../../design-system/TONE_OF_VOICE.md) untuk copy.

## Gambar acuan

| Referensi | Bagian yang diterapkan |
| --- | --- |
| [Papersky: E-commerce Analytics](01-papersky-ecommerce-analytics.png) | Angka KPI dominan, dua baris kartu analitik, tabel selebar konten. Acuan utama Ringkasan. |
| [Lumio](02-lumio-dashboard.jpg) | Hero menyatu dengan kanvas, kartu mulai di dasar hero. |
| [Portfolio](03-portfolio-bento.jpg) dan [Bento Grids](https://bentogrids.com/) | Bentuk modul dan susunan menurut ukuran isi. |
| [Harvesta: sidebar dan lime](04-harvesta-sidebar-lime.jpg), [hero dan glass](05-harvesta-hero-glass.jpg) | Ikon navigasi bulat, lime sebagai aksen, foto hijau dan kontrol glass. |

Gambar di atas dipakai untuk menilai komposisi. Aset yang tampil di produk: [hero Posmivo](../../../apps/web/public/images/velodrome/hero-pos.webp) dan [logo Posmivo](../../../apps/web/public/images/posmivo-symbol-ink.svg).

## Ringkasan terkunci

**Logo aktif:** pemilik memilih opsi 1, **Titik Transaksi**, dari studi monokrom. Siluet P dengan potongan diagonal menggantikan ikon P dengan titik lime. [Paket aset dan splash](../../../apps/web/public/images/brand/README.md).

**Referensi logo:** Aqurin Brand Identity (gambar dari pemilik) menekankan simbol geometris padat, ruang negatif, palet monokrom, dan wordmark sans-serif dalam satu baris. Posmivo menerapkan prinsip tersebut pada siluet P.

- **Hero Beranda:** foto fluted glass full-bleed, sapaan dua baris, pill Penjualan/Transaksi/Jam ramai, rentang tanggal, dan Buka kasir. Halaman lain memakai topbar polos.
- **Desktop:** Penjualan lunas, Tren penjualan, Pola transaksi; lalu Pesanan per tipe, Cara bayar, Tagihan terbuka. Menu terlaris, Aktivitas terbaru, dan Kondisi kedai mengambil satu baris penuh masing-masing. Tablet menata ulang kartu analitik menjadi dua kolom.
- **Isi kartu:** tipe pesanan menampilkan jumlah per kanal lunas. Cara bayar memisahkan provider (misalnya QRIS BCA dan QRIS BRI). Tagihan terbuka menampilkan jumlah, total belum dibayar, dan ringkasan hingga empat tagihan, dengan akses ke Pesanan. Kondisi kedai mengelompokkan shift, stok, dan kesiapan menu.
- **Ponsel:** Aktivitas sudah memakai daftar dua baris. Bagian utama masih memakai susunan lama; tiga kartu Pesanan per tipe, Cara bayar, dan Tagihan terbuka belum tampil. Selesaikan Ringkasan ponsel sebelum migrasi halaman lain.
- **Ekspor dan izin:** Ringkasan tidak punya ekspor CSV. Pertahankan izin dan fungsi yang ada saat memindahkan kontrol ke menu, sheet, atau detail.

## Titik masuk kode dan verifikasi

- Token: [`tokens.css`](../../../apps/web/app/tokens.css), blok Velodrome. Shell, hero, sidebar, dan dock: [`velodrome.css`](../../../apps/web/app/velodrome.css). Komponen bersama: `apps/web/components/design-system/`, pratinjau di `/dev/design-system`.
- Ringkasan: [`dashboard-analytics.tsx`](../../../apps/web/app/dashboard-analytics.tsx), [`dashboard.module.css`](../../../apps/web/app/dashboard.module.css), dan [`dashboard-operations.tsx`](../../../apps/web/app/dashboard-operations.tsx). Data kartu berasal dari `/dashboard`.
- Uji ulang di 320px, 360/390px, 768×1024, 834×1194, 1024×768, 1194×834, dan 1440×900, termasuk zoom 200%, fokus keyboard, target sentuh 44px, dan overflow. Sertakan keadaan kosong, muat, gagal, serta data padat. Untuk dokumentasi visual, gunakan data lokal fiktif tanpa nama pelanggan atau data operasional asli.
- Pertahankan transaksi, kalkulasi, pembayaran, struk, printer, antrean offline, auth/PIN, izin, shift, dan kontrak API saat memigrasikan halaman lain.
- Checkpoint lokal: lint/TypeScript web lulus, 209 tes web lulus, build Next.js lulus. Tautan Markdown, gambar referensi, dan ekspor logo tervalidasi. APK belum dibangun ulang.
