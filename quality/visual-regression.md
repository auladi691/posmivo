# Prosedur Visual Regression & Enforcement Otomatis — Posmivo

Dokumen ini mendefinisikan mekanisme deteksi regresi otomatis dan visual untuk mencegah kembalinya drift design system.

## 1. Enforcement Otomatis Lokal (`pnpm audit:design-system`)

Skrip audit dijalankan sebagai bagian dari verifikasi rutin (`pnpm audit:design-system` / `node scripts/audit-design-system.mjs`) dan memeriksa:

- Validitas seluruh tautan relatif pada file Markdown proyek.
- Otoritas tunggal `:root` pada `apps/web/app/tokens.css`, kelengkapan blok Light, Dark, dan pre-hydration System (tanpa `color-scheme: light` pada Dark).
- Perhitungan matematis rasio kontras WCAG 2.2 AA (`>= 4.5:1` teks normal, `>= 3.0:1` non-teks / teks besar) untuk 28 pasangan token Light dan Dark.
- Nol variabel CSS tak terdefinisi (`var(--...)`) pada seluruh stylesheet dan komponen kanonik.
- Nol file/impor legacy berversi (`v8-tokens.css`, `mobile-v4.css`, `cashier-pilot.css`, `components/v8`, `lib/v8`, `V8Button`).
- Penolakan warna legacy terlarang (`#007cff`, `#0064d2`, `#294b38`), larangan em-dash UI (Anti-Slop R-02), dan anggaran `!important`.
- Keberadaan file dokumentasi otoritatif dan skill `design-system-guardian`.

## 2. Suite Visual Regression Otomatis (`pnpm test:visual`)

Skrip [scripts/visual-regression.mjs](../scripts/visual-regression.mjs) menjalankan sesi Chromium headless terisolasi (tanpa menyentuh sesi BrowserOS Neo pengguna, tanpa transaksi nyata, tanpa cetak fisik) dan membandingkan hasil PNG piksel demi piksel terhadap baseline di `tests/visual-baselines/`:

```bash
# Verifikasi regresi visual terhadap baseline tersimpan
pnpm test:visual

# Perbarui baseline secara sadar setelah inspeksi visual disetujui
pnpm test:visual:update
```

Kondisi deterministik yang ditegakkan oleh runner:

- Gunakan data lokal deterministik (`http://localhost:3000` dengan API lokal `http://127.0.0.1:4000`).
- Kunci dimensi CSS viewport yang sama persis (`deviceScaleFactor` konsisten).
- Pastikan font `Geist` selesai dimuat (`document.fonts.ready`) dan aset gambar telah tampil.
- Kunci tema eksplisit (`light`, `dark`, atau `system` + `Emulation.setEmulatedMedia`).
- Matikan/tunggu animasi selesai sebelum tangkapan layar.

## 3. Penanganan Saat Terjadi Perbedaan Visual

1. Inspeksi perbedaan visual secara langsung pada gambar before vs after.
2. Tentukan apakah perubahan disengaja sesuai `DESIGN.md` atau merupakan regresi.
3. Perbaiki akar masalah pada token/komponen bersama bila tidak disengaja.
4. Verifikasi ulang seluruh konsumen komponen bersama yang terpengaruh.
5. Perbarui bukti baseline hanya setelah perubahan diverifikasi lulus semua gerbang kualitas.
