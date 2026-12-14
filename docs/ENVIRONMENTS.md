# Lingkungan Posmivo

Remote Git: [auladi691/posmivo](https://github.com/auladi691/posmivo) (private). Pengembangan dapat berjalan lokal atau di [InstaBox `posmivo`](https://dashboard.instabox.sh/machines?open=m_agrgfauwa6wennm43aua3ilcu4) (Linux, 4 vCPU, RAM 8 GiB, disk 20 GiB). Ikuti [panduan pengembangan lokal](development.md).

VM InstaBox khusus development. Gunakan PostgreSQL `posmivo_dev` dan `posmivo_test` dengan kredensial terpisah dari produksi. Akses Web lewat tunnel lokal, tanpa membuka port aplikasi, API, atau database ke publik. Dashboard menampilkan jeda otomatis setelah 30 menit tidak aktif dan batas waktu jalan 2 jam yang dapat bertambah hingga 8 jam.

Di VM, checkout berada di `/data/workspace/posmivo`. Jalankan `~/.local/posmivo/api` dan `~/.local/posmivo/web` di dua terminal jika proses berhenti setelah VM dimulai ulang. Jalankan perintah proyek seperti `~/.local/posmivo/dev pnpm test` untuk memakai Node.js, pnpm, dan environment development VM. Dari komputer lokal, `npx instabox@0.8.619 port-forward posmivo 3000:3000` membuka Web di `http://localhost:3000` tanpa port publik.

- Gunakan database lokal terpisah dan fixture sintetis untuk pengembangan dan QA. Instalasi, akun, dan data klien lama berada di luar cakupan proyek ini; demo juga terpisah.
- Isi `EXPO_PUBLIC_WEB_URL` dengan URL web tujuan saat build APK rilis. Tanpa variabel itu, shell membuka server dev melalui alamat host emulator Android.
- Catatan sesi dan rilis bertanggal mendokumentasikan proyek sebelumnya. Jangan gunakan sebagai konfigurasi atau petunjuk deploy untuk proyek baru.

## Aturan SaaS

Nama tampilan **Posmivo**. Identifier internal mengikuti [AGENTS.md](../AGENTS.md).

Klien baru mendapat organisasi dan outlet di instalasi SaaS yang sama, tanpa VPS atau database baru per klien. Pembagian paket dan batas outlet dicatat di [Paket Posmivo](PAKET_POSMIVO.md).

Super Admin masuk di `/platform` dengan akun pribadi, kata sandi, dan kode autentikator, terpisah dari akun Pemilik. Akun dibuat dan dipulihkan lewat [terminal privat di server](development.md#5-akun-super-admin). Variabel kredensial lama saja tidak lagi memberi akses. Logout, pemulihan, dan penonaktifan mencabut sesi dari server.

Nomor WhatsApp bantuan resmi: `0895364463252` (`+62895364463252`). Bantuan dan konsultasi paket Custom memakai nomor ini jika `SUPPORT_WHATSAPP_NUMBER` tidak diatur. Jika lingkungan API sudah mengatur nomor lama, perbarui nilainya ke `62895364463252` saat rilis. Tautan Bantuan membuka chat tanpa menyertakan isi laporan.
