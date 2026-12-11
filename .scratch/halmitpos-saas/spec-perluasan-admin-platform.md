# Spesifikasi perluasan Admin Platform HalmitPOS

Status: ready-for-agent

## Masalah

Admin Platform sudah menangani onboarding, pembayaran manual, pemulihan akun dan perangkat, serta tiket. Namun, masalah yang perlu ditangani tersebar di beberapa layar. Deteksi insiden belum punya siklus penanganan sendiri, audit hanya terlihat per klien, dan Admin belum bisa menangguhkan Organisasi atau mengoreksi pembayaran dari panel. Satu akun Super Admin harus dapat menangani semua operasi ini tanpa membuka akses umum ke data transaksi klien.

## Solusi

Pertahankan satu akun Super Admin. Tambahkan beranda antrean kerja, kotak masuk, penanganan insiden, dan audit lintas klien. Super Admin dapat menangguhkan atau mengaktifkan kembali Organisasi Langganan dan mengoreksi pembayaran dengan memasukkan ulang sandi, melihat dampaknya, serta mencatat alasan. Akses transaksi untuk Bantuan terbatas pada satu transaksi yang terkait dengan tiket. Halmit tetap Beli putus.

## Cerita pengguna

1. Sebagai Super Admin, saya ingin masuk dengan sandi dan mengelola semua operasi tanpa akun kedua.
2. Sebagai Super Admin, saya ingin melihat dan mencabut sesi aktif agar dapat menghentikan akses perangkat yang tidak lagi dipakai.
3. Sebagai pengelola HalmitPOS, saya ingin memulihkan sandi lewat akses server dan mencabut semua sesi lama tanpa menyediakan reset publik.
4. Sebagai Super Admin, saya ingin beranda menampilkan pekerjaan yang belum tuntas dan membuka langsung klien, tiket, atau insiden terkait.
5. Sebagai Super Admin, saya ingin mendapat notifikasi untuk tiket baru, balasan klien, insiden baru, Langganan hampir jatuh tempo, dan undangan kedaluwarsa.
6. Sebagai Super Admin, saya ingin menandai notifikasi sudah dibaca tanpa menghilangkan masalah dari antrean.
7. Sebagai Super Admin, saya ingin sinyal baru menambah konteks insiden terbuka agar kejadian yang sama tidak memenuhi daftar.
8. Sebagai Super Admin, saya ingin mencatat tindakan dan hasil penyelesaian serta melihat kaitan dengan insiden sebelumnya jika masalah berulang.
9. Sebagai pelapor, saya ingin status tiket saya tetap dikelola sendiri, meskipun insiden terkait selesai.
10. Sebagai Super Admin, saya ingin melihat ringkasan akun, Langganan, Outlet, perangkat, dan aktivitas tanpa masuk sebagai klien.
11. Sebagai Super Admin, saya ingin membuka satu transaksi terkait tiket, baca-saja dan dengan alasan, untuk membantu pelapor tanpa membuka data yang tidak diperlukan.
12. Sebagai Super Admin, saya ingin melihat dampak, memasukkan ulang sandi, dan memberi alasan sebelum menangguhkan atau mengaktifkan kembali Organisasi.
13. Sebagai Kasir di Organisasi yang ditangguhkan, saya ingin tetap bisa melunasi tagihan lama dan menyinkronkan transaksi offline yang sah.
14. Sebagai Pemilik, saya ingin tetap bisa membaca dan mengekspor data yang diizinkan serta memakai Bantuan saat Organisasi ditangguhkan.
15. Sebagai Super Admin, saya ingin mencatat pembayaran saat Organisasi ditangguhkan tanpa mengaktifkannya kembali secara otomatis.
16. Sebagai Super Admin, saya ingin mengoreksi nominal sambil mempertahankan catatan asli agar riwayat pembayaran dapat ditelusuri.
17. Sebagai Super Admin, saya ingin melihat dampak koreksi ke periode terakhir dan akses sebelum menyimpan, tanpa menggeser periode lain yang sudah dibayar.
18. Sebagai Super Admin, saya ingin memfilter dan mengekspor audit lintas klien tanpa membawa kredensial atau isi transaksi.
19. Sebagai klien Beli putus, saya ingin akses lama tetap berjalan tanpa tagihan bulanan atau penangguhan lewat alur Langganan.

## Keputusan implementasi

- **Akun dan sesi.** Satu akun Super Admin, terpisah dari akun POS, masuk dengan sandi. Batasi percobaan masuk. Sesi dapat dilihat dan dicabut; pencabutan ditegakkan oleh server. Perubahan sandi mencabut semua sesi lama. Pemulihan dilakukan lewat akses server oleh pengelola HalmitPOS, tanpa reset publik.
- **Tindakan berisiko.** Penangguhan, pengaktifan kembali, dan koreksi pembayaran memerlukan masukkan ulang sandi, alasan, serta pratinjau Organisasi, nilai sebelum/sesudah, dan dampak. Catat tindakan yang berhasil. Tidak ada persetujuan Admin kedua. Jika keadaan berubah sejak pratinjau, minta Admin meninjau dampak terbaru sebelum menyimpan.
- **Penangguhan.** Hanya untuk Organisasi Langganan. Server langsung memblokir penjualan baru dan tambahan item. Pertahankan pelunasan tagihan lama, replay offline sah, baca/ekspor Pemilik, dan Bantuan. Pratinjau menjelaskan bahwa tablet offline memakai batas akses terakhir yang diterimanya. Setelah menerima perubahan, tablet mengikuti pembatasan server. Halmit Beli putus dikecualikan.
- **Status terpisah.** Perpanjangan dan koreksi tetap bisa dicatat saat ditangguhkan. Pembayaran tidak membatalkan penangguhan; pengaktifan kembali tidak memperpanjang Langganan. Status akses Langganan mengikuti periode dan tenggang yang ada setelah penangguhan dicabut.
- **Koreksi pembayaran.** Buat catatan koreksi baru yang merujuk pembayaran asli. Nominal pembayaran lama dapat dikoreksi. Perubahan masa aktif dan akses hanya untuk periode berbayar terakhir; tolak perubahan yang menggeser periode lain yang sudah dibayar. Jika hasil koreksi melewati tenggang, pembatasan penjualan baru berlaku langsung, dengan dampak terlihat sebelum Admin menyetujui. Transaksi sah, pelunasan tagihan lama, baca/ekspor Pemilik, dan Bantuan tetap tersedia. Koreksi pencatatan tidak mengembalikan uang otomatis.
- **Akses untuk Bantuan.** Akses baca-saja dari tiket terkait, untuk satu transaksi dalam Organisasi dan Outlet tiket, dengan alasan wajib. Tampilkan nomor transaksi, waktu, Outlet, status, metode pembayaran, nominal, dan status cetak. Jangan tampilkan nama pelanggan, daftar item, data kartu, atau kredensial. Tidak ada ekspor transaksi dari alur ini. Audit menyimpan pelaku, waktu, alasan, dan referensi yang diperlukan tanpa isi transaksi.
- **Antrean dan kotak masuk.** Beranda memprioritaskan Langganan hampir habis, undangan belum dipakai, tiket menunggu, dan insiden aktif. Item menaut ke konteks terkait. Kotak masuk memberi notifikasi untuk tiket baru, balasan klien, insiden baru, Langganan yang masuk tujuh hari sebelum jatuh tempo, dan undangan belum dipakai saat kedaluwarsa. Gabungkan pengingat berulang untuk kondisi yang sama. Membaca notifikasi tidak menyelesaikan item antrean.
- **Insiden.** Pertahankan aturan deteksi yang ada. Simpan insiden dengan status Terdeteksi, Ditangani, atau Selesai, sinyal dan tiket terkait, serta riwayat tindakan. Gabungkan sinyal baru selama masih terbuka. Setelah selesai, kejadian yang kembali memenuhi ambang membuat insiden baru yang merujuk sebelumnya. Wajibkan catatan penyelesaian. Jangan menutup tiket klien otomatis atau memperluas visibilitas tiket.
- **Audit.** Sediakan audit lintas klien dengan filter Organisasi, tindakan, dan tanggal; ekspor mengikuti filter yang sama. Catat perubahan akses, perubahan pembayaran, dan pembukaan transaksi untuk Bantuan. Jangan menyimpan sandi, token, atau isi transaksi di audit.
- **Batas otomasi.** Sistem boleh mendeteksi, mengingatkan, dan mengarahkan pekerjaan ke antrean. Sistem tidak mengonfirmasi pembayaran atau menjatuhkan penangguhan manual. Aturan pembatasan akibat akhir masa Langganan tetap berlaku.

## Keputusan pengujian

- Uji perilaku melalui API dengan PostgreSQL terpisah, mengikuti pola pengujian onboarding, sesi, pembayaran, Bantuan, dan isolasi yang ada. Gunakan dua Organisasi sintetis dan satu fixture Beli putus. Periksa respons dan dampak yang terlihat pada akses serta riwayat, bukan struktur internal.
- Uji login yang dibatasi, pencabutan sesi dan pergantian sandi, penolakan pengguna POS pada API Admin, sandi konfirmasi salah, pratinjau kedaluwarsa akibat perubahan keadaan, dan retry tanpa koreksi atau perubahan akses ganda.
- Uji penangguhan, pembayaran saat ditangguhkan, pengaktifan kembali tanpa perpanjangan, koreksi nominal periode lama, penolakan pergeseran periode yang sudah dibayar, dan koreksi yang melewati tenggang. Periksa pelunasan lama, baca/ekspor, Bantuan, dan pengecualian Halmit.
- Uji buka transaksi terkait dan penolakan lintas Organisasi atau Outlet. Periksa bahwa respons, audit, dan ekspor hanya memuat data yang diizinkan.
- Uji penggabungan dan pengulangan insiden, catatan penyelesaian, tiket yang tetap terbuka, pemicu dan deduplikasi pengingat, serta antrean yang tetap tampil setelah notifikasi dibaca.
- Verifikasi panel, konfirmasi, fokus keyboard, dan keadaan kosong atau gagal di BrowserOS Neo mengikuti matriks proyek. Uji tablet offline di emulator Android dengan fixture sintetis: perubahan diterapkan setelah tersambung, transaksi sah tetap sinkron tepat sekali, dan operasi baru yang tidak diizinkan ditolak.

## Di luar cakupan

- Akun Admin kedua, pembagian peran operator, MFA, passkey, dan reset sandi publik.
- Penghapusan atau penggabungan Organisasi, pemindahan data antar-Organisasi, dan masuk sebagai klien.
- Ekspor transaksi dari Bantuan, pengiriman email atau WhatsApp otomatis, payment gateway, dan pengembalian dana otomatis.
- Perubahan akses Beli putus Halmit, data atau layanan instalasi lama, dan rilis produksi sebagai bagian dari penulisan spesifikasi.

## Catatan

Spesifikasi merangkum [keputusan perluasan Admin Platform](decisions.md) dan melengkapi [spesifikasi pengaturan paket](spec-pengaturan-paket.md). Koreksi pembayaran harus memakai aturan periode berbayar tiket 08. Penangguhan dan koreksi yang mengubah akses memakai aturan offline tiket 12. Alur antrean, insiden, Bantuan, serta audit memakai perilaku yang sudah ada sebagai dasar tanpa mengubah tiket 08–12.
