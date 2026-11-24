# Checkpoint perbaikan tablet, 28 Oktober 2026

## Status saat sesi disimpan

Pembaruan setelah checkpoint: atas permintaan pemilik, informasi/tombol shift di topbar dihapus dari implementasi lokal. Buka/tutup shift tetap melalui halaman Shift & kas. Jangan menambahkan kembali shortcut tersebut saat melanjutkan audit; usulan shortcut dalam catatan awal sudah dibatalkan.

Pemilik meminta semua temuan audit tablet diperbaiki, lalu meminta menyimpan sesi sebelum pengujian akhir selesai. Implementasi sudah banyak berubah di working tree lokal, tetapi **belum selesai diverifikasi, belum commit, belum push, dan belum deploy**. Jangan menyebut versi live sudah menerima perubahan ini.

- Repository: `/Users/definiteuxd/Documents/POS`, branch `main`, HEAD `932f17e`.
- Production tetap InstaBox. Tidak ada perubahan data/deployment production pada sesi perbaikan ini.
- Audit awal tetap disimpan sebagai riwayat di `docs/UAT_TABLET_AUDIT_2026-10-28.md`. Temuan pada dokumen itu menggambarkan APK production sebelum perbaikan.
- Keputusan desain tetap mengikuti `docs/design-system.md` dan `docs/design-direction.md`: identitas hijau Posmivo, permukaan data solid, glass dibatasi pada navigasi/overlay, antarmuka tablet sederhana. Tidak mengganti branding atau membuat aset baru.

## Implementasi yang sudah ditulis

| Area                   | Progres lokal                                                                                                                                                                                                                                                                                                           |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Draft kasir            | Snapshot atomik di localStorage, dibatasi per pengguna dan outlet. Cart, tipe pesanan, meja, tamu, pelanggan, catatan, dan diskon dipulihkan bersama. Migrasi draft sessionStorage lama tersedia. Peringatan jika penyimpanan gagal tersedia.                                                                           |
| Pembayaran belum pasti | Permintaan pembayaran penuh beserta kunci idempotensi dipertahankan lintas reload/relaunch. Jangan membuat transaksi baru saat hasil permintaan sebelumnya belum pasti.                                                                                                                                                 |
| Reset konteks pesanan  | Sesudah pesanan tersimpan/pembayaran sukses, meja, pelanggan, tamu, catatan, dan diskon dibersihkan agar pesanan berikutnya tidak memakai konteks lama.                                                                                                                                                                 |
| Logout                 | Konfirmasi jika ada draft yang belum dikirim. Draft pengguna tersebut dibersihkan setelah keluar; permintaan pembayaran belum pasti tetap dipertahankan untuk diperiksa saat akun yang sama masuk lagi.                                                                                                                 |
| Back Android           | Bridge meminta dialog HTML teratas menutup terlebih dahulu; lalu kembali ke halaman aplikasi sebelumnya. Di root tersedia konfirmasi keluar yang menjelaskan cetak otomatis memerlukan aplikasi terbuka. Pengaturan printer native ditutup lebih dahulu.                                                                |
| Ukuran teks Android    | WebView mengikuti font scale sistem, menggantikan textZoom tetap 100. Uji font besar belum selesai.                                                                                                                                                                                                                     |
| Notifikasi             | Lebar grid/anak panel dibatasi agar tidak meluber; filter dapat bergulir di dalam panel; waktu tidak lagi terpengaruh gaya pill tanggal topbar. Warna ikon mengikuti jenis notifikasi. Kegagalan printer digabung per tujuan, agen offline digabung per outlet.                                                         |
| Produksi pesanan meja  | API mengizinkan pesanan dine-in terbuka diproses Staf sebelum lunas. Pelayan tetap tidak boleh menandai disiapkan/siap; penyerahan mengikuti izin peran. Penambahan item mengembalikan antrean produksi. Stok tetap mengikuti aturan lama, dipotong saat pelunasan, bukan diklaim sebagai reservasi stok saat produksi. |
| Dialog/form pembayaran | Ringkasan dan form dipisah; header serta footer aksi tetap terlihat, isi form bergulir. Informasi total berulang dikurangi, riwayat sebagian dan referensi opsional dibuat disclosure. Label sumber dana menggunakan format seperti EDC BCA.                                                                            |
| Modal bersama          | Header terpisah dari body scroll. Footer form/picker dapat tetap terlihat. Format cetak diberi aturan overflow tersendiri; tetap perlu regresi visual.                                                                                                                                                                  |
| Shift                  | Shortcut pada topbar untuk peran yang dapat bertransaksi/mengelola shift. Shift dari hari sebelumnya diberi pengingat. Penutupan shift ditolak jika masih ada tagihan sebagian dibayar yang terikat shift tersebut.                                                                                                     |
| Pesanan/kategori       | Respons daftar pesanan menyertakan rincian item/catatan, format jumlah tidak lagi 2.000 untuk dua item, kategori dibuat chip ringkas. Banner sukses besar diganti toast dengan tautan struk bila tersedia.                                                                                                              |
| Pilih meja             | Pilihan 1–50 berupa grid nomor ringkas; tidak menambahkan state kosong/terisi, sesuai permintaan sebelumnya.                                                                                                                                                                                                            |
| Laporan                | Tanggal edit terpisah dari filter yang diterapkan; tombol Terapkan dan validasi rentang ditambahkan. Sumber pembayaran ditempatkan sebelum menu terjual, label KPI menjelaskan penjualan lunas. Dua pembayaran tunai tidak lagi disebut campuran hanya karena ada dua baris pembayaran.                                 |
| Struk                  | Nama outlet disembunyikan jika identik dengan nama brand; label petugas diperjelas. Informasi transaksi/pembayaran dipertahankan.                                                                                                                                                                                       |
| Refresh data           | Data tabel lama dipertahankan saat refresh setelah mutasi; respons terlambat dari endpoint/generasi cache sebelumnya diabaikan.                                                                                                                                                                                         |
| Kontras                | Teks tersier digelapkan dan token kontrol compact menjadi 48 px. Masih ada override ukuran 44 px yang perlu diperiksa satu per satu sebelum mengklaim semua target sentuh 48 px.                                                                                                                                        |

Tidak ada migrasi schema database baru pada perubahan ini. Versi APK release belum dinaikkan dan belum dibangun ulang untuk pengguna.

## Hasil pemeriksaan yang benar-benar sudah diperoleh

- Tes web: **81 lulus** setelah penambahan tes draft dan batas hari shift Jakarta.
- Tes mobile/bridge: **21 lulus**, termasuk protokol Back dialog dan navigasi aplikasi.
- Tes API terbaru: **72 lulus**, terdiri dari 42 unit dan 30 integrasi PostgreSQL. Tes database memakai database sementara, bukan production. Run terakhir tercatat di `/tmp/posmivo-api-final.log` (28 Oktober, 07:15 waktu host).
- Tes integrasi mencakup pembatasan role produksi sebelum lunas, penolakan tutup shift saat pembayaran sebagian belum selesai, dan notifikasi kegagalan cetak yang tidak menggandakan peringatan per tujuan.
- Typecheck seluruh workspace sempat lulus pada tahap awal perubahan. **Harus diulang** setelah revisi terakhir laporan/shift dan test tambahan.
- APK QA debug berhasil dibangun dengan JDK 21: **BUILD SUCCESSFUL**, 3 menit 6 detik. Log `/tmp/posmivo-audit-build.log`.
- APK QA terpasang berdampingan sebagai `com.coffeeshop.pos.audit`; bukan pengganti APK production `com.coffeeshop.pos`.
- Browser dalam aplikasi pada `http://localhost:3000/` berhasil menampilkan login PIN lokal.
- APK QA berhasil memuat HTML lokal, tetapi masih berada di **Menyiapkan akses…**. Karena itu, pengujian native Back, font scale, pemulihan draft di emulator, dan regresi GUI terbaru **belum dapat dinyatakan lulus**.

## Titik tepat untuk melanjutkan

1. Selesaikan kendala bootstrap APK QA lokal. APK mengarah ke `http://10.0.2.2:3000`. Screenshot memperlihatkan HTML login fallback dan status Menyiapkan akses; log server menerima `/auth/me` berulang, tetapi belum membuktikan pemanggilan setup/terminal dari APK selesai. Log Next menunjukkan HMR dev origin `10.0.2.2` diblokir. Ini petunjuk, **bukan akar masalah yang sudah dipastikan**. Jangan melemahkan autentikasi atau konfigurasi production untuk mengatasinya. Opsi pengujian: konfigurasi dev origin emulator secara terbatas setelah membaca dokumentasi Next lokal, atau gunakan build web production lokal dengan URL loopback melalui adb reverse dan QA bundle yang sesuai.
2. Periksa hasil implementasi lokal pada tablet sekitar 1280×800 dan 1024×768 dp: keranjang panjang, Back dialog/navigasi, relaunch draft, notifikasi Pemilik/Manajer, shortcut shift, nomor meja 50, dialog bayar/split/QRIS/EDC, laporan/filter tanggal, dan struk.
3. Uji pembesaran teks Android, keyboard/fokus, area scroll/modal, serta target sentuh. `.quantity button` dan beberapa selector lain masih mengatur 44 px; putuskan hit area yang cukup tanpa membesarkan visual stepper berlebihan. Periksa kontras teks tersier dengan alat kontras.
4. Regresi role dan produksi dine-in sebelum lunas, round tambahan, shift baru/tutup shift yang terhalang tagihan sebagian, dan pemisahan sumber dana. Gunakan database uji/lokal; jangan menutup shift lama production atau menghapus data UAT.
5. Jalankan ulang typecheck, semua tes, format file yang berubah, build production web, dan diff check. Tinjau `apps/web/next-env.d.ts`: Next dev mengubah path tipe menjadi `.next/dev/types`; jangan memasukkan perubahan generated yang tidak disengaja.
6. Selesaikan delivery gate desain dengan bukti konkret, perbarui status resolusi temuan audit dan screenshot. Jangan menulis semua PASS ketika GUI atau hardware belum diuji.
7. Setelah validasi selesai, laporkan hasil dan batasnya. Commit/push/deploy perubahan sesi ini belum dilakukan. APK release signed membutuhkan signing environment yang benar; jangan melemahkan guard release atau membagikan APK QA sebagai rilis client.

## Lingkungan uji untuk resume

- Next lokal masih mendengarkan port 3000; API lokal di `127.0.0.1:4000` saat checkpoint. Periksa ulang dengan `lsof` sebelum menyalakan server baru. `pnpm dev` adalah perintah workspace.
- Database dev adalah PostgreSQL lokal. Jangan mencetak isi `.env`, token, PIN, atau password ke output/dokumentasi.
- AVD: `Posmivo_POS_Tablet_API_35`, emulator-5554, Android 35. ADB: `/Users/definiteuxd/Library/Android/sdk/platform-tools/adb`.
- APK QA: `apps/pos/android/app/build/outputs/apk/debug/app-debug.apk` (sekitar 79 MB). Launch activity: `com.coffeeshop.pos.audit/com.coffeeshop.pos.MainActivity`.
- Build QA memakai init script sementara `/tmp/posmivo-audit.init.gradle`, bundling JS pada debug dan applicationIdSuffix `.audit`. JDK: `/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home`. QA bundling `EXPO_PUBLIC_WEB_URL` menunjuk emulator host lokal. Jangan commit file sementara ini atau mengubah konfigurasi release menjadi debug.
- Screenshot/XML awal QA: `docs/uat-tablet-fixes-2026-10-28/`. Dua screenshot yang ada adalah bootstrap, **bukan bukti layout perbaikan sudah lulus**.
- Helper uji ADB: `/tmp/posmivo-tablet-fix.mjs`; mendukung tap berdasarkan label, snapshot, swipe, type. XML dapat mencantumkan node yang terpotong; selalu periksa screenshot.
- Ruang disk tersisa sekitar **2,2 GiB** setelah build native. Sebelum build besar berikutnya periksa disk; bersihkan hanya hasil build yang bisa dibuat ulang memakai task clean yang sesuai, bukan source/database/keystore/APK release pengguna.
- APK production cadangan tetap `/Users/definiteuxd/Downloads/Posmivo-POS-0.2.1-web.apk`; tidak diganti oleh build QA.

## Batas yang tetap berlaku

- Dua printer Bluetooth/LAN fisik belum tersambung, sehingga hasil kertas/reconnect nyata belum dapat dinyatakan lulus. Antrean/API/generator saja tidak membuktikan printer fisik bekerja.
- Ada empat job cetak dari dua transaksi UAT sebelumnya pada data demo production yang belum dicetak. Tinjau sebelum hardware dihubungkan agar tidak tercetak tanpa sengaja. Jangan menghapus diam-diam.
- Uji dua tablet bersamaan, jaringan putus, suara yang benar-benar terdengar, notifikasi background, dan backup-restore masih perlu gate tersendiri.
- QRIS dinamis tetap ditunda. VPS berbayar dibeli pada akhir setelah client setuju; production tetap InstaBox.
- Tidak ada PIN, password, cookie, token, atau signing secret dalam checkpoint ini.
