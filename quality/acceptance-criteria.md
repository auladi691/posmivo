# Kriteria Penerimaan, Gerbang Kualitas, dan Status Verifikasi — HalmitPOS

Dokumen ini menjadi acuan tunggal untuk menyatakan apakah pekerjaan UI/Design System sudah selesai atau belum.

## 1. Delapan Gerbang Kualitas Wajib (Gates A–H)

| Gate | Nama | Syarat Lulus |
| :--- | :--- | :--- |
| **Gate A** | Dokumentasi | Sumber kebenaran tunggal akurat, tidak ada konflik aturan wajib, seluruh tautan relatif valid, aturan & skill `design-system-guardian` ditemukan |
| **Gate B** | Design System | Hanya token resmi Velodrome (`tokens.css`), komponen kanonik `@/components/design-system` dipakai ulang, ukuran/spacing/radius konsisten |
| **Gate C** | Kualitas Teknis | `typecheck`, `lint`, `test`, `audit-design-system`, dan production `build` lulus tanpa error baru |
| **Gate D** | BrowserOS Neo | Aplikasi nyata diperiksa di BrowserOS Neo (baseline + hasil akhir) lintas matriks perangkat, orientasi, dan interaksi nyata |
| **Gate E** | Tampilan Terang | Tetap Terang saat OS gelap, preferensi tema lama terhapus, tetap Terang setelah reload, dan cetak tinta gelap di kertas putih ([theme-verification.md](theme-verification.md)) |
| **Gate F** | Aksesibilitas & UX | Kontras WCAG 2.2 AA terukur, focus ring terlihat, target sentuh `>= 44px`, overlay/keyboard/Escape benar, tanpa overflow horizontal |
| **Gate G** | Regresi | Konsumen komponen bersama diperiksa ulang; bisnis logika, foto produk, printer, dan cetak struk ink-on-white tetap utuh |
| **Gate H** | Bukti | Catatan verifikasi, screenshot aktual di `artifacts/ui-verification/`, daftar cacat + perbaikan, dan keterbatasan tersisa terdokumentasi jujur |

## 2. Aturan Status Verifikasi

Gunakan hanya lima status resmi berikut pada setiap laporan:

- **`PASS`**: Benar-benar diuji dan memenuhi seluruh kriteria penerimaan.
- **`FAIL`**: Sudah diuji namun belum memenuhi kriteria penerimaan.
- **`BLOCKED`**: Tidak dapat diselesaikan atau diuji karena hambatan teknis yang terdokumentasi jelas.
- **`NOT TESTED`**: Belum diuji (dilarang melabelinya sebagai `PASS`).
- **`NOT APPLICABLE`**: Tidak relevan untuk kasus tersebut disertai alasan jelas.

## 3. Definition of Done

Sebuah tugas UI dinyatakan **selesai** hanya apabila seluruh gerbang kualitas A sampai H yang berlaku berstatus `PASS`, semua cacat visual in-scope yang terdeteksi pada putaran review BrowserOS Neo telah diperbaiki dan diverifikasi ulang, serta tidak ada klaim pengujian perangkat fisik ketika hanya emulasi browser yang dijalankan.
