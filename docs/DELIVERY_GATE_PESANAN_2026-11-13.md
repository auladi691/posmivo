# Delivery Gate — Tahap 3 Halaman Pesanan & Tagihan Terbuka

**Tanggal:** 13 November 2026
**Status:** PASS
**Rencana induk:** [Rencana & Progres Modernisasi UI](UI_MODERNIZATION_PLAN_2026-11.md)
**Referensi visual:** `docs/references/posmivo-primary-ui/04BillQueue.webp`, `docs/references/posmivo-primary-ui/05Oreder-History.webp`

---

## 1. Lingkup yang Dikerjakan

Hanya lapisan presentasi halaman Pesanan dan panel Tagihan aktif di Kasir. Tidak ada perubahan markup struktural, state, API, maupun alur pesanan/pembayaran: filter status, buka detail, siapkan pesanan, batalkan, diskon, bayar, bagi tagihan, dan cetak tetap memakai handler yang sama.

| Area | Berkas | Perubahan |
| --- | --- | --- |
| Filter status Pesanan | `apps/web/app/sales.tsx` | `.tabs` diganti `.statusFilter` dengan `role="group"` + `aria-pressed`, tanpa mengubah nilai filter (`active`/`all`/`queued`/`preparing`/`ready`) |
| Keterangan alur kerja | `apps/web/app/styles.css` | `.orderWorkflowHint` jadi catatan tenang (`--text-caption`, `--color-text-secondary`), bukan paragraf tebal |
| Kartu antrean pesanan | `apps/web/app/styles.css` | `.orderQueueCard` pakai `--radius-card` 16px, border `--color-border-subtle`, tanpa bayangan, judul dengan titik hijau, daftar item dalam well 12px |
| Catatan pesanan | `apps/web/app/styles.css` | `.orderQueueNote` pindah ke token `--color-warning-background` / `--color-warning-foreground`, sudut 12px |
| Tabel pesanan | `apps/web/app/styles.css` | `.ordersTable` memakai `--text-badge`/`--text-small`, aksi baris jadi pill 44px, header tetap kapsul dari Tahap 1 |
| Badge kosong | `apps/web/app/components.tsx` | `badge()` mengembalikan `null` untuk nilai kosong — menghapus pill kosong 20px pada pesanan belum dibayar |
| Ikon "Lainnya" | `apps/web/app/action-menu.tsx` | Tiga titik SVG inline diganti ikon Lucide `Ellipsis` |
| Ikon jam tagihan | `apps/web/app/open-bills.tsx` | SVG inline diganti `Clock3`; ikon diskon diganti `Tag` |
| Kartu tagihan | `apps/web/app/open-bills.module.css` | `.billCard` `--radius-card` 16px tanpa bayangan, `.itemList` well 12px tinggi ≥44px, aksi pill 44px |
| Detail tagihan | `apps/web/app/open-bills.module.css` | `.detailMetaGrid`, `.billSummary`, `.detailList`, `.empty` memakai `--radius-card`/`--radius-panel` dan well |
| Grid tagihan | `apps/web/app/open-bills.module.css` | `repeat(3, ...)` kaku diganti `repeat(auto-fill, minmax(min(100%, 240px), 1fr))`; media query 900/760 yang saling bertabrakan dihapus |
| Pemilih jenis pesanan | `apps/web/app/order-type-picker.module.css` | Tinggi/tipografi/ikon memakai token (`--control-height`, `--text-small`, `--icon-size`, `--primary`) |

## 2. Token yang Dipakai

Semua nilai berasal dari `apps/web/app/design-tokens.css`, tanpa warna atau radius baru di luar token:

- Aksen tunggal `--primary` / `--primary-deep` (#294B38) dan `--primary-soft`, termasuk titik identitas `::before` pada judul kartu antrean.
- Permukaan: `--color-background-surface`, `--color-background-well`, `--color-background-hover`, `--color-border-subtle`.
- Status: `--color-warning-background` / `--color-warning-foreground`, `--color-critical-foreground`, `--color-critical-background`.
- Bentuk: `--radius-card` 16px, `--radius-panel` 24px, `--radius-thumb` 12px, `--radius-full`.
- Tipografi: `--text-badge` 12px, `--text-caption`, `--text-small` 14px, `--text-body` 16px, `--weight-regular` 400, `--weight-medium` 500.
- Ukuran sentuh: `--touch-target` 44px, `--control-height` 48px, `--icon-size`, `--motion-fast` 120ms.

Warna hardcoded yang dihapus dari `open-bills.module.css`: `#f0fdf4`, `#bbf7d0`, `#fffbeb`, `#fde68a`, `#92400e`, `#fef2f2`, `#fca5a5`. Tidak ada `box-shadow` pada tombol dan tidak ada gradien.

## 3. Bukti Verifikasi

| Pemeriksaan | Hasil |
| --- | --- |
| `pnpm --filter @pos/web typecheck` | Lulus, tanpa keluaran error |
| `pnpm --filter @pos/web test` | 33 berkas / 163 tes lulus (tanpa berkas tes diubah) |
| Konsol browser | 0 error; hanya peringatan `[Fast Refresh] performing full reload` (efek dev dari edit berkas, bukan cacat aplikasi) |
| Badge kosong | 0 elemen `.badge.null` / badge tanpa teks di tabel Pesanan |
| Target sentuh halaman Pesanan | 0 elemen di bawah 44px |
| Target sentuh panel Tagihan aktif | 0 elemen di bawah 44px |
| Overflow horizontal Pesanan @390/600/768/1024/1384 | Tidak ada |
| Overflow horizontal Tagihan aktif @390/600/768/1024/1384 | Tidak ada |
| Grid tagihan @1384px | 3 kolom, kartu 266px |
| Grid tagihan @1024px | 2 kolom, kartu 295px |
| Grid tagihan @768px | 1 kolom, kartu 388px (keranjang mengambil ruang) |
| Grid tagihan @600px | 2 kolom, kartu 276px |
| Grid tagihan @390px | 1 kolom, kartu 354px |
| Filter status @390px | Turun dua baris, semua pill 44px, tidak terpotong |

Nilai terukur langsung di DOM:

| Elemen | Nilai terukur |
| --- | --- |
| `.statusFilter` | `border-radius: 999px`, latar `rgb(242,244,241)` (well), padding 4px |
| Pil filter aktif | latar putih, bobot 500, tinggi 44px, tanpa bayangan |
| `.billCard` | radius 16px, padding 16px, border `rgb(233,236,232)`, `box-shadow: none` |
| `.itemList` (kartu tagihan) | radius 12px, latar `rgb(242,244,241)`, tinggi ≥44px |
| Aksi kartu tagihan (Detail/Bayar) | radius `999px`, tinggi 44px, bobot 500 |
| `.orderQueueCard` | radius 16px, padding 16px, tanpa bayangan |
| `.orderQueueCard h2` | 16px / 500, titik `::before` 8px `rgb(41,75,56)` |
| `.orderQueueCard ul` | radius 12px, latar well |
| `.orderQueueNote` | latar `rgb(255,245,223)`, teks `rgb(119,80,19)`, radius 12px, tanpa border kiri |
| `.detailMetaGrid` / `.billSummary` | radius 16px, latar well |

## 4. Alur yang Diuji Ulang di Browser

| Alur | Hasil |
| --- | --- |
| Buka Pesanan → filter `Semua`/`Menunggu`/`Disiapkan`/`Siap diambil` | Pill aktif berganti sesuai `aria-pressed`, daftar ikut tersaring |
| Menu baris "Lainnya" → Detail | Menu portal terbuka, dialog `dialog[open]` tampil dengan 8 baris menu, rincian pembayaran, dan bahan terpakai |
| Bayar dari kartu tagihan | Dialog "Bayar Meja 1" terbuka dengan subtotal, diskon, total, dan pilihan `Bayar penuh` / `Per item` / `Bagi rata` / `Per nominal` |
| Mode "Bagi rata" | Panel "Bagi sisa tagihan untuk berapa orang?" muncul; tombol utama 48px radius `999px` hijau `#294B38` |
| Tutup dialog tanpa menyimpan | Dialog tertutup, tidak ada pembayaran tercatat |
| Halaman struk `/receipt/:id?target=customer` | `[data-print-target="customer"]` hadir, konten struk utuh |

## 5. Penyimpangan yang Disengaja

1. **Filter status memakai komponen pil baru, bukan `.tabs`.** `.tabs` dipakai juga oleh chip kategori dan tab lain, sehingga mengubahnya berisiko ke halaman lain. Filter Pesanan dibuat sebagai `.statusFilter` dengan bentuk yang sama (well + pil aktif putih) agar tetap satu bahasa visual dengan kontrol segmen Kasir. Nilai filter dan handler tidak berubah.
2. **Filter status dilepas dari well pada layar ≤760px.** Pada 390px, lima pill dalam satu well memaksa scroll horizontal dan memotong label "Siap diambil". Di bawah 760px tiap filter jadi pil berdiri sendiri yang membungkus ke dua baris; 0 overflow dan semua target 44px.
3. **Grid tagihan memakai `auto-fill` 240px, bukan 3 kolom tetap.** Jumlah kolom kini mengikuti ruang panel, bukan lebar layar. Ini menghilangkan kasus 768px di mana keranjang menyisakan panel sempit tetapi grid masih memaksa 2 kolom.
4. **`badge()` mengembalikan `null` untuk nilai kosong.** Ini perbaikan presentasi, bukan perubahan data: nilai status tetap datang dari API. Tidak ada tes yang bergantung pada badge kosong.
5. **Kartu antrean operasional tidak tampil untuk peran Pemilik.** Antrean hanya dirender untuk `staff`/`waiter` (perilaku lama, tidak diubah). Komponennya diverifikasi memakai elemen uji sementara di DOM yang langsung dihapus, sehingga nilai terukurnya tetap nyata.

## 6. Kontrak yang Tetap Utuh

- `dialog[open]` dan `showModal()`/`close()` tetap dikendalikan DOM native; tidak ada dialog yang dipindah ke state React.
- `[data-print-target]` pada `apps/web/app/receipt/[id]/page.tsx` tidak disentuh — terverifikasi hadir dengan nilai `customer`.
- `.accountControl`, `.printerBridgeHeading`, dan `.badge` tetap ada dengan kelas yang sama; `badge.ready` tetap netral.
- `aria-label="Pilih dokumen untuk …"`, `aria-label="Lainnya: <nama>"`, `aria-haspopup="menu"`, `role="menu"` pada menu aksi tidak berubah.
- `OpenBills` tetap menerima `renderActions` / `renderDetailActions` dari `sales.tsx`; tidak ada handler yang dipindah.
- Tes `open-bills.test.tsx`, `action-menu.test.tsx`, `direct-print.test.tsx`, dan `order-type-picker.test.tsx` lulus tanpa diubah.

## 7. Kesimpulan

Seluruh butir checklist Tahap 3 terpenuhi, tidak ada perubahan perilaku, tidak ada berkas tes yang diedit, dan tidak ada warna/radius di luar token. **Delivery Gate Tahap 3: PASS.**
