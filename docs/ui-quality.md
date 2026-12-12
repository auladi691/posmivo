# Kualitas UI mobile & tablet

Gerbang: `pnpm typecheck`, `pnpm lint`, tes, `node scripts/audit-design-system.mjs`, build, lalu BrowserOS Neo (lihat `quality/acceptance-criteria.md`).

Checklist per layar:
- POS/admin toko: target sentuh ≥44px, fokus keyboard terlihat, tanpa overflow horizontal. Cek gutter ponsel 12px pada header dan isi, termasuk saat rotasi.
- Uji dengan OS terang dan gelap: POS harus tetap terang, termasuk 404. Pemilih tema sudah dihapus. Preferensi lama (`pos:theme`, cookie `pos_theme`) dihapus saat aplikasi dimuat.
- Periksa tombol sekunder dan text field tanpa border saat diam. Fokus dan kesalahan harus tetap bisa dikenali. Periksa bahwa gambar hero menampilkan mesin kasir dan tidak menutupi judul.
- Animasi hanya di dalam `prefers-reduced-motion: no-preference`.
- Selector CSS modul tidak boleh menyasar `button` generik di dalam kontainer yang memuat komponen kanonik (pelajaran: dulu `ThemeSwitcher` tertimpa warna, 11 Des 2026).

Bukti terakhir: `artifacts/ui-verification/semua-fitur-profil/`.
