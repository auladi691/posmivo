# Panduan Konten & Copywriting — Posmivo

Panduan lengkap nada suara, daftar kata, dan contoh terapan berada di [TONE_OF_VOICE.md](TONE_OF_VOICE.md). Dokumen ini merangkum aturan operasional yang wajib dipatuhi pada seluruh antarmuka.

## 1. Aturan Inti Bahasa Indonesia (Default)

- **Sapaan**: Selalu gunakan **"kamu"** / **"-mu"** untuk pengguna dan **"kami"** untuk Posmivo. Jangan memakai "Anda" di UI operasional (kecuali teks legal atau catatan pelanggan pada struk cetak).
- **Register**: Baku-santai, hangat, dan langsung ke aksi (`sudah`, `tidak`, `belum`, `batalkan`), tanpa slang (`gak`, `udah`, `batalin`) dan tanpa emoji.
- **Kapitalisasi**: **Sentence case** untuk semua judul, label, menu, tab, dan tombol (`Tutup shift`, `Menu & resep`).
- **Judul & tombol**: Tanpa titik di akhir; tombol menyebut kata kerja + objek (`Simpan`, `Bayar`, `Tutup shift`, `Coba lagi`).
- **Empty state**: Diawali `"Belum ada [objek]"` + penjelasan singkat + CTA bila pengguna bisa mengisinya.
- **Error**: Jelaskan masalah dalam bahasa manusia + langkah konkret berikutnya, tanpa kode teknis dan tanpa tanda seru.
- **Konfirmasi destruktif**: Judul `"[Aksi] [objek]?"`, penjelasan akibat yang tidak bisa dibatalkan, tombol `"Ya, [aksi]"` dan `"Tidak jadi"`.
- **Angka & waktu**: `Rp25.000`, jam 24-jam bertitik (`07.00`, `20.00`), tanggal `28 Nov 2026`.

## 2. Dukungan Bahasa Inggris (`en`)

- Sistem i18n terpusat berada di [apps/web/lib/design-system/i18n/locales/id.ts](../apps/web/lib/design-system/i18n/locales/id.ts) dan [apps/web/lib/design-system/i18n/locales/en.ts](../apps/web/lib/design-system/i18n/locales/en.ts).
- Label pengaturan tampilan resmi:
  - `id`: `Tampilan` (`Terang`, `Gelap`, `Sistem`)
  - `en`: `Appearance` (`Light`, `Dark`, `System`)

## 3. Standar Anti-Slop Copywriting

- Tidak ada klaim, angka statistik, atau testimoni palsu.
- Tidak ada buzzword AI (*seamless*, *elevate*, *revolutionize*, *next-level*).
- Tidak memakai em dash (`—`) berantai atau penekanan ALL CAPS di dalam paragraf.
- Selalu gunakan nama brand **Posmivo** (`posmivo`), jangan pernah menulis nama brand lama.
