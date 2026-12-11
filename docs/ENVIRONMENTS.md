# Lingkungan Posmivo

Pengembangan berjalan lokal. Remote Git: [auladi691/posmivo](https://github.com/auladi691/posmivo) (private). Target hosting pilot: [Freestyle `posmivo-vm`](https://dash.freestyle.sh/accounts/acct-772f21d53ea9408caf2ec6308e919441/vms/vm-d2cc51c67042435ba8da9a3dcb08f45d) (Ubuntu 24.04 LTS, 4 vCPU, RAM 8 GiB, disk 32 GB). Ikuti [panduan pengembangan lokal](development.md).

VM baru dibuat dari image Ubuntu bersih setelah VM lama dihapus. Belum ada aplikasi atau rute TLS. Dashboard menampilkan penghapusan VM setelah 30 hari tidak aktif. [Kuota Free](https://www.freestyle.sh/docs/vms/pricing-and-limits) setara 50 jam komputasi per bulan pada ukuran ini; kuota CPU/RAM periode berjalan sudah habis saat diperiksa. Sebelum pilot, verifikasi biaya untuk jam operasi yang dibutuhkan dan pemulihan backup di luar VM.

- Gunakan database lokal terpisah dan fixture sintetis untuk pengembangan dan QA. Instalasi, akun, dan data klien lama berada di luar cakupan proyek ini; demo juga terpisah.
- Isi `EXPO_PUBLIC_WEB_URL` dengan URL web tujuan saat build APK rilis. Tanpa variabel itu, shell membuka server dev melalui alamat host emulator Android.
- Catatan sesi dan rilis bertanggal mendokumentasikan proyek sebelumnya. Jangan gunakan sebagai konfigurasi atau petunjuk deploy untuk proyek baru.

## Aturan SaaS

Nama tampilan **Posmivo**. Identifier internal mengikuti [AGENTS.md](../AGENTS.md).

Klien baru mendapat organisasi dan outlet di instalasi SaaS yang sama, tanpa VPS atau database baru per klien. Pembagian paket dan batas outlet dicatat di [Paket Posmivo](PAKET_POSMIVO.md).

Super Admin masuk di `/platform` dengan akun pribadi, kata sandi, dan kode autentikator, terpisah dari akun Pemilik. Akun dibuat dan dipulihkan lewat [terminal privat di server](development.md#5-akun-super-admin). Variabel kredensial lama saja tidak lagi memberi akses. Logout, pemulihan, dan penonaktifan mencabut sesi dari server.

Nomor WhatsApp bantuan resmi: `+62 851-7435-5322`. Atur `SUPPORT_WHATSAPP_NUMBER=6285174355322` pada lingkungan API. Tautan membuka chat tanpa menyertakan isi laporan.
