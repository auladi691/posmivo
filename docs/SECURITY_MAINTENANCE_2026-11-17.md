# Pemeliharaan keamanan 17 November 2026

Pemilik menyetujui rotasi password database live dan pembersihan riwayat GitHub setelah audit menemukan kredensial tertanam pada skrip lama. Nilai credential, hash secret aktif, environment, dan cadangan tidak disimpan dalam dokumen ini atau Git.

## Tindakan dan hasil

- Password role database produksi diganti dengan nilai acak baru yang hanya disimpan pada environment privat server.
- Koneksi menggunakan credential baru berhasil. Koneksi baru menggunakan password lama ditolak oleh PostgreSQL.
- Environment yang digunakan API/web diperbarui; proses aplikasi dimuat ulang menggunakan kode dan direktori release yang sama. Tidak merilis UI/API baru atau membuat APK baru pada pemeliharaan ini.
- Sepuluh versi blob yang memuat credential lama disanitasi pada salinan Git terpisah. Riwayat ketiga branch remote diperiksa; hanya branch main memerlukan perubahan identitas commit.
- Penggantian riwayat memakai lease terhadap HEAD remote yang diperiksa, sehingga menolak push apabila ada perubahan baru dari pihak lain.
- Verifikasi dari clone baru GitHub mencakup 154 commit, 2.003 blob, ketiga branch, dan ekstraksi teks tujuh versi PDF. Tidak ditemukan credential lama atau kecocokan hash secret live yang diperiksa.
- Isi file terbaru main identik sebelum dan sesudah sanitasi. Perubahan lokal generated next-env.d.ts dipertahankan saat menyelaraskan branch lokal.
- Snapshot sebelum/sesudah menunjukkan data menu, kategori, bahan, resep, item resep, batch/pergerakan stok, struktur kolom database, dan aset publik tetap identik. Tidak menjalankan migration, seed, impor, atau reset database.
- HTTPS halaman, API health/readiness, dan manifest offline HTTP200; seluruh 44 hash aset manifest cocok. Ini merupakan pemeriksaan layanan, bukan pengujian transaksi/printer fisik.

Cadangan pemulihan sebelum sanitasi disimpan privat di luar GitHub. Password yang tersimpan dalam cadangan lama sudah tidak berlaku. Cadangan tersebut tidak boleh diunggah ulang atau digunakan untuk mengembalikan credential lama.

## Salinan lain dan batas pembersihan

Riwayat yang disanitasi mengubah sejumlah hash commit. Direktori release VPS dan catatan deployment historis dapat tetap memakai label lama. Kode web aktif tidak perlu dibangun ulang hanya karena identitas Git berubah.

Workspace utama sudah diselaraskan tanpa reset, clean, stash, atau checkout yang membuang pekerjaan. Untuk clone lain, simpan pekerjaan yang belum selesai secara privat lalu gunakan clone baru dari GitHub. Pindahkan hanya perubahan yang sudah ditinjau; jangan merge atau push riwayat lama karena dapat memasukkan kembali data yang telah dihapus.

Saat pemeriksaan, repository bersifat privat dan tidak memiliki fork atau pull request. Sanitasi branch tidak menjamin salinan di perangkat lain, reflog/cadangan privat, atau cache internal GitHub ikut terhapus. Menurut [panduan GitHub](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository), cache dan referensi internal dapat memerlukan bantuan GitHub Support; credential yang telah dirotasi tidak dapat digunakan lagi untuk akses lama. Tidak mengklaim seluruh salinan fisik sudah musnah.

Pemeriksaan memakai pencarian pola, pencocokan nilai credential lama, serta hash secret aktif, dengan ekstraksi teks PDF. Gambar/screenshot tidak diperiksa melalui OCR. Fixture test dan konfigurasi Docker development bukan secret produksi. Hasil ini tidak menjamin setiap kemungkinan jenis secret terdeteksi.
