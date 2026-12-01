# Checkpoint HalmitPOS per 1 Desember 2026

**Status deploy: LIVE di VPS SumoPod `halmit-pos-prod-4gb`.** HalmitPOS baru sudah diunggah dan web serta API berjalan di [alamat produksi baru](https://baru.149.41.201.43.sslip.io/). Pada 1 Desember 2026, `/api/ready` kembali terverifikasi memberi HTTP 200 dengan status `ready`. Aplikasi lama tetap berjalan berdampingan pada alamat dan database terpisah.

Mulai dari [AGENTS.md](../AGENTS.md), [aturan bisnis](business-rules.md), dan [standar QA](../quality/acceptance-criteria.md). Untuk UI, baca [DESIGN.md](../DESIGN.md), [aturan Next.js lokal](../apps/web/AGENTS.md), dan [kontrak navigasi](../design-system/navigation.md). Bagian 17–23 pada [checkpoint sebelumnya](SESSION_CHECKPOINT_2026-11-28.md) menyimpan kronologi pekerjaan.

## Instalasi dan batas pekerjaan

| Lingkungan | Alamat | Database |
| --- | --- | --- |
| **HalmitPOS baru, produksi** | [baru.149.41.201.43.sslip.io](https://baru.149.41.201.43.sslip.io/) | `halmitpos_fresh` pada SumoPod `halmit-pos-prod-4gb` |
| **Aplikasi lama** | [pos.149.41.201.43.sslip.io](https://pos.149.41.201.43.sslip.io/) | `coffee_pos` pada VPS SumoPod yang sama |
| **Demo workshop** | [posmivo.style.dev](https://posmivo.style.dev/) | `posmivo_snapshot_13ee174` pada Freestyle `posmivo-vm` |
| **Lokal** | `http://localhost:3001/` | API pengembangan biasanya di `127.0.0.1:4000`. Alamat Wi-Fi `192.168.1.5:3001` pernah terverifikasi dan dapat berubah. |

**Keputusan pemilik:** aplikasi lama harus tetap berjalan. Jangan ubah, restart, hapus, alihkan alamat, atau menyentuh database, printer, maupun APK aplikasi lama. Semua pekerjaan produksi lanjutan berada di alamat `baru.`. Tempatkan pengujian yang menulis data pada salinan privat. Data dummy workshop tetap di Freestyle.

## Status kode dan rilis SumoPod

- Workspace `/Users/definiteuxd/Documents/PosMivo`. Repo GitHub `auladi691/halmitpos`, branch `main`. Rilis SumoPod dibangun dari commit dasar `3b5dea1` dengan perubahan yang dirinci di bawah dan dicatat dalam commit yang memuat checkpoint ini. Pertahankan file pengguna yang belum terlacak Git.
- Root instalasi baru `/home/ubuntu/halmitpos-next/`. API `halmitpos-next-api.service` berjalan dari `release/apps/api` pada loopback **4130**. Web `halmitpos-next-web.service` memakai loopback **3130**. Aplikasi lama tetap pada loopback **3111/4110**.
- Web aktif `/home/ubuntu/halmitpos-next/web-20261201-sidebar/apps/web`. Drop-in aktif `/etc/systemd/system/halmitpos-next-web.service.d/32-sidebar-20261201.conf`, dengan `NEXT_DIST_DIR=.next-sidebar`. Rilis tepat sebelumnya adalah `web-20261201-settings-final/apps/web` dengan `31-settings-final-20261201.conf`.
- Jika rollback sidebar sudah diotorisasi, lepaskan drop-in `32-sidebar-20261201.conf` saja, muat ulang definisi systemd, restart layanan **web baru** saja, dan uji `/api/ready`, Pengaturan, serta sidebar. Direktori rilis lama disimpan. Rilis sidebar diverifikasi tanpa mengubah atau me-reload Nginx. PID web dan API instalasi lama tetap sama.
- Vhost Nginx `halmitpos-next` terpisah dari vhost lama. HTTPS baru memakai mekanisme pembaruan sertifikat yang sudah ada. Endpoint pemeriksaan `/`, `/api/ready`, `/manifest.webmanifest`, `/offline`, dan `/api/offline-shell`.
- File lingkungan dan `master-data.dump` berada di root instalasi baru. Dump berisi materi autentikasi. Simpan di lokasi privat dan jauhkan dari Git, laporan, serta percakapan.

## Data produksi dan keputusan bisnis

- Outlet **Halmit Signature** (`MAIN`) dan **Halmit Nagrak** (`123`). Kode Nagrak demo Freestyle adalah `H01`. ID master produksi dipertahankan.
- Master baru memuat 122 menu dan harga, 122 resep aktif, 159 bahan, 8 kategori, dan 4 akun dengan PIN. Sebanyak 95 file foto unik terverifikasi identik untuk 100 menu. Sebanyak 22 menu memang tanpa foto pada sumber.
- Harga menu, takaran resep, dan biaya satuan bahan dipertahankan. Kuantitas dan nilai stok, kas, shift, pesanan, tagihan, pembayaran, dan antrean cetak mulai dari nol. Kondisi nol dikonfirmasi setelah QA, sebelum operasional baru dimulai. Pengaturan lama yang mengizinkan stok negatif tetap aktif.
- Stok awal Halmit Signature tanggal 30 November 2026 sudah dicatat di produksi. Bar memuat 39 penerimaan dan 7 catatan nol. Dapur memuat 76 penerimaan dan 3 catatan nol. Tanggal hitung baris nol ada di alasan mutasi. Susu UHT mencakup susu yang digabung sesuai konfirmasi pemilik, dengan saldo terverifikasi 2.949 ml saat pencatatan selesai.
- Empat bahan baru yang disetujui pemilik adalah Cabai Kering, Bunga Lawang, Maple Syrup, dan Cengkeh. Keempatnya masuk katalog bersama tanpa tautan resep baru dan dengan biaya satuan nol. Kedua outlet terverifikasi memiliki 163 ID bahan aktif yang sama. Halmit Nagrak masih bersaldo nol untuk seluruh bahan saat diverifikasi dan menunggu data klien.
- Avatar dan pengaturan per outlet dimigrasikan hanya di database baru. Pengaturan bersama lama disalin ke masing-masing outlet, dengan nama outlet sesuai. Pemetaan cetak pelanggan, bar, dapur, QRIS statis, dua akun EDC, dan 50 meja ikut disalin. Waktu aktivitas perangkat baru terisi ketika perangkat tersambung.
- Sesi baru memakai kunci tanda tangan terpisah. `PIN_LOOKUP_SECRET` mempertahankan lookup PIN lama. Sesi dan token aktivasi terminal lama tidak disalin. Sesi PIN masih terikat outlet perangkat, termasuk Owner. Pindah outlet lewat email tetap tersedia bagi akun yang berhak. Usulan konfirmasi PIN untuk pindah outlet belum diimplementasikan.

## Peta perubahan lokal

| Area | File dan perilaku |
| --- | --- |
| PIN paralel | [config.ts](../apps/api/src/config.ts), [pin.ts](../apps/api/src/modules/auth/pin.ts), [pin.test.ts](../apps/api/src/pin.test.ts), [.env.example](../.env.example). Kunci lookup PIN terpisah dari kunci sesi. |
| Navigasi tablet | [page.tsx](../apps/web/app/page.tsx), [settings.tsx](../apps/web/app/settings.tsx), [velodrome-hig.css](../apps/web/app/velodrome-hig.css), kamus ID/EN, dan dokumen layout/navigasi. **Pengaturan → Profil & identitas → Navigasi tablet** selalu terlihat. Pilihan tersimpan pada perangkat dan berlaku di lebar 768–1199 px. Menu bawah adalah bawaan. |
| Pengaturan pascamigrasi | [lib.ts](../apps/web/app/lib.ts), [settings.tsx](../apps/web/app/settings.tsx), [settings.test.tsx](../apps/web/app/settings.test.tsx). Tanggal aktivitas kosong ditangani agar perangkat hasil migrasi tidak membuat halaman Pengaturan gagal terbuka. |
| Gulir sidebar | [velodrome.css](../apps/web/app/velodrome.css). Merek, menu, dan akun memakai satu area gulir. Gulir sidebar tidak ikut menggulir halaman utama. |

## QA dan pekerjaan berikutnya

- **PASS di live.** Seluruh 10 menu utama dan lima tab Pengaturan dibuka lewat sesi Owner. 36/36 aset offline cocok dengan hash. Sidebar diuji dengan roda mouse pada desktop 1320×540, sentuh emulasi tablet 1024×500, keyboard sampai Jejak aktivitas, dan saat Kasir terbuka. Navigasi HP tetap bisa dibuka.
- **PASS pada otomatisasi.** 237 web, 122 API dengan PostgreSQL, 89 Android, dan 58 kontrak. Typecheck, lint web/API, audit desain, dan build lulus. Salinan privat di VPS menguji Kasir dan pembayaran, tagihan sebagian/lunas, refund, stok, shift, rekonsiliasi, ekspor, isolasi outlet, akses tim, dan tiga antrean cetak. Salinan QA dibersihkan. Database operasional tidak menerima transaksi QA.
- Bukti lokal berada di `artifacts/qa-new-sumopod-2026-12-01/QA_HALMITPOS_LIVE.md`, `live-browser.json`, dan `sidebar-live.json` dalam folder yang sama. Tangkapan navigasi tablet tersimpan di `artifacts/ui-verification/tablet-navigation/`. Folder bukti diabaikan Git dan dapat tidak tersedia di mesin lain.
- **Belum diuji secara fisik:** APK tablet yang membuka alamat baru, login PIN ulang dari tablet itu, cetak pelanggan/bar/dapur via Bluetooth/LAN, QRIS/EDC sungguhan, dan pesanan mitra sungguhan. APK yang terpasang masih membuka alamat dari build masing-masing. Profil koneksi printer lokal tersimpan di perangkat.
- Isi stok awal Halmit Nagrak sesudah data klien tersedia. Buka shift per outlet sesuai prosedur toko. Tunggu keputusan eksplisit pemilik untuk cutover, penanganan riwayat, dan penghentian aplikasi lama. Kedua database produksi terpisah dan tidak bersinkron.
