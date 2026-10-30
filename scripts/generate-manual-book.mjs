import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const logoPath = path.join(rootDir, 'apps/web/public/images/halmit-logo.png');
const logoBase64 = fs.readFileSync(logoPath).toString('base64');
const logoDataUri = `data:image/png;base64,${logoBase64}`;

const htmlContent = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>Buku Panduan Operasional Kasir - Halmit POS</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 12mm 14mm 14mm 14mm;
    }
    *, *::before, *::after {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    body {
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #1f2420;
      background: #ffffff;
      font-size: 10.5pt;
      line-height: 1.45;
    }

    /* Brand Variables */
    :root {
      --primary-deep: #294b38;
      --primary-accent: #1e3729;
      --primary-soft: #edf3ef;
      --primary-border: #b3c2b7;
      --ink: #1f2420;
      --muted: #59655c;
      --line: #e2e7e3;
      --card-bg: #f8faf8;
      --card-border: #d7ded8;
      --gold-accent: #8c6b12;
      --gold-soft: #fef9ea;
      --success: #15803d;
      --success-soft: #f0fdf4;
      --critical: #b91c1c;
      --critical-soft: #fef2f2;
    }

    /* Page container & breaks */
    .page {
      page-break-after: always;
      position: relative;
      min-height: 260mm;
      display: flex;
      flex-direction: column;
    }
    .page:last-child {
      page-break-after: avoid;
    }

    /* Header styling */
    .doc-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 2px solid var(--primary-deep);
      padding-bottom: 12px;
      margin-bottom: 16px;
    }
    .brand-wrap {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .brand-logo {
      width: 52px;
      height: 52px;
      border-radius: 12px;
      border: 1px solid var(--primary-border);
      object-fit: cover;
    }
    .brand-title h1 {
      margin: 0;
      font-size: 16pt;
      font-weight: 800;
      color: var(--primary-deep);
      letter-spacing: -0.02em;
      line-height: 1.15;
    }
    .brand-title p {
      margin: 3px 0 0;
      font-size: 9pt;
      color: var(--muted);
      font-weight: 500;
    }
    .doc-meta {
      text-align: right;
      font-size: 8.5pt;
      color: var(--muted);
    }
    .doc-meta strong {
      display: block;
      color: var(--primary-deep);
      font-size: 10pt;
    }

    /* Page Running Header for inner pages */
    .page-header-mini {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid var(--line);
      padding-bottom: 8px;
      margin-bottom: 16px;
      font-size: 8.5pt;
      color: var(--muted);
    }
    .page-header-mini .logo-mini {
      width: 24px;
      height: 24px;
      border-radius: 6px;
      vertical-align: middle;
      margin-right: 6px;
    }

    /* Footer styling */
    .doc-footer {
      margin-top: auto;
      border-top: 1px solid var(--line);
      padding-top: 8px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 8pt;
      color: var(--muted);
    }

    /* Flow banner */
    .flow-banner {
      background: var(--primary-soft);
      border: 1px solid var(--primary-border);
      border-radius: 10px;
      padding: 10px 14px;
      margin-bottom: 16px;
    }
    .flow-banner-title {
      font-size: 9.5pt;
      font-weight: 700;
      color: var(--primary-deep);
      margin-bottom: 6px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .flow-steps {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      font-size: 8pt;
      font-weight: 600;
    }
    .flow-step-item {
      display: flex;
      align-items: center;
      gap: 5px;
      background: #ffffff;
      padding: 5px 9px;
      border-radius: 6px;
      border: 1px solid var(--primary-border);
      color: var(--primary-deep);
      white-space: nowrap;
    }
    .flow-step-num {
      background: var(--primary-deep);
      color: #ffffff;
      width: 16px;
      height: 16px;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 7.5pt;
      font-weight: 700;
    }
    .flow-arrow {
      color: var(--primary-border);
      font-weight: 900;
      font-size: 11pt;
    }

    /* Section & Cards */
    .section-title {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 12pt;
      font-weight: 700;
      color: var(--primary-deep);
      margin: 14px 0 8px;
      padding-bottom: 4px;
      border-bottom: 1.5px solid var(--primary-deep);
    }
    .section-badge {
      background: var(--primary-deep);
      color: #ffffff;
      padding: 2px 8px;
      border-radius: 12px;
      font-size: 8pt;
      font-weight: 700;
      letter-spacing: 0.03em;
    }

    .card {
      background: var(--card-bg);
      border: 1px solid var(--card-border);
      border-radius: 9px;
      padding: 10px 14px;
      margin-bottom: 10px;
    }
    .card-title {
      font-weight: 700;
      font-size: 10pt;
      color: var(--primary-deep);
      margin-bottom: 6px;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    /* Steps list */
    ol.steps {
      margin: 0;
      padding-left: 20px;
    }
    ol.steps > li {
      margin-bottom: 6px;
      line-height: 1.4;
    }
    ol.steps > li:last-child {
      margin-bottom: 0;
    }

    /* UI pill / button badge styling */
    .btn {
      display: inline-block;
      padding: 1.5px 7px;
      border-radius: 14px;
      font-size: 8pt;
      font-weight: 600;
      white-space: nowrap;
      vertical-align: middle;
    }
    .btn-primary {
      background: var(--primary-deep);
      color: #ffffff;
      border: 1px solid var(--primary-deep);
    }
    .btn-secondary {
      background: #ffffff;
      color: var(--ink);
      border: 1px solid #94a398;
    }
    .btn-danger {
      background: var(--critical-soft);
      color: var(--critical);
      border: 1px solid rgba(185, 28, 28, 0.3);
    }
    .badge-pill {
      display: inline-block;
      padding: 1px 7px;
      border-radius: 10px;
      font-size: 7.5pt;
      font-weight: 700;
    }
    .badge-success {
      background: var(--success-soft);
      color: var(--success);
      border: 1px solid rgba(21, 128, 61, 0.25);
    }
    .badge-warning {
      background: var(--gold-soft);
      color: var(--gold-accent);
      border: 1px solid rgba(140, 107, 18, 0.25);
    }

    /* Callout Boxes */
    .tip-box {
      background: var(--gold-soft);
      border-left: 3.5px solid var(--gold-accent);
      padding: 7px 12px;
      border-radius: 0 6px 6px 0;
      margin: 8px 0;
      font-size: 8.5pt;
      color: #5c4305;
      line-height: 1.35;
    }
    .tip-box strong {
      color: #3b2a00;
    }

    .success-box {
      background: var(--success-soft);
      border-left: 3.5px solid var(--success);
      padding: 7px 12px;
      border-radius: 0 6px 6px 0;
      margin: 8px 0;
      font-size: 8.5pt;
      color: #14532d;
      line-height: 1.35;
    }

    .warning-box {
      background: var(--critical-soft);
      border-left: 3.5px solid var(--critical);
      padding: 7px 12px;
      border-radius: 0 6px 6px 0;
      margin: 8px 0;
      font-size: 8.5pt;
      color: #7f1d1d;
      line-height: 1.35;
    }

    /* Tables */
    table.guide-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 8.5pt;
      margin: 8px 0;
    }
    table.guide-table th {
      background: var(--primary-deep);
      color: #ffffff;
      text-align: left;
      padding: 6px 10px;
      font-weight: 600;
    }
    table.guide-table th:first-child {
      border-top-left-radius: 6px;
    }
    table.guide-table th:last-child {
      border-top-right-radius: 6px;
    }
    table.guide-table td {
      padding: 6px 10px;
      border-bottom: 1px solid var(--line);
      background: #ffffff;
      vertical-align: top;
    }
    table.guide-table tr:last-child td {
      border-bottom: 1px solid var(--primary-border);
    }

    /* Grid helpers */
    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
  </style>
</head>
<body>

  <!-- ==================== HALAMAN 1 ==================== -->
  <div class="page">
    <header class="doc-header">
      <div class="brand-wrap">
        <img class="brand-logo" src="${logoDataUri}" alt="Logo Halmit">
        <div class="brand-title">
          <h1>HALMIT SIGNATURE</h1>
          <p>Buku Panduan Operasional Kasir & Staf (Manual Book SOP)</p>
        </div>
      </div>
      <div class="doc-meta">
        <strong>Versi 1.0 · Live Ready</strong>
        <span>Aplikasi POS & Kitchen Display</span><br>
        <span>Outlet: Halmit Signature</span>
      </div>
    </header>

    <!-- Alur Kerja Cepat -->
    <div class="flow-banner">
      <div class="flow-banner-title">⚡ Alur Singkat Rutinitas Kasir Harian</div>
      <div class="flow-steps">
        <div class="flow-step-item"><span class="flow-step-num">1</span> Buka Kedai & Cek Printer</div>
        <span class="flow-arrow">›</span>
        <div class="flow-step-item"><span class="flow-step-num">2</span> Buka Shift (Input Modal)</div>
        <span class="flow-arrow">›</span>
        <div class="flow-step-item"><span class="flow-step-num">3</span> Input Pesanan & Open Bill</div>
        <span class="flow-arrow">›</span>
        <div class="flow-step-item"><span class="flow-step-num">4</span> Bayar & Cetak Struk</div>
        <span class="flow-arrow">›</span>
        <div class="flow-step-item"><span class="flow-step-num">5</span> Tutup Shift & Setoran</div>
      </div>
    </div>

    <!-- TUGAS 1 -->
    <div class="section-title">
      <span class="section-badge">TUGAS 1</span>
      Persiapan Kedai & Memulai Aplikasi (Opening)
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-title">1.1 Pemeriksaan Perangkat (Hardware)</div>
        <ol class="steps">
          <li><strong>Printer Bluetooth Kasir:</strong> Nyalakan printer struk bluetooth meja kasir. Pastikan kertas thermal terpasang rapi dan indikator lampu berwarna hijau/biru.</li>
          <li><strong>Printer Bluetooth Bar:</strong> Nyalakan printer tiket minuman di area bar.</li>
          <li><strong>Printer LAN/Wi-Fi Dapur:</strong> Pastikan kabel LAN/Wi-Fi terhubung ke router dan kertas thermal 80mm siap di dapur.</li>
          <li><strong>Koneksi Internet:</strong> Hubungkan tablet kasir ke Wi-Fi kedai (atau hotspot cadangan).</li>
        </ol>
      </div>

      <div class="card">
        <div class="card-title">1.2 Membuka Aplikasi & Masuk Akun</div>
        <ol class="steps">
          <li>Buka browser / aplikasi Halmit POS di tablet kasir.</li>
          <li>Pilih profil akun Anda (contoh: <em>Kasir</em> atau <em>Manager</em>).</li>
          <li>Masukkan <strong>PIN Pribadi 6 Digit</strong> pada layar tombol PIN.</li>
          <li>Periksa status di pojok kanan atas: pastikan muncul indikator <span class="badge-pill badge-success">● Terhubung</span>.</li>
        </ol>
        <div class="tip-box">
          <strong>Tips Keamanan:</strong> Jangan membagikan PIN kepada staf lain. Setiap transaksi, void, dan cetak struk tercatat atas nama pemegang PIN.
        </div>
      </div>
    </div>

    <!-- TUGAS 2 -->
    <div class="section-title">
      <span class="section-badge">TUGAS 2</span>
      Membuka Shift Kasir (Shift Opening)
    </div>

    <div class="card">
      <div class="card-title">Langkah Membuka Shift Kasir Baru</div>
      <p style="margin: 0 0 8px; font-size: 9pt; color: var(--muted);">Wajib dilakukan setiap kali memulai shift pagi atau pergantian jam jaga kasir sebelum melayani transaksi apa pun.</p>
      <ol class="steps">
        <li>Buka menu samping navigasi (klik ikon menu tiga garis <strong>☰ Menu</strong> di kiri atas), lalu pilih menu <strong>Shift & kas</strong>.</li>
        <li>Pada layar shift, klik tombol hijau utama <span class="btn btn-primary">Buka shift</span>.</li>
        <li><strong>Hitung uang fisik di laci kasir (Cash Drawer):</strong> Masukkan total uang modal uang kembalian pada kolom <strong>Kas awal</strong> (contoh standar: <code>Rp 100.000</code>).</li>
        <li>Jika ada catatan dari kasir shift sebelumnya, tuliskan pada kolom catatan.</li>
        <li>Klik tombol <span class="btn btn-primary">Konfirmasi buka shift</span>. Sistem kini aktif merekam seluruh mutasi penjualan.</li>
      </ol>
      <div class="warning-box">
        <strong>PENTING:</strong> Jika shift belum dibuka, sistem kasir akan mengunci tombol transaksi untuk mencegah selisih pembukuan kas.
      </div>
    </div>

    <!-- Footer Halaman 1 -->
    <div class="doc-footer">
      <span>Halmit Signature POS · Panduan Operasional Kedai</span>
      <span>Halaman 1 dari 4</span>
    </div>
  </div>


  <!-- ==================== HALAMAN 2 ==================== -->
  <div class="page">
    <div class="page-header-mini">
      <span><img class="logo-mini" src="${logoDataUri}"> <strong>HALMIT SIGNATURE</strong> · Panduan Pelatihan Kasir</span>
      <span>Tugas 3: Transaksi & Pelayanan Pesanan</span>
    </div>

    <!-- TUGAS 3 -->
    <div class="section-title">
      <span class="section-badge">TUGAS 3</span>
      Mencatat Pesanan Pelanggan (Ordering Workflow)
    </div>

    <div class="card">
      <div class="card-title">3.1 Memilih Jenis Pesanan & Identitas Pelanggan</div>
      <div class="grid-2">
        <div style="background: #ffffff; padding: 10px; border-radius: 6px; border: 1px solid var(--line);">
          <strong>🍽️ Makan di Sini (Dine-in):</strong>
          <ul style="margin: 6px 0 0; padding-left: 18px; font-size: 8.5pt;">
            <li>Pilih opsi <span class="btn btn-secondary">Makan di sini</span>.</li>
            <li>Klik <strong>Pelanggan & catatan</strong>.</li>
            <li>Pilih nomor meja (Meja 1 - Meja 15) dan jumlah tamu.</li>
            <li>Ketik nama pemesan untuk kemudahan panggilan.</li>
          </ul>
        </div>
        <div style="background: #ffffff; padding: 10px; border-radius: 6px; border: 1px solid var(--line);">
          <strong>🛍️ Bawa Pulang (Takeaway):</strong>
          <ul style="margin: 6px 0 0; padding-left: 18px; font-size: 8.5pt;">
            <li>Pilih opsi <span class="btn btn-secondary">Bawa pulang</span>.</li>
            <li>Klik <strong>Pelanggan & catatan</strong>.</li>
            <li>Ketikkan nama pemesan agar tertulis jelas pada tiket cup dan struk.</li>
          </ul>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-title">3.2 Memilih Menu, Catatan Pesanan & Kuantitas</div>
      <ol class="steps">
        <li><strong>Navigasi Kategori Cepat:</strong> Klik chip kategori di atas katalog menu:
          <span class="btn btn-secondary">Semua menu</span>
          <span class="btn btn-secondary">Ice/Hot Coffee</span>
          <span class="btn btn-secondary">Ice/Hot Non-Coffee</span>
          <span class="btn btn-secondary">Cold Drink</span>
          <span class="btn btn-secondary">Tea</span>
          <span class="btn btn-secondary">Main Course</span>
          <span class="btn btn-secondary">Snack</span>.
        </li>
        <li><strong>Pencarian Menu:</strong> Ketik nama menu di kolom <em>"Cari menu yang ingin dipesan..."</em> (contoh: ketik <code>Ame</code> untuk langsung menemukan <em>Americano</em>).</li>
        <li><strong>Tambah ke Keranjang:</strong> Klik foto atau nama menu. Item otomatis bertambah di keranjang sisi kanan.</li>
        <li><strong>Atur Jumlah (+/-):</strong> Tekan tombol <span class="btn btn-secondary">+</span> atau <span class="btn btn-secondary">-</span> untuk menyesuaikan porsi.</li>
        <li><strong>Catatan Spesifik Menu:</strong> Klik tombol <span class="btn btn-secondary">Catatan</span> di samping item untuk permintaan khusus (misal: <em>"Less Ice, no sugar"</em>, <em>"Pedas sedang"</em>). Catatan ini akan tercetak di tiket Bar / Dapur.</li>
      </ol>
    </div>

    <div class="card">
      <div class="card-title">3.3 Memasang Promo / Diskon (Bila Ada)</div>
      <ol class="steps">
        <li>Di bagian bawah keranjang belanja, klik tombol <span class="btn btn-secondary">Diskon</span>.</li>
        <li>Pilih preset promo yang berlaku (misal: Diskon Member, Promo Jumat Kopi), <strong>ATAU</strong> pilih <em>Diskon manual</em>.</li>
        <li>Untuk diskon manual: tentukan tipe <strong>Persen (%)</strong> atau <strong>Nominal (Rp)</strong> lalu masukkan nilai diskon.</li>
        <li>Klik <span class="btn btn-primary">Simpan diskon</span>. Nilai subtotal dan potongan otomatis terhitung di keranjang.</li>
      </ol>
    </div>

    <div class="card">
      <div class="card-title">3.4 Menyimpan Tagihan (Open Bill / Pesan Dulu Bayar Nanti)</div>
      <p style="margin: 0 0 6px; font-size: 9pt;">Untuk tamu Dine-in yang ingin bersantai dan membayar di akhir:</p>
      <ol class="steps">
        <li>Pastikan Nomor Meja sudah dipilih.</li>
        <li>Klik tombol <span class="btn btn-secondary">Simpan tagihan</span> di pojok kanan bawah.</li>
        <li><strong>Otomatisasi Tiket Produksi:</strong>
          <span class="badge-pill badge-success">Tiket Bar</span> langsung terprint di printer bar untuk barista, dan
          <span class="badge-pill badge-success">Tiket Dapur</span> langsung terprint di dapur untuk chef.
        </li>
        <li>Tagihan meja tersimpan aman di tab <span class="btn btn-secondary">Tagihan aktif</span> dan meja ditandai terisi.</li>
      </ol>
      <div class="tip-box">
        <strong>Tambah Pesanan Meja (Add-on):</strong> Jika tamu memesan tambahan, buka tab <strong>Tagihan aktif</strong> ➔ pilih Meja tersebut ➔ klik menu tambahan ➔ simpan. Tiket tambahan akan dicetak dengan keterangan <em>"Tambahan Pesanan"</em>.
      </div>
    </div>

    <!-- Footer Halaman 2 -->
    <div class="doc-footer">
      <span>Halmit Signature POS · Panduan Operasional Kedai</span>
      <span>Halaman 2 dari 4</span>
    </div>
  </div>


  <!-- ==================== HALAMAN 3 ==================== -->
  <div class="page">
    <div class="page-header-mini">
      <span><img class="logo-mini" src="${logoDataUri}"> <strong>HALMIT SIGNATURE</strong> · Panduan Pelatihan Kasir</span>
      <span>Tugas 4 & 5: Pembayaran & Pengelolaan Kas</span>
    </div>

    <!-- TUGAS 4 -->
    <div class="section-title">
      <span class="section-badge">TUGAS 4</span>
      Pembayaran, Pelunasan & Cetak Struk (Checkout)
    </div>

    <div class="card">
      <div class="card-title">4.1 Cara Memproses Pembayaran</div>
      <p style="margin: 0 0 8px; font-size: 9pt;">Klik tombol besar <span class="btn btn-primary">Periksa & bayar</span> (atau buka meja di <em>Tagihan aktif</em> lalu klik <span class="btn btn-primary">Bayar</span>). Pilih metode pembayaran yang diinginkan pelanggan:</p>

      <table class="guide-table">
        <thead>
          <tr>
            <th style="width: 25%;">Metode Pembayaran</th>
            <th style="width: 45%;">Langkah Kasir</th>
            <th style="width: 30%;">Verifikasi Keamanan</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>💵 Tunai (Cash)</strong></td>
            <td>
              1. Masukkan nominal uang yang diterima dari pelanggan (bisa klik tombol nominal cepat seperti Rp 50.000, Rp 100.000).<br>
              2. Sistem otomatis menghitung <strong>Kembalian</strong>.<br>
              3. Klik <span class="btn btn-primary">Bayar sekarang</span>.
            </td>
            <td>Hitung uang di depan pelanggan dan serahkan uang kembalian dengan teliti.</td>
          </tr>
          <tr>
            <td><strong>📱 QRIS (BCA / E-Wallet)</strong></td>
            <td>
              1. Pilih opsi pembayaran <strong>QRIS</strong>.<br>
              2. Tunjukkan gambar QRIS resmi Halmit di layar kasir ke pelanggan.<br>
              3. Pelanggan memindai lewat BCA Mobile, GoPay, OVO, ShopeePay, Dana, dll.
            </td>
            <td><strong>WAJIB:</strong> Pastikan notifikasi dana masuk telah diterima di HP kedai sebelum klik <span class="btn btn-primary">Konfirmasi bayar</span>.</td>
          </tr>
          <tr>
            <td><strong>💳 Mesin EDC / Kartu</strong></td>
            <td>
              1. Pilih opsi <strong>EDC</strong>.<br>
              2. Masukkan nominal tagihan ke mesin EDC fisik kartu debit/kredit.<br>
              3. Masukkan nomor referensi/struk EDC bila diperlukan.
            </td>
            <td>Pastikan mesin EDC mengeluarkan kertas bukti transaksi <em>APPROVED</em>.</td>
          </tr>
          <tr>
            <td><strong>👥 Bagi Tagihan (Split Bill)</strong></td>
            <td>
              Jika pelanggan dalam satu meja ingin membayar terpisah:<br>
              1. Pada popup bayar, pilih tab <strong>Per item</strong>, <strong>Bagi rata</strong>, atau <strong>Per nominal</strong>.<br>
              2. Bayar bagian pertama ➔ struk parsial keluar ➔ sisa tagihan tetap terbuka hingga lunas.
            </td>
            <td>Cocok untuk rombongan kantor / nongkrong yang bayar mandiri.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="card">
      <div class="card-title">4.2 Cetak Struk Pelanggan & Reprint</div>
      <ol class="steps">
        <li>Begitu pembayaran sukses, printer kasir bluetooth <strong>otomatis mencetak struk resmi</strong> berisi rincian item, diskon, pajak, nomor meja, dan pesan penutup struk.</li>
        <li>Serahkan struk kertas kepada pelanggan bersama kembalian.</li>
        <li><strong>Jika Kertas Habis / Perlu Cetak Ulang (Reprint):</strong> Buka menu <strong>Pesanan</strong> ➔ cari nomor pesanan/meja ➔ klik <span class="btn btn-secondary">Cetak ▾</span> ➔ pilih <span class="btn btn-secondary">Cetak struk</span>.</li>
      </ol>
    </div>

    <!-- TUGAS 5 -->
    <div class="section-title">
      <span class="section-badge">TUGAS 5</span>
      Kas Masuk & Kas Keluar Operasional (Petty Cash)
    </div>

    <div class="card">
      <div class="card-title">Mencatat Pengeluaran Kecil Laci Kasir</div>
      <p style="margin: 0 0 6px; font-size: 9pt;">Gunakan saat ada kebutuhan mendesak operasional kedai yang mengambil uang dari laci kasir (contoh: beli es batu kristal darurat, gas, air mineral galon, atau bayar parkir galon):</p>
      <ol class="steps">
        <li>Masuk ke menu samping <strong>Shift & kas</strong>.</li>
        <li>Di bagian kanan atas, klik tombol <span class="btn btn-secondary">Kas masuk / keluar</span>.</li>
        <li>Pilih jenis mutasi: <strong>Kas keluar</strong> (atau <em>Kas masuk</em> jika ada penambahan modal dari owner).</li>
        <li>Ketikkan <strong>Nominal uang</strong> dan tuliskan <strong>Alasan pengeluaran</strong> secara jelas (contoh: <em>"Beli 2 kantong es batu kristal"</em>).</li>
        <li>Klik <span class="btn btn-primary">Simpan mutasi kas</span>. Saldo laci akan terpotong secara otomatis dan tercatat di rekap shift.</li>
      </ol>
    </div>

    <!-- Footer Halaman 3 -->
    <div class="doc-footer">
      <span>Halmit Signature POS · Panduan Operasional Kedai</span>
      <span>Halaman 3 dari 4</span>
    </div>
  </div>


  <!-- ==================== HALAMAN 4 ==================== -->
  <div class="page">
    <div class="page-header-mini">
      <span><img class="logo-mini" src="${logoDataUri}"> <strong>HALMIT SIGNATURE</strong> · Panduan Pelatihan Kasir</span>
      <span>Tugas 6 & 7: Mode Darurat, Tutup Shift & Bantuan</span>
    </div>

    <!-- TUGAS 6 -->
    <div class="section-title">
      <span class="section-badge">TUGAS 6</span>
      Prosedur Darurat: Transaksi Offline (Internet Putus)
    </div>

    <div class="card">
      <div class="card-title">Apa yang Harus Dilakukan Saat Internet Kedai Mati?</div>
      <div class="success-box">
        <strong>Aplikasi Halmit POS Dilengkapi Fitur Full Offline Mode:</strong> Operasional kasir TIDAK AKAN BERHENTI meskipun koneksi internet atau Wi-Fi mati mendadak!
      </div>
      <ol class="steps">
        <li>Indikator status di kanan atas akan berubah warna menjadi kuning/merah bertuliskan <strong>"Offline (X antrean)"</strong>.</li>
        <li><strong>Tetap Layani Pelanggan Normal:</strong> Anda tetap bisa membuat pesanan, simpan tagihan, dan menerima pembayaran tunai.</li>
        <li>Printer Bluetooth kasir tetap berfungsi mencetak struk langsung dari tablet.</li>
        <li><strong>PENTING:</strong> <u>JANGAN logout akun</u> dan <u>JANGAN bersihkan riwayat (clear cache) browser</u> selama mode offline.</li>
        <li><strong>Saat Internet Kembali Nyala:</strong> Sistem secara otomatis mengirim seluruh antrean transaksi lokal ke cloud server (Auto-Sync). Indikator akan kembali hijau <span class="badge-pill badge-success">● Terhubung</span>.</li>
      </ol>
    </div>

    <!-- TUGAS 7 -->
    <div class="section-title">
      <span class="section-badge">TUGAS 7</span>
      Tutup Shift Kasir & Rekonsiliasi Kas (Closing Shift)
    </div>

    <div class="card">
      <div class="card-title">Langkah Penutupan Shift & Serah Terima</div>
      <ol class="steps">
        <li><strong>Pastikan Semua Tagihan Selesai:</strong> Buka tab <em>Tagihan aktif</em>, pastikan tidak ada meja yang belum dilunasi.</li>
        <li>Buka menu <strong>Shift & kas</strong>. Periksa rekap sistem:
          <ul style="margin: 4px 0; padding-left: 18px; font-size: 8.5pt;">
            <li>Kas awal (modal): Rp 100.000</li>
            <li>Pembayaran tunai masuk: Rp X.XXX</li>
            <li>Kas keluar operasional: - Rp X.XXX</li>
            <li><strong>Total Kas Seharusnya di Laci:</strong> Rp Y.YYY</li>
          </ul>
        </li>
        <li>Klik tombol hijau <span class="btn btn-primary">Tutup shift</span>.</li>
        <li><strong>Hitung Uang Fisik Nyata:</strong> Buka laci kasir, hitung seluruh lembaran uang tunai dan koin, lalu ketik jumlahnya di kolom <strong>Kas aktual (nyata)</strong>.</li>
        <li><strong>Periksa Selisih:</strong> Sistem akan menampilkan status selisih kas (Ideal: Rp 0 / Seimbang). Jika ada selisih lebih/kurang, tuliskan penjelasannya pada kolom catatan.</li>
        <li>Klik tombol <span class="btn btn-primary">Konfirmasi tutup shift</span>.</li>
        <li>Klik tombol <span class="btn btn-secondary">Cetak rekap</span>. Printer kasir akan mencetak struk laporan shift berisi omzet, rincian pembayaran, dan tanda tangan kasir untuk diserahkan ke Owner/Manager.</li>
      </ol>
    </div>

    <!-- PANDUAN MASALAH UMUM -->
    <div class="section-title">
      <span class="section-badge">BANTUAN</span>
      Tanya Jawab Cepat & Troubleshooting
    </div>

    <div class="grid-2">
      <div class="card" style="margin-bottom: 0;">
        <strong style="color: var(--primary-deep); font-size: 9pt;">Q: Printer tidak keluar kertas / Bluetooth gagal?</strong>
        <p style="margin: 4px 0 0; font-size: 8pt; color: var(--muted); line-height: 1.35;">
          Periksa apakah Bluetooth tablet aktif. Matikan printer 5 detik lalu nyalakan kembali. Pastikan roll kertas thermal tidak macet atau terbalik.
        </p>
      </div>

      <div class="card" style="margin-bottom: 0;">
        <strong style="color: var(--primary-deep); font-size: 9pt;">Q: Bagaimana jika pelanggan salah pesan / batal?</strong>
        <p style="margin: 4px 0 0; font-size: 8pt; color: var(--muted); line-height: 1.35;">
          Buka menu <strong>Pesanan</strong> ➔ cari pesanan tersebut ➔ klik <span class="btn btn-danger">Batalkan / kembalikan uang</span>. Masukkan alasan pembatalan untuk audit inventori.
        </p>
      </div>
    </div>

    <!-- Footer Halaman 4 -->
    <div class="doc-footer">
      <span>Halmit Signature POS · Panduan Operasional Kedai</span>
      <span>Halaman 4 dari 4</span>
    </div>
  </div>

</body>
</html>
`;

// Paths
const htmlFilePath = path.join(rootDir, 'scripts/manual-book.html');
const pdfOutputPath = path.join(rootDir, 'MANUAL_BOOK_HALMIT_POS.pdf');
const webDocsDir = path.join(rootDir, 'apps/web/public/docs');
const webPdfPath = path.join(webDocsDir, 'MANUAL_BOOK_HALMIT_POS.pdf');
const artifactDir = '/Users/definiteuxd/.gemini/antigravity/brain/b77c7442-40c3-4537-94bb-b38dc4b69393';
const artifactPdfPath = path.join(artifactDir, 'MANUAL_BOOK_HALMIT_POS.pdf');

// Ensure directory exists
if (!fs.existsSync(webDocsDir)) {
  fs.mkdirSync(webDocsDir, { recursive: true });
}

// Write HTML
fs.writeFileSync(htmlFilePath, htmlContent, 'utf-8');
console.log('HTML generated at:', htmlFilePath);

// Generate PDF via Google Chrome Headless
const chromeBinary = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const chromeCmd = `"${chromeBinary}" --headless=new --disable-gpu --no-pdf-header-footer --print-to-pdf="${pdfOutputPath}" "${htmlFilePath}"`;

console.log('Generating PDF via Chrome...');
execSync(chromeCmd, { stdio: 'pipe' });

// Copy to web public and artifact dir
fs.copyFileSync(pdfOutputPath, webPdfPath);
if (fs.existsSync(artifactDir)) {
  fs.copyFileSync(pdfOutputPath, artifactPdfPath);
}

const stats = fs.statSync(pdfOutputPath);
console.log(`PDF successfully created: ${pdfOutputPath} (${Math.round(stats.size / 1024)} KB)`);
console.log(`Web public path: ${webPdfPath}`);
console.log(`Artifact path: ${artifactPdfPath}`);
