# Sistem ilustrasi POS System: Modern Soft 3D

Tanggal: 3 November 2026, Asia/Jakarta.

Status: brief ilustrasi dari pengguna untuk rencana migrasi shadcn/ui. Belum menghasilkan atau mengintegrasikan aset ilustrasi. Referensi visual dan master prompt diberikan pengguna; daftar state di bawah merupakan pemetaan implementasi yang diusulkan.

## Referensi dan kedudukan dalam UI

Referensi pengguna disimpan permanen di [modern-soft-3d-pos-style-reference.png](references/modern-soft-3d-pos-style-reference.png), SHA-256 `fd72f369de298d6a989db2c5333f6a86e85279de241a4b02986a894897dec666`.

Gambar tersebut adalah papan referensi, bukan gambar UI yang dipasang utuh. Gunakan bahasa bentuk, proporsi, bahan dan pencahayaannya untuk menghasilkan aset ilustrasi individual. Teks, tombol, logo, daun dekoratif dan confetti pada papan tidak otomatis menjadi bagian aset. Batasan tertulis pengguna, termasuk tanpa dekorasi yang tidak diperlukan, mengatur hasil ketika contoh papan lebih dekoratif.

| Lapisan | Aturan |
| --- | --- |
| Komponen UI | shadcn/ui dengan komposisi minimal yang terinspirasi Notion |
| Ikon kontrol | Reicon Outline untuk navigasi, tombol, chevron, close, status kecil dan kontrol lain |
| Ilustrasi state | Modern Soft 3D untuk popup, empty state, error/success dan onboarding |
| Teks dan tindakan | Tetap komponen HTML/shadcn agar dapat diterjemahkan, dibaca screen reader dan dioperasikan |

Simbol cek/peringatan yang menyatu dalam ilustrasi 3D merupakan bagian objek visual. Simbol tersebut tidak menggantikan ikon Reicon pada kontrol. Tema netral shadcn tetap menjadi dasar layar; palet hijau di bawah menjadi bahasa ilustrasi. Pengaturan identitas usaha yang dinamis tidak otomatis mengganti palet tiap aset dan memecah satu keluarga ilustrasi.

## Arah visual yang diberikan pengguna

- Soft 3D modern, premium, minimal dan profesional untuk POS Coffee & Restaurant.
- Geometri halus membulat, objek nyata yang disederhanakan tetapi tetap dikenali, proporsi konsisten dan kedalaman lembut.
- Perspektif tiga perempat bila sesuai, dengan sudut kamera dan skala yang konsisten antar-aset.
- Bahan soft-touch matte/satin, highlight halus, ambient occlusion dan bayangan kontak lembut.
- Pencahayaan studio terdifusi, arah cahaya konsisten, tanpa pencahayaan dramatis.
- Satu objek dominan atau kelompok kecil yang memiliki satu makna; komposisi terpusat dan ruang kosong cukup.
- Siluet tetap dikenali pada ukuran kecil. Bentuk atmosfer mint hanya dipakai bila membantu, dengan alpha transparan di luar subjek.

Palet yang ditetapkan pengguna:

| Warna | Nilai | Fungsi |
| --- | --- | --- |
| Hijau gelap | `#284633` | Aksen merek dominan pada objek |
| Hijau sekunder | `#4CAF7B` | Bidang hijau dan status sukses |
| Mint lembut | `#DDEDE1` | Aksen/latar atmosfer terbatas |
| Krem hangat | `#FFEBC6` | Kemasan, kertas hangat atau objek terkait |
| Putih | `#FFFFFF` | Struk, bidang terang dan highlight |
| Abu netral | `#F2F3F1` | Bahan netral dan transisi lembut |

Warna semantik tambahan hanya bila perlu: hijau segar untuk sukses, amber lembut untuk peringatan, koral merah redup untuk error dan biru lembut untuk informasi. Nilai hex tambahan disepakati melalui aset contoh, bukan dibuat berbeda secara acak pada setiap state.

Larangan mengikuti brief pengguna: teks/label/angka yang terbaca, tombol, UI lengkap, watermark, logo, latar kompleks, glow berlebihan, bayangan berat, wajah/mascot, tanaman/confetti/dekorasi mengambang yang tidak diperlukan, perspektif bercampur, bahan sangat glossy, photorealism, flat vector/outline sebagai gaya ilustrasi, dan artefak generatif. Bentuk garis pendek abstrak boleh menyiratkan isi struk, tanpa menghasilkan huruf, angka atau data transaksi palsu.

## Daftar aset dan pemetaan state

Nama berikut adalah usulan nama aset semantik, bukan nama export Reicon. Gunakan ilustrasi hanya bila sesuai kondisi data yang nyata.

| Aset | Objek utama | Tempat dan makna |
| --- | --- | --- |
| `empty-data` | Kotak kemasan terbuka dan kosong | Daftar belum memiliki data; bukan kegagalan pengambilan data |
| `search-no-results` | Struk kosong dengan kaca pembesar | Pencarian/filter tidak menemukan hasil |
| `connection-lost` | Simbol konektivitas 3D terputus | Server tidak dapat dijangkau; teks UI menjelaskan kemampuan offline yang masih tersedia |
| `general-error` | Tiket/struk dengan tanda error koral redup | Kegagalan umum yang telah dipastikan, bukan hasil pembayaran yang belum diketahui |
| `no-orders` | Gelas kopi sederhana dengan tiket kosong | Belum ada pesanan pada konteks/periode yang dipilih |
| `stock-empty` | Kemasan stok terbuka dan kosong | Stok layak pakai habis; tidak memakai ilustrasi kotak penuh yang menyiratkan stok tersedia |
| `no-activity` | Kalender dengan jam | Tidak ada aktivitas pada periode terpilih |
| `action-success` | Struk dengan tanda cek hijau | Aksi sudah berhasil disimpan sesuai konteks; label UI menyebut hasil spesifik |
| `action-warning` | Tiket dengan penanda amber | Kondisi yang perlu diperhatikan sebelum melanjutkan |
| `information` | Tiket dengan penanda informasi biru lembut | Informasi yang bukan error atau sukses transaksi |
| `confirm-delete` | Tempat sampah sederhana | Konfirmasi hapus; uraian UI mengikuti akibat operasi sebenarnya |
| `print-receipt` | Printer thermal dengan struk polos | Konfirmasi/aksi cetak struk |
| `printer-error` | Printer thermal dengan tanda peringatan | Sambungan/cetak gagal sesuai hasil yang dapat dipastikan |
| `payment-pending-review` | Terminal pembayaran atau struk dengan jam | Hasil pembayaran belum pasti; tidak memakai cek sukses atau silang gagal |
| `offline-saved` | Struk tersimpan dengan penanda sinkronisasi tertunda | Transaksi tersimpan di tablet, belum diklaim tersimpan di server |
| `onboarding` | Gelas kopi dan tiket pesanan sebagai satu kelompok | Sambutan dan setup awal aplikasi |

Objek terminal pembayaran hanya dihasilkan ketika tercantum eksplisit sebagai MAIN_OBJECT. Hindari mockup perangkat atau layar aplikasi tambahan di aset lain. Jumlah aset dapat diperkecil melalui penggunaan ulang makna yang sama; jangan menghasilkan variasi baru untuk setiap kalimat sukses.

## Kontrak aset dan integrasi

- Satu file untuk satu state; bukan sprite sheet atau papan yang menggabungkan semua contoh.
- Master PNG beresolusi tinggi dengan alpha transparan asli, tepi bersih dan padding konsisten. Kotak putih atau pola checkerboard yang menyatu dalam piksel tidak dianggap transparan.
- Rasio 1:1 sebagai default popup; 4:3 untuk empty state/onboarding jika komposisi membutuhkan lebar tambahan. MAIN_OBJECT/ratio ditetapkan per aset dalam manifest.
- Tidak ada objek terpotong; bayangan kontak ikut memakai alpha yang halus. Periksa di atas putih, abu dan permukaan lain yang benar-benar dirilis.
- Batas ukuran render awal untuk review: sekitar 96-128px pada popup, 160-224px pada empty state, dan mengikuti ruang layout onboarding. Ilustrasi tidak menggeser tombol aksi penting keluar viewport tablet/ponsel.
- Buat komponen `StateIllustration` dengan mapping state ke aset lokal, rasio dan ukuran yang konsisten. Popup dan Empty State mengambil aset dari mapping yang sama.
- Status teks tetap menjadi sumber makna. Gunakan alt kosong bila ilustrasi hanya mengulang judul popup/empty state, agar screen reader tidak mendengar pesan ganda.
- Bundle/cache aset lokal untuk offline; siapkan ruang render agar gambar tidak membuat layout bergeser. Kegagalan memuat gambar tidak boleh menghilangkan pesan dan tombol.
- Simpan master PNG dan manifest sumber/reference/prompt/revisi. Buat turunan runtime yang mempertahankan alpha bila diperlukan untuk ukuran transfer, tanpa mengubah gaya atau membuang master.
- Tidak mengubah foto produk, logo usaha, simbol kontrol atau format struk cetak menjadi ilustrasi Soft 3D.
- Palet saat ini ditujukan untuk light mode. Bila tema gelap dirilis, periksa tepi/transparansi/kontras aset; jangan mengklaim kompatibilitas dark mode dari brief light mode saja.

## Alur produksi saat implementasi disetujui

1. Tetapkan nama state, konteks yang benar, objek utama, tipe aset dan rasio sebelum setiap generasi; jangan membiarkan placeholder master prompt belum diisi.
2. Buat contoh individual `action-success`, `empty-data` dan `connection-lost` untuk memeriksa tiga jenis objek/state. Setiap contoh berupa aset terpisah.
3. Tinjau bersama terhadap referensi pengguna: geometri, material, palet, arah cahaya, sudut kamera, shadow dan keterbacaan kecil.
4. Gunakan referensi pengguna dan contoh final yang telah dipilih untuk menjaga keluarga visual pada aset lanjutan. Jangan menyatakan contoh sudah disetujui sebelum mendapat keputusan pengguna.
5. Gunakan tool imagegen bawaan untuk aset bitmap. Jangan mengganti brief 3D dengan ilustrasi SVG/CSS buatan tangan. Setiap permintaan menghasilkan hanya aset ilustrasi yang ditentukan, dengan transparent background aktif.
6. Periksa alpha, crop, padding, tepi, objek, ekspresi semantik dan larangan brief. Simpan prompt serta versi hasil yang dipakai.
7. Integrasikan ke popup/empty state shadcn, periksa seluruh ukuran target dan offline cache, lalu optimalkan ukuran aset berdasarkan hasil nyata.

Tahapan di atas masih berupa rencana. Permintaan saat ini melengkapi arah ilustrasi pada migrasi, bukan menjalankan produksi semua aset tanpa pemilihan state.

## Master prompt reusable dari brief pengguna

Gunakan template berikut dengan seluruh field dinamis diisi. Referensi lampiran adalah STYLE REFERENCE, bukan target untuk mengedit screenshot atau menyalin seluruh papan.

```text
MODERN SOFT 3D POS ILLUSTRATION

Dynamic input:
State name: [STATE_NAME]
Illustration subject: [MAIN_OBJECT]
Context: [STATE_DESCRIPTION]
Asset type: [POPUP / EMPTY_STATE / ERROR / SUCCESS / ONBOARDING]
Output ratio: [1:1 / 4:3]
Reference image: [APPROVED_STYLE_REFERENCE]

Create one premium, modern Soft 3D illustration asset for a Coffee & Restaurant
Point of Sale application. Closely follow the approved reference's visual
language, object proportions, materials, lighting and color harmony.

The asset complements a minimal, Notion-inspired shadcn/ui interface. It should
feel approachable and professional, with contemporary SaaS product-illustration
craft, soft clay-inspired objects and clear real-world POS meaning.

Geometry: smooth softly rounded shapes, simplified recognizable objects,
consistent proportions, subtle dimensional depth, three-quarter perspective
when appropriate, and a clear balanced silhouette.

Material: premium soft-touch matte and satin surfaces, subtle highlights and
gradients, gentle ambient occlusion, soft contact shadows and minimal texture.

Lighting: diffused soft studio lighting, gentle dimensional transitions and
natural-looking shadows. Match the approved family's lighting direction.

Palette: dark green #284633, secondary green #4CAF7B, soft mint #DDEDE1,
warm cream #FFEBC6, white #FFFFFF and neutral gray #F2F3F1.
Green is the dominant brand accent. Add fresh green for success, soft amber
for warning, muted coral for confirmed error or soft blue for information
only when required by this specific state.

Composition: one dominant object or a small cohesive object group communicating
the requested state; centered, balanced, generous negative space and consistent
padding. Keep secondary elements minimal. Subtle mint atmospheric shapes are
optional only if they improve the composition. Keep camera angle, visual scale,
object depth, material and shadow softness consistent with the approved family.
The subject must remain recognizable at compact popup and mobile sizes.

POS context: choose the subject for the actual state. Appropriate subjects
include coffee cups, restaurant products, plain printed receipts, receipt
printers, payment terminals, inventory packages, baskets, order tickets,
calendars, connectivity symbols and meaningful success/warning symbols.
Use only the MAIN_OBJECT and directly necessary semantic companion objects.

Do not include text, typography, readable labels, buttons, a full UI, a design
board, watermarks, logos, unnecessary device mockups, complex backgrounds,
excessive gradients/glow, heavy shadows, cartoon faces/mascots, unnecessary
plants/confetti/floating decorations, inconsistent perspective, excessive
gloss, photorealism, mixed flat/vector/outline illustration styles or visual
artifacts. Do not reproduce the reference board's labels or UI controls.

Output only the individual illustration asset. High-resolution PNG with a
genuinely transparent alpha background, polished edges, consistent padding
and no cropped objects. Preserve soft shadow alpha. The asset must be ready
for Figma/frontend use in light-mode shadcn Dialog, AlertDialog, empty state,
payment confirmation, error screen, inventory panel or mobile bottom sheet.

Communicate STATE_NAME through MAIN_OBJECT without relying on words. Do not
show a success check for uncertain payment or pending server synchronization.
```

## Pemeriksaan brief

- PASS, sumber: referensi dan palet berasal dari pengguna; ketentuan tertulis dipisahkan dari dekorasi contoh papan.
- PASS, konsistensi: kamera, bahan, pencahayaan, shadow, padding dan warna menjadi kriteria review keluarga aset.
- PASS, peran: Reicon Outline tetap mengatur ikon kontrol; Modern Soft 3D mengatur ilustrasi state.
- PASS, batas tindakan: hanya referensi dan dokumen rencana yang disimpan. Alpha/hasil generasi dan integrasi belum diklaim lulus sebelum aset dibuat.
