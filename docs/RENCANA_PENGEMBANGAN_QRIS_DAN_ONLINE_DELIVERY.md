# 📋 Rencana Pengembangan: QRIS Statis Offline & Saluran Online Delivery (GoFood / GrabFood)
**Dokumen Perencanaan Roadmap & Arsitektur**  
*Tanggal Pencatatan: 2 November 2026 | Outlet: Posmivo Signature*

---

## 📌 1. Latar Belakang & Kebutuhan Operasional

Berdasarkan tinjauan operasional bersama Pemilik:
1. **Metode QRIS**: Kedai Posmivo secara operasional menggunakan **QRIS Statis (manual)** melalui akrilik QR di kasir. Pelanggan melakukan scan dengan paket data seluler milik pelanggan sendiri, lalu kasir memverifikasi bukti bayar di layar HP pelanggan. Saat ini mode offline v0.3.0 baru mengizinkan Tunai; Pemilik menginginkan QRIS Statis dapat diterima juga saat tablet kasir offline.
2. **Pesanan Online Delivery (GoFood / GrabFood)**: Pesanan masuk melalui perangkat/aplikasi merchant. Kasir mencatat pesanan secara manual ke dalam POS agar:
   - Tiket otomatis tercetak ke Bar & Dapur dengan tanda khusus kemasan pengiriman (*takeaway/seal*).
   - Stok bahan baku resep (BOM) otomatis terpotong akurat.
   - Rekap kas fisik di laci (*cash drawer*) tidak selisih/tekor karena pembayaran nontunai agregator dipisahkan dari uang fisik.

---

## 📌 2. Rincian Teknis & Arsitektur Fitur

### A. QRIS Statis pada Mode Offline
* **Logika Transaksi (`packages/contracts/src/offline.ts`)**:
  * Mengizinkan metode `qris_static` pada validasi transaksi offline bersama `cash`.
  * Pembayaran ditandai sebagai `paid` dengan atribut rekening/QRIS statis aktif yang tersimpan dalam snapshot.
* **Penyimpanan Lokal Tablet (`apps/pos`)**:
  * SQLite lokal mencatat mutasi jurnal pembayaran dengan `method: 'qris_static'`.
  * Rekap shift kasir lokal memisahkan **Total Uang Tunai di Laci** vs **Total Penerimaan QRIS Statis** sehingga kasir tidak bingung saat menghitung fisik uang (*cash drop*).
* **Sinkronisasi Replay (`apps/api`)**:
  * Saat internet pulih, server menerima dan memvalidasi replay QRIS statis tanpa mengubah saldo kas laci, langsung masuk ke laporan pembayaran nontunai.

---

### B. Saluran Pesanan Online Delivery (GoFood, GrabFood)

Cakupan dikonfirmasi Pemilik pada 2 November 2026: hanya GoFood (Gojek) dan GrabFood. ShopeeFood tidak termasuk. Tahap awal berupa pencatatan manual dari aplikasi merchant, bukan penerimaan pesanan otomatis melalui integrasi API.
* **Pilihan Saluran di Kasir (`apps/web/app/sales.tsx`)**:
  * Menambahkan pilihan tipe pesanan baru di samping `Makan di Tempat` dan `Bawa Pulang`:
    * `[Dine-in]`
    * `[Takeaway]`
    * `[GoFood]`
    * `[GrabFood]`
  * Saat memilih saluran online delivery:
    * Input **Nomor Meja** otomatis digantikan menjadi input **No. Pesanan Delivery** (contoh: `GF-492` atau nama driver/pelanggan).
* **Metode Pembayaran Otomatis (Non-Laci)**:
  * Pembayaran untuk pesanan GoFood/GrabFood otomatis dialokasikan ke metode pembayaran non-tunai mitra:
    * `gofood` (Piutang saldo GoBiz)
    * `grabfood` (Piutang saldo GrabMerchant)
  * Uang tidak dimasukkan ke perhitungan modal/uang tunai di laci kasir fisik.
* **Format Cetak Tiket Bar & Dapur**:
  * Header tiket produksi otomatis mencantumkan label tebal:
    ```text
    ================================
    [GOFOOD] - DELIVERY
    No. Order : #GF-492
    Driver    : Pak Budi
    Waktu     : 14:25 WIB
    ================================
    1x Kopi Susu Posmivo · Ice (CUP)
    1x Cireng Rujak (BUNGKUS)
    ================================
    ```
* **Harga sama, hanya penanda kanal**:
  * Konfirmasi Pemilik 2 November 2026: client hanya membutuhkan penanda pesanan online GrabFood/GoFood. Gunakan harga menu yang sama dengan penjualan biasa; tidak ada harga khusus platform, markup, atau pengaturan harga tambahan.
  * Fitur ini adalah pencatatan kanal pesanan manual, bukan integrasi platform atau rekonsiliasi komisi/pencairan. Jangan menambahkan fitur tersebut tanpa permintaan berikutnya. Penerimaan nontunai mitra tetap dipisahkan dari kas fisik laci.

---

## 📌 3. Strategi Rilis & Pembaruan APK (v0.3.1)

Karena kedua fitur ini melibatkan logika validasi lokal di tablet saat kondisi offline (mesin Hermes dan skema Zod di Android), perubahan ini **memerlukan pembaruan APK**.

* **Rekomendasi Rilis**:
  * Menggabungkan kedua fitur ini ke dalam **satu siklus rilis terpadu (Single Release)**:
    1. Update contracts & backend API.
    2. Update antarmuka kasir web & pengaturan.
    3. Update native SQLite & offline engine di `apps/pos`.
    4. Compile dan rilis **APK v0.3.1 (versionCode: 9)** bertanda tangan resmi.
* **Keuntungan**:
  * Pemilik dan kasir hanya perlu melakukan pembaruan aplikasi di tablet kasir **satu kali saja**.
  * Tidak ada kebingungan versi antara fitur online dan offline.

---

## 📌 4. Status Dokumen
* **Penanda GoFood/GrabFood**: kode `24d6ef1` sudah di GitHub main dan web/API live, sesuai persetujuan Pemilik. Harga sama, pemilih ringkas satu baris, penanda kanal. APK pembaruan belum dibangun. [Rincian rilis dan batasnya](ONLINE_ORDER_MARKERS_LOCAL_2026-11-02.md).
* **QRIS statis offline**: masih rencana, belum dikerjakan. Strategi APK di atas merupakan rencana rilis, belum build pembaruan.
