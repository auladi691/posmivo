# Login dua kolom Posmivo

23 Oktober 2026. Perubahan hanya lokal di `codex/local-hig-refinement`. Tidak push, deploy, atau mengubah API/database.

## Arah visual

Mengikuti referensi terbaru pengguna: panel sambutan dan foto di kiri, identitas serta keypad bulat di kanan. Hijau Posmivo dipertahankan menggantikan merah referensi. Foto kopi dan logo memakai aset yang sudah tersedia. Tidak menyalin bingkai tablet, carousel palsu, atau identitas Silo.

Design Read: layar akses untuk tim kedai yang memakai tablet, dua kolom dengan fokus pada PIN. ENERGY 2 / RHYTHM 2 / MOTION 2. Inter dipertahankan agar angka mudah dipindai dan konsisten dengan aplikasi. Foto berada dalam bingkai terpisah sehingga teks tidak bersaing dengan gambar. Keypad memakai lingkaran 64–76px untuk target sentuh; panel/foto memakai radius 28/20px, bukan semua elemen pill. Efek blur dan shadow panel lama dihilangkan karena dua bidang sudah memisahkan konteks dan tindakan.

Di bawah 700px, panel foto disembunyikan dan akses menjadi satu kolom. Layout tablet menyesuaikan padding, sedangkan tablet landscape pendek memakai keypad 64px agar seluruh akses muat. Pengenalan akun, enam digit, pembatasan percobaan, dan fallback email dipertahankan. Setelah verifikasi visual ini dibuat, aktivasi manual tablet diganti dengan akses outlet otomatis dan persisten tanpa mengubah komposisi layar.

## Verifikasi

- Web: 53 tes lulus, termasuk keypad enam digit, masking, disabled, keyboard, dan reset.
- Typecheck web dan build Next lulus.
- Browser dalam aplikasi: tombol angka 0–9 diklik lalu dihapus, hapus terakhir mengembalikan indikator ke nol; tidak mengirim PIN atau membuat login percobaan baru.
- Masuk dengan email membuka form, tombol tampilkan kata sandi mengganti tipe ke text, submit kosong tetap invalid, kembali ke PIN menampilkan keypad.
- Tab dari tombol 1 berpindah ke 2 dengan outline solid.
- Viewport 1024×768 dan 1440×900 tidak overflow horizontal/vertikal. 768×1024 tidak overflow. 390×844 dan 320×640 tidak overflow horizontal; layar pendek boleh scroll untuk mencapai footer.
- Target keypad terukur 76px pada ponsel 390px; 64px pada tablet landscape melalui CSS. Tidak ada kontrol baru di bawah 44px.
- Console error kosong pada pemeriksaan akhir.
- Kontras: putih/hijau #294b38 9.73:1, teks sekunder #656b62/putih 5.48:1, teks angka #252923/latar #f1f3ed 13.23:1 (hasil hitung pada terminal).

## Gate Anti Slop, cakupan perubahan login

- Hard gate PASS: foto/logo lama, data outlet aktual, tanpa statistik/tautan rekaan; validasi, keypad, fallback, fokus, layout, build dan tes diperiksa di atas. Tidak menambah tema, FAQ, atau klaim keamanan.
- Purpose gate PASS: bidang hijau untuk identitas, foto untuk konteks kopi, lingkaran untuk angka sentuh, tanpa glass/glow/animasi dekoratif atau carousel mati.
- Liveliness PASS: arah referensi eksplisit, dials 2/2/2, PIN sebagai fokus, ruang memisahkan identitas dan akses, logo/foto Posmivo dipertahankan.
- Craft PASS: tidak mengubah alur otentikasi; foto dikrop dalam bingkai, bukan memotong kontrol. Error/loading dan fallback memakai perilaku lama; tes mencakup disabled dan submit enam digit. Pengujian login sukses ke server tidak diulang karena perubahan hanya komposisi dan CSS.

Pratinjau: [tablet](login-split-tablet-2026-10-23.jpg), [ponsel](login-split-mobile-2026-10-23.jpg).

Belum diuji pada tablet fisik atau pembesaran teks OS. Redesign dashboard tetap pekerjaan terpisah.
