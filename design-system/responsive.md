# Arsitektur Desain Responsif — HalmitPOS

HalmitPOS dirancang untuk bekerja secara kontinu dari ponsel sempit `320px` hingga monitor desktop `2560px`, pada orientasi portrait maupun landscape, tanpa menyusutkan tata letak desktop ke layar ponsel.

## 1. Breakpoint Resmi Proyek

| Breakpoint | Rentang CSS | Perubahan Struktur Utama |
| :--- | :--- | :--- |
| **Mobile** | `< 768px` | Satu kolom, hero mobile terpadu, bottom floating dock, `V8BottomSheet`, keranjang kasir sebagai bar ringkas + sheet |
| **Tablet Portrait** | `768px–959px` | Grid 2 kolom, topbar & hero tablet, pilihan dock bawah atau sidebar ringkas, tabel otomatis kartu `< 900px` |
| **Tablet Landscape / Split** | `960px–1199px` | Split-view Kasir aktif (katalog + keranjang persisten berdampingan), tabel penuh `>= 900px`, pilihan dock bawah atau sidebar ringkas |
| **Desktop** | `>= 1200px` | Sidebar kiri `.vdSidebar` aktif, floating dock tersembunyi, grid analitik 3 kolom dan tabel penuh |

Pengujian batas breakpoint wajib mencakup nilai `-1px`, tepat di breakpoint, dan `+1px` (`767/768/769`, `899/900/901`, `959/960/961`, `1199/1200/1201`).

## 2. Preservasi State Saat Rotasi & Resize

Mengubah orientasi perangkat (misalnya `768×1024` ke `1024×768` atau `390×844` ke `844×390`) atau mengubah ukuran jendela browser tidak boleh:

- Menghapus isi keranjang Kasir atau produk terpilih.
- Mereset filter, pencarian, atau input formulir yang sedang diisi.
- Menutup dialog penting atau memicu reload halaman.
- Menyebabkan overlap antara konten, sticky CTA, dan dock navigasi.

## 3. Kepadatan & Layar Pendek (Landscape Mobile / Tablet Pendek)

- Pada viewport pendek (`height <= 430px` seperti ponsel landscape), dialog dan sheet wajib memiliki `max-height: calc(100dvh - safe-area)` dengan gulir internal (`overscroll-behavior: contain`) agar tombol konfirmasi tetap dapat dijangkau.
- Seluruh kontrol tetap menjaga target sentuh `>= 44px` dengan jarak aman antar target minimal `8px`.
- Matriks pengujian dimensi lengkap: [quality/device-matrix.md](../quality/device-matrix.md).
