# Panduan DNA Tone of Voice — POS System

Dokumen ini adalah acuan resmi gaya bahasa dan *copywriting* untuk seluruh antarmuka POS System (aplikasi web kasir, backoffice, Android POS, struk, dan pesan error). Acuan ini disarikan dari analisis linguistik produk teknologi modern Indonesia (Gojek / GoBiz) dengan penyesuaian khusus untuk operasional kedai kopi dan restoran.

---

## 1. Persona Karakter & Sikap Dasar

POS System berbicara sebagai **rekan kerja kasir & pengelola kedai yang cerdas, sigap, ramah, dan solutif**.

| Sikap | Yang Kita Lakukan | Yang Kita Hindari |
|---|---|---|
| **Akrab & Hangat** | Menggunakan sapaan **"kamu"** dan sufiks kepemilikan **"-mu"** (*pesananmu, tokomu, shift-mu*). | Kata "Anda" yang berjarak, formal berlebihan, atau kaku seperti formulir bank lama. |
| **Sigap & Ringkas** | Informasi penting langsung disampaikan di awal tanpa basa-basi (*"Pesanan berhasil disimpan"*, *"Siapkan kembalian"*). | Paragraf bertele-tele atau penjelasan teknis berbelit-belit. |
| **Empatik & Solutif** | Ketika ada kendala (stok habis, printer putus, internet mati), jelaskan apa yang terjadi dan **selalu beri langkah konkret berikutnya**. | Menyalahkan pengguna (*"Anda salah menginput"*), menampilkan kode error mentah (*"ERR_NETWORK_500"*). |
| **Percakapan Natural** | Memanfaatkan partikel bahasa percakapan Indonesia yang wajar: **"ya"**, **"nih"**, **"yuk"**, **"deh"**, **"kok"**. | Bahasa baku yang kaku (*"Dimohon agar segera melakukan pembayaran"*). |

---

## 2. Kamus Diksi Standar (Standard Vocabulary)

### Istilah operasional yang konsisten

Gunakan label Indonesia berikut di web, Android, pengaturan, dan struk. Jangan mencampur versi Inggris untuk tindakan yang sama. Nama merek (QRIS, GoFood, GrabFood), singkatan perangkat (EDC, USB, LAN), serta istilah umum seperti PIN, email, Bluetooth, dan shift tetap dipertahankan. Identifier API/database tidak diterjemahkan.

| Istilah Inggris | Label antarmuka |
|---|---|
| Split bill | Pisah tagihan |
| Partial payment | Pembayaran sebagian |
| Takeaway / take away | Bawa pulang |
| Dine-in | Makan di sini |
| Delivery | Antar |
| Refund | Pengembalian uang |
| Owner | Pemilik |
| Draft | Draf |

Pisah tagihan adalah cara membagi tagihan; pembayaran sebagian adalah status/aksi mencatat pembayaran yang belum melunasi seluruh tagihan. Jangan menyamakan keduanya. Judul/status singkat tidak wajib diberi “nih” atau “ya”; gunakan kehangatan pada penjelasan dan petunjuk berikutnya.

| Istilah Lama / Kaku | Diksi Standar POS System | Catatan / Konteks |
|---|---|---|
| Anda | **Kamu / -mu** | *Keranjangmu, akunmu, shift-mu* |
| Sistem / Administrator | **Kami** | *"Kami bantu amankan datamu"*, *"Kami gak bisa menemukan data"* |
| Mohon / Harap | **Yuk / Coba / Silakan** | *"Yuk, pilih menu dulu"*, *"Coba sambungkan lagi, ya"* |
| Berhasil disimpan | **Berhasil disimpan! / Siap!** | Gunakan tanda seru bernada positif pada aksi sukses penting |
| Gagal memproses | **Belum berhasil, nih / Belum bisa diproses** | Lebih ramah, tidak membuat pengguna panik |
| Kosong / Tidak ada data | **Belum ada... nih. Yuk, mulai...** | Jadikan empty state sebagai ajakan bertindak |
| Batalkan pesanan | **Batalin pesanan** | Lebih luwes untuk dialog konfirmasi |
| Keluar aplikasi / Logout | **Keluar akun** | Jelas dan sederhana |
| Uang Kembalian | **Kembalian** | *"Siapkan kembalian Rp..."* |
| Cetak ulang struk | **Cetak lagi** | Tombol aksi singkat dan lugas |

---

## 3. Rumus Pesan di Berbagai Kondisi

### A. Pesan Sukses (Success State)
- **Rumus:** [Kata Konfirmasi / Apresiasi Singkat] + [Aksi yang Berhasil Dilakukan] + [Instruksi opsional]
- *Contoh:*
  - *"Pesanan berhasil dicatat! Struk pembayaran siap dicetak."*
  - *"Shift kasir berhasil dibuka. Semangat melayani pelanggan hari ini!"*
  - *"Stok bahan masuk berhasil disimpan."*

### B. Pesan Kendala / Error (Error State)
- **Rumus:** [Masalah yang Terjadi dengan nada ramah] + [Solusi / Tindakan Nyata yang Perlu Dilakukan]
- *Contoh:*
  - *"Koneksi internet lagi terputus, nih. Tenang, pesanan offline tetap tersimpan aman di tabletmu."*
  - *"Printer kasir belum terhubung. Cek koneksi Bluetooth atau kabel printernya, lalu coba lagi ya."*
  - *"Email atau kata sandi belum pas, nih. Coba periksa lagi huruf besar-kecilnya ya."*
  - *"Stok bahan gak mencukupi buat pesanan ini. Cek stok di menu Persediaan, ya."*

### C. Halaman Kosong (Empty State)
- **Rumus:** [Pernyataan Bahwa Data Belum Ada] + [Ajakan Menyenangkan untuk Mulai]
- *Contoh:*
  - *"Keranjangmu masih kosong nih. Yuk, pilih menu di sebelah kiri buat mulai catat pesanan!"*
  - *"Belum ada meja yang terisi saat ini. Meja siap menerima tamu baru!"*
  - *"Belum ada bahan baku yang terdaftar. Yuk, tambah bahan pertamamu sekarang."*
  - *"Belum ada transaksi di periode ini. Semua data penjualanmu bakal muncul rapi di sini."*

### D. Konfirmasi Sensitif (Modal Confirmation)
- **Rumus:** [Pertanyaan Jelas & Ramah] + [Konsekuensi Nyata secara Transparan] + [Tombol Batal & Lanjut]
- *Contoh:*
  - *"Yakin mau batalin pesanan Meja 03? Pesanan yang dibatalkan gak bisa dikembalikan lagi, ya."*
  - *"Mau tutup shift sekarang? Pastikan uang di laci kasir sudah dihitung dan cocok dengan rekap, ya."*
