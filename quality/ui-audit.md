# Prosedur Audit UI & Filter Kualitas — HalmitPOS

Dokumen ini menetapkan prosedur audit antarmuka rutin agar drift sistem desain, inkonsistensi komponen, dan pola visual generik tidak kembali muncul.

## 1. Prioritas Otoritas

Saat menilai atau memperbaiki UI, terapkan urutan otoritas berikut:

1. [AGENTS.md](../AGENTS.md) dan [docs/business-rules.md](../docs/business-rules.md) (proteksi fungsi & keamanan)
2. [DESIGN.md](../DESIGN.md) dan [BRAND_GUIDELINES.md](../BRAND_GUIDELINES.md) (identitas visual Velodrome yang disetujui)
3. [apps/web/app/tokens.css](../apps/web/app/tokens.css) dan [apps/web/components/design-system/index.ts](../apps/web/components/design-system/index.ts) (token executable & komponen kanonik)
4. Filter pendukung: **Anti-Slop** dan **Apple Human Interface Guidelines** (tidak boleh menimpa otoritas 1 sampai 3)

## 2. Mode Audit Anti-Slop

- **After Mode (Audit Aplikasi Eksisting)**: Jalankan saat menginspeksi halaman atau rilis yang sudah ada untuk menemukan kontras lemah, overflow horizontal, warna hardcoded, padding/radius tidak seragam, komponen duplikat, copy kaku/AI-slop, dan state kosong/error/loading yang hilang.
- **During Mode (Pengembangan Berkelanjutan)**: Terapkan selama penulisan kode baru agar setiap kontrol memakai token semantik, elemen semantik native, `cursor: pointer`, focus ring terlihat, dan copy sesuai [TONE_OF_VOICE.md](../design-system/TONE_OF_VOICE.md).

## 3. Aturan Perbaikan Akar Masalah

Setiap temuan audit harus ditelusuri ke akar masalahnya:

- Warna bocor di Dark mode -> perbaiki pada token semantik (`tokens.css`) atau ganti hex hardcoded di stylesheet modul/global dengan variabel CSS.
- Ukuran tombol/input/badge berbeda antar halaman -> normalkan pada komponen kanonik di `apps/web/components/design-system/` atau skin global `velodrome.css`.
- Layout pecah pada rentang tablet atau mobile landscape -> perbaiki pola grid/container responsif secara sistemik, bukan dengan media query tambalan satu elemen.

## 4. Checklist Audit Visual

Periksa setiap rute yang terpengaruh terhadap enam sumbu:

1. **Tata letak & ritme**: alignment, padding, gap, tidak ada overlap, `0px` horizontal overflow, tidak ada konten tertutup dock/topbar.
2. **Tipografi**: Geist di semua lapisan, hierarki jelas, `tabular-nums` pada nominal, teks membungkus rapi tanpa terpotong.
3. **Komponen**: tinggi tombol/input seragam, radius sesuai peran, border tipis konsisten, state hover/pressed/focus/disabled jelas.
4. **Tema Light, Dark, dan System**: tidak ada permukaan putih tersisa di Dark mode, tidak ada teks gelap di latar gelap, grafik terbaca di kedua tema.
5. **Ergonomi POS**: katalog cepat dipindai, keranjang dan CTA bayar selalu terjangkau, status printer dan koneksi jelas.
6. **Aksesibilitas**: kontras terukur `>= 4.5:1` (teks) dan `>= 3:1` (non-teks), target sentuh `>= 44px`, navigasi keyboard dan Escape berfungsi.
