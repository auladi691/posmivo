# APK 0.3.2: pembaruan tampilan offline

## Masalah dan penyebab

Pengguna melaporkan APK 0.3.1 masih menampilkan dua pilihan Makan di sini/Bawa pulang, sementara web sudah memakai pemilih ringkas GoFood/GrabFood. Pemeriksaan source menemukan `OfflineShell.response()` selalu melayani HTML yang tersimpan; pemasangan APK tidak menghapus cache tersebut, sesuai kebutuhan menjaga data pengguna. `prepareOfflineShell()` sebelumnya hanya dipanggil ketika workspace data disiapkan. Pemeriksaan berkala terminal membandingkan revisi data katalog/transaksi, sehingga rilis UI saja tidak memicu penyegaran. WebView yang sudah terbuka juga tidak diberi tahu ketika cache UI diperbarui.

Build dan pengujian 0.3.1 berhasil, tetapi belum menguji pembaruan pada tablet yang mempunyai cache tampilan lama. Ini celah verifikasi rilis sebelumnya, bukan bukti pengguna gagal memasang APK.

## Perbaikan

- Memeriksa manifest UI saat APK dibuka, terpisah dari revisi data operasional.
- Memberi waktu maksimal dua detik untuk UI terbaru sebelum memuat salinan yang tersedia. Operasional offline tidak ditahan tanpa batas jika server/internet terganggu.
- Unduhan yang lambat tetap dapat selesai di latar. Setelah ada generasi UI baru pada layar yang sedang digunakan, tampil pemberitahuan Muat ulang; tidak memaksa reload ketika kasir bertransaksi.
- Memeriksa pembaruan UI setiap lima menit. Persiapan cache saat sinkronisasi katalog juga memberi tahu layar ketika generasi UI berubah.
- Penyimpanan manifest tetap atomik setelah seluruh HTML/aset tervalidasi. Kegagalan unduh tidak mengganti manifest aktif. Aset generasi lama dan foto yang tersimpan tetap tersedia saat penyegaran UI tanpa perubahan katalog.
- Tidak menghapus SQLite, draft browser, sesi, konfigurasi printer, atau data server. Tidak ada perubahan perhitungan transaksi.

## Artefak dan hasil

- APK signed 0.3.2, versionCode 10, package `com.coffeeshop.pos`.
- Downloads dan Desktop: `Posmivo-POS-0.3.2.apk`. Gunakan versi ini menggantikan 0.3.1.
- Ukuran: 98.984.168 byte.
- SHA-256: `6b24e31c9e0a675c224b859b09494f4865a645ee7318c7ee35188aa155279b7c`.
- Tanda tangan apksigner cocok dengan 0.3.1; package/version/non-debuggable diverifikasi aapt2. Bundle memuat host VPS produksi dan kanal GoFood/GrabFood.
- 68 tes native dan TypeScript lulus. Tes tambahan: menunggu refresh cepat, batas dua detik saat lambat sambil membiarkan refresh selesai, dan fallback ketika offline tanpa timer tertinggal.
- Build signed Gradle JDK 17 lulus; tidak menyimpan password signing di source/log/dokumentasi.
- `adb install -r` sukses pada emulator Posmivo_POS_Tablet_API_35 yang sebelumnya memakai 0.3.1/code 9. Setelah update terbaca 0.3.2/code 10; firstInstallTime tetap 2 November 2026 pukul 08.01.41, membuktikan update tanpa uninstall. Tidak melakukan clear data.
- Pemeriksaan visual emulator oleh pengguna diminta karena permukaan emulator tidak dapat dibaca melalui kontrol aplikasi sesi ini. Belum mengklaim hasil visual atau printer fisik lulus dari tes kode saja.
- Server live dan database tidak dimodifikasi pada sesi perbaikan APK ini.
