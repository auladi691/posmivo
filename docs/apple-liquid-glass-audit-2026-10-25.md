# Audit Apple Liquid Glass Posmivo

Tanggal: 25 Oktober 2026  
Status: audit implementasi lokal, branch `codex/apple-liquid-glass-redesign`  
Ruang lingkup: login, ringkasan, kasir, pesanan, shift, menu, persediaan, laporan, tim, pengaturan, jejak aktivitas, dialog, tabel, feedback, dan responsif. Versi live tidak diubah.

## Ringkasan eksekutif

Fondasi produk sudah kuat: alur kasir nyata, data dashboard nyata, PIN, pengaturan, feedback, tabel, dan state kosong tersedia. Masalah utamanya bukan kekurangan fitur, melainkan bahasa visual yang berkembang bertahap sehingga token, radius, bobot, dan kepadatan terasa berbeda antarhalaman. Kasir juga membutuhkan pembagian tinggi yang lebih disiplin pada tablet agar daftar item pesanan tidak kalah oleh kategori, pencarian, dan footer.

Redesign memilih arah Apple-inspired yang tenang, bukan menyalin antarmuka macOS. Hijau Posmivo tetap menjadi identitas. Liquid Glass hanya dipakai untuk lapisan fungsional. Konten operasional tetap solid.

## Temuan discovery

- Framework: Next.js 16.3.8, React 19.2.3, TypeScript, CSS global dan CSS Modules.
- Tidak ada framework UI baru. Redesign memakai struktur dan dependensi yang sudah ada.
- Navigasi dan seluruh halaman operasional berada dalam satu shell React dengan pemuatan dinamis per modul.
- Data dashboard, produk, pesanan, stok, pengaturan, hak akses, dan pembayaran berasal dari API nyata. Tidak ada metrik dekoratif yang ditambahkan.
- Komponen bersama yang dipertahankan: `SummaryCard`, `Field`, `CurrencyField`, `Switch`, `OutletPicker`, `Modal`, `Table`, `Notice`, `Toast`, `Illustration`, dan `PinPad`.
- Sumber token tunggal: `apps/web/app/design-tokens.css`.
- Bukti sebelum perubahan: [dashboard 1058×725](apple-liquid-glass/before-dashboard-1058x725.png).

### Struktur produk dan inventaris UI

| Area                   | Implementasi                                                                    | Komponen bersama / modul utama                                       |
| ---------------------- | ------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Shell dan navigasi     | Satu shell pada `app/page.tsx`, halaman dimuat dinamis berdasarkan tab dan izin | top bar, drawer navigasi, `OutletPicker`, `Notice`, `Toast`          |
| Autentikasi            | PIN enam digit sebagai akses utama, email sebagai cadangan                      | `PinLogin`, `PinPad`, `PasswordField`                                |
| Ringkasan              | Data nyata dari API, KPI, grafik, dan kondisi kedai                             | `SummaryCard`, `DashboardAnalytics`, panel dashboard                 |
| Kasir dan pesanan      | Katalog, keranjang, meja, diskon, pembayaran, daftar pesanan                    | `Cashier`, `DineInPicker`, `DiscountControl`, `PaymentForm`, `Modal` |
| Shift dan kas          | Status shift, pembukaan/penutupan, tabel riwayat                                | `Shifts`, `Table`, `Field`, `CurrencyField`                          |
| Menu dan persediaan    | Produk, kategori, resep, bahan, mutasi stok                                     | `Catalog`, `Inventory`, `Table`, `Empty`, form bersama               |
| Laporan                | Filter tanggal/metode, KPI, tabel, ekspor                                       | `Reports`, `SummaryCard`, `Table`                                    |
| Tim, pengaturan, audit | Akun/izin, identitas, fitur, pembayaran, printer, jejak tindakan                | `Team`, `Settings`, `Audit`, `Switch`, editor khusus                 |

Arsitektur CSS memakai `styles.css` untuk pola global, CSS Modules untuk login, dashboard, dan kartu ringkasan, serta `design-tokens.css` sebagai sumber nilai semantik. Tidak ada router URL per halaman pada baseline; konteks halaman dipertahankan oleh state tab pada shell. Risiko utamanya adalah kompleksitas satu shell besar, tabel lebar pada ponsel, dan panjang halaman pengaturan. Redesign tidak memindahkan logika tersebut agar regresi bisnis tetap rendah.

## Matriks temuan prioritas

| Area                                              | Current problem                                                               | Severity | Proposed improvement                                                                                      | Reason                                                                      |
| ------------------------------------------------- | ----------------------------------------------------------------------------- | -------- | --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Kasir tablet, `.posLayout`, `.cart`, `.cartLines` | Daftar item mudah terdesak oleh kategori, pencarian, dan footer               | P1       | Pertahankan dua kolom saat ruang cukup; jadikan daftar item satu-satunya bagian panel yang dapat bergulir | Item, subtotal, dan aksi bayar tetap dapat dipantau bersamaan               |
| Material shell, `styles.css`                      | Navigasi, kontrol, dan panel data tampak berada pada tingkat visual yang sama | P1       | Gunakan glass hanya untuk lapisan navigasi, overlay, dropdown, toast, dan bar aksi                        | Hierarki lapisan menjadi jelas tanpa mengurangi keterbacaan data            |
| Pengaturan, `settings.tsx`                        | Form panjang dan terlalu lebar pada tablet lanskap/desktop                    | P1       | Dua kolom mulai 980px dengan panel fitur operasional sticky                                               | Kelompok keputusan lebih mudah dipindai dan aksi simpan tetap dekat konteks |
| Token visual                                      | Radius, netral, border, dan shadow berasal dari beberapa nilai mentah         | P2       | Satukan warna, radius 8/12/18/22/28, elevasi, dan motion dalam `design-tokens.css`                        | Mengurangi drift antarhalaman dan override khusus                           |
| Tipografi, `layout.tsx`                           | Font web eksternal menambah beban dan terasa kurang native pada tablet        | P2       | Gunakan system UI stack                                                                                   | Startup lebih ringan dan iPad memakai font sistem secara sah                |
| State interaksi                                   | Hover, selected, focus, dan disabled tidak selalu satu keluarga               | P2       | Standarkan focus ring 3px, target 44px, primary soft, dan motion 120/180/240ms                            | Kontrol dapat dipahami dengan mouse, sentuh, dan keyboard                   |
| Dashboard                                         | KPI, filter, grafik, dan panel kondisi belum terasa sebagai satu sistem       | P2       | Selaraskan ikon, ukuran angka, jarak 24px, panel solid, dan filter ringkas                                | Pemindaian cepat meningkat tanpa menambah data palsu                        |
| Tabel mobile                                      | Lebar kolom tidak cukup untuk seluruh informasi                               | P2       | Jaga tabel lengkap dengan scroll horizontal lokal dan dokumen tanpa overflow                              | Data dan tindakan tidak hilang, tetapi halaman tetap stabil                 |
| Copy dan kapitalisasi                             | Beberapa label generik atau terlalu dekoratif                                 | P3       | Gunakan kalimat pendek yang menjelaskan tugas dan akibat                                                  | Antarmuka terasa langsung dan operasional                                   |
| Reduced transparency                              | Blur tidak memiliki fallback eksplisit                                        | P3       | Tambahkan media query reduced transparency dan high contrast                                              | Material tetap terbaca pada preferensi aksesibilitas                        |

## Audit prioritas

### P0

Tidak ditemukan blocker visual yang menghentikan transaksi atau membuat kontrol utama tidak dapat digunakan pada baseline yang diperiksa.

### P1

1. **Ruang daftar item kasir pada tablet terlalu mudah terdesak.**
   - Bukti: `styles.css`, aturan `.posLayout`, `.cart`, `.cartLines`, kategori, dan footer memakai beberapa tinggi tetap pada viewport pendek.
   - Dampak: item ketiga dan seterusnya memerlukan scroll di area kecil; pengguna dapat mengira daftar terpotong.
   - Perbaikan: panel kasir menjadi kolom tetap dengan `cartLines` sebagai satu-satunya area fleksibel dan scrollable; header, jenis pesanan, subtotal, dan CTA tetap terlihat.

2. **Hierarki lapisan belum jelas.**
   - Bukti: top bar, tombol navigasi, dropdown, kartu data, dan panel konten sama-sama putih tanpa pembeda material yang konsisten.
   - Dampak: antarmuka terlihat datar sekaligus ramai karena hampir semua objek bersaing pada tingkat visual yang sama.
   - Perbaikan: glass hanya untuk top bar, drawer, dialog, dropdown, toast, dan bar aksi mengambang. Data dan form tetap solid.

3. **Pengaturan menjadi form panjang dengan lebar baca terlalu besar.**
   - Bukti: breakpoint lama menumpuk dua grup sampai 1180px sehingga pada tablet lanskap bidang input hampir selebar layar.
   - Dampak: hubungan antarkelompok sulit dipindai dan penyimpanan terasa jauh.
   - Perbaikan: dua kolom mulai 980px; fitur operasional menjadi panel pendamping sticky dan dapat digulir sendiri.

### P2

1. **Radius tidak mewakili fungsi.** Pill dipakai terlalu luas pada tombol dan select, sementara panel, dialog, input, dan kartu memakai beberapa skala yang saling bertabrakan.
2. **Font eksternal menambah beban dan kurang native.** Inter diganti system stack agar iPad memakai San Francisco melalui API sistem, tanpa menyematkan font Apple.
3. **Warna netral bercampur.** Ada abu hangat, biru-abu, dan hijau-abu dalam nilai mentah. Token dinormalkan menjadi kanvas `#F5F6F4`, teks `#1F2420`, sekunder `#616862`, garis `#DFE3DE`.
4. **Bayangan dan border tidak memiliki tingkatan.** Kini ada tingkatan card, control, navigation, dan float.
5. **Selected, hover, focus, dan disabled belum selalu terasa satu keluarga.** Semua tetap memakai outline fokus 3px, primary soft untuk selected, dan durasi motion bersama.
6. **Dashboard sudah informatif tetapi area KPI dan panel analisis belum terasa satu sistem.** Ikon, bobot angka, panel, dan filter diselaraskan tanpa menambah informasi palsu.

### P3

1. Beberapa eyebrow memakai kapital dan tracking lebar yang tidak cocok dengan arah baru.
2. Copy login sebelumnya lebih umum. Copy diperpendek menjadi konteks kerja nyata: kasir, pesanan, stok, dan laporan.
3. Pemakaian blur perlu fallback. Ditambahkan reduced transparency dan high contrast override.

## Keputusan desain

- Brand: hijau hutan Posmivo `#294B38`, foto kopi yang sudah ada, logo asli, bahasa Indonesia.
- Dial: ENERGY 1 / RHYTHM 2 / MOTION 1.
- Font: system UI stack. Tidak ada unduhan font saat startup.
- Material: glass 82 sampai 92 persen hanya pada lapisan fungsional, blur 22px, border transparan, fallback solid.
- Konten: panel putih solid dengan garis tipis dan shadow 1px.
- Bentuk: 8 / 12 / 18 / 22 / 28px. Pill hanya untuk status, filter, dan segmentasi.
- Motion: 120 / 180 / 240ms, tanpa animasi berulang, dihentikan oleh reduced motion.
- Aksesibilitas: target sentuh minimal 44px, input 48px, focus ring, label permanen, status teks, tidak mengandalkan warna saja.
- Responsif: keputusan layout mengikuti ruang tersedia. Kasir tetap dua kolom pada tablet lanskap dan menumpuk pada ponsel.

## Sumber keputusan

- [Apple HIG Liquid Glass](../.agents/skills/apple-design/references/hig/liquid-glass.md)
- [Apple HIG Layout](../.agents/skills/apple-design/references/hig/layout.md)
- [Apple HIG iPadOS](../.agents/skills/apple-design/references/hig/designing-for-ipados.md)
- [Apple HIG Accessibility](../.agents/skills/apple-design/references/hig/accessibility.md)
- [Apple HIG Typography](../.agents/skills/apple-design/references/hig/typography.md)
- [Apple HIG Motion](../.agents/skills/apple-design/references/hig/motion.md)
- `apple-liquid-glass-reference`: prinsip material, token, motion, dan review dipakai sebagai referensi tersier; warna biru, gradien, dan pola generik tidak disalin.

## Batas audit

- Pengujian visual awal memakai server lokal dan sesi pengguna yang sudah aktif di browser dalam aplikasi.
- APK Android, printer fisik, dan mode kiosk tidak termasuk dalam perubahan visual ini.
- Tidak ada migrasi database, perubahan kontrak API, perubahan izin, atau perubahan logika transaksi sebagai bagian redesign.
