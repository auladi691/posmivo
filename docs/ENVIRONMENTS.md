# Lingkungan Server HalmitPOS Operasional

Status per 2 Desember 2026. Wajib dibaca sebelum menyentuh server, database, akun, atau deploy.

Folder dan repo ini **khusus operasional client** dan berisi data nyata.

| | Nilai |
| :--- | :--- |
| Folder lokal | `/Users/definiteuxd/Documents/PosMivo` |
| GitHub | `auladi691/halmitpos` (private), branch `main` |
| Server | VPS SumoPod `halmit-pos-prod-4gb`, IP `149.41.201.43` |
| Alamat aktif (baru) | `https://baru.149.41.201.43.sslip.io/`, database `halmitpos_fresh` |
| Aplikasi lama | `https://pos.149.41.201.43.sslip.io/`, database `coffee_pos`. Masih dipakai sampai cutover |
| Akses | `ssh -i /Users/definiteuxd/.ssh/halmit-pos-prod -o UserKnownHostsFile=/Users/definiteuxd/.ssh/known_hosts ubuntu@149.41.201.43`. Pakai path absolut karena sandbox membaca `~` sebagai `/var/root` |
| APK | `EXPO_PUBLIC_WEB_URL=https://baru.149.41.201.43.sslip.io`. Tanda tangan wajib memakai keystore rilis Halmit. **Wajib di-set saat build**, karena default di `apps/pos/lib/web-bridge.ts` masih `https://posmivo.style.dev` (server demo) |

Rincian cutover, outlet, dan status rilis: [SESSION_CHECKPOINT_2026-12-01.md](SESSION_CHECKPOINT_2026-12-01.md).

## Aturan wajib

1. **Data nyata client.** Jangan isi data dummy, jangan buat transaksi uji, jangan mereset, dan jangan menutup shift produksi untuk verifikasi. Pengujian yang menulis data dilakukan di salinan privat database.
2. **Aplikasi lama tidak disentuh.** Jangan ubah, restart, hapus, atau alihkan alamat `pos.` dan `coffee_pos` sampai pemilik memutuskan cutover.
3. **Hanya deploy ke SumoPod.** Repo ini tidak pernah di-deploy ke tempat lain.
4. **Tidak ada "posmivo" yang terlihat di UI** (permintaan pemilik, 1 Des 2026).
   - Nama tampilan selalu **HalmitPOS**, dan email akun memakai domain `@halmit.com`.
   - Pengecualian sesuai [AGENTS.md](../AGENTS.md): identifier internal tetap `posmivo`. Yang termasuk: path aset `/images/posmivo-*`, nama class, kunci storage, package `com.posmivo.pos`, nama database, dan nama service.
   - Mengganti email akun client yang sedang dipakai mengubah login mereka, jadi butuh persetujuan pemilik dan pemberitahuan ke client lebih dulu.
5. **Dokumen riwayat.** File bertanggal (`SESSION_CHECKPOINT_*`, `RELEASE_*`, `AUDIT_*`, dan bagian bertanggal di `SESSION.md`, `docs/STATUS.md`, `docs/NEXT_PLAN.md`) hanya catatan sejarah. Sebelum 1 Des 2026, beberapa dokumen menyebut `posmivo.style.dev` sebagai server live. Alamat itu **bukan lagi bagian proyek ini**. Status aktif hanya yang tertulis di file ini.

## Proyek demo terpisah

Demo untuk bazar/workshop adalah **proyek terpisah**: folder sendiri, repo GitHub sendiri, server sendiri (Freestyle), database sendiri, dan akun sendiri. Tidak ada kode, data, maupun deploy yang dibagi dengan proyek ini. Jangan mengurus demo dari folder ini, dan jangan menyalin data client ke demo.
