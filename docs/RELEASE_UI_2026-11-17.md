# Rilis UI — 17 November 2026

Catatan sanitasi Git 17 November: identitas commit aplikasi pada GitHub kini `077df3b`. Label direktori/dist VPS tetap memakai identitas rilis awal; berkas web yang disajikan tidak diganti pada pemeliharaan kredensial. [Catatan keamanan](SECURITY_MAINTENANCE_2026-11-17.md).

Pemilik menyetujui commit, push, dan update live. Commit aplikasi `077df3b` sudah di-push ke origin/main dan aktif di https://pos.43.173.41.177.sslip.io/. Perubahan mencakup penyelarasan toolbar/daftar/filter halaman existing, date-range picker satu pemicu, kapsul pembanding, penghapusan titik dekoratif dan pencarian Menu terlaris, serta transisi kanvas grafik saja. Tidak ada perubahan sumber API, database, Android, bridge, printer, dependency, atau lockfile.

## Pengujian

- TypeScript dan lint web lokal PASS (keduanya memakai tsc sesuai script proyek).
- Tes web: run pertama 196 lulus dan dua timeout 5 detik; pengujian ulang seluruh suite dengan maxWorkers=2 lulus 37 berkas / 198 tes. Tidak mengubah tes atau batas waktunya untuk rilis.
- Build web lokal dan VPS PASS. Build VPS pertama belum menemukan output contracts; setelah build contracts dari source yang sama, build web berhasil. Lockfile tetap identik.
- Canary: halaman utama, API health, API ready, dan manifest offline HTTP200; 44 hash aset cocok.
- Live HTTPS: keempat endpoint HTTP200; 44 hash aset offline cocok. Pengalihan awal sempat kehilangan 18 aset baru pada static alias Nginx; aset ditambahkan ke /var/www/halmit-next-static tanpa menghapus aset lama, lalu pemeriksaan seluruh hash PASS. Tidak mengubah konfigurasi Nginx.
- PM2 web memakai /home/ubuntu/releases/ui-d3bc08f/apps/web, output .next-release-d3bc08f. API PID tetap sama tanpa restart. Canary sudah dihentikan, konfigurasi PM2 disimpan.
- Hash seluruh baris products, categories, ingredients, recipes, recipe_items, inventory_batches, inventory_movements identik sebelum/sesudah. Struktur kolom database identik. 101 produk tetap ada; 171 aset publik tidak berkurang dan hash seluruh aset lama identik. Tidak menjalankan migration, seed, import, sinkronisasi atau penulisan database.

## Browser live

Sesi Pemilik dipakai setelah pengguna login, tanpa transaksi, menyimpan setting, menutup/membuka shift, atau mencetak. Ringkasan pada 320×740, 360×800, 390×844, 768×1024, 1194×834 dan 1440×900 tidak mengalami overflow horizontal halaman; pemicu tanggal tinggi44px. Kalender dibuka sebagai bottom sheet pada ponsel, popover tablet/desktop, tidak keluar viewport pada 320/768/1194/1440px. Escape menutup kalender. Screenshot Ringkasan desktop dan kalender ponsel diperiksa. Reduced-motion emulation aktif dan tidak ada animasi berjalan dalam state kosong yang diperiksa; sapuan grafik dengan data pada reduced motion belum diuji ulang di live.

Smoke navigasi desktop ke Pesanan, Menu & resep, Persediaan, Laporan, Shift & kas, Tim & akses, Jejak aktivitas dan kembali Ringkasan tidak menemukan Application error atau overflow horizontal halaman. Ini bukan regresi seluruh workflow. Perangkat fisik Android, printer, transaksi/pembayaran produksi, 200% zoom dan seluruh state halaman lain pada setiap ukuran tidak diuji ulang pada rilis ini.

## Rollback

Build sebelumnya /home/ubuntu/releases/restore-5c588d5 dan aset lama dipertahankan. Konfigurasi web rollback privat tersedia di /home/ubuntu/release-backups/ui-d3bc08f/rollback.json (environment tidak masuk Git). Untuk rollback, hentikan hanya halmit-web lalu start konfigurasi rollback tersebut dengan --only halmit-web; verifikasi readiness/HTTPS sebelum pm2 save. API/database tidak diubah. Jangan menghapus static chunks lama.

APK tidak dibangun ulang dan tidak perlu diperbarui. Existing APK memuat web live; gunakan Muat ulang bila pembaruan tersedia. Log, screenshot operasional, snapshot data dan environment tidak di-push. Perubahan generated next-env.d.ts yang sudah ada tetap lokal.
