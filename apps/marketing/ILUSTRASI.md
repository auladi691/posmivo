# Panduan ilustrasi website Posmivo

Acuan gaya: master kafe yang disetujui di `apps/web/public/images/brand/kafe/` (`ilustrasi-tablet.webp`, `ilustrasi-ponsel.webp`, `hero-serah-pesanan.webp`, `paket-*.webp`). Website hanya menambah sudut pandang dan waktu, bukan gaya baru.

## Gaya

- Gouache editorial 2D dengan sapuan kuas kering, butir kertas di seluruh bidang termasuk langit, kontur cokelat tua hangat (bukan hitam), bayangan lembut berarsir.
- Palet: dinding krem `#F3DFC3`, ubin kobalt `#2A46C6`, kayu walnut `#A9653A`, terakota `#C66A3D`, daun sage `#5C9C3B` (redam, bukan hijau limau), kuningan `#C9A04A`, langit pagi `#DCEFF6`–`#F4F8FC`.
- Tidak ada teks, huruf, angka, logo, papan nama berisi tulisan, atau layar perangkat di dalam gambar. Antarmuka selalu tangkapan layar asli yang ditempel di HTML.
- Tidak ada gradien airbrush, tampilan render 3D, proporsi anime, atau vignette gelap.

## Enam tokoh

| Tokoh | Wajah dan rambut | Kostum | Pose khas | Sumber |
|---|---|---|---|---|
| Kasir | Perempuan muda, kulit sawo matang hangat, rambut hitam bergelombang sebahu (bob), mata tersenyum | Kemeja lavender lengan digulung, apron dada kobalt | Mengetuk tablet, menyerahkan struk | `ilustrasi-tablet.webp` |
| Pelanggan pagi | Perempuan, rambut hitam disanggul rendah dengan ikat krem, anting mutiara | Blus krem, rok hijau tua, tas jaring anyaman | Memegang kartu atau tas | `hero-serah-pesanan.webp` |
| Pemilik | Laki-laki, rambut hitam bergelombang, kacamata, jam tangan | Kemeja biru dongker | Mengecek ponsel atau tablet | `paket-custom.webp` |
| Barista dapur | Laki-laki muda, rambut pendek rapi, kulit sawo matang | Kaus zaitun, apron kobalt | Menyiapkan minuman dan roti | Baru, turunan kostum kasir |
| Pelayan | Perempuan muda, kerudung kobalt | Kemeja krem, apron walnut | Membawa nampan ke meja 4 | Baru |
| Pelanggan meja 4 | Laki-laki, rambut ikal pendek | Kemeja mustard | Duduk di meja 4, memindai QR | Baru, berpasangan dengan pelanggan pagi |

Wajah tetap semi-realistis dengan mata sederhana, pipi merona, dan kontur tipis. Proporsi sekitar tujuh kepala.

## Lokasi tetap: Kopi Senja

Kedai sudut fiktif. Dari depan: pintu walnut di kanan, satu jendela besar di kiri pintu, kanopi bergelombang sage-krem, dinding krem, alas ubin kobalt. Di balik jendela ada meja 4 dengan dua kursi rotan dan pot kecil biru-putih di ambang jendela. Kucing oranye kecil tidur di ambang jendela pada adegan luar. Mesin espresso di belakang meja kasir. Pohon kamboja dan sepeda hijau di trotoar kiri.

| Waktu | Cahaya | Adegan |
|---|---|---|
| Pagi 07.00 | Matahari lembut dari kiri, langit biru muda | Hero, buka shift |
| Siang 12.00 | Terang merata, bayangan pendek | Meja 4, jeda panorama |
| Sore 17.00 | Cahaya hangat masuk jendela, bayangan panjang ke kanan | Stok |
| Malam 21.00 | Langit biru tua di dalam ilustrasi, lampu gantung kuning, papan buka berbalik | Tutup shift, panorama penutup |

Suasana malam hanya ada di dalam ilustrasi. Halaman tetap memakai tema Terang.

## Registri aset dan batas penggunaan

Zenith hanya acuan komposisi. Tidak ada aset, logo atau klaim Zenith dalam ekspor. Rujukan internal: `apps/web/public/images/brand/kafe/` dan `apps/web/app/illustrations/`. **Bukan seluruh proses pembuatan gambar berjalan offline**: CLI Codex memakai layanan gambar untuk iterasi panorama. Lampiran Zenith tidak disertakan pada permintaan generator. Tiga berkas referensi tiap putaran: (1) paket Free, ilustrasi tablet dan serah pesanan; (2) serah pesanan, ilustrasi ponsel dan paket Free; (3) serah pesanan, ilustrasi tablet dan panorama desktop kedua. Prompt serta master draf berada di `artifacts/marketing-art/hero/`.

| Aset di `public/` | Asal dan penyesuaian | Penggunaan |
|---|---|---|
| `brand/logo.svg`, `logo-white.svg`, `icon.svg` | Master kafe dan favicon Web, tanpa mengubah lettering | Identitas resmi |
| `art/paket-{free,pro,custom}.webp` | Salinan materi paket aplikasi | Master disetujui |
| `art/hero-{desktop,tablet,ponsel}.{avif,webp}`, `hero-pagi.webp` | Panorama putaran ketiga, adaptasi rasio dan kompresi lokal. Langit, layar dan kartu terpisah dalam HTML/CSS | Draf untuk tinjauan publikasi, cek ketentuan hak pakai layanan gambar |
| `art/panorama-siang.webp`, `panorama-malam*.webp`, `momen-0700*` | Komposisi pagi kedua/ketiga, pemotongan dan perubahan cahaya lokal | Draf turunan panorama |
| `art/momen-{0930,1200,1400,1700,2100}*` | Hero kasir lengkap, serah pesanan, ilustrasi tablet, serah pesanan dengan rak roti, paket Custom. Varian 760 px untuk layar kecil | Draf dari materi internal |
| `art/benefit-{pesanan,stok}.webp`, `sorotan-kopi.webp` | Gambar vektor orisinal bon, gelas dan rak, dirasterisasi dengan tekstur kertas | Karya lokal |
| `art/benefit-laporan.webp` | Potongan pemilik dari paket Custom | Draf internal |
| `art/solusi-{kedai-kopi,restoran,cepat-saji}.webp`, `bantuan.webp`, `kontak.webp`, `tentang.webp` | Potongan paket Free, adegan serah pesanan dan ilustrasi kasir/ponsel | Draf dari materi internal; belum semua sudut kamera baru |
| `art/americano.webp` | Foto Americano asli disalin dari katalog, berkas sumber tidak diubah | Tinjau hak foto untuk pemakaian pemasaran |
| `screens/*.webp` | 13 layar asli di BrowserOS Neo dengan fixture Kopi Senja dan 3 varian resolusi rendah. Nama dan email sintetis. Jam 09.30 serta 21.00 diemulasi, ringkasan penjualan tidak berubah. Dialog Buka shift memakai outlet Taman Kota | Contoh produk, bukan bukti kinerja atau transaksi |
| SVG di `app/` | Denah, penanda meja, gelas, QR dekoratif, nampan, kantong, laci, perjalanan cangkir dan awan | Karya lokal, tanpa QR aktif |

Tokoh tambahan pada panduan adalah arahan desain. Master menampilkan kasir, pelanggan dan pemilik. Sketsa tampak depan dan samping tersedia di `artifacts/marketing-art/tokoh.png` (sumber `tokoh.svg`); sketsa untuk konsistensi kostum, bukan pengganti master gouache. Jangan menyajikan potongan yang digunakan kembali sebagai ilustrasi baru untuk setiap peran.
