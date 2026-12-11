# Spesifikasi pengaturan paket di Admin Platform

Status: ready-for-agent

## Masalah

Admin Platform bisa memilih paket dan mencatat pembayaran, tetapi fitur paket dan tarif Starter/Bisnis ditentukan di kode. Admin belum bisa menerbitkan aturan baru atau memberi satu Organisasi fitur tambahan tanpa upgrade. Perubahan juga harus menghormati periode yang sudah dibayar dan akses klien Beli putus.

## Solusi

Admin mengelola versi Starter, Bisnis, dan Pro (Custom), melihat dampak sebelum menerbitkan, serta memberi tambahan fitur per Organisasi. Setiap pembayaran mengunci harga, fitur, dan kuota untuk periode yang dibayar. Detail klien menunjukkan akses saat ini, akses yang sudah dibayar untuk periode berikutnya, tambahan fitur, kuota terpakai, masa aktif, dan riwayat perubahan.

## Cerita pengguna

1. Sebagai Admin Platform, saya ingin mengubah fitur, tarif, dan batas Outlet paket yang ada dalam draf agar bisa memeriksa perubahan sebelum berlaku.
2. Sebagai Admin Platform, saya ingin melihat beda harga, fitur, kuota, dan klien terdampak, termasuk klien yang perlu ditindaklanjuti karena batas Outlet turun.
3. Sebagai Admin Platform, saya ingin menerbitkan draf dengan alasan dan melihat siapa yang menerbitkannya agar perubahan bisa ditelusuri.
4. Sebagai Admin Platform, saya ingin menerbitkan versi koreksi tanpa mengubah periode yang sudah dibayar.
5. Sebagai Admin Platform, saya ingin sistem menolak fitur atau kombinasi prasyarat yang tidak didukung agar pilihan di panel sesuai perilaku aplikasi.
6. Sebagai Admin Platform, saya ingin menambah fitur untuk satu Organisasi dengan alasan dan tanggal berakhir opsional agar tidak perlu mengubah paket semua klien.
7. Sebagai Admin Platform, saya ingin mencabut tambahan lebih awal dengan alasan tercatat dan melihat kenapa tambahan berhenti jika prasyaratnya hilang.
8. Sebagai Admin Platform, saya ingin melihat ringkasan akses, kuota, masa aktif, dan riwayat klien agar bisa menjawab pertanyaan tentang fitur yang tersedia.
9. Sebagai Admin Platform, saya ingin form pembayaran mendeteksi tarif yang berubah setelah form dibuka agar pembayaran tidak tercatat dengan nominal yang salah.
10. Sebagai Admin Platform, saya ingin mencatat transfer sesuai penawaran lama dengan referensi dan alasan agar jumlah tercatat sesuai pembayaran yang diterima.
11. Sebagai Admin Platform, saya ingin mencatat nominal Pro sesuai kontrak tanpa memakai tarif baku Starter atau Bisnis.
12. Sebagai Admin Platform, saya ingin sistem menolak perpanjangan yang kuotanya tidak cukup agar Outlet tidak dinonaktifkan otomatis.
13. Sebagai pelanggan baru, saya ingin mendapat aturan paket yang sudah terbit saat pembayaran pertama dicatat, dengan pengecualian untuk penawaran lama yang sah.
14. Sebagai pelanggan aktif, saya ingin perubahan paket tidak mengubah akses yang sudah dibayar, termasuk ketika membayar beberapa periode lebih awal.
15. Sebagai pelanggan yang upgrade, saya ingin tahu kapan paket baru mulai berlaku dan bisa mendapat tambahan fitur khusus bila diperlukan sebelum periode berikutnya.
16. Sebagai Pemilik, saya ingin menambah Outlet hanya jika kuota saat ini dan semua periode mendatang yang sudah dibayar masih mencukupi.
17. Sebagai Pemilik, saya ingin tetap bisa membaca dan mengekspor data historis dari waktu fitur aktif tanpa membuka akses data baru dari fitur itu.
18. Sebagai Kasir, saya ingin tagihan yang sudah sah tetap bisa dilunasi saat akses fitur berakhir, tanpa membuka tagihan baru atau menambah item lewat fitur tersebut.
19. Sebagai Kasir offline, saya ingin transaksi yang dibuat sebelum batas akses perangkat tetap bisa disinkronkan saat tersambung kembali.
20. Sebagai klien Beli putus, saya ingin mempertahankan akses tanpa tagihan bulanan, undangan baru, atau perubahan akun.

## Keputusan implementasi

- **Versi paket.** Starter, Bisnis, dan Pro tetap tiga paket yang ada. Draf tidak mengubah akses. Tombol Terbitkan sekarang membuat versi baru dengan alasan dan pelaku. Simpan riwayat versi; koreksi lewat penerbitan baru. Batas yang lebih rendah boleh terbit setelah pratinjau menyebut klien yang perlu ditindaklanjuti. Daftar itu tidak mengubah akses berjalan.
- **Tarif dan batas.** Saat rilis, salin aturan yang ada: Starter Rp149.000/bulan dan tepat satu Outlet; Bisnis Rp245.000/Outlet/bulan dan minimal satu Outlet; Pro memakai nominal kontrak dan minimal dua Outlet. Tarif Starter/Bisnis dan batas maksimum Bisnis/Pro bisa diubah lewat versi baru. Kuota aktual tetap bagian dari pembayaran klien. Jangan mengubah akses atau tanggal aktif klien yang sudah ada ketika migrasi awal.
- **Pembayaran.** Pertahankan pencatatan manual dan perpanjangan satu bulan kalender Jakarta dari tanggal bayar atau akhir periode berbayar terakhir, mana yang lebih akhir. Kunci harga, fitur, dan kuota per periode saat pembayaran dicatat. Pembayaran pertama atau setelah tidak ada periode aktif mulai saat bayar; pembayaran lebih awal mulai setelah periode sebelumnya berakhir. Upgrade mengambil periode baru, tanpa prorata atau penurunan paket lewat form pembayaran. Retry tidak mencatat pembayaran ganda atau memakai tarif baru untuk pembayaran yang sama.
- **Penawaran lama.** Jika tarif berubah setelah form dibuka, minta Admin memeriksa ulang nominal. Penawaran yang disampaikan sebelum perubahan tarif bisa dipakai dengan versi, referensi, dan alasan yang tercatat. Sistem menghitung nominal Starter/Bisnis dari versi itu; nominal bebas hanya untuk Pro sesuai kontrak.
- **Kuota.** Tolak pencatatan perpanjangan jika kuota yang dipilih tidak memenuhi jumlah Outlet aktif. Tolak penambahan Outlet yang melebihi kuota periode sekarang atau salah satu periode mendatang yang sudah dibayar. Jangan menonaktifkan Outlet otomatis.
- **Akses efektif.** API menerapkan versi untuk periode yang berjalan dan tambahan aktif, bersama aturan peran dan Outlet. Tab pengaturan hanya menawarkan fitur bisnis yang didukung; tolak konfigurasi tanpa prasyarat. Login, isolasi Organisasi, izin peran, dan Bantuan tidak bisa dimatikan. Klien Beli putus tidak masuk jalur langganan ini.
- **Tambahan per Organisasi.** Tambahan hanya dapat memberi akses, dengan alasan wajib dan tanggal berakhir opsional. Bisa langsung aktif atau dicabut lebih awal secara online, dengan alasan pencabutan. Akses ikut berhenti jika prasyarat hilang. Detail klien menjelaskan status dan penyebabnya; perangkat offline mengikuti batas akses terakhir yang diterima sampai tersambung kembali.
- **Tenggang dan akses historis.** Saat tenggang tujuh hari, gunakan versi dan kuota periode terakhir plus tambahan yang masih berlaku. Setelah tenggang, pertahankan pembatasan yang ada. Saat akses fitur berakhir, hentikan penggunaan baru; pertahankan pelunasan tagihan sah, replay offline yang sah, serta baca/ekspor historis untuk Pemilik sesuai periode saat fitur tersedia. Laporan dengan rentang campuran tidak membuka data baru dari periode tanpa hak fitur.

## Keputusan pengujian

- Gunakan integrasi di API dengan PostgreSQL terpisah sebagai pengujian utama. Periksa hasil dari sudut pandang pemanggil: status, periode, nominal, dan akses yang benar. Gunakan pola pengujian onboarding, pembayaran, akses paket, dan isolasi dua Organisasi yang sudah ada.
- Uji draf tanpa efek, pratinjau, publikasi dan koreksi, riwayat dan audit, validasi prasyarat, penolakan pengguna non-Admin, serta isolasi tambahan lintas Organisasi dan izin peran.
- Uji pembayaran pertama dan perpanjangan bertumpuk, upgrade, tarif berubah ketika form terbuka, penawaran lama, Pro, retry idempoten, akhir bulan Jakarta, batas periode, dan tenggang. Uji perlombaan antara penerbitan dan pembayaran maupun antara pembayaran dan penambahan Outlet.
- Uji kuota sekarang dan mendatang, perpanjangan yang tidak cukup, tanpa penonaktifan otomatis. Uji tambahan aktif, berakhir, dicabut, atau kehilangan prasyarat. Uji baca/ekspor lintas periode dan pembayaran tagihan lama tanpa izin menambah item.
- Uji migrasi pada PostgreSQL terpisah dengan langganan aktif dan klien Beli putus. Bandingkan akses, tanggal aktif, dan riwayat sebelum serta sesudah migrasi.
- Verifikasi panel Admin melalui BrowserOS Neo. Uji batas akses dan replay di emulator Android dengan fixture sintetis, termasuk antrean sah yang dikirim tepat sekali setelah perangkat tersambung. Jangan gunakan transaksi produksi sebagai fixture.

## Di luar cakupan

- Membuat paket baru, menjadwalkan penerbitan, prorata, menurunkan paket melalui pencatatan pembayaran, serta penagihan otomatis atau payment gateway.
- Pengecualian per Outlet, pengurangan fitur per Organisasi melalui pengecualian, atau fitur baru yang belum didukung sistem.
- Perubahan kontrak Beli putus, akun Halmit, instalasi lama, penerapan migrasi ke produksi, dan rilis APK sebagai bagian dari penulisan spesifikasi.

## Catatan

Spesifikasi ini merangkum 23 keputusan di [catatan keputusan](decisions.md) dan melengkapi [spesifikasi rilis awal](spec.md). Pelacak yang dipakai untuk spesifikasi ini mengikuti catatan SaaS lokal di `.scratch`.
