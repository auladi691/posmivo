# Tone of Voice — HalmitPOS (UI Bahasa Indonesia)

Gaya bahasa ini diambil dari analisis string `values-in` aplikasi Gojek Android (±17.900 entri berpasangan EN/ID, ±12.400 string unik; ±400 dibaca manual per kategori). Gojek dipakai **hanya sebagai referensi**. Kutipan Gojek tidak boleh disalin ke UI HalmitPOS.

Penyesuaian utama: Gojek bicara ke konsumen dengan bahasa gaul ("gak", "udah", "batalin"). HalmitPOS dipakai kasir dan pemilik usaha saat jam ramai, jadi kita ambil **kehangatan dan strukturnya**, tapi kosakatanya tetap **baku-santai**: kalimat pendek, kata baku, tanpa slang.

---

## 1. Prinsip suara

1. **Ramah, bukan formal.** Sapa pengguna dengan "kamu", kalimatnya seperti obrolan. Gojek: `"Kamu belum punya voucher"`, bukan "Anda tidak memiliki voucher".
2. **Selalu ada langkah berikutnya.** Error dan empty state harus memberi tahu apa yang bisa dilakukan. Gojek: `"Cek koneksi Wi-Fi atau kuota internetmu dan coba lagi, ya."`
3. **Menenangkan saat ada masalah.** Akui masalahnya, ambil tanggung jawab ("kami"), dan jangan salahkan pengguna. Gojek: `"Tenang, langsung kami tangani. Coba lagi, ya."`
4. **Jujur soal akibat.** Konfirmasi yang merusak data menyebut apa yang akan hilang. Gojek: `"Begitu dihapus, alamat ini akan hilang selamanya."`
5. **Singkat untuk kasir yang sibuk.** Judul 2–5 kata, isi paling banyak 1–2 kalimat, tombol 1–3 kata. Pengguna melirik layar, tidak membacanya.

---

## 2. Aturan dasar

| Aspek | Aturan HalmitPOS | Dasar dari Gojek |
|---|---|---|
| Kata ganti | **kamu / -mu** untuk pengguna; **kami** untuk HalmitPOS. Jangan pakai "Anda" (kecuali teks legal dan struk untuk pelanggan). | "kamu/-mu" ±3.200 kali, "Anda" hanya ±94 kali (sisa modul lama) |
| Register | Baku-santai: `belum`, `tidak`, `sudah`, `batalkan`. Hindari `gak`, `udah`, `batalin`, `nih`, `dong`. | Gojek: "gak" 953× vs "tidak" 228×. HalmitPOS sengaja lebih rapi. |
| Partikel | `ya` di akhir ajakan atau saran: "Coba lagi, ya." Maksimal satu per layar. `yuk` hanya di empty state. | ", ya" ±800×, "yuk" ±300× |
| Kapitalisasi | **Sentence case** untuk semua judul, tombol, label, dan menu: "Tutup shift", bukan "Tutup Shift". Huruf kapital hanya untuk nama diri dan singkatan (PIN, QRIS, PPN). | "Lihat semua", "Pasang PIN", "Rincian pembayaran" |
| Titik | Judul dan tombol tanpa titik. Isi/deskripsi yang berupa kalimat pakai titik. | "Yah, internetnya mati" (judul) / "...coba lagi, ya." (isi) |
| Tanda seru | Hanya untuk sukses atau kabar baik, satu per layar. Jangan dipakai di error dan peringatan. | "Hore, kode promo berhasil dituker!" |
| Tanda tanya | Judul konfirmasi berbentuk pertanyaan: "Batalkan pesanan?" | "Batalin pembayaran?" |
| Elipsis | Pakai `…` (satu karakter) untuk proses yang sedang berjalan: "Mencetak struk…" | "Memuat…", "Memverifikasi PIN..." |
| Emoji | **Tidak dipakai** di UI POS (Gojek pun jarang, hanya ±41 string). | "Jangan tutup halaman ini, ya ✋" |
| Interjeksi | "Yah," dan "Hore," hanya di judul empty state, offline, atau sukses yang ringan. Jangan pakai "Hiks" atau "Huhu". | "Yah, ada sedikit masalah" |
| Kata serapan | Istilah yang sudah lazim di kasir boleh tetap Inggris: *shift*, *void*, *printer*, *login*, *QRIS*. Kata umum harus Indonesia: "Muat ulang" (bukan *Refresh*), "Ekspor" (bukan *Export*), "Pengaturan" (bukan *Settings*). | Gojek mencampur "Refresh" dan "Eksplor" |
| Angka & uang | `Rp` langsung menempel angka, titik sebagai pemisah ribuan, tanpa desimal: **Rp25.000**. Bentuk singkat di kartu: **Rp1,2 jt**, **Rp25 rb**. Angka besar pakai `tabular-nums`. | "Rp25.000", "Rp3.500", "s.d. Rp50 jt" |
| Waktu | Jam pakai titik, format 24 jam: **07.00**, **21.30**. Tanggal: **27 Nov 2026**. | "setelah jam 07.00" |
| Jumlah | Angka dan satuan: "3 item", "2 pesanan". Sisa percobaan ditulis eksplisit. | "Kamu bisa coba 2 kali lagi." |

---

## 3. Pola per jenis copy

### Tombol / CTA
- Gojek: `"Coba lagi"`, `"Lihat semua"`, `"Nanti aja"`, `"Iya, hapus"`, `"Oke, mengerti"`
- **Pola:** kata kerja + objek, 1–3 kata. Tombol primer menyebut aksinya ("Bayar Rp48.000", "Tutup shift"), jangan "OK" atau "Ya". Tombol sekunder yang menolak: "Nanti saja" / "Tidak jadi".
- Tombol konfirmasi berbentuk **"Ya, [aksi]"**: "Ya, hapus", "Ya, batalkan".

### Judul
- Gojek: `"Rincian pesanan"`, `"Metode pembayaran"`, `"Butuh bantuan?"`, `"Pantau pesananmu (%1d)"`
- **Pola:** kata benda, sentence case, tanpa titik. Pertanyaan hanya kalau mengajak memilih.

### Empty state
- Gojek: `"Kamu belum punya voucher"` + `"Nanti kalau udah ada, kamu bisa cek di sini."`
- Gojek: `"Belum ada isinya, nih..."`
- Gojek: `"Gak ketemu, nih"` + `"Coba ganti pakai kata lain, ya."`
- Gojek: `"Mulai beli voucher, yuk!"`
- **Pola:** Judul **"Belum ada [hal]"** (netral, bukan "Kosong"/"Tidak ada data"). Isi: kapan datanya muncul atau apa yang bisa dilakukan. Tambahkan CTA kalau pengguna bisa mengisinya sendiri.

### Error
- Gojek: `"Yah, ada sedikit masalah"` + `"Tenang, lagi dibenerin sama tim kami. Coba lagi, atau kembali nanti, ya!"`
- Gojek: `"Server kami padat merayap…"`
- Gojek: `"Pastikan tanggal dan waktu di perangkatmu sudah benar, lalu coba lagi."`
- Gojek: `"PIN-nya salah. Kamu bisa coba 2 kali lagi."`
- **Pola:** Judul = apa yang terjadi, dalam bahasa manusia. Isi = penyebab yang mungkin + langkah konkret ("Cek…, lalu coba lagi."). Jangan tampilkan kode teknis. Kalau masalahnya di sistem, pakai "kami". Jangan pakai "Gagal!" atau "Terjadi kesalahan".

### Konfirmasi destruktif
- Gojek: `"Beneran mau batalin booking?"` / `"Batalin pembayaran?"`
- Gojek: `"Begitu dihapus, gak bisa balik lagi ya."`
- Gojek: `"Akunmu akan dihapus secara permanen. Jadi, kamu gak bisa lagi akses riwayat pesanan…"`
- Gojek tombol: `"Iya, hapus"` / `"Gak jadi"`
- **Pola:** Judul **"[Aksi] [objek]?"**. Isi: akibat yang tidak bisa dibatalkan. Tombol merah **"Ya, [aksi]"** dan tombol netral **"Tidak jadi"**. Jangan pakai "Yakin?" saja tanpa objek.

### Sukses
- Gojek: `"PIN berhasil diubah"` + `"Kamu berhasil mengubah PIN buat GoPay kamu."`
- Gojek: `"Berhasil tersalin"`, `"Nomor transaksi berhasil disalin!"`
- Gojek: `"Hore, kode promo berhasil dituker!"`
- **Pola:** Toast = **"[Objek] berhasil [di-kerja]"**, tanpa isi tambahan. Layar sukses besar (pembayaran) boleh pakai satu tanda seru dan langkah berikutnya.

### Loading
- Gojek: `"Memuat…"`, `"Memverifikasi PIN..."`, `"Tunggu sebentar, ya. Pesanan kamu sedang diproses."`, `"Jangan tutup halaman ini, ya"`
- **Pola:** **me-[kerja] + objek + …** ("Mencetak struk…"). Untuk proses lama, tambahkan alasan atau peringatan: "Jangan tutup aplikasi, ya."

### Offline / jaringan
- Gojek: `"Yah, internetnya mati"`, `"Internetmu kurang stabil"`
- Gojek: `"Cek koneksi Wi-Fi atau kuota internetmu dan coba lagi, ya."`
- Gojek: `"Saat ini kami gak bisa terhubung ke server. Mohon kembali beberapa saat lagi, ya."`
- **Pola:** Bedakan *perangkat offline* dari *server bermasalah*. Untuk POS, selalu jelaskan apa yang **tetap bisa dilakukan** (transaksi offline tetap jalan).

### Izin (permission)
- Gojek: `"Boleh kami akses penyimpanan HP-mu?"` + `"Laporan riwayat pesananmu akan disimpan di sana setelah kamu ijinkan kami mengaksesnya."`
- Gojek tombol: `"Beri akses"` / `"Nanti saja"`
- **Pola:** Judul berupa pertanyaan sopan "Izinkan akses [X]?". Isi menjelaskan manfaatnya bagi pengguna. Tulis "izin", bukan "ijin".

---

## 4. Terapkan ke HalmitPOS

| Konteks | Sebelum | Sesudah |
|---|---|---|
| Empty penjualan (judul) | Tidak ada data | Belum ada penjualan hari ini |
| Empty penjualan (isi) | Data transaksi kosong. | Transaksi yang kamu catat akan muncul di sini. |
| Empty penjualan (CTA) | Buat Transaksi Baru | Mulai transaksi |
| Menu terlaris kosong | Data Menu Terlaris Tidak Tersedia | Belum ada menu terlaris. Datanya muncul setelah ada penjualan. |
| Offline (banner) | Error: No connection | Kamu sedang offline. Transaksi tetap tersimpan dan akan disinkronkan nanti. |
| Offline (server) | Gagal menghubungi server (500) | Server kami sedang sibuk. Coba lagi sebentar, ya. |
| Printer error (judul) | Print Failed! | Struk belum tercetak |
| Printer error (isi) | Printer tidak ditemukan. | Pastikan printer menyala dan Bluetooth aktif, lalu coba lagi. |
| Printer error (CTA) | OK | Cetak ulang |
| Tutup shift (judul) | Apakah Anda yakin? | Tutup shift sekarang? |
| Tutup shift (isi) | Shift akan ditutup. | Setelah ditutup, transaksi baru tidak bisa dicatat di shift ini. Pastikan kas sudah dihitung. |
| Tutup shift (tombol) | Ya / Tidak | Ya, tutup shift / Tidak jadi |
| Void (judul) | Konfirmasi Void | Void pesanan #A012? |
| Void (isi) | Data akan dihapus permanen! | Pesanan ini akan dibatalkan dan tercatat di laporan void. Tindakan ini tidak bisa diurungkan. |
| Void (tombol) | Hapus | Ya, void |
| Pembayaran berhasil | Transaksi Sukses!!! | Pembayaran berhasil! Kembalian Rp12.000 |
| Bill belum lunas | Status: Unpaid | Tagihan belum lunas, kurang Rp35.000 |
| Stok menipis | Warning: Low stock | Stok Es Kopi Susu tinggal 3. Tambah stok, ya. |
| Stok habis | Item Out of Stock | Es Kopi Susu habis, jadi tidak bisa dipesan |
| PIN salah | PIN Invalid! | PIN salah. Kamu bisa coba 2 kali lagi. |
| Sesi habis | Session expired. Silakan login. | Sesi kamu sudah berakhir. Masuk lagi untuk melanjutkan. |
| Sinkron antrean (proses) | Syncing data... | Menyinkronkan 5 transaksi… |
| Sinkron antrean (sukses) | Sync completed | 5 transaksi berhasil disinkronkan |
| Sinkron antrean (gagal) | Sync failed | 2 transaksi belum tersinkron. Kami coba lagi saat koneksi kembali. |
| Ekspor berhasil | Export Success | Laporan berhasil diekspor ke folder Unduhan |
| Greeting dashboard | Selamat Datang, Admin | Selamat pagi, Rina. Semoga ramai hari ini! |
| Tes jaringan (baik) | Status: OK 45ms | Koneksi stabil (45 ms). Siap transaksi online. |
| Tes jaringan (lemah) | Latency tinggi | Koneksi lambat (820 ms). Transaksi tetap bisa dicatat secara offline. |

---

## 5. Daftar kata

| Pakai | Hindari | Catatan |
|---|---|---|
| Pesanan | Order, orderan | Pesanan dari pelanggan |
| Tagihan | Bill, invoice | Yang harus dibayar pelanggan |
| Transaksi | Penjualan (untuk satu item) | "Penjualan" untuk agregat/laporan |
| Kasir | Operator, user | Peran staf |
| Shift | Sif, giliran | Buka shift / tutup shift |
| Void | Hapus pesanan | Pembatalan tercatat; "Batalkan" untuk yang belum disimpan |
| Struk | Nota, receipt | Cetak struk, kirim struk |
| Menu | Produk, item (di UI kasir) | "Item" hanya untuk jumlah: "3 item" |
| Stok | Inventori, persediaan | |
| Kembalian | Change, uang kembali | |
| Lunas / belum lunas | Paid / unpaid | |
| Meja | Table | |
| Pelanggan | Customer, konsumen | |
| Masuk / keluar | Login / logout (di tombol) | "Login" boleh di teks bantuan |
| Coba lagi | Retry, ulangi | |
| Muat ulang | Refresh, reload | |
| Simpan | Save, submit | |
| Batal / Tidak jadi | Cancel | "Tidak jadi" untuk menolak konfirmasi |
| Izin | Ijin | |
| Disinkronkan | Di-sync | |
| Berhasil | Sukses | "Pembayaran berhasil" |
| Belum ada [X] | Data kosong, no data | Empty state |
| Kamu | Anda, Bapak/Ibu | Kecuali teks legal dan struk |
| sudah, tidak, belum | udah, gak, blm | Baku-santai |

---

## 6. Cek cepat sebelum rilis

- [ ] Pakai "kamu", sentence case, judul tanpa titik.
- [ ] Error memberi langkah konkret, tanpa kode teknis dan tanpa tanda seru.
- [ ] Konfirmasi destruktif menyebut akibatnya; tombolnya "Ya, [aksi]" / "Tidak jadi".
- [ ] Nominal ditulis `Rp12.000`, jam `07.00`.
- [ ] Istilah sesuai daftar kata; brand hanya **HalmitPOS**.
