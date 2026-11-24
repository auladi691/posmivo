# Ringkasan Implementasi Apple Liquid Glass Posmivo

Tanggal: 25 Oktober 2026  
Status: selesai di branch lokal `codex/apple-liquid-glass-redesign`; belum di-commit, belum di-push, dan belum di-deploy.

## Cakupan redesign

- Login PIN: komposisi dua bidang penuh pada desktop, fokus satu kolom pada ponsel, keypad tetap menjadi interaksi utama, dan copy dipadatkan.
- Shell aplikasi: top bar sticky, drawer navigasi, outlet picker, dialog, toast, dan bar kasir mobile memakai material glass yang terbatas serta fallback solid.
- Ringkasan: empat KPI seragam dengan ikon, filter periode ringkas, grafik tetap terlihat, dan panel kondisi kedai mendapat hierarki yang lebih jelas.
- Kasir: katalog dan pesanan tetap berdampingan pada tablet, daftar pesanan menjadi area scroll mandiri, stepper dan catatan per menu tetap mudah disentuh, serta subtotal/CTA tetap terlihat.
- Pesanan, shift, menu, persediaan, laporan, tim, pengaturan, dan jejak aktivitas: tabel, panel, tombol, input, status, tab, empty state, dan padding diselaraskan.
- Responsif: layout diuji pada desktop 1440×900, laptop 1280×800, tablet 768×1024, dan ponsel 390×844.

## Perubahan fondasi

| File                                   | Perubahan redesign                                                                                                                        |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/web/app/design-tokens.css`       | Token warna semantik, system font, spacing, radius, elevation, glass, dan motion                                                          |
| `apps/web/app/layout.tsx`              | Menghapus pemuatan font eksternal dan menetapkan ikon aplikasi dari aset Posmivo                                                           |
| `apps/web/app/styles.css`              | Lapisan sistem untuk shell, komponen, kasir, tabel, pengaturan, responsif, focus, reduced motion, reduced transparency, dan high contrast |
| `apps/web/app/pin-login.module.css`    | Login split-screen penuh, keypad responsif, dan layout ponsel                                                                             |
| `apps/web/app/pin-login.tsx`           | Copy login yang lebih langsung                                                                                                            |
| `apps/web/app/dashboard.module.css`    | Grid, panel, grafik, dan hierarki dashboard                                                                                               |
| `apps/web/app/dashboard-analytics.tsx` | Visual grafik disederhanakan tanpa gradien dekoratif                                                                                      |
| `apps/web/app/summary-card.module.css` | Kartu KPI konsisten, radius 18px, ikon, dan angka tabular                                                                                 |
| `apps/web/app/sales.tsx`               | Struktur pesanan kasir dipertahankan dan disiapkan untuk pembagian tinggi/scroll yang stabil                                              |
| `apps/web/app/settings.tsx`            | Struktur panel pengaturan diselaraskan dengan layout dua kolom                                                                            |

## Komponen yang distandarkan

- Tombol primer/sekunder/destruktif, tombol ikon, dan state disabled.
- Input, select, pencarian, field uang, dan focus ring.
- Tabs, segmented control, badge, switch, dropdown outlet, modal, drawer, notice, toast, empty state, dan table wrapper.
- `SummaryCard`, tile produk, panel dashboard, keranjang, stepper jumlah, serta CTA checkout.

## Perubahan UX utama

1. Material glass menandai navigasi dan overlay, bukan semua kartu.
2. Konten data tetap solid agar nominal, tabel, dan form mudah dibaca dalam penggunaan panjang.
3. Target sentuh utama minimal 44px dan input utama 48px.
4. Tabel lebar bergulir di dalam panel; dokumen tidak meluber secara horizontal.
5. Preferensi reduced motion, reduced transparency, dan high contrast memiliki aturan khusus.
6. Font mengikuti sistem perangkat sehingga lebih ringan dan terasa native di iPad.

## Dependensi dan batas perubahan

Redesign tidak menambah dependensi. Logika autentikasi, transaksi, API, kontrak data, izin, pembayaran, printer, dan rute aplikasi tidak diubah oleh pekerjaan visual ini. Working tree juga memuat pekerjaan printer/API/database yang sudah ada dari sesi sebelumnya; perubahan tersebut dipertahankan dan tidak diklaim sebagai bagian redesign.

Quality pass React setelah redesign menambahkan penanganan error inline pada aksi Tes cetak dan Coba lagi di panel printer. Perubahan ini hanya mencegah rejected promise tanpa feedback; kontrak API dan perilaku antrean tidak berubah.
