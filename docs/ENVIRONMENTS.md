# Lingkungan Server HalmitPOS: Operasional dan Demo

Status per 1 Desember 2026. Wajib dibaca sebelum menyentuh server, database, akun, atau deploy apa pun.

HalmitPOS berjalan di **dua server yang terpisah secara fisik**. Server, database, alamat, dan akun keduanya berbeda. Tidak ada sinkronisasi data di antara keduanya.

| | Operasional (client nyata) | Demo (bazar/workshop) |
| :--- | :--- | :--- |
| Server | VPS SumoPod `halmit-pos-prod-4gb`, `149.41.201.43` | VM Freestyle `posmivo-vm` (`vm-4089d05ff1544b1c856117ee8f7bcf39`) |
| Alamat | Baru: `https://baru.149.41.201.43.sslip.io/`. Lama: `pos.149.41.201.43.sslip.io` | `https://posmivo.style.dev/` |
| Database | Baru: `halmitpos_fresh`. Lama: `coffee_pos` | `posmivo_snapshot_13ee174` (PostgreSQL 16 di VM) |
| Data | Asli milik client | Dummy |
| Akun | Akun asli client | Citra Owner, Citra Kasir, Citra Manager (lihat di bawah) |
| Akses | SSH `ubuntu@149.41.201.43` dengan kunci `/Users/definiteuxd/.ssh/halmit-pos-prod`. Pakai path absolut karena sandbox membaca `~` sebagai `/var/root` | Dashboard https://dash.freestyle.sh/ (tim "Aldi Auladi's Team"). Buka VM, lalu tab **Terminal** (web shell, user `ubuntu`, `sudo` tanpa password) |

## Folder dan repo kode

| | Operasional | Demo |
| :--- | :--- | :--- |
| Folder lokal | `/Users/definiteuxd/Documents/PosMivo` | `/Users/definiteuxd/Documents/HalmitPOS-Demo` |
| GitHub | `auladi691/halmitpos` (private) | `auladi691/halmitpos-demo` (private, dibuat 2 Des 2026) |
| Deploy ke | SumoPod | Freestyle `posmivo-vm` |

- Folder demo adalah clone dari folder operasional pada commit `7df14a1`. Remote `origin` di folder demo mengarah ke repo demo. Remote `operasional` hanya untuk fetch perbaikan (`git fetch operasional && git merge operasional/main`), dan push ke sana dinonaktifkan.
- Folder demo tidak membawa `node_modules` (±4,7 GB). Disk Mac hampir penuh (±9,6 GB kosong per 2 Des 2026), jadi cek `df -h` dulu sebelum `pnpm install`.

## Aturan wajib

1. **Operasional (SumoPod) berisi data nyata.**
   - Jangan isi data demo, jangan buat transaksi uji, dan jangan mereset apa pun di sini.
   - Pengujian yang menulis data dilakukan di salinan privat.
   - Aplikasi lama (`pos.`, `coffee_pos`) tetap berjalan. Jangan ubah, restart, hapus, atau alihkan alamatnya.
   - Rencana pindah dari lama ke baru: [SESSION_CHECKPOINT_2026-12-01.md](SESSION_CHECKPOINT_2026-12-01.md).
2. **Demo (Freestyle) aman untuk uji dan latihan.**
   - Semua transaksi bazar/workshop dilakukan di sini.
   - Setiap perubahan database demo wajib didahului backup dengan `pg_dump -Fc` ke `~/backups/` di VM.
3. **Jangan pakai tablet operasional client untuk demo.**
   - APK Android membuka alamat yang ditanam saat build lewat `EXPO_PUBLIC_WEB_URL`. APK operasional dibuild ke `baru.`.
   - Untuk demo, pakai perangkat lain lewat browser, atau build APK khusus demo.
   - Profil printer tersimpan per perangkat. Perangkat demo tidak boleh terhubung ke printer bar/dapur client.
4. **Tidak ada "posmivo" yang terlihat di UI** (permintaan pemilik, 1 Des 2026).
   - Nama tampilan selalu **HalmitPOS**. Email akun memakai domain `@halmit.com`.
   - Pengecualian sesuai [AGENTS.md](../AGENTS.md): identifier internal tetap `posmivo`. Yang termasuk: path aset (`/images/posmivo-*`), nama class, kunci storage, nama package `com.posmivo.pos`, nama database, nama service systemd `posmivo-api`/`posmivo-web`, dan nama VM.
   - Domain `posmivo.style.dev` belum diganti. Penggantian domain perlu persetujuan pemilik.

## Akun demo (Freestyle)

| Peran | Nama | Email | Status |
| :--- | :--- | :--- | :--- |
| Pemilik | Citra Owner | `owner@halmit.com` | Aktif, PIN siap |
| Kasir | Citra Kasir | `kasir@halmit.com` | Aktif, PIN siap |
| Manajer | Citra Manager | `manager@halmit.com` | Aktif, PIN belum diatur |
| (tidak dipakai) | User-2 | `manager-lama@halmit.com` | Tanpa keanggotaan, tidak bisa login |
| (tidak dipakai) | User-3 | `kasir-lama@halmit.com` | Tanpa keanggotaan, tidak bisa login |

- Kata sandi dan PIN tidak berubah dan **tidak dicatat di repo**. Tanyakan ke pemilik.
- Sebelumnya Owner bernama "Arsyila Owner" dengan email `owner@posmivo.com`, Kasir bernama "Arsyila Kasir" dengan email `kasiruatama@posmivo.com`, dan Manajer bernama "Operator Demo Workshop" dengan email `operator-workshop-20261205@halmitpos.test`.
- Ganti nama bisa lewat UI di **Tim & akses**. Email anggota lain **tidak bisa** diubah lewat UI karena `PUT /team/:id` hanya menerima nama, peran, status, dan outlet. Email diubah dengan SQL di database demo.
- Outlet demo: Halmit Signature dan Halmit Nagrak (kode demo `H01`).

## Kondisi VM demo dan kuota Freestyle

- **Status per 1 Des 2026 ±23.50 WIB: Paused** atas permintaan pemilik. VM tidak dihapus, data tetap utuh.
- **Membuka `posmivo.style.dev` membangunkan VM secara otomatis.** Jangan buka atau `curl` alamat demo saat VM sengaja di-pause. Cek status cukup dari dashboard Freestyle.
- **VM yang di-pause terhapus otomatis dalam 30 hari tanpa aktivitas.** Per 1 Des tertulis "Deletes in 29 days", jadi batasnya sekitar 30 Des 2026. Sebelum batas itu, nyalakan VM (Start) atau buat snapshot (tombol **Snapshot** di halaman VM, slot terpakai 0/10).
- Paket **Free**:
  - vCPU 200 jam/bulan dan memori 400 GiB-jam/bulan. Kuota direset tiap tanggal 1, pukul 23.48 WIB.
  - VM 4 vCPU/8 GB yang menyala terus menghabiskan kuota vCPU dalam sekitar 2 hari.
  - Kalau kuota habis, pemakaian baru tertahan sampai reset. Kuota November sudah habis.
- Cara menyalakan atau mematikan: dashboard, lalu VMs, lalu **Row actions**, lalu **Start** atau **Pause**. Sesudah Start, API butuh sekitar 1–2 menit sampai `/api/health` memberi `200`.
- Lokasi di VM:
  - Kode: `/home/ubuntu/releases/posmivo-live-52dfa8c`
  - Env: `.env` di folder yang sama
  - Service: `posmivo-api.service`, `posmivo-web.service`, `postgresql@16-main`
  - Backup: `~/backups/` (terbaru: `pre-halmit-rename-20261201.dump`)

## Checklist sebelum bazar/workshop (H-1)

1. Cek kuota di halaman Wallet Freestyle. Kalau kuota tidak cukup, minta keputusan pemilik: upgrade paket, atau kecilkan VM lewat **Resize**.
2. Nyalakan VM (Start), lalu tunggu sampai `https://posmivo.style.dev/api/health` memberi `200`.
3. Login dengan akun Citra Owner. Cek Ringkasan, Kasir, dan struk tanpa printer fisik. Pastikan tidak ada "posmivo" yang terlihat.
4. Bila perlu, bersihkan data demo. Backup dulu, lalu minta persetujuan pemilik.
5. Siapkan perangkat khusus demo. Jangan pakai tablet client.
6. Sesudah acara: Pause VM, atau buat snapshot bila data demo perlu disimpan.

## Riwayat perubahan

- **1 Des 2026**: Owner, Kasir, dan Manajer demo diganti nama menjadi Citra Owner/Kasir/Manager, dengan email `@halmit.com`. Notifikasi "Buka Posmivo…" diganti "Buka HalmitPOS…". 10 halaman utama dicek: tidak ada "posmivo" yang terlihat. Lalu VM di-pause. Server SumoPod tidak disentuh.
