# Audit UI/UX Multi-Device Posmivo POS (Live BrowserOS Neo)

**Tanggal Audit:** 16 November 2026  
**Aplikasi & URL Uji:** `@pos/web` (`http://localhost:3001/`) terhubung ke `@pos/api` (`127.0.0.1:4000`)  
**Metode:** Inspeksi DOM dan visual secara langsung via **BrowserOS Neo MCP** (`pageId: 5`, sesi terautentikasi `User-1, Pemilik` dan halaman Login) ditambah telaah kode sumber presentasi (`apps/web/app/*.tsx`, `apps/web/app/*.css`).  
**Matriks Perangkat:** Desktop `1440×900`, Tablet Landscape `1024×768`, Tablet Portrait `768×1024`, Ponsel `390×844`, Stress Ponsel `320×740`, serta `200% Text Resize (T200)` pada `390×844`.  
**Skill & Foundation Acuan:**
- Foundation & Referensi: `docs/design-system.md`, `docs/design-direction.md`, dan 6 referensi utama di `docs/references/posmivo-primary-ui/`.
- Skill Audit & Kualitas: `browseros-neo`, `better-interface`, `better-layout`, `better-accessibility`, `better-ui`, `better-typography`, `better-colors`, `better-writing`, `apple-design`, serta filter `antislop` (`during`, preferensi tetap proyek di `AGENTS.md`).

---

## 1. Ringkasan Eksekutif & Matriks Runtime

Audit live di semua **10 halaman terautentikasi** dan **halaman Login** (PIN & Email) menunjukkan bahwa fondasi responsif utama Posmivo POS sudah baik (pada status awal, Desktop `1440×900`, Tablet `1024×768`, Tablet `768×1024`, dan Ponsel `390×844` mayoritas memiliki `horizontal overflow = 0px`). Namun, audit terfokus pada **penempatan CTA, struktur input/search/filter, tab/segmented control, sortir & perataan tabel, aksesibilitas keyboard, serta target sentuh (`>= 44px` Posmivo / `>= 24px` WCAG 2.5.8)** menemukan beberapa ketidakkonsistenan penting lintas layar yang perlu dirapikan.

| Halaman | Overflow Awal (`320 / 390 / 768 / 1024 / 1440`) | T200 (`390px`) | Masalah Utama yang Ditemukan Sebelum Perbaikan | Perbaikan Lokal yang Diterapkan |
| --- | --- | --- | --- | --- |
| **Login (PIN & Email)** | `0px` semua | Aman (`0px`) | `Layar PIN`: tombol `Buka menu` (`40px`) dan tautan `Masuk dengan email` (`36px`) di bawah `44px`; dua tombol utama di form email sempat memiliki bobot tinggi. | Konsistensi target sentuh nav/aksi dan pelaporan hierarki CTA. |
| **Ringkasan** | `0px` semua | Aman (`0px`) | Toolbar atas membungkus ke **2 baris** di Desktop `1440px` (`y=92` & `y=146`); tombol `Ekspor CSV` setinggi `58px` (tidak seimbang dengan `Tampilkan grafik` `44px`); fokus keyboard dropdown metrik belum lengkap. | Ringkasan period meta dipadatkan agar toolbar duduk rapi 1 baris (`44px`); `Ekspor CSV` dijaga 1 baris (`44px`); input pencarian kartu `Menu terlaris` dipertahankan (`>= 44px`) sesuai desain referensi dan kontrak tes regresi; navigasi keyboard pada dropdown metrik dilengkapi. |
| **Kasir** | `0px` semua | Aman (`0px`) | Saat keranjang aktif: tombol catatan item `.itemNoteButton` (`36×36px`) dan tombol edit pelanggan `.cartEditCustomer` (`40×40px`) berada di bawah sasaran nyaman `44×44px`. Kontrol `.outletTrigger` (`40px`), `.accountControl` (`38.4px`), `.drawerLogoutIconBtn` (`38×38px`), dan `.sidebarCollapseBtn` (`36×36px`) juga di bawah `44px`. | Semua kontrol interaktif keranjang dan shell sidebar/nav diperbesar minimal `44×44px`. |
| **Pesanan** | `0px` semua | Aman (`0px`) | Tidak ada kotak pencarian (`Search`) maupun kontrol `Reset`; tombol `Ekspor pesanan (CSV)` terpisah dari baris filter status dan melebar (`225.7px`) di Tablet `768px`; tab `.statusFilter` pecah jadi 2 baris (`96px`) di `390px`/`320px`; tabel pesanan belum bisa disortir dan kolom `Total` rata kiri. | Ditambahkan `ExpandableSearch` (`Cari pesanan`) dan tombol `Reset` dalam `.ordersToolbarActions` terpadu bersama `Ekspor CSV`; `.statusFilter` dibuat scroll horizontal 1 baris di `< 1024px`; kolom tabel dapat disortir (`aria-sort`) dan kolom `Total` rata kanan. |
| **Shift & kas** | `0px` semua | Aman (`0px`) | Di `Shift aktif`: tiga kontrol beraksen hijau hadir bersamaan (`Shift aktif` di topbar, `Tutup shift` di toolbar, dan `Cetak rekap` `50px` di panel rekap). Tautan `.tableActionLink` (`Lihat detail`) di bawah `44px` (`36px`). Tabel rekap dan `Riwayat shift` belum bisa disortir & nominal rata kiri. | `Cetak rekap` diturunkan menjadi tombol sekunder (`44px`); `.tableActionLink` diperbesar ke `min-height: 44px`; kolom angka/nominal diratakan kanan dan dapat disortir. |
| **Menu & resep** | `0px` semua | Aman (`0px`) | Hanya punya filter kategori (tidak ada filter `Status` / `Resep belum diatur`); posisi tombol `Reset` berbeda dengan `Persediaan`; di ponsel `390px`, `Filter kategori` (`269.5px`) dan `Cari menu` (`x=53, w=323px`) tidak penuh dan menempel kanan; kolom `Harga` rata kiri & tabel belum bisa disortir. | Ditambahkan filter status/kesiapan resep (`Semua status`, `Aktif`, `Diarsipkan`, `Resep belum diatur`); urutan `[Filter kategori] [Filter status] [Count]` di kiri dan `[Search] [Reset] [Kelola data] [Tambah menu]` di kanan; lebar penuh `100%` di ponsel; sortir kolom & `Harga` rata kanan; fokus `Tab` pada `ActionMenu` dikembalikan ke tombol pemicu. |
| **Persediaan** | `0px` semua | Aman (`0px`) | CTA utama operasional `Stok masuk` tersembunyi di dalam dropdown `Kelola data`, dan `Kelola data` tetap tampil `.primary` di tab `Riwayat bahan baku`. Di `Riwayat bahan baku`, `ExpandableSearch` berada di kiri `Jenis aktivitas`. Kotak centang `.inventoryCheckbox` berukuran `20×20px`. Tabel stok & riwayat belum bisa disortir. | `Stok masuk` dijadikan tombol `.primary` eksplisit di sebelah `Kelola data` (sekunder) khusus pada tab `Stok bahan`; urutan filter `Riwayat bahan baku` disamakan (`Area`, `Tanggal`, `Jenis aktivitas` di kiri; `Search`, `Reset` di kanan); `.inventoryCheckbox` berukuran `44×44px` dengan input `24×24px`; header `Bahan`, `Stok siap pakai`, `Kondisi` dapat disortir. |
| **Laporan** | `0px` semua | **+57px** (`447px vs 390px`) | Pada `T200` (`390px`), panel `.reportControlPanel` meluber `+57px`; tab `.reportViewTabs` membungkus menjadi 2 baris (`96px`) di `390px`/`320px`; kolom nominal/jumlah di tabel laporan rata kiri dan belum dapat disortir. | Wrapping dan `min-width: 0; max-width: 100%` diterapkan pada `.reportControlPanel`, `.reportFilterRow`, `.reportPresets`, dan `DateRangePicker` agar `T200` 0px overflow; `.reportViewTabs` 1 baris scroll horizontal di `< 1024px`; kolom tabel dapat disortir & kolom angka rata kanan. |
| **Tim & akses** | `0px` semua | Aman (`0px`) | CTA `Tambah anggota` di-portal ke `#topbar-actions`, sehingga pada Ponsel `390px` & `320px` Topbar pecah menjadi **3 baris** (`y=8, 48, 98`). Tidak ada `Search` maupun filter `Peran`. Tabel belum dapat disortir. | Portal `#topbar-actions` dihapus; `Tambah anggota` dipindahkan ke `.catalogControlBar` halaman bersama filter peran (`Semua peran`), `ExpandableSearch` (`Cari anggota tim`), dan `Reset`; kolom tabel dapat disortir. |
| **Pengaturan** | **+30px di `320×740`** (`Struk`) | Aman (`0px`) | Tab sub-halaman `.settingsNavTabs` (5 tab) membungkus ke **2 baris** di `768px`, **3 baris (`158px`)** di `390px`, dan **5 baris (`258px`)** di `320px`. Pada `Pengaturan -> Struk` di `320×740`, `.receiptModeSwitch` menyebabkan `scrollWidth = 350px` (`+30px`). Tautan `Atur izin` di bawah `44px`, dan baris centang `.receiptCheckItem` (`26-41px`, input `18x20px`) belum mencapai sasaran nyaman. | `.settingsNavTabs` diubah menjadi 1 baris scroll horizontal (`< 1024px`); `.receiptModeSwitch` memakai grid 2 kolom fleksibel (`minmax(0, 1fr)`) di `<= 640px` sehingga `scrollWidth === 320px`; `.tableActionLink` menjadi `>= 44px`; `.receiptCheckItem` (`min-height: 44px`) dan `.receiptCheckItem input[type="checkbox"], .checkRow input[type="checkbox"]` (`24x24px`) ditingkatkan. |
| **Jejak aktivitas** | `0px` semua | Aman (`0px`) | Tidak memiliki `Search` maupun filter jenis tindakan atau sortir kolom, padahal data bersifat kronologis dan panjang. | Ditambahkan `.catalogControlBar` dengan filter `Jenis tindakan`, `ExpandableSearch` (`Cari jejak aktivitas`), tombol `Reset`, serta sortir kolom `Waktu`, `Petugas`, dan `Tindakan`. |

---

## 2. Rincian Temuan & Rekomendasi Per Kategori

### A. Penempatan & Hierarki CTA (`CTA Placement & Hierarchy`)
1. **Desktop Toolbar `Ringkasan` 2 Baris & Tombol `Ekspor CSV` `58px`**:
   - *Temuan*: `.periodMeta` menduplikasi rentang tanggal di samping `DateRangePicker`, mendorong blok kanan (`Tampilkan grafik` dan `Ekspor CSV`) ke baris kedua pada `1440px`, sementara `Ekspor CSV` membungkus menjadi 2 baris (`h=58px`).
   - *Solusi*: Memadatkan `.periodMeta` menjadi chip pembanding (`vs <periode lalu>`) dan menjaga `TopbarDownloadButton` tetap satu baris (`44px`), sehingga toolbar `Ringkasan` duduk dalam **1 baris rapi** pada Desktop & Tablet Landscape.
2. **Portal CTA `Tambah anggota` di `Tim & akses` Memecah Topbar Mobile**:
   - *Temuan*: Penggunaan `useTopbarActions()` membuat Topbar `390px` & `320px` memanjang 3 tingkat (`y=8, 48, 98`).
   - *Solusi*: Mengikuti pola halaman daftar lain (`Menu & resep`, `Persediaan`), memindahkan CTA `.primary` `Tambah anggota` ke `.catalogControlBar` isi halaman. Topbar kembali konsisten 2 elemen inti (identitas/koneksi + status shift/menu).
3. **`Persediaan`: Primary CTA Operasional `Stok masuk` Tersembunyi**:
   - *Temuan*: Tombol `.primary` dipakai oleh dropdown utilitas `Kelola data` dan tetap tampil saat tab berpindah ke `Riwayat bahan baku`, sementara aksi paling sering (`Stok masuk`) berada di dalam dropdown.
   - *Solusi*: Menampilkan tombol `.primary` eksplisit **`Stok masuk`** di sisi kanan `Kelola data` (gaya sekunder) khusus pada tab `Stok bahan`, dan menyembunyikan aksi mutasi stok pada tab `Riwayat bahan baku`.
4. **`Shift & kas`: Kompetisi Tiga Elemen Primer Hijau**:
   - *Temuan*: Pada tampilan `Shift aktif`, pengguna melihat 3 tombol/pil hijau sekaligus (`Shift aktif`, `Tutup shift`, `Cetak rekap`).
   - *Solusi*: Menurunkan `Cetak rekap` menjadi tombol sekunder `44px` agar `Tutup shift` tetap menjadi fokus primer yang tegas di halaman Shift.

### B. Input Field, Search, Filter & Reset
1. **Standardisasi Posisi Filter (Kiri) & Search + Reset (Kanan)**:
   - *Menu & resep*: Menambahkan filter status/kesiapan resep di sebelah filter kategori pada grup kiri, dan menyamakan posisi `Reset` agar berdampingan dengan `ExpandableSearch` sebelum tombol aksi di kanan. Pada mobile (`<= 767px`), seluruh kontrol dropdown dan kotak cari melebar penuh (`100%`) sejajar tepi kontainer.
   - *Persediaan -> Riwayat bahan baku*: Memindahkan dropdown `Jenis aktivitas` ke grup filter kiri (`Area bahan`, `Rentang tanggal`, `Jenis aktivitas`), sedangkan `Cari riwayat bahan` dan `Reset filter` tetap di kanan.
2. **Penambahan Pencarian & Filter pada Halaman yang Membutuhkan**:
   - *Pesanan*: Menambahkan `ExpandableSearch` (`Cari pesanan` berdasarkan nomor, pelanggan, meja, atau jenis pesanan) + `Reset` dalam satu baris `.ordersToolbarActions` dengan tombol ringkas `Ekspor CSV`.
   - *Tim & akses*: Menambahkan filter peran (`Semua peran`) dan `ExpandableSearch` (`Cari anggota tim`).
   - *Jejak aktivitas*: Menambahkan filter tindakan (`Semua tindakan`) dan `ExpandableSearch` (`Cari jejak aktivitas`).
   - *Ringkasan -> Menu terlaris*: Input pencarian `Filter menu terlaris` dievaluasi dan sengaja dipertahankan (`>= 44px`) guna menjaga keselarasan dengan referensi UI utama serta kontrak tes regresi `apps/web/app/dashboard-analytics.test.tsx`.

### C. Tab & Segmented Control
1. **Single-Row Horizontal Scrollable Tabs di `< 1024px`**:
   - Pada tablet portrait (`768px`) dan ponsel (`390px`, `320px`), `.settingsNavTabs`, `.statusFilter` (`Pesanan`), dan `.reportViewTabs` (`Laporan`) sebelumnya melakukan `flex-wrap: wrap` sehingga memakan tinggi vertikal hingga `158px–258px` sebelum konten utama terlihat.
   - Diperbaiki agar pada `< 1024px` ketiga grup tab tersebut memakai **1 baris horizontal scroll** (`flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none`) dengan tombol `min-height: 44px; flex: 0 0 auto; white-space: nowrap`, selaras dengan pola tab kategori pada `Kasir`.
2. **Perbaikan Overflow `.receiptModeSwitch` di `320×740` & `Laporan` di `T200`**:
   - Pada `<= 640px`, `.receiptModeSwitch` memakai grid 2 kolom fleksibel (`grid-template-columns: repeat(2, minmax(0, 1fr))`) agar tidak meluber dari kontainer banner pada layar `320px`.
   - Pada `Laporan`, `.reportControlPanel`, `.reportFilterGroup`, `.reportFilterRow`, `.reportPresets`, dan `DateRangePicker` diberi pembatasan `min-width: 0; max-width: 100%; flex-wrap: wrap` agar pembesaran teks `200%` (`T200`) pada lebar `390px` tidak menghasilkan overflow horizontal.

### D. Sortir Kolom & Perataan Angka Tabel (`Table Sort & Alignment`)
- **Upgrade `Table` (`apps/web/app/components.tsx`)**: Mendukung properti opsional `align?: 'left' | 'right' | 'center'` dan `sortValue?: (row: any) => string | number` dengan tombol header `.thSortBtn`, ikon arah sortir (`ArrowUpDown`, `ArrowUp`, `ArrowDown`), atribut `aria-sort` (`none` / `ascending` / `descending`), serta perataan kanan + `font-variant-numeric: tabular-nums` pada kolom numerik dan rupiah.
- **Penerapan**: Diaktifkan pada tabel **Menu & resep** (`Produk`, `Kategori`, `Harga` rata kanan, `Status`), **Pesanan** (`Pesanan`, `Status`, `Total` rata kanan), **Persediaan -> Stok bahan** (`Bahan`, `Stok siap pakai` rata kanan, `Kondisi`), **Shift & kas** (tabel `Sumber pembayaran`, `Produk terjual`, `Kas masuk / keluar`, dan `Riwayat shift`), **Laporan** (ke-4 tab laporan dengan angka & rupiah rata kanan), **Tim & akses** (`Nama`, `Peran`, `Status`), dan **Jejak aktivitas** (`Waktu`, `Petugas`, `Tindakan`).

### E. Target Sentuh (`>= 44px`) & Fokus Keyboard
- **Kotak centang Persediaan & Pengaturan**: `.inventoryCheckbox` dipertahankan pada `44×44px` hit target dan elemen `<input type="checkbox">` ditingkatkan menjadi `24×24px`. Pada `Pengaturan -> Struk`, baris centang `.receiptCheckItem` dinaikkan ke `min-height: 44px` (`padding-block: 4px`) dengan `<input type="checkbox">` `24×24px`, dan `.checkRow input[type="checkbox"]` (modal izin peran) juga distandardisasi ke `24×24px`. Memenuhi standar target WCAG 2.5.8 `24×24px` sekaligus target sentuh nyaman Posmivo `44×44px`.
- **Header sortir tabel (`.thSortBtn`)**: Kapsul `.thSortBtn` dipertahankan pada `min-height: 36px` agar seragam dengan tinggi kapsul `.thPill` non-sortir pada baris `<thead>` yang sama di `1440×900`, `1024×768`, dan `768×1024` (tetap melampaui minimum WCAG 2.2 AA `24×24px`; pada lebar `< 768px` tabel berubah menjadi tata letak kartu).
- **Aksi keranjang Kasir**: `.itemNoteButton` (`36×36px -> 44×44px`) dan `.cartEditCustomer` (`40×40px -> 44×44px`).
- **Tautan aksi tabel & kontrol Shell**: `.tableActionLink` (`36px -> 44px`), `.sidebarCollapseBtn` (`36×36px -> 44×44px`), `.drawerLogoutIconBtn` (`38×38px -> 44×44px`), `.accountControl` (`38.4px -> 44px`), dan `.outletTrigger` (`36–40px -> 44px`).
- **Fokus & Keyboard**:
  - `ActionMenu` (`Kelola data`): Menekan `Tab` saat menu terbuka kini menutup menu dan mengembalikan fokus ke tombol pemicu secara eksplisit (`trigger.current?.focus()`) agar fokus tidak jatuh ke `document.body`.
  - Pemilih metrik grafik `Ringkasan`: Menambahkan dukungan keyboard `ArrowDown`, `ArrowUp`, dan `Escape` langsung pada tombol combobox metrik.

---

## 3. Verifikasi Pasca-Perbaikan

Seluruh pemeriksaan kode dijalankan setelah suntingan lokal terakhir selesai:
- **Pemeriksaan statis, tes unit, & build `@pos/web`**:
  - `pnpm --filter @pos/web typecheck`: lulus (`0` galat).
  - `pnpm --filter @pos/web lint`: lulus (`0` galat).
  - `pnpm --filter @pos/web test`: `37/37` berkas uji dan `196/196` tes lulus tanpa tes yang dilewati atau dilonggarkan.
  - `NEXT_DIST_DIR=.next-build pnpm --filter @pos/web build`: build produksi Next.js selesai tanpa galat (direktori `.next-build` dibersihkan kembali setelah verifikasi).
- **Verifikasi live BrowserOS Neo pasca suntingan CSS terakhir (`http://localhost:3001/`, tab `pageId: 5`)**:
  - **Matriks 10 halaman × 5 viewport** (`1440×900`, `1024×768`, `768×1024`, `390×844`, `320×740`): seluruh 50 kombinasi halaman dan viewport mencatat `overflowX = 0px` (`scrollWidth === innerWidth`). Halaman `Ringkasan`, `Kasir`, `Shift & kas`, `Laporan`, dan `Pengaturan` memiliki `0` kontrol interaktif di bawah `44px` pada kelima viewport, dan seluruh 10 halaman memiliki `0` kontrol interaktif di bawah `44px` pada `390×844` maupun `320×740`. Pada `1440×900`, `1024×768`, dan `768×1024` untuk halaman tabel (`Pesanan`, `Menu & resep`, `Persediaan`, `Tim & akses`, `Jejak aktivitas`), satu-satunya kontrol di bawah `44px` adalah kapsul sortir `.thSortBtn` (`82-142×36px`) yang melampaui minimum WCAG 2.2 AA `24×24px` serta seragam dengan kapsul header `.thPill`.
  - **`Pengaturan -> Struk`**: diukur di `1440×900`, `768×1024`, `390×844`, dan `320×740`; 12 `.receiptCheckItem` yang terlihat berukur `44-49px`, seluruh kotak centang `24×24px` (`smallItemsCount: 0`, `smallInputsCount: 0`), `.settingsNavTabs` setinggi `54px` (`768×1024`, `390×844`, `320×740`) dan `58px` (`1440×900`), serta `scrollWidth = 320px` (`overflowX = 0px`) di `320×740`.
  - **`Laporan` (preset `30 hari` dimuat)**: seluruh 4 tab laporan (`Ringkasan`, `Menu terjual`, `Bahan baku`, `Transaksi`) merender tabel dengan header sortir `th[aria-sort]` dan perataan kanan `th.tableColRight`, tombol `Unduh data` (`143×44px`), `Cetak / PDF` (`115×44px`), dan `overflowX = 0px`.
  - **`Kasir` (tanpa membuat transaksi)**: `.itemNoteButton` dan `.cartEditCustomer` terukur `44×44px` tanpa tombol keranjang lain di bawah `44px`.
- **Verifikasi live BrowserOS Neo tambahan pada layout komponen terperinci** (diukur pada implementasi TSX/CSS yang sama sebelum penyesuaian akhir tinggi `.receiptCheckItem`):
  - **`T200` (`390×844`, zoom teks `200%`)**: `Ringkasan` dan `Laporan` keduanya `scrollWidth = 390px` (`overflowX = 0px`).
  - **`Ringkasan` (`1440×900`)**: toolbar tampil 1 baris (`height = 48px`, kontrol sejajar pada `y = 92px`, `Ekspor CSV` `143×44px`).
  - **`Pesanan` & `Shift & kas`**: `Pesanan` memuat `ExpandableSearch`, `Reset`, `Ekspor CSV` (`143×44px`), serta `3` kolom sortir (`Pesanan`, `Status`, `Total` rata kanan); `Shift & kas` menurunkan `Cetak rekap` menjadi tombol sekunder `123×44px`.
  - **`Menu & resep` & `Persediaan`**: di `Menu & resep`, seluruh kontrol filter/pencarian sejajar penuh di `390×844` (`x = 12, w = 366px`) dan `320×740` (`x = 12, w = 296px`), serta klik header tabel mengubah `aria-sort` (`ascending -> descending`). Di `Persediaan`, `Stok bahan` menampilkan `Kelola data` (sekunder) dan `Stok masuk` (primer) plus `3` kolom sortir, sedangkan `Riwayat bahan baku` menyembunyikan aksi mutasi stok dan menaruh `Jenis aktivitas` di grup filter kiri.
  - **`Tim & akses` & `Jejak aktivitas`**: `Tim & akses` tidak lagi memortal tombol ke topbar (`topbar height = 60px` di `390×844`) dan menyediakan filter peran, `ExpandableSearch`, `Reset`, serta tombol primer `Tambah anggota`; `Jejak aktivitas` menyediakan filter tindakan, pencarian, reset, serta `3` kolom sortir.
  - **Fokus keyboard `ActionMenu`**: menekan tombol `Tab` menutup menu (`stillOpen: false`) dan mengembalikan fokus ke tombol pemicu (`actionMenuTrigger`).
