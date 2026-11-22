# design-system/MOTION.md

> STATUS: Berlaku bersama DESIGN.md (arah **"Bakehouse Crisp POS × Vivid Orange"**, 22 Nov 2026). Rincian di bawah adalah inventaris aktif kode; keputusan arah ada di DESIGN.md. Riwayat DRAFT lama dipindah ke log git. Nilai token di bawah adalah kondisi aktif, bukan keputusan motion final.

## Inventaris aktif (fakta)

- Durasi (`v8-tokens.css`): fast 120ms, control 180ms, panel 300ms, press 150ms, sheet 340ms. Nilai JS di `lib/v8/motion.ts` mengikuti: press 0,15s, control 0,18s, panel 0,30s, sheet 0,34s, popover 0,17s.
- Easing: ease-out (0.22, 0.61, 0.36, 1), spring (0.22, 1, 0.36, 1), settle (0.32, 0.72, 0, 1).
- Sumber bersama: `lib/v8/motion.ts` (varian/transition v8) dan `app/motion-presets.ts` (dashboard).
- Pemakai: sales, dashboard-analytics, dashboard-chart, report-area-chart, select-dropdown, overlay-dialog-sheet, toast, navigation, button, app-menus.
- `prefers-reduced-motion: reduce` menyetel semua token durasi menjadi 0ms.
- Pustaka: `motion`, dipakai secukupnya; konten operasional tetap solid.

## Keputusan terbuka (DRAFT)

| Slot | Status |
| --- | --- |
| Tingkat motion per kategori layar | DRAFT |
| Transisi antar halaman shell tablet | DRAFT |
| Animasi chart saat filter periode berubah | DRAFT |

## Motion aktif (web) — **DIIMPLEMENTASIKAN (web splash)**

Splash web live: `app/splash.tsx` + `splash.module.css` — wordmark SVG original + sapuan pena (stroke-dash 420ms @150ms), total 500–900 ms, **non-blocking** (`pointer-events: none`, keluar dari tree setelah selesai), `prefers-reduced-motion` → statis/crossfade 120ms. Micro-interaction press/segmen/dock memakai token durasi lama; backdrop & sheet memakai netral.

Per spesifikasi pemilik: micro-interactions halus untuk button press, segmented selection, bottom navigation, sheet, dan dialog; **hormati reduced motion**; tanpa spinner berputar, partikel, atau bounce berlebihan.

- **Splash (500–900 ms, non-blocking)**: logo fade-in halus → garis handwriting tumbuh menyerupai sapuan pena → logo menetap; aplikasi tidak memaksa menunggu bila sudah siap. `prefers-reduced-motion` → tampil statis (crossfade saja).
- **Interaksi**: press scale ringan, segmen berpindah dengan transisi selected state halus, dock active state berpindah instan tanpa slide panjang; sheet/dialog memakai durasi token aktif (fast 120 / control 180 / panel 300 / sheet 340 ms).
- **Chart**: transisi data saat ganti periode, tanpa re-mount.

## Karakter motion per kandidat lama (diarsipkan — DRAFT — 20 Nov 2026)

Semua kandidat hormati `prefers-reduced-motion: reduce` (token durasi → 0ms, pola yang sudah ada). Konten operasional tetap solid; motion hanya umpan balik.

| Kandidat | Karakter | Spesifikasi |
| --- | --- | --- |
| A · Ledger | Instan, tanpa bounce — "kalkulator" | Fade/settle 120–160ms; tanpa scale; chart transisi 180ms; splash fade saja |
| B · Craft | Lembut, manusiawi | Ease-out 200–240ms; press scale 0,98; sheet 260ms; splash uap menggambar + wordmark naik |
| C · Volt | Springy, tempo tinggi | Spring 220–260ms; panel slide-in; angka KPI count-up (hanya Ringkasan, sekali per render); splash orb pulse → slide; reduced-motion → statis |

Aturan bersama: satu easing per kategori layar; transisi antar-tab memakai fade panel (bukan slide halaman penuh) di ketiga kandidat; animasi chart saat ganti periode: morph data 180–240ms, tanpa re-mount.
