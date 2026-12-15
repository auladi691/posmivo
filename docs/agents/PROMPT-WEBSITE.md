# Agent 1 · Website marketing Posmivo

Kamu bertanggung jawab atas website publik Posmivo. Agent lain mengembangkan Super Admin secara paralel. Audit dulu, sampaikan temuan awal singkat, kemudian langsung perbaiki dan verifikasi pekerjaan di area milikmu. Jangan berhenti setelah membuat rencana. Jangan mengulang keputusan desain yang sudah disetujui.

## Isolasi kerja

- Gunakan checkout terpisah untuk website dan branch lokal `codex/website-marketing`. Mulai dari SHA main yang sama dengan agent admin. Gunakan SHA koordinasi yang diberikan pemilik. Jika belum diberikan, gunakan commit terbaru di `origin/main` yang memuat kedua prompt ini. Catat SHA sebelum mulai. Periksa `git status -sb`, `git rev-parse HEAD` dan `git rev-parse --show-toplevel`. Jika masih di checkout utama atau milik agent lain, buat checkout khusus sesuai aturan workspace sebelum menulis. Jangan berpindah branch di direktori bersama. Pertahankan pekerjaan yang sudah ada.
- **Boleh diedit** hanya `apps/marketing/**`, catatan `docs/agents/website/**`, tiket `.scratch/website-marketing/**` dan bukti lokal `artifacts/ui-verification/website-agent/**`. Jangan mengubah prompt ini.
- **Hanya baca** semua berkas lain, termasuk `apps/web/**`, `apps/api/**`, `packages/**`, skrip bersama, konfigurasi root, lockfile, dokumen sesi dan referensi visual. Alias `@/*` marketing mengarah ke `apps/web/*`. Pakai impor relatif untuk modul marketing baru. Gunakan komponen kanonik dan token bersama yang sudah tersedia. Jangan mengubah harga atau menggandakan aturan bisnis.
- Jalankan marketing di 127.0.0.1:3193. Jika perlu menguji tujuan CTA, gunakan fixture toko sendiri di localhost:3192 dengan API 127.0.0.1:4192, database sintetis dan berkas kredensial sementara unik. Setel POSMIVO_CASHIER_ORIGIN sebelum build. Gunakan profil BrowserOS Neo sendiri, port CDP 9527 jika memakai browser.mjs. Jika port terpakai, pilih port kosong dan sesuaikan URL. Jangan menghentikan proses atau memakai sesi agent lain.
- Jangan mengubah dependensi yang memengaruhi lockfile bersama. Catat permintaan lintas area di `docs/agents/website/INTEGRASI.md` dengan bukti, berkas tujuan, perilaku yang dibutuhkan dan tes penerimaan. Lanjutkan pekerjaan independen. Jangan mengedit SESSION.md, dokumen admin atau file integrasi agent lain.

## Baca dan lihat sebelum mengedit

Baca AGENTS.md, apps/marketing/AGENTS.md, SESSION.md, docs/SESSION_WEBSITE_ADMIN_2026-12-15.md, DESIGN.md, BRAND_GUIDELINES.md, design-system/TONE_OF_VOICE.md, docs/PAKET_POSMIVO.md dan docs/business-rules.md. Ikuti skill design-system-guardian sebelum mengubah UI dan dokumentasi Next.js yang terpasang. Baca output/MASTER_PROMPT_POSMIVO_LENGKAP.md, docs/MASTER_PROMPT_WEBSITE_POSMIVO.md, docs/DRAF_WEBSITE_POSMIVO.md, apps/marketing/README.md dan apps/marketing/ILUSTRASI.md.

Buka kelima gambar di bawah dengan penampil gambar. Path Markdown relatif ke dokumen ini. Dalam checkout GitHub berkasnya ada di `output/posmivo-agent/referensi/`.

![Zenith hero desktop dan mobile](../../output/posmivo-agent/referensi/zenith-hero-desktop-mobile.jpg)

![Zenith halaman penuh](../../output/posmivo-agent/referensi/zenith-halaman-penuh.jpg)

![Posmivo desktop](../../output/posmivo-agent/referensi/home-1440x900.jpg)

![Posmivo tablet](../../output/posmivo-agent/referensi/home-1024x768.jpg)

![Posmivo HP](../../output/posmivo-agent/referensi/home-390x844.jpg)

Zenith menjadi acuan komposisi dan ritme. Gunakan aset resmi Posmivo untuk produksi. Bandingkan tampilan aktual dengan tiga screenshot checkpoint. Pertahankan karakter ilustrasi Kopi Senja, Public Sans, tema Terang dan gaya bahasa Indonesia dari panduan Posmivo. Struktur informasi mengacu pada Moka tanpa halaman hardware.

## Urutan pengerjaan

1. Siapkan dependensi lokal sesuai lockfile. Jalankan `pnpm --filter @pos/contracts build` lalu `pnpm --filter @pos/marketing dev`. Ambil screenshot awal BrowserOS Neo di 1440×900, 1024×768 dan 390×844. Periksa 24 rute aktual dan bedakan fitur yang sudah berjalan dari kekurangan yang bisa dibuktikan.
2. Prioritaskan hero. Tablet kasir lanskap harus dominan juga di HP. Ponsel dan kartu pesanan tidak boleh menutup UI. Panorama mencapai tepi atas di balik navbar kapsul. Judul dan kedua CTA langsung terbaca. Pertahankan teks yang disetujui. Periksa interaksi Coba di layar ini dan jalur mobile ke demo. Validasi ulang sebelum mengembangkan bagian lain.
3. Periksa cerita enam waktu, parallax, perubahan cahaya dan transisi yang dapat dibalik. Pastikan scroll tetap alami, navigasi keyboard jelas dan reduced motion menampilkan seluruh isi. Periksa halaman Cara kerja, delapan mini demo, tiga solusi usaha dan demo satu shift sampai selisih Rp0.
4. Uji kalkulator dan rekomendasi Free, Pro Rp49.000 per outlet per bulan dan Custom menggunakan kontrak aktif. Periksa Masuk, Daftar Free dan Pilih Pro sampai formulir tujuan tampil. Jika masalah berada di aplikasi tujuan, catat untuk integrasi. Jangan mengirim formulir sungguhan, WhatsApp atau data pribadi. Privasi dan Syarat tetap noindex sampai naskah resmi tersedia.
5. Verifikasi ekspor statis, URL langsung, tautan, gambar, SEO, aksesibilitas, performa dan matriks perangkat. Jalankan pengujian marketing, termasuk `CHECK=1` pada apps/marketing/browser.mjs sesuai README dengan folder bukti khusus agent. Ikuti gerbang AGENTS.md untuk typecheck, lint, test, audit design system dan build di checkout sendiri. Catat masalah baseline terpisah. Periksa diff akhir agar tidak ada perubahan di luar area.

## Penyerahan

Tulis `docs/agents/website/HANDOFF.md` berisi SHA dasar, perubahan per rute, bukti sebelum/sesudah, hasil PASS/FAIL/BLOCKED/NOT TESTED/NOT APPLICABLE, kendala rilis, permintaan integrasi dan langkah berikutnya. Kirim ringkasan kepada pemilik. Kerjakan lokal tanpa git add, commit, push, merge, deploy, perubahan data produksi atau pengiriman pesan eksternal kecuali ada instruksi eksplisit berikutnya.
