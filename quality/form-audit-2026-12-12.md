# Audit dan migrasi form · 12 Desember 2026

Acuan struktur memakai shadcn/ui Field dan Input Group, sedangkan penyusunan form mengikuti Carbon Form. Visual tetap memakai Velodrome dengan override POS terang. Kontrak komponen ada di [design-system/components.md](../design-system/components.md#field-formulir). Semua perubahan masih lokal dan belum di-commit.

## Fondasi bersama (selesai)

| Bagian | Perubahan |
| :--- | :--- |
| `apps/web/app/form-fields.css` | Satu sumber gaya field untuk `.field` dan `.ds-field`: label, pesan berikon, status fokus, read-only, disabled, dan invalid. Kontrol `44px` dengan radius `--radius-sm`. Tata letak `.formGrid` rata atas. |
| `velodrome-hig.css` | Menghapus duplikat gaya field di `.modalDialog` dan `.settingsGroupCard`, termasuk textarea `16px` dan persen berbentuk pill. Pencarian `catalogSlimBar` dinaikkan ke `44px`. |
| `select-control.module.css`, `date-range-picker.module.css` | Pemicu select dan tanggal pada form tanpa border saat diam, berisi `--vd-field`, radius `--radius-sm`. |
| `form-controls.tsx` | `FormField` mendapat `optional`, pesan inline untuk validasi browser, dan error server lewat konteks. Tanda bintang dihapus. Komponen baru `FieldMessage` (ikon + teks). `FileUpload` dihubungkan ke label, target sentuh `44px`. Fokus `Textarea` dan `PinInput` diseragamkan ke outline `--ring`. |
| `components.tsx` | `Field`, `CurrencyField`, dan `PasswordField` mendukung `hint`, `(opsional)` otomatis, error server, serta `inputMode`/`autoComplete` untuk `tel` dan `email`. |
| `lib.ts`, `page.tsx` `Form` | `fieldErrors` dari `details` 4xx. Fokus ke field bermasalah pertama, isian dipertahankan, tombol simpan memakai `loading`, dan fokus kembali ke tombol setelah gagal. |

## Status per layar

| Layar | Status | Catatan |
| :--- | :--- | :--- |
| Masuk / daftar / lupa sandi (`pin-login.tsx`) | Mengikuti fondasi | Kartu login dipertahankan (CSS module). Error kata sandi salah tetap mempertahankan isian; fokus kembali ke tombol. |
| Kasir: detail pesanan, pembayaran, diskon, meja | Mengikuti fondasi | `CurrencyField` nominal, persen diskon tanpa pill. |
| Shift: buka, kas masuk/keluar, tutup | Mengikuti fondasi | `CurrencyField` + `Field`. |
| Menu & resep (tambah/edit menu, kategori, resep, Hot/Ice) | Dimigrasikan | Foto produk memakai `FileUpload` tanpa kotak kosong ganda. |
| Persediaan (bahan, stok masuk, opname) | Mengikuti fondasi | `Field` dengan `(opsional)` otomatis. |
| Impor Excel (`data-transfer.tsx`) | Dimigrasikan | Tombol kustom diganti `FormField` + `FileUpload`. |
| Pengaturan (profil, struk, pembayaran, pesanan, fitur, perangkat) | Mengikuti fondasi | Gaya field tidak lagi didefinisikan khusus untuk kartu pengaturan. |
| Bantuan (laporkan masalah, balas, status tiket) | Dimigrasikan | Label select dibungkus `span`, wajib/opsional seragam, error inline. |
| Profil akun (`workspace-header.tsx`) | Mengikuti fondasi | Sudah memakai `tel`/`email` + `autoComplete`. |
| Admin platform (`/platform`, detail klien) | Mengikuti fondasi | Label dibungkus `span`, `inputMode` numerik, tautan undangan read-only. |
| Langganan Pro (`upgrade-panel.tsx`) | Dimigrasikan (sesi sebelumnya) | `FileUpload` untuk bukti bayar. |
| Pesan mandiri pelanggan (`/pesan/[outletId]`) | Dimigrasikan | Lihat bagian lanjutan. |

## Pengecualian yang dipertahankan

- **PIN (`PinInput`, PIN login):** sel per digit dan `one-time-code` dipertahankan untuk autofill OTP/PIN.
- **Pencarian Kasir dan toolbar (`catalogSearch`, `toolbarSearchPill`):** pill pencarian dengan ikon kiri, tombol hapus, dan Escape. Bentuk pill mengikuti `search-input` di DESIGN.md. Pemindai barcode tetap memakai input yang sama.
- **Kuantitas (tombol −/+ keranjang dan jumlah tamu):** stepper khusus dengan target `44px`.
- **Checkbox berbasis FormData** (tambahan menu di Kasir, konfirmasi EDC/QRIS, `reduceConfirmed` admin): tetap `<input type="checkbox">` di `.checkRow`. `Checkbox` bersama bersifat terkontrol tanpa `name`/`required`, sehingga migrasi akan mengubah kiriman form.
- **Gambar QRIS tambahan (`payment-account-editor.tsx`):** input file native tetap ada karena membutuhkan `required` bawaan. `FileUpload` menyembunyikan input sehingga validasi browser tidak bisa memfokuskannya.

## Lanjutan 12 Des (sesi yang sama)

- **Error server untuk field tersembunyi:** `FormField name="..."` mengikat error ke kontrol yang nilainya dikirim lewat `<input type="hidden">`. Sebanyak 12 field template struk/tiket sudah dimigrasikan. Bila field berada di tab template yang tersembunyi, tab dibuka otomatis lalu field difokuskan. Logo dan QRIS memakai unggahan, jadi error tetap tampil di ringkasan.
- **Pesan zod spesifik:** `validationDetail` menerjemahkan batas karakter, batas angka, angka bulat, URL/`https://`, email, opsi, dan pola. Label ditambahkan untuk field template struk. `fieldValidation` menangani `minLength`.
- **`/pesan/[outletId]`:** kepemilikan berkas dikembalikan ke `definiteuxd` (seluruh repo, 3.770 berkas milik `root`, karena agen berjalan sebagai `root`). Form pelanggan kini `<form>` + `FormField` (nama wajib dengan hint, catatan opsional, `maxLength` sesuai API, `autoComplete="given-name"`). Tombol kirim memakai status loading dan tidak lagi dinonaktifkan diam-diam saat nama kosong. Pilihan jenis pesanan memakai `aria-pressed`. Error kiriman tampil di dekat tombol.

## Tombol simpan Pengaturan di ponsel

- Pill `Simpan` di top bar ponsel dihapus karena berada di luar jangkauan jempol dan jauh dari field yang diedit (Carbon: aksi utama ada di bawah form).
- Di ponsel (`<= 767px`), footer form Pengaturan (`Simpan pengaturan kedai`, lebar penuh) menempel di bawah, tepat di atas dock (`bottom: var(--tablet-nav-clearance)`). Field yang difokuskan diberi `scroll-margin-bottom` agar tidak tertutup. Tablet dan desktop tetap memakai footer statis.
- `SegmentedTabs` kini selalu `44px` (sebelumnya `36px` untuk pointer halus), sehingga tab Pengaturan dan tab segmen lain memenuhi target sentuh.

## Masih terbuka

- Tidak ada. Sisa target `36px` di komponen bersama juga sudah dinaikkan ke `44px`: tombol `Pagination` (sebelumnya/berikutnya dan nomor halaman), aksi toast, dan tombol tutup `Banner`. Diverifikasi di `/dev/design-system` pada 768 dan 1440 (`overflowX=0`). Aksi toast hanya diperiksa lewat kode karena tidak ada toast beraksi yang bisa dipicu di fixture.

## Verifikasi

Verifikasi memakai BrowserOS Neo dan fixture sintetis 3197/4197 dengan tema Terang (override POS). Tangkapan layar ada di `/tmp/posmivo-forms/shots/` dan tidak disalin ke repo.

- **390×844:** login (sandi salah lalu benar), Kasir (detail pesanan, pembayaran dengan tunai kurang dari total), buka shift kosong, edit menu.
- **768×1024:** Pengaturan dengan urutan Tab dan focus ring `2px`, form Laporkan masalah kosong (error inline untuk dua field wajib).
- **1024×768:** edit menu dua kolom. `overflowX=0`.
- **1440×900:** error server `mapsUrl` di Pengaturan menampilkan pesan inline, fokus pindah ke field, nama yang sudah diketik bertahan, lalu simpan ulang berhasil.
- **Lanjutan:** error server `staffTicketTitle` (70 karakter) membuka tab Tiket Dapur & Bar, memfokuskan field, dan menampilkan "Maksimal 60 karakter." `/pesan` 390 menampilkan error nama kosong inline dengan fokus. Zoom 200% (`720×450`) di `/pesan` dan Pengaturan: `overflowX=0`, field reflow satu kolom.
- **Simpan ponsel:** pada 390×844, footer menempel di `688–756px` (dock mulai `774px`) saat digulir. Fokus Tab ke field dekat footer menggulir field ke atasnya. Tidak ada tombol `Simpan` di top bar. Di 768 dan 1440 footer statis, tab `44px`, `overflowX=0`.
- **Belum diuji:** tema Gelap/Sistem (POS dikunci Terang), APK/WebView, pemindai barcode fisik, password manager nyata, dan pembaca layar nyata (hanya atribut ARIA yang diperiksa).
