# design-system/ACCESSIBILITY.md

> STATUS: Berlaku bersama DESIGN.md (arah "Warm Document × Pill", 21 Nov 2026). Rincian di bawah adalah inventaris aktif kode; keputusan arah ada di DESIGN.md. Riwayat DRAFT lama dipindah ke log git. Apple HIG adalah pedoman UX yang disetujui; baseline aksesibilitas di bawah adalah kondisi aktif dan standar minimum yang diusulkan, menunggu persetujuan detail.

## Prinsip disetujui

- Apple HIG sebagai pedoman UX (target sentuh, fokus, hierarki, kontras).

## Kondisi aktif (fakta)

- Target sentuh 44px: `--control-height` dan `--touch-target` di token; bagian dari matriks uji wajib.
- Fokus: `--focus-ring` token di kedua mode; uji fokus keyboard masuk matriks (zoom 200%, navigasi keyboard).
- Kontras: pasangan semantik dirancang AA (komentar token: "AA pairings on white / blue-tinted surfaces"); verifikasi ulang wajib setelah palet final.
- Motion: semua token durasi menjadi 0ms saat `prefers-reduced-motion: reduce`.
- Kontras tinggi: `prefers-contrast: more` memaksa fill solid dan border kuat.
- Bahasa: i18n id/en dengan dictionary `lib/v8/i18n/locales/`.
- Kebiasaan komponen v8: ikon dekoratif `aria-hidden`, kontrol dengan nama aksesibel, toast/badge tidak mengandalkan warna saja.

## Standar minimum yang diusulkan (DRAFT)

| Aturan | Usulan |
| --- | --- |
| Kontras | WCAG AA 4.5:1 teks normal, 3:1 teks besar, diuji di light dan dark |
| Keyboard | Semua kontrol dapat dicapai Tab dan dioperasikan Enter/Space; dialog tutup dengan Escape |
| Fokus | Indikator fokus selalu terlihat, tidak pernah dihapus tanpa pengganti |
| Target sentuh | Minimal 44×44px di semua breakpoint |
| Zoom | Tidak ada overflow horizontal pada zoom 200% |
| Motion | Menghormati `prefers-reduced-motion` |

## Implementasi Concept C — 21 Nov 2026 (fakta terverifikasi)

- Pasangan semantik AA diterapkan di kedua mode: light `#15803D/#DC2626/#B45309/#2563EB`, dark `#4ADE80/#F87171/#FBBF24/#60A5FA` (nilai mockup hanya untuk elemen grafis ≥3:1).
- Target sentuh: audit BrowserOS pada 9 ukuran (360→1920) mencatat **0 tombol terlihat dengan tinggi <36px**; floor token `--touch-target: 44px` aktif.
- Fokus: `:focus-visible` global (outline 2px `--ring`) + `--focus-ring` di kedua mode; dialog & chart viewport punya ring eksplisit.
- Reduced motion: token durasi → 0ms; splash web statis; `button:active` tanpa transform.
- Forced colors & `prefers-contrast: more`: override border/fill tetap ada setelah restyle.
- Backdrop dialog/drawer memakai `--color-overlay`/netral (bukan tint hijau lama).
- Status tidak bergantung warna saja: badge selalu berlabel teks.

## Keputusan terbuka (DRAFT)

| Slot | Status |
| --- | --- |
| Audit zoom 200% penuh per halaman | DRAFT (sebagian: 9 ukuran viewport lolos tanpa overflow) |
| Alat audit kontras otomatis | DRAFT |
| Pola aksesibilitas komponen shadcn yang diwajibkan | DRAFT |
