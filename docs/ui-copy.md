> **Status: Arsip Historis (Digantikan).** Aturan sapaan "Anda" pada dokumen lama ini tidak lagi berlaku. Gunakan [design-system/TONE_OF_VOICE.md](../design-system/TONE_OF_VOICE.md) dan [design-system/content-guidelines.md](../design-system/content-guidelines.md) (sapaan "kamu", sentence case, baku-santai).

# Bahasa antarmuka (Arsip Historis)

Nada bahasa: ramah, langsung, dan tenang. Pengguna sedang bekerja di kedai,
bukan membaca promosi. Pakai “Anda” untuk petunjuk; tombol langsung menyebut tindakan.

## Aturan bersama

- Judul tanpa titik di akhir. Kalimat petunjuk memakai tanda baca biasa.
- Satu istilah untuk satu hal: menu, bahan, stok, pesanan, pembayaran, outlet, shift.
- Gunakan “Pilihan tambahan” untuk modifier, “Bahan terbuang” untuk waste,
  “Peran” untuk role, dan “Laba kotor resep” untuk gross profit berbasis bahan.
- Nama peran: Pemilik, Manajer, Kasir, Staf. Kunci API tetap owner, manager,
  cashier, staff. Izin ditampilkan dengan bahasa Indonesia tanpa mengubah kuncinya.
- Tombol menyebut tindakan: Tambah bahan, Tambah menu, Buka shift,
  Simpan pengaturan kedai. Hindari tombol ambigu seperti Mulai atau Lanjut
  jika langkah berikutnya dapat disebutkan.
- Pesan kosong membedakan belum ada data dengan pencarian tanpa hasil.
- Pesan gagal menyebut masalah dan langkah berikutnya. Pesan jaringan meminta
  pengguna memeriksa koneksi; error server tidak menampilkan rincian internal.
- Jangan menambahkan klaim keamanan, kecepatan, atau fitur yang belum terbukti.
- Pengembalian uang tetap tindakan kasir secara terpisah. Antarmuka tidak
  menyiratkan QRIS otomatis dikembalikan.
- Data nama menu, petugas, dan catatan transaksi adalah data pengguna, bukan
  copy yang harus ditulis ulang.

## Penempatan riwayat bahan

Persediaan memiliki dua pilihan utama di atas konten: Stok bahan dan Riwayat
bahan baku. Stok tetap tampilan awal karena pengguna memeriksa ketersediaan
sebelum berjualan. Riwayat bisa dibuka sekali klik tanpa melewati seluruh tabel.
Pencarian stok dan riwayat terpisah agar filter satu tampilan tidak menghilangkan
data di tampilan lain. Riwayat dapat dicari berdasarkan bahan, menu pesanan,
nomor pesanan, petugas, dan catatan. Data API tetap maksimal 200 catatan terbaru;
ini bukan pencarian seluruh arsip database.

## Foto login

Foto mesin espresso menghubungkan login dengan pekerjaan kedai. Foto ilustratif,
bukan klaim foto outlet pengguna. Form putih berada di kanan pada desktop dan
tablet; pada ponsel foto dipadatkan di atas form.

Foto dari [Unsplash](https://unsplash.com/photos/person-pouring-water-on-clear-glass-mug-52zdoe8-kF0),
digunakan berdasarkan [Unsplash License](https://unsplash.com/license).
Aset disimpan lokal di `apps/web/public/images/login-coffee.webp`,
sehingga login tidak perlu meminta foto dari situs eksternal.

Lapisan hitam 58% menjaga teks putih tetap terbaca bahkan pada piksel foto putih:
latar terburuk sekitar #6B6B6B, diperiksa dengan kalkulator kontras.
