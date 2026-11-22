# design-system/THEMES.md

Web saat ini memakai tema terang dan warna aksen tetap. `APPEARANCE_CUSTOMIZATION_ENABLED` di `apps/web/app/brand-theme.ts` menahan pemilih tema serta override aksen. Preferensi lokal dan aksen outlet yang tersimpan tetap tersedia untuk penggunaan berikutnya. Token aktif didokumentasikan di [COLORS.md](COLORS.md) dan perilaku blur di [NAVIGATION.md](NAVIGATION.md).

## Tema arah terpilih — Concept C (21 Nov 2026) — arsip

Pada arah lama, nilai tabel berikut berada di `v8-tokens.css` (3 blok). Generator runtime `brand-theme.ts` kini **sadar-monokrom**: aksen ink `#000000` (default, dari `posmivoBrand.accentColor`) menghasilkan primary ink di light dan **primary putih + label near-black di dark**; preset warna lain mempertahankan perilaku WCAG lamanya dengan ground mixing dinetralkan ke `rgb(10 10 10)`. `--focus-ring` dark memakai `var(--color-background-surface)` (fallback `#121a28` dihapus). Kontrol tema: topbar tidak lagi menyediakannya (Rule 2) — Pengaturan & menu Lainnya.

Tiga mode **Light/Dark/System** tetap berlaku (prinsip disetujui + mekanisme berjalan dipertahankan). Pasangan per elemen per spesifikasi pemilik:

| Elemen | Light | Dark |
| --- | --- | --- |
| Background utama | Putih `#FFFFFF` | Near-black `#0A0A0A` |
| Surface | Putih / abu muda `#F3F4F6` | Charcoal `#161616` / `#262626` |
| Teks utama | Hitam `#000000` | Putih `#F5F5F5` |
| Primary button | Hitam, teks putih | Putih, teks hitam |
| Secondary button | Abu muda | Charcoal terang |
| Segmented aktif | Hitam | Putih |
| Input | Putih, border halus | Charcoal, border abu |
| Product card | Putih | Charcoal (foto tetap natural) |
| Add button | Hitam | Putih |
| Grafik utama | Garis hitam | Garis putih |
| Status positif | Hijau AA (teks `#15803D`) | Hijau AA (teks `#4ADE80`) |
| Bottom navigation | Putih, selected hitam | Charcoal, selected putih |
| Logo | Hitam | Putih |

Prinsip spesifikasi: dark mode **dirancang sendiri** (bukan membalik warna mentah); perbedaan theme tidak mengubah hierarki informasi, komposisi komponen, atau identitas logo; ukuran/spacing/alignment/pola interaksi konsisten antarmode. Catatan implementasi: ground navy `#0a0f1a…` saat ini akan diganti ke near-black netral; mode pilihan pengguna tetap selalu menang.

## Karakter tema per kandidat lama (diarsipkan — DRAFT — 20 Nov 2026)

Mekanisme Light/Dark/System yang sudah berjalan dipertahankan untuk semua kandidat (lihat atas). Yang berbeda hanya karakter pasangan warna:

| Kandidat | Default | Pasangan light/dark | Catatan kontras |
| --- | --- | --- | --- |
| A · Ledger | System (UI operasional condong terang) | Simetris penuh — 11 langkah neutral dipetakan sama di kedua mode | Semua pasangan aksi AA; angka mono di dark tetap 4,5:1+ |
| B · Craft | System (brand condong terang/hangat) | Dark hangat (cokelat dalam, bukan abu) — butuh tuning agar tidak "kotor" | Terracotta dark `#E08A5A` + teks gelap 6,6:1 |
| C · Volt | **Dark** (dark-first) | Light adalah inversi penuh bertingkat (base/surface/elev), bukan putih polos | Coral tidak pernah teks di atas gelap; preview struk/PDF tetap light |

Ketiga kandidat: mode dipilih pengguna selalu menang (override light eksplisit yang sudah ada tetap); meta `color-scheme` mengikuti mode ter-resolve; glass dihentikan — elevasi jadi border/shadow per kandidat (lihat COMPONENT_SYSTEM.md).
