# Lanjutkan proyek Posmivo · Website dan Super Admin

Mulai dari GitHub main terbaru di auladi691/posmivo. Checkpoint yang terakhir diverifikasi adalah aa8fd02. Periksa HEAD, status Git dan perubahan lokal. Pertahankan pekerjaan pengguna. Baca AGENTS.md, SESSION.md, docs/SESSION_WEBSITE_ADMIN_2026-12-15.md, DESIGN.md, BRAND_GUIDELINES.md, design-system/TONE_OF_VOICE.md, docs/PAKET_POSMIVO.md dan docs/business-rules.md. Jangan mengulang keputusan yang sudah disetujui.

## Tugas pertama

Audit website dan Super Admin sebelum mengubah kode. Buka semua gambar di bawah menggunakan penampil gambar. Path gambar relatif terhadap folder PROMPT-AWAL.md. Path kode dan dokumen lainnya relatif terhadap root repo. Pakai BrowserOS Neo untuk membandingkan kondisi aktual dengan referensi. Laporkan hal yang selesai, parsial, belum dikerjakan dan belum diuji beserta prioritas berikutnya. Gunakan design-system-guardian sebelum perubahan UI. Kerjakan lokal. Jangan commit, push, deploy, mengirim pesan, atau mengubah kredensial dan data produksi tanpa instruksi eksplisit.

## Referensi utama website dari pemilik

![Zenith · detail hero desktop dan mobile](referensi/zenith-hero-desktop-mobile.jpg)

Perhatikan navbar kapsul, posisi judul dan CTA, ruang langit agar teks terbaca, panorama sampai tepi atas, perangkat di tengah, serta penempatan kartu di sekeliling layar. Gunakan gambar ini untuk detail. Di Posmivo, perangkat utama wajib tablet kasir lanskap, termasuk di HP. Ponsel pemilik dan kartu pesanan hanya pendamping. Pastikan keduanya tidak menutupi layar kasir.

![Zenith · halaman penuh](referensi/zenith-halaman-penuh.jpg)

Gunakan gambar halaman penuh untuk memeriksa urutan dan ritme visual dari hero sampai footer, ruang putih, kartu ilustrasi pastel, tampilan fitur bergantian dan panorama penutup. Ini pratinjau beresolusi 303 × 1800. Kedua gambar Zenith hanya untuk referensi komposisi. Jangan memublikasikan aset, logo, teks atau klaim Zenith di website.

## Pembanding implementasi Posmivo pada checkpoint

![Posmivo desktop 1440 × 900](referensi/home-1440x900.jpg)

![Posmivo tablet 1024 × 768](referensi/home-1024x768.jpg)

![Posmivo HP 390 × 844](referensi/home-390x844.jpg)

Bandingkan hasil render terbaru di ukuran yang sama. Periksa juga ketika digulir, saat orientasi berubah dan dengan reduced motion. Catat selisih yang terlihat dan dampaknya pada keterbacaan, CTA dan produk.

## Website

Baca output/MASTER_PROMPT_POSMIVO_LENGKAP.md, docs/MASTER_PROMPT_WEBSITE_POSMIVO.md, docs/DRAF_WEBSITE_POSMIVO.md, apps/marketing/README.md dan apps/marketing/ILUSTRASI.md. Audit 24 rute di apps/marketing. Pertahankan cerita Sehari bersama Posmivo di Kopi Senja, ilustrasi dan karakter Posmivo, Public Sans, bahasa Indonesia sesuai panduan yang merujuk Gojek APK, serta struktur informasi terinspirasi Moka tanpa hardware. Periksa scroll pagi hingga malam, parallax, mikrointeraksi, demo, kalkulator, dan tujuan pendaftaran Free serta Pro. Paket hanya Free, Pro Rp49.000 per outlet per bulan, dan Custom.

## Super Admin

Baca docs/agents/master-prompt-super-admin-posmivo.md, docs/RENCANA_SUPER_ADMIN.md, .scratch/halmitpos-saas/spec-super-admin-posmivo.md dan tiket terkait. Cocokkan enam menu yang ada di apps/web/app/platform dengan sembilan menu tujuan. Periksa bukti verifikasi P0 mulai dari MFA, tiket #28 tinjauan pembayaran Pro dan pembaruan periode. Pertahankan isolasi organisasi dan outlet serta hak akses. Gunakan hanya fixture sintetis lokal. Jangan menerapkan gaya landing page ke panel operasional.

Pisahkan laporan website dan admin. Sertakan screenshot, temuan dengan lokasi file, hasil tes dan batas verifikasi. Setelah perubahan kode yang diizinkan, jalankan typecheck, lint, tes, audit design system, build dan QA responsif sesuai AGENTS.md.
