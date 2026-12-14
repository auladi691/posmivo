# Nada suara Posmivo (ID/EN)

Posmivo bicara seperti rekan satu shift: ramah, tenang, dan langsung ke tindakan. Kasir dan staf harus bisa menangkap maksudnya sekali lirik; pemilik toko perlu tahu apa yang berubah dan apa yang bisa dilakukan berikutnya.

Rujukan pola: tinjauan statis string bawaan Inggris dan Indonesia (`in`) dari `resources.arsc` di `base.apk` Gojek. Ambil polanya saja: judul singkat, sapaan langsung, dan petunjuk yang menyebut langkah berikutnya. Jangan salin kalimat, slang, ilustrasi, atau aset Gojek. Semua contoh berikut ditulis untuk Posmivo.

## Aturan tulis

- Gunakan `kamu` atau `-mu` bila sapaan membantu; pakai `kami` hanya untuk tindakan Posmivo yang benar-benar terjadi. Untuk EN, gunakan `you` bila perlu dan kata kerja langsung. Hindari menyapa pengguna di setiap kalimat.
- Pilih bahasa baku-santai: `sudah`, `belum`, `tidak`, dan `batalkan`, bukan `udah`, `gak`, atau `batalin`. Tidak perlu emoji atau tanda seru untuk menarik perhatian.
- Gunakan sentence case untuk judul, menu, tab, dan tombol. Pertahankan nama diri dan singkatan seperti Posmivo, QRIS, PIN, dan PPN. Judul dan tombol tanpa titik; deskripsi berupa kalimat memakai titik.
- Dahulukan hal yang perlu diketahui. Satu judul menyampaikan satu hal; isi cukup satu atau dua kalimat. Tombol sebut aksi nyata: `Cetak struk` / `Print receipt`, bukan `OK`.
- Terjemahkan maksud dan nama kontrol yang tampil, bukan urutan kata. Simpan pasangan ID/EN di kamus i18n bersama; placeholder seperti `{step}` dan `{total}` tetap sama.
- Untuk ID, tulis `Rp25.000`, `07.00`, `27 Nov 2026`, dan `3 pesanan`. Untuk EN, pakai formatter locale; nilai IDR tetap rupiah. Selama proses, gunakan elipsis tunggal: `Mencetak struk…` / `Printing receipt…`.

## Pola dan contoh

| Situasi | Indonesia | English |
|---|---|---|
| Onboarding sebelum masuk | **Selamat datang di Posmivo**<br>Setelah masuk, cek nama outlet sebelum mulai bertugas. Menu yang tampil sesuai aksesmu. | **Welcome to Posmivo**<br>After signing in, check the outlet name before you start. You’ll see the menus you have access to. |
| Sorotan menu | **Daftar pesanan**<br>Buka Pesanan untuk melihat pesanan masuk dan mengecek statusnya. | **Order list**<br>Open Orders to see incoming orders and check their status. |
| Empty state | **Belum ada penjualan hari ini**<br>Transaksi yang kamu catat akan muncul di sini. | **No sales yet today**<br>Transactions you record will appear here. |
| Gagal mencetak | **Struk belum tercetak**<br>Pastikan printer menyala dan Bluetooth aktif, lalu coba lagi. | **Receipt not printed**<br>Check that the printer is on and Bluetooth is enabled, then try again. |
| Koneksi terputus | Cek antrean transaksi di status koneksi. Tunggu sampai antrean tersinkron sebelum pindah perangkat. | Check the transaction queue under connection status. Wait for the queue to sync before switching devices. |
| Konfirmasi destruktif | **Tutup shift?** Setelah ditutup, kamu tidak bisa mencatat transaksi baru di shift ini. **Ya, tutup shift** / **Tidak jadi** | **Close shift?** You won’t be able to record new transactions in this shift after closing it. **Close shift** / **Keep shift open** |
| Sukses | Pembayaran tercatat. | Payment recorded. |
| Izin | **Izinkan akses Bluetooth?** Posmivo memakai Bluetooth untuk menyambung ke printer struk. | **Allow Bluetooth access?** Posmivo uses Bluetooth to connect to the receipt printer. |

- Onboarding: sebut urutan dan kondisi yang nyata. Jika layar muncul sebelum login, tulis `Setelah masuk`, bukan perintah untuk membuka menu yang belum bisa diakses.
- Sorotan: beri tahu apa yang bisa dilakukan dari kontrol yang disorot. Tombol `Lanjut` hanya memajukan panduan; `Lewati panduan` menutupnya.
- Saat ada masalah: sebut apa yang belum terjadi dan langkah pemulihan. Jangan tampilkan kode teknis, mengarang penyebab, atau menjanjikan data aman jika statusnya belum diketahui. Bedakan koneksi perangkat yang putus dari layanan yang tidak merespons. Sebut dukungan offline hanya untuk alur yang memang mendukungnya.
- Konfirmasi: sebut objek dan dampaknya, lalu beri pilihan aman. Jangan menyebut void sebagai penghapusan; pembatalannya tetap tercatat.

## Istilah tetap

| Indonesia | English | Catatan |
|---|---|---|
| take away | takeout | Jenis pesanan. Label `Take away`; gunakan huruf kecil di tengah kalimat. Jangan ganti label dengan `Bawa pulang`. |
| self order | self-ordering | Fitur pesan lewat QR. Label `Self order`; gunakan huruf kecil di tengah kalimat. Untuk petunjuk, jelaskan aksinya: `pesan lewat QR meja`. |
| makan di sini | dine-in | Jenis pesanan di meja. |
| pesanan | order | Bukan `orderan`; satu pesanan pelanggan. |
| tagihan | bill | Yang harus dibayar pelanggan. |
| transaksi / penjualan | transaction / sales | Satu pembayaran tercatat / ringkasan penjualan. |
| shift / void | shift / void | Gunakan `Batalkan` untuk tindakan yang bukan void tercatat. |
| struk / stok / kembalian | receipt / stock / change | Gunakan kosakata yang biasa dipakai di kasir. |
| masuk / keluar | sign in / sign out | Gunakan pada tombol akun. |

Sebelum rilis: cocokkan istilah dengan nama kontrol yang tampil, cek kedua bahasa, dan pastikan langkah yang dijanjikan bisa dilakukan pada layar dan status tersebut.
