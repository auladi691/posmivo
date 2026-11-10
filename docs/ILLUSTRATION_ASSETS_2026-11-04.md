# Modern Soft 3D: hasil produksi aset

Tanggal: 4 November 2026, Asia/Jakarta.

## Hasil

Seluruh 16 path ilustrasi yang dipakai aplikasi tersedia sebagai PNG RGBA dengan alpha asli. Empat belas aset placeholder yang sebelumnya dibuat dengan gambar 2D procedural pada `scripts/generate_3d_illustrations.py` telah diganti melalui **tool image_gen bawaan**. Script tersebut hanya dibaca untuk audit dan tidak dijalankan.

Dua aset awal `action-success.png` dan `empty-data.png` dipertahankan setelah pemeriksaan visual dan alpha: keduanya sudah memakai objek Soft 3D yang sesuai makna state. Prompt/asalan generasi awal kedua file itu tidak diketahui; tidak diklaim dibuat ulang pada sesi ini.

Referensi gaya: [papan dari pengguna](references/modern-soft-3d-pos-style-reference.png). Brief: [sistem ilustrasi](ILLUSTRATION_SYSTEM_MODERN_SOFT_3D.md).

## File runtime

Seluruh file berada di `apps/web/public/images/illustrations/`:

| State | Subjek | Produksi |
| --- | --- | --- |
| action-success | Struk dengan cek hijau | Aset awal dipertahankan, 1024 × 1024 |
| empty-data | Kotak terbuka kosong | Aset awal dipertahankan, 1024 × 1024 |
| connection-lost | Wi-Fi hijau dengan badge X koral | image_gen, 1254 × 1254 |
| general-error | Struk dengan badge X koral | image_gen, 1254 × 1254 |
| search-no-results | Struk dengan kaca pembesar hijau | image_gen, 1254 × 1254 |
| onboarding | Gelas kopi cream/hijau dengan struk | image_gen, 1254 × 1254 |
| no-orders | Iced coffee dengan tiket kosong | image_gen, 1254 × 1254 |
| stock-empty | Karton cream/hijau terbuka dan kosong | image_gen, 1254 × 1254 |
| no-activity | Kalender hijau/putih dengan jam | image_gen, 1254 × 1254 |
| action-warning | Struk dan penanda amber | image_gen, 1254 × 1254 |
| information | Struk dan penanda informasi biru | image_gen, 1254 × 1254 |
| confirm-delete | Tempat sampah putih dengan tutup hijau | image_gen, 1254 × 1254 |
| print-receipt | Printer thermal hijau dengan struk | image_gen, 1254 × 1254 |
| printer-error | Printer thermal dengan penanda amber | image_gen, 1254 × 1254 |
| payment-pending-review | Terminal pembayaran dengan jam amber | image_gen, 1254 × 1254 |
| offline-saved | Struk dengan penanda sinkronisasi | image_gen, 1254 × 1254 |

Badge X, cek, peringatan, jam dan panah sinkronisasi adalah bagian ilustrasi 3D, bukan pengganti ikon kontrol Reicon. Aset pembayaran belum pasti tidak memakai cek sukses; aset offline tidak menyiratkan penerimaan server.

## Prompt dan provenance

[Manifest produksi](ILLUSTRATION_ASSET_MANIFEST_2026-11-04.json) mencatat setiap path sumber keluaran image_gen, prompt per aset, tool, hash final, ukuran dan audit alpha. Panggilan imagegen masing-masing memakai `transparent_background: true` serta referensi pengguna. Tidak membuat sprite sheet, papan gabungan, UI lengkap atau teks gambar.

Arsip placeholder lama `output/illustration-archive/2026-11-04/` dan script pembuat placeholder telah dihapus pada pembersihan proyek 4 November 2026, atas permintaan pengguna. Semua 16 aset runtime final, referensi gaya, prompt, hash, dan lokasi sumber image_gen dalam manifest tetap dipertahankan.

## Pemeriksaan aset

- Seluruh 16 file dapat dibaca sebagai PNG RGBA; rentang alpha 0–255 dan keempat sudut transparan pada semua aset.
- Luas piksel sepenuhnya transparan berkisar 33,97–80,13 persen. Ini bukti alpha aktual, bukan background kotak putih/checkerboard yang diratakan.
- Empat belas keluaran baru diperiksa visual saat dihasilkan: satu konsep per aset, objek tidak terpotong, tidak ada kata/angka/logo/watermark/komponen UI, material membulat dan pencahayaan lembut mengikuti keluarga referensi.
- Total ukuran master runtime PNG: 13.757.569 byte (sekitar 13,1 MiB). Tidak mengklaim sudah optimal untuk semua target transfer; ukuran render ditentukan komponen UI.
- Tidak mengubah pixel dengan PIL/SVG/CSS atau menjalankan script gambar procedural. Python/Pillow hanya dipakai untuk membaca metadata/alpha dan membuat catatan audit.
- Pemeriksaan ini pada tingkat aset. Keterbacaan final pada popup kecil, waktu transfer, tata letak, cache/cold start offline dan perbedaan tema tetap perlu diverifikasi pada aplikasi oleh implementasi utama.
- Brief utama ditujukan untuk light mode. Dark mode tidak diklaim lulus hanya berdasarkan alpha transparan.

## Batas perubahan

Pekerjaan ini hanya mengubah aset ilustrasi dan dokumentasi produksi. Tidak mengubah TSX, CSS, driver printer, data bisnis, akun atau konfigurasi server.
