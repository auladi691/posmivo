# Navigasi Posmivo

## Pola aktif

| Lebar | Navigasi | Jarak dan perilaku |
| --- | --- | --- |
| Di bawah 768 px | Dock bawah mengambang, satu baris | Inset horizontal 12 px, 10 px ditambah safe area di bawah, target sentuh minimal 44 px. |
| 768–1199 px | Dock bawah terpusat | Lebar maksimal 416 px, 12 px ditambah safe area di bawah. Kasir membagi katalog dan keranjang mulai 960 px. Sisakan ruang gulir untuk dock. |
| Mulai 1200 px | Sidebar desktop dengan mode ringkas | Antar-item 4 px. Antargrup 8 px sebelum divider dan 12 px sesudahnya. Judul grup punya jarak 3 px sebelum item. Daftar menu dapat digulir secara vertikal. |

## Ikon dan keadaan

- Gunakan satu ikon outline Pulso dari `apps/web/app/navigation-icon.tsx` untuk tujuan yang sama di dock, sidebar, dan Semua menu. Gunakan ruang gambar 24×24. Ikon tampil bersama label dan disembunyikan dari pembaca layar. Geometri statis bersumber dari [PulsoIcon 6.2.0](https://github.com/CityPulso/PulsoIcon) dengan lisensi di `apps/web/public/third-party/pulsoicon-LICENSE.txt`.
- Item aktif pada dock memakai tint biru `--primary-soft`, ikon biru `--primary`, dan label `--primary-deep` dengan bobot 700. Sidebar memakai tint aktif dan ikon putih di lingkaran biru. `aria-current="page"` menandai tujuan yang aktif.
- Urutan tujuan mengikuti peran. Semua menu menyediakan tujuan sekunder. Akses dan izin tetap mengikuti guard aplikasi dan API. Pertahankan fokus keyboard, label, dan status aktif saat menambah tujuan.

## Material dock

- `v8-glass-nav` memakai putih 78%, blur 16 px, saturasi 145%, garis tipis, highlight bagian dalam, dan bayangan lembut. Blur hanya pada satu bidang dock. Gunakan fallback solid saat browser tidak mendukung blur, perangkat berperforma rendah, pengguna mengurangi transparansi, atau pengguna meminta kontras lebih tinggi. Sidebar dan kontrol operasional menggunakan permukaan solid.
- Sumber posisi dan jarak ada di `apps/web/app/app-shell.css`. Token material ada di `apps/web/app/v8-tokens.css` dan kelas penerapannya di `apps/web/app/v8-components.css`.

## Konsep navigasi per kandidat lama (diarsipkan — DRAFT — 20 Nov 2026)

Struktur fungsional yang sudah berjalan dipertahankan (slot per peran, guard izin, `Lainnya`); kandidat hanya mengubah bahasa visual dan arsitektur layout. Tablet adalah perangkat utama.

| Perangkat | A · Ledger | B · Craft | C · Volt |
| --- | --- | --- | --- |
| Desktop ≥1200 | Sidebar 268px bergrup + topbar kontekstual; **multi-panel workspace** (katalog + panel pesanan tetap terlihat) | Sidebar krem bergrup, item pill; topbar hangat | Sidebar surface gelap bergrup; item aktif outline coral |
| Tablet 768–1199 | **Rail ikon 56px + split panel** (workspace operasional, bukan sekadar dock) | Rail pill 48px + katalog gaya "binder"; dock bawah saat portrait sempit | Rail chunky 48px radius 16 + panel ganda |
| Phone <768 | Topbar kontekstual + bar bawah solid 5 slot, aksen **underline**; tanpa glass | Dock pill **melayang** + safe-area; item aktif terracotta solid | Dock kapsul melayang; item aktif **coral solid + teks gelap** |

Semua kandidat: navigasi menyembunyikan, tidak membuka akses (prinsip disetujui); item bawah berbasis prioritas peran (`cashier`, `waiter/staff`, owner/manager) seperti shell saat ini; semua bahasa visual **solid** — glass dihentikan pada kandidat baru (keputusan DRAFT).
