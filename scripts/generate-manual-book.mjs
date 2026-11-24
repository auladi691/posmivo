import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const logoPath = path.join(rootDir, 'apps/web/public/images/posmivo-logo.png');
const logoBase64 = fs.readFileSync(logoPath).toString('base64');
const logoDataUri = `data:image/png;base64,${logoBase64}`;

const htmlContent = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>Buku Panduan Operasional & Pelatihan POS - Posmivo</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 11mm 13mm 12mm 13mm;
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
      font-size: 9.5pt;
      line-height: 1.4;
    }

    /* Brand Variables */
    :root {
      --primary-deep: #294b38;
      --primary-accent: #1e3729;
      --primary-soft: #edf3ef;
      --primary-border: #b3c2b7;
      --ink: #1f2420;
      --muted: #526056;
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
      min-height: 265mm;
      max-height: 268mm;
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
      overflow: hidden;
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
      padding-bottom: 10px;
      margin-bottom: 12px;
    }
    .brand-wrap {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .brand-logo {
      width: 48px;
      height: 48px;
      border-radius: 10px;
      border: 1px solid var(--primary-border);
      object-fit: cover;
    }
    .brand-title h1 {
      margin: 0;
      font-size: 15pt;
      font-weight: 800;
      color: var(--primary-deep);
      letter-spacing: -0.02em;
      line-height: 1.15;
    }
    .brand-title p {
      margin: 2px 0 0;
      font-size: 8.5pt;
      color: var(--muted);
      font-weight: 500;
    }
    .doc-meta {
      text-align: right;
      font-size: 8pt;
      color: var(--muted);
    }
    .doc-meta strong {
      display: block;
      color: var(--primary-deep);
      font-size: 9.5pt;
    }

    /* Page Running Header for inner pages */
    .page-header-mini {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid var(--line);
      padding-bottom: 6px;
      margin-bottom: 12px;
      font-size: 8pt;
      color: var(--muted);
    }
    .page-header-mini .logo-mini {
      width: 20px;
      height: 20px;
      border-radius: 5px;
      vertical-align: middle;
      margin-right: 6px;
    }

    /* Footer styling */
    .doc-footer {
      margin-top: auto;
      border-top: 1px solid var(--line);
      padding-top: 6px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 7.5pt;
      color: var(--muted);
    }

    /* Flow banner */
    .flow-banner {
      background: var(--primary-soft);
      border: 1px solid var(--primary-border);
      border-radius: 8px;
      padding: 8px 12px;
      margin-bottom: 12px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 7.5pt;
      font-weight: 600;
      color: var(--primary-deep);
    }
    .flow-step {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .flow-num {
      width: 18px;
      height: 18px;
      background: var(--primary-deep);
      color: #ffffff;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 7.5pt;
      font-weight: 700;
    }
    .flow-arrow {
      color: var(--primary-border);
      font-size: 9pt;
    }

    /* Section & Cards */
    .section-title {
      font-size: 11pt;
      font-weight: 700;
      color: var(--primary-deep);
      margin: 10px 0 6px 0;
      display: flex;
      align-items: center;
      gap: 6px;
      border-left: 3.5px solid var(--primary-deep);
      padding-left: 8px;
    }
    .section-title:first-of-type {
      margin-top: 0;
    }
    .section-badge {
      font-size: 7pt;
      font-weight: 700;
      background: var(--primary-soft);
      color: var(--primary-deep);
      padding: 1.5px 6px;
      border-radius: 4px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .card {
      background: var(--card-bg);
      border: 1px solid var(--card-border);
      border-radius: 7px;
      padding: 8px 10px;
      margin-bottom: 8px;
    }
    .card-title {
      font-size: 9pt;
      font-weight: 700;
      color: var(--ink);
      margin-bottom: 5px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    /* Two column grid */
    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
    .grid-3 {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 8px;
    }

    /* Checklist & Steps */
    ol.steps {
      margin: 0;
      padding-left: 17px;
      font-size: 8.5pt;
    }
    ol.steps li {
      margin-bottom: 4px;
      line-height: 1.35;
    }
    ol.steps li:last-child {
      margin-bottom: 0;
    }

    ul.check-list {
      list-style: none;
      margin: 0;
      padding: 0;
      font-size: 8.5pt;
    }
    ul.check-list li {
      display: flex;
      align-items: flex-start;
      gap: 6px;
      margin-bottom: 4px;
      line-height: 1.3;
    }
    .check-box {
      width: 13px;
      height: 13px;
      border: 1.5px solid var(--primary-deep);
      border-radius: 3px;
      flex-shrink: 0;
      margin-top: 2px;
    }

    /* UI elements tags */
    .badge-pill {
      display: inline-block;
      font-size: 7.5pt;
      font-weight: 600;
      padding: 1.5px 6px;
      border-radius: 12px;
      line-height: 1.2;
    }
    .badge-success {
      background: var(--success-soft);
      color: var(--success);
      border: 1px solid #bbf7d0;
    }
    .badge-warning {
      background: var(--gold-soft);
      color: var(--gold-accent);
      border: 1px solid #fef08a;
    }
    .badge-critical {
      background: var(--critical-soft);
      color: var(--critical);
      border: 1px solid #fecaca;
    }
    .btn {
      display: inline-block;
      font-size: 7.5pt;
      font-weight: 600;
      padding: 1.5px 6px;
      border-radius: 4px;
      line-height: 1.2;
    }
    .btn-primary {
      background: var(--primary-deep);
      color: #ffffff;
    }
    .btn-secondary {
      background: #ffffff;
      color: var(--ink);
      border: 1px solid var(--primary-border);
    }

    /* Alerts and Tips */
    .tip-box {
      background: var(--primary-soft);
      border-left: 3px solid var(--primary-deep);
      border-radius: 0 5px 5px 0;
      padding: 5px 8px;
      font-size: 8pt;
      color: var(--primary-deep);
      margin-top: 5px;
      line-height: 1.3;
    }
    .alert-box {
      background: var(--critical-soft);
      border-left: 3px solid var(--critical);
      border-radius: 0 5px 5px 0;
      padding: 5px 8px;
      font-size: 8pt;
      color: #7f1d1d;
      margin-top: 5px;
      line-height: 1.3;
    }
    .success-box {
      background: var(--success-soft);
      border-left: 3px solid var(--success);
      border-radius: 0 5px 5px 0;
      padding: 5px 8px;
      font-size: 8pt;
      color: #14532d;
      margin-top: 5px;
      line-height: 1.3;
    }

    /* Tables */
    table.guide-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 8pt;
      margin-top: 5px;
    }
    table.guide-table th {
      background: var(--primary-soft);
      color: var(--primary-deep);
      font-weight: 700;
      text-align: left;
      padding: 5px 8px;
      border: 1px solid var(--card-border);
    }
    table.guide-table td {
      padding: 4.5px 8px;
      border: 1px solid var(--card-border);
      background: #ffffff;
      vertical-align: top;
      line-height: 1.3;
    }
    table.guide-table tr:nth-child(even) td {
      background: #fafbfa;
    }

    /* Sign block */
    .sign-grid {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 10px;
      margin-top: 8px;
    }
    .sign-box {
      background: #ffffff;
      border: 1px dashed var(--primary-border);
      border-radius: 6px;
      padding: 8px;
      text-align: center;
      font-size: 7.5pt;
    }
    .sign-space {
      height: 38px;
    }
  </style>
</head>
<body>

  <!-- ==================== HALAMAN 1 ==================== -->
  <div class="page">
    <div class="doc-header">
      <div class="brand-wrap">
        <img class="brand-logo" src="${logoDataUri}" alt="Posmivo Logo">
        <div class="brand-title">
          <h1>POSMIVO SIGNATURE POS</h1>
          <p>Buku Panduan Operasional Kedai & Standard Operating Procedure (SOP)</p>
        </div>
      </div>
      <div class="doc-meta">
        <strong>DOKUMEN PELATIHAN STAF</strong>
        <span>Versi 2.4 · Outlet Posmivo Signature</span>
      </div>
    </div>

    <!-- Workflow Banner -->
    <div class="flow-banner">
      <div class="flow-step"><div class="flow-num">1</div> Buka Shift & Kas</div>
      <div class="flow-arrow">➔</div>
      <div class="flow-step"><div class="flow-num">2</div> Transaksi Kasir</div>
      <div class="flow-arrow">➔</div>
      <div class="flow-step"><div class="flow-num">3</div> Tiket Bar & Dapur</div>
      <div class="flow-arrow">➔</div>
      <div class="flow-step"><div class="flow-num">4</div> Kontrol Stok & Resep</div>
      <div class="flow-arrow">➔</div>
      <div class="flow-step"><div class="flow-num">5</div> Tutup Shift & Rekap</div>
    </div>

    <!-- TUGAS 1 -->
    <div class="section-title">
      <span class="section-badge">TUGAS 1</span>
      Persiapan Fisik & Perangkat (Checklist Buka Kedai)
    </div>

    <div class="card">
      <div class="card-title">Checklist Wajib Sebelum Membuka Pelayanan (15 Menit Sebelum Buka)</div>
      <div class="grid-2">
        <div>
          <ul class="check-list">
            <li>
              <div class="check-box"></div>
              <div><strong>Printer Struk Bluetooth:</strong> Nyalakan printer kasir, pastikan kertas thermal 58mm/80mm terpasang rapi, dan indikator bluetooth berwarna biru/stabil.</div>
            </li>
            <li>
              <div class="check-box"></div>
              <div><strong>Uang Modal Kas Awal (Float Cash):</strong> Hitung uang kembalian pecahan kecil (Rp 2.000, Rp 5.000, Rp 10.000, Rp 20.000) dan tata di laci kasir (biasanya Rp 100.000).</div>
            </li>
          </ul>
        </div>
        <div>
          <ul class="check-list">
            <li>
              <div class="check-box"></div>
              <div><strong>Koneksi & Tablet POS:</strong> Nyalakan Wi-Fi kedai. Buka browser Chrome pada tablet POS lalu pastikan muncul indikator hijau <span class="badge-pill badge-success">● Terhubung</span> di pojok kanan atas.</div>
            </li>
            <li>
              <div class="check-box"></div>
              <div><strong>Kesiapan Bar & Dapur:</strong> Pastikan printer tiket Bar dan Dapur menyala dan mesin espresso serta peralatan produksi siap beroperasi.</div>
            </li>
          </ul>
        </div>
      </div>
    </div>

    <!-- TUGAS 2 -->
    <div class="section-title">
      <span class="section-badge">TUGAS 2</span>
      Login Akun Kasir & Membuka Shift Kas
    </div>

    <div class="card">
      <div class="card-title">Langkah Membuka Shift & Menginput Modal Awal</div>
      <ol class="steps">
        <li><strong>Buka Aplikasi:</strong> Akses POS pada layar tablet. Jika layar dalam kondisi terkunci, pilih nama akun petugas Anda (contoh: <em>Kasir</em> atau <em>Aldi</em>).</li>
        <li><strong>Masukkan 4-Digit PIN:</strong> Ketikkan 4 digit PIN rahasia Anda pada numpad yang tersedia di layar.</li>
        <li><strong>Verifikasi Outlet:</strong> Pastikan nama outlet di kiri atas bertuliskan <strong>Posmivo Signature</strong>.</li>
        <li><strong>Masuk ke Menu Shift & Kas:</strong> Buka menu samping ➔ klik <strong>Shift & kas</strong>.</li>
        <li><strong>Buka Shift Baru:</strong> Klik tombol utama <span class="btn btn-primary">Buka shift</span>.</li>
        <li><strong>Input Modal Kas Awal:</strong> Masukkan jumlah uang tunai fisik yang ada di laci kasir (contoh: <code>100000</code> untuk Rp 100.000) pada kolom modal awal.</li>
        <li><strong>Konfirmasi Buka Shift:</strong> Tekan <span class="btn btn-primary">Mulai shift</span>. Mulai saat ini seluruh pesanan dan pembayaran akan tercatat atas nama shift Anda.</li>
      </ol>
      <div class="alert-box">
        <strong>PENTING:</strong> Jika shift belum dibuka, sistem kasir akan mengunci transaksi untuk mencegah selisih pembukuan kas harian kedai.
      </div>
    </div>

    <div class="card">
      <div class="card-title">Memahami Indikator Status Sistem</div>
      <table class="guide-table">
        <thead>
          <tr>
            <th style="width: 25%;">Indikator Layar</th>
            <th style="width: 35%;">Arti Kondisi</th>
            <th style="width: 40%;">Tindakan Kasir</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><span class="badge-pill badge-success">● Terhubung</span></td>
            <td>Aplikasi tersinkron sempurna dengan cloud server.</td>
            <td>Operasional berjalan normal. Semua pesanan langsung tersimpan ke server.</td>
          </tr>
          <tr>
            <td><span class="badge-pill badge-warning">● Offline (X antrean)</span></td>
            <td>Koneksi internet kedai terputus mendadak.</td>
            <td><strong>Tetap layani pelanggan!</strong> Kasir tetap bisa terima order & cetak struk. Data tersimpan lokal di tablet.</td>
          </tr>
          <tr>
            <td><span class="badge-pill badge-critical">● Sesi Kedaluwarsa</span></td>
            <td>Sesi login habis atau terkunci otomatis demi keamanan.</td>
            <td>Cukup masukkan kembali 4-digit PIN Anda untuk melanjutkan tanpa reload halaman.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Footer Halaman 1 -->
    <div class="doc-footer">
      <span>Posmivo Signature POS · Panduan Operasional Kedai</span>
      <span>Halaman 1 dari 6</span>
    </div>
  </div>


  <!-- ==================== HALAMAN 2 ==================== -->
  <div class="page">
    <div class="page-header-mini">
      <span><img class="logo-mini" src="${logoDataUri}"> <strong>POSMIVO SIGNATURE</strong> · Panduan Pelatihan Kasir</span>
      <span>Tugas 3 & 4: Transaksi & Checkout Kasir</span>
    </div>

    <!-- TUGAS 3 -->
    <div class="section-title">
      <span class="section-badge">TUGAS 3</span>
      Mencatat Pesanan Pelanggan (Ordering Workflow)
    </div>

    <div class="card">
      <div class="card-title">3.1 Memilih Jenis Pesanan & Meja</div>
      <div class="grid-2">
        <div style="background: #ffffff; padding: 7px 9px; border-radius: 6px; border: 1px solid var(--line);">
          <strong>🍽️ Makan di Sini (Dine-in):</strong>
          <ul style="margin: 4px 0 0; padding-left: 16px; font-size: 8pt;">
            <li>Pilih opsi <span class="btn btn-secondary">Makan di sini</span>.</li>
            <li>Klik <strong>Pelanggan & catatan</strong> ➔ pilih nomor meja (Meja 1 - 15).</li>
            <li>Ketik nama pelanggan untuk kemudahan panggilan dan struk.</li>
          </ul>
        </div>
        <div style="background: #ffffff; padding: 7px 9px; border-radius: 6px; border: 1px solid var(--line);">
          <strong>🛍️ Bawa Pulang (Takeaway):</strong>
          <ul style="margin: 4px 0 0; padding-left: 16px; font-size: 8pt;">
            <li>Pilih opsi <span class="btn btn-secondary">Bawa pulang</span>.</li>
            <li>Ketikkan nama pemesan agar tercetak jelas pada tiket cup dan struk.</li>
          </ul>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-title">3.2 Memilih Menu, Catatan Pesanan & Diskon</div>
      <ol class="steps">
        <li><strong>Navigasi Kategori Cepat:</strong> Klik chip filter di atas katalog:
          <span class="btn btn-secondary">Semua menu</span>
          <span class="btn btn-secondary">Ice/Hot Coffee</span>
          <span class="btn btn-secondary">Ice/Hot Non-Coffee</span>
          <span class="btn btn-secondary">Cold Drink</span>
          <span class="btn btn-secondary">Tea</span>
          <span class="btn btn-secondary">Main Course</span>
          <span class="btn btn-secondary">Snack</span>.
        </li>
        <li><strong>Pencarian Menu:</strong> Ketikkan nama menu di kolom pencarian (contoh: ketik <code>Ame</code> untuk menemukan <em>Americano</em>).</li>
        <li><strong>Tambah ke Keranjang:</strong> Klik foto atau nama produk. Item otomatis masuk ke daftar belanja sisi kanan.</li>
        <li><strong>Atur Kuantitas & Catatan:</strong> Tekan tombol <span class="btn btn-secondary">+</span> atau <span class="btn btn-secondary">-</span>. Klik <span class="btn btn-secondary">Catatan</span> untuk permintaan khusus (misal: <em>"Less Ice, less sweet"</em> atau <em>"Sambal dipisah"</em>).</li>
        <li><strong>Pasang Promo / Diskon:</strong> Klik tombol <span class="btn btn-secondary">Diskon</span> di bawah keranjang. Pilih preset promo yang tersedia atau pilih <em>Diskon manual</em> (Persen % atau Nominal Rp). Nilai potongan langsung memotong subtotal.</li>
        <li><strong>Simpan Tagihan (Open Bill):</strong> Untuk tamu Dine-in yang bayar nanti, klik <span class="btn btn-secondary">Simpan tagihan</span>. Tiket pesanan otomatis tercetak di Bar & Dapur, dan tagihan tersimpan di tab <strong>Tagihan aktif</strong>.</li>
      </ol>
    </div>

    <!-- TUGAS 4 -->
    <div class="section-title">
      <span class="section-badge">TUGAS 4</span>
      Pembayaran, Pelunasan & Cetak Struk (Checkout)
    </div>

    <div class="card">
      <div class="card-title">Metode Pembayaran Kasir</div>
      <table class="guide-table">
        <thead>
          <tr>
            <th style="width: 22%;">Metode</th>
            <th style="width: 48%;">Langkah Kasir</th>
            <th style="width: 30%;">Verifikasi Keamanan</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>💵 Tunai (Cash)</strong></td>
            <td>
              1. Masukkan nominal uang yang diterima (bisa klik shortcut Rp 50.000, Rp 100.000).<br>
              2. Sistem menghitung <strong>Kembalian otomatis</strong>.<br>
              3. Klik <span class="btn btn-primary">Bayar sekarang</span>.
            </td>
            <td>Hitung uang di depan pelanggan dan berikan kembalian dengan teliti.</td>
          </tr>
          <tr>
            <td><strong>📱 QRIS (BCA / E-Wallet)</strong></td>
            <td>
              1. Pilih opsi pembayaran <strong>QRIS</strong>.<br>
              2. Tunjukkan gambar QRIS resmi Posmivo di layar kasir ke pelanggan.<br>
              3. Pelanggan scan via BCA Mobile, GoPay, OVO, ShopeePay, Dana.
            </td>
            <td><strong>WAJIB:</strong> Pastikan dana masuk berhasil terverifikasi sebelum konfirmasi pembayaran.</td>
          </tr>
          <tr>
            <td><strong>💳 EDC / Kartu</strong></td>
            <td>
              1. Pilih opsi <strong>EDC</strong>.<br>
              2. Gesek/tap kartu di mesin EDC fisik dan selesaikan transaksi PIN.<br>
              3. Masukkan nomor referensi EDC di aplikasi kasir.
            </td>
            <td>Pastikan mesin EDC fisik mengeluarkan kertas bukti transaksi <em>APPROVED</em>.</td>
          </tr>
          <tr>
            <td><strong>👥 Split Bill (Bagi Tagihan)</strong></td>
            <td>
              Jika pelanggan dalam satu meja ingin membayar terpisah:<br>
              1. Pada popup bayar, pilih tab <strong>Per item</strong>, <strong>Bagi rata</strong>, atau <strong>Per nominal</strong>.<br>
              2. Bayar bagian pertama ➔ struk parsial tercetak ➔ sisa tagihan tetap terbuka hingga lunas.
            </td>
            <td>Sangat praktis untuk rombongan yang membayar masing-masing.</td>
          </tr>
        </tbody>
      </table>
      <div class="tip-box">
        <strong>Cetak Struk Pelanggan:</strong> Printer kasir otomatis mencetak struk resmi saat bayar sukses. Jika kertas habis atau perlu reprint, buka menu <strong>Pesanan</strong> ➔ klik <span class="btn btn-secondary">Cetak ▾</span> ➔ <span class="btn btn-secondary">Cetak struk</span>.
      </div>
    </div>

    <!-- Footer Halaman 2 -->
    <div class="doc-footer">
      <span>Posmivo Signature POS · Panduan Operasional Kedai</span>
      <span>Halaman 2 dari 6</span>
    </div>
  </div>


  <!-- ==================== HALAMAN 3 ==================== -->
  <div class="page">
    <div class="page-header-mini">
      <span><img class="logo-mini" src="${logoDataUri}"> <strong>POSMIVO SIGNATURE</strong> · Panduan Pelatihan Kasir</span>
      <span>Tugas 5, 6 & 7: Tiket Bar/Dapur, Meja & Petty Cash</span>
    </div>

    <!-- TUGAS 5 -->
    <div class="section-title">
      <span class="section-badge">TUGAS 5</span>
      Tiket Produksi Bar & Dapur (Kitchen & Bar Routing)
    </div>

    <div class="card">
      <div class="card-title">5.1 Alur Pencetakan Tiket Otomatis</div>
      <p style="margin: 0 0 6px; font-size: 8.5pt;">Sistem Posmivo memisahkan tiket pesanan secara cerdas berdasarkan kategori menu yang diatur di Pengaturan:</p>
      <div class="grid-2">
        <div style="background: #ffffff; padding: 7px 9px; border-radius: 6px; border: 1px solid var(--line);">
          <strong>☕ Tiket Bar (Printer Bar):</strong>
          <ul style="margin: 4px 0 0; padding-left: 16px; font-size: 8pt;">
            <li>Berisi pesanan: <em>Coffee, Non-Coffee, Tea, Cold Drink</em>.</li>
            <li>Barista langsung meracik minuman tanpa menunggu struk kasir.</li>
          </ul>
        </div>
        <div style="background: #ffffff; padding: 7px 9px; border-radius: 6px; border: 1px solid var(--line);">
          <strong>🍳 Tiket Dapur (Printer Dapur):</strong>
          <ul style="margin: 4px 0 0; padding-left: 16px; font-size: 8pt;">
            <li>Berisi pesanan: <em>Main Course, Snack, Toast, Pastry</em>.</li>
            <li>Chef langsung memasak makanan sesuai catatan pesanan.</li>
          </ul>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-title">5.2 Pemantauan Status Pesanan di Layar Pesanan</div>
      <p style="margin: 0 0 6px; font-size: 8.5pt;">Masuk ke menu samping <strong>Pesanan</strong> untuk memantau siklus hidup pesanan:</p>
      <ol class="steps">
        <li><span class="badge-pill badge-warning">Menunggu</span> : Pesanan baru diterima kasir, tiket sedang diproduksi di bar/dapur.</li>
        <li><span class="badge-pill badge-warning">Disiapkan</span> : Staf bar/dapur sedang memproses pembuatan item. Klik tombol <span class="btn btn-secondary">Siapkan</span> saat proses dimulai.</li>
        <li><span class="badge-pill badge-success">Siap diambil</span> : Item telah selesai diracik/dimasak dan siap diantar ke meja atau diserahkan ke pelanggan takeaway.</li>
      </ol>
    </div>

    <!-- TUGAS 6 -->
    <div class="section-title">
      <span class="section-badge">TUGAS 6</span>
      Manajemen Meja: Pindah Meja & Gabung Tagihan
    </div>

    <div class="card">
      <div class="card-title">6.1 Pindah Meja (Move Table)</div>
      <p style="margin: 0 0 6px; font-size: 8.5pt;">Jika pelanggan ingin pindah ke meja yang lebih nyaman:</p>
      <ol class="steps">
        <li>Buka tab <strong>Tagihan aktif</strong> ➔ klik meja yang ingin dipindahkan.</li>
        <li>Klik opsi <strong>Pindah meja</strong> ➔ pilih nomor meja tujuan yang masih kosong.</li>
        <li>Klik <span class="btn btn-primary">Konfirmasi pindah</span>. Seluruh pesanan otomatis berpindah ke nomor meja baru.</li>
      </ol>
    </div>

    <div class="card">
      <div class="card-title">6.2 Gabung Tagihan (Merge Bills)</div>
      <p style="margin: 0 0 6px; font-size: 8.5pt;">Jika dua kelompok tamu memutuskan duduk bersama dan membayar dalam 1 tagihan:</p>
      <ol class="steps">
        <li>Buka tab <strong>Tagihan aktif</strong> ➔ klik tombol <strong>Gabung tagihan</strong>.</li>
        <li>Pilih meja asal dan meja tujuan yang akan disatukan.</li>
        <li>Klik <span class="btn btn-primary">Gabungkan</span>. Item kedua meja disatukan dalam satu tagihan pembayaran.</li>
      </ol>
    </div>

    <!-- TUGAS 7 -->
    <div class="section-title">
      <span class="section-badge">TUGAS 7</span>
      Kas Masuk & Kas Keluar Operasional (Petty Cash)
    </div>

    <div class="card">
      <div class="card-title">Mencatat Pengeluaran Darurat dari Laci Kasir</div>
      <p style="margin: 0 0 6px; font-size: 8.5pt;">Gunakan saat ada kebutuhan mendesak kedai yang mengambil uang dari laci kasir (contoh: beli es batu kristal darurat, gas elpiji, air galon, parkir):</p>
      <ol class="steps">
        <li>Buka menu samping <strong>Shift & kas</strong> ➔ klik tombol <span class="btn btn-secondary">Kas masuk / keluar</span> di kanan atas.</li>
        <li>Pilih jenis mutasi: <strong>Kas keluar</strong> (atau <em>Kas masuk</em> jika ada suntikan modal dari owner).</li>
        <li>Ketikkan <strong>Nominal uang</strong> dan tuliskan <strong>Alasan pengeluaran</strong> secara jelas (contoh: <em>"Beli 2 kantong es batu kristal"</em>).</li>
        <li>Klik <span class="btn btn-primary">Simpan mutasi kas</span>. Saldo laci kasir otomatis terpotong dan tercatat di rekap shift.</li>
      </ol>
    </div>

    <!-- Footer Halaman 3 -->
    <div class="doc-footer">
      <span>Posmivo Signature POS · Panduan Operasional Kedai</span>
      <span>Halaman 3 dari 6</span>
    </div>
  </div>


  <!-- ==================== HALAMAN 4 ==================== -->
  <div class="page">
    <div class="page-header-mini">
      <span><img class="logo-mini" src="${logoDataUri}"> <strong>POSMIVO SIGNATURE</strong> · Panduan Pelatihan Kasir</span>
      <span>Tugas 8 & 9: Manajemen Persediaan & Stok Bahan</span>
    </div>

    <!-- TUGAS 8 -->
    <div class="section-title">
      <span class="section-badge">TUGAS 8</span>
      Manajemen Persediaan & Cara Input Bahan Baku Baru
    </div>

    <div class="card">
      <div class="card-title">8.1 Standar Satuan Dasar Bahan Baku (Inventory Units)</div>
      <p style="margin: 0 0 6px; font-size: 8.5pt;">Setiap bahan baku wajib didaftarkan dengan satuan dasar yang tepat agar perhitungan resep dan stok akurat:</p>
      <table class="guide-table">
        <thead>
          <tr>
            <th style="width: 20%;">Satuan Dasar</th>
            <th style="width: 45%;">Penggunaan Pada Bahan Baku</th>
            <th style="width: 35%;">Contoh Bahan di Posmivo</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong><code>g</code> (Gram)</strong></td>
            <td>Bahan padat, bubuk minuman, biji kopi, daging, pasta, gula.</td>
            <td>Biji Kopi House Blend, Bubuk Matcha, Cokelat, Garam Laut, Beras.</td>
          </tr>
          <tr>
            <td><strong><code>ml</code> (Mililiter)</strong></td>
            <td>Bahan cair, sirup perasa, susu, minyak, sari lemon.</td>
            <td>Susu Segar (Fresh Milk), Sirup Butterscotch, Sirup Karamel, Air Mineral.</td>
          </tr>
          <tr>
            <td><strong><code>pcs</code> (Buah/Item)</strong></td>
            <td>Bahan kemasan, cup, sedotan, telur, pastry kemasan.</td>
            <td>Paper Cup 8oz, Plastic Cup 12oz, Tutup Cup (Lid), Sedotan, Telur Ayam.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="card">
      <div class="card-title">8.2 Langkah Input Bahan Baku Baru (Tambah Bahan)</div>
      <ol class="steps">
        <li>Buka menu samping ➔ klik <strong>Persediaan</strong>.</li>
        <li>Di pojok kanan atas tabel, klik tombol <span class="btn btn-secondary">Tambah bahan</span>.</li>
        <li><strong>Nama bahan:</strong> Ketik nama bahan secara spesifik (contoh: <em>"Biji Kopi House Blend 100% Arabica"</em>).</li>
        <li><strong>Area pengelola:</strong> Tentukan area yang bertanggung jawab menyimpan/meracik bahan:
          <span class="btn btn-secondary">Bar</span>, <span class="btn btn-secondary">Kitchen</span>, atau <span class="btn btn-secondary">Penyimpanan</span> (Gudang).
        </li>
        <li><strong>Satuan dasar:</strong> Pilih <strong>g</strong>, <strong>ml</strong>, atau <strong>pcs</strong>. <span style="color: var(--critical);">*(Perhatian: Satuan dasar tidak dapat diubah setelah disimpan demi integritas riwayat resep)*</span>.</li>
        <li><strong>Biaya per satuan (Rp):</strong> Masukkan harga modal per satuan dasar. <em>Contoh: Jika susu 1 liter (1.000 ml) berharga Rp 22.000, maka biayanya adalah <code>22</code> per ml.</em></li>
        <li><strong>Titik pesan ulang:</strong> Batas stok minimum peringatan. Jika stok fisik turun di bawah angka ini, sistem otomatis memberi label kuning <span class="badge-pill badge-warning">Menipis</span>.</li>
        <li><strong>Stok awal & tanggal:</strong> Masukkan jumlah stok fisik awal yang saat ini ada di kedai, lalu klik <span class="btn btn-primary">Simpan bahan</span>.</li>
      </ol>
    </div>

    <!-- TUGAS 9 -->
    <div class="section-title">
      <span class="section-badge">TUGAS 9</span>
      Pencatatan Stok Masuk (Restock) & Koreksi Stok Opname
    </div>

    <div class="card">
      <div class="card-title">9.1 Mencatat Pembelian / Penerimaan Barang (Stok Masuk)</div>
      <ol class="steps">
        <li>Di menu <strong>Persediaan</strong>, klik tombol utama berwarna hijau <span class="btn btn-primary">Stok masuk</span> (atau klik bahan di tabel ➔ <em>Stok masuk</em>).</li>
        <li><strong>Pilih bahan:</strong> Cari nama bahan yang baru saja diterima dari supplier.</li>
        <li><strong>Jumlah masuk:</strong> Masukkan kuantitas sesuai satuan dasar (contoh: terima 5 botol sirup 750ml ➔ masukkan <code>3750</code> ml).</li>
        <li><strong>Tanggal & Kedaluwarsa:</strong> Tanggal penerimaan terisi hari ini. Buka dropdown <em>Kedaluwarsa & batch</em> bila ingin mencatat tanggal expired dan nomor lot invoice supplier.</li>
        <li><strong>Catatan penerimaan:</strong> Ketikkan nomor faktur/supplier (contoh: <em>"Faktur Supplier ABC No. 892"</em>).</li>
        <li>Klik <span class="btn btn-primary">Simpan penerimaan</span>. Saldo stok bahan otomatis bertambah saat itu juga.</li>
      </ol>
    </div>

    <div class="card">
      <div class="card-title">9.2 Koreksi Stok, Penyesuaian & Stock Opname Fisik</div>
      <p style="margin: 0 0 6px; font-size: 8.5pt;">Klik nama bahan di tabel ➔ klik tombol <span class="btn btn-secondary">Koreksi stok</span>. Pilih jenis koreksi:</p>
      <div class="grid-3">
        <div style="background: #ffffff; padding: 6px 8px; border-radius: 5px; border: 1px solid var(--line);">
          <strong>🗑️ Bahan terbuang (Waste):</strong>
          <p style="margin: 3px 0 0; font-size: 7.5pt; color: var(--muted);">Catat bahan basi, tumpah saat operasional, atau expired agar tidak dihitung hilang.</p>
        </div>
        <div style="background: #ffffff; padding: 6px 8px; border-radius: 5px; border: 1px solid var(--line);">
          <strong>📋 Stok opname (Count):</strong>
          <p style="margin: 3px 0 0; font-size: 7.5pt; color: var(--muted);">Ketik hasil hitung fisik nyata di rak/kulkas. Sistem otomatis menghitung selisih (+/-).</p>
        </div>
        <div style="background: #ffffff; padding: 6px 8px; border-radius: 5px; border: 1px solid var(--line);">
          <strong>⚖️ Penyesuaian (+ / −):</strong>
          <p style="margin: 3px 0 0; font-size: 7.5pt; color: var(--muted);">Koreksi manual saldo stok dengan catatan alasan yang jelas untuk audit.</p>
        </div>
      </div>
      <div class="tip-box">
        <strong>Auto-Deduct Otomatis:</strong> Anda tidak perlu mengurangi stok manual setelah menjual kopi atau makanan. Setiap kali pesanan lunas di kasir, bahan baku di resep langsung terpotong otomatis dari persediaan!
      </div>
    </div>

    <!-- Footer Halaman 4 -->
    <div class="doc-footer">
      <span>Posmivo Signature POS · Panduan Operasional Kedai</span>
      <span>Halaman 4 dari 6</span>
    </div>
  </div>


  <!-- ==================== HALAMAN 5 ==================== -->
  <div class="page">
    <div class="page-header-mini">
      <span><img class="logo-mini" src="${logoDataUri}"> <strong>POSMIVO SIGNATURE</strong> · Panduan Pelatihan Kasir</span>
      <span>Tugas 10 & 11: Menu, Kategori, Resep HPP & Varian</span>
    </div>

    <!-- TUGAS 10 -->
    <div class="section-title">
      <span class="section-badge">TUGAS 10</span>
      Mengelola Kategori Menu & Menambah Produk Baru
    </div>

    <div class="card">
      <div class="card-title">10.1 Cara Menambah & Mengatur Kategori Menu</div>
      <ol class="steps">
        <li>Masuk ke menu samping ➔ klik <strong>Menu & resep</strong>.</li>
        <li>Di bagian atas, klik tombol <span class="btn btn-secondary">Kelola kategori</span>.</li>
        <li><strong>Tambah Kategori Baru:</strong> Ketikkan nama kategori baru pada kolom input (contoh: <em>"Specialty Tea"</em>, <em>"Artisan Pastry"</em>, <em>"Breakfast Set"</em>) ➔ klik tombol simpan/tambah.</li>
        <li><strong>Ubah Nama / Hapus Kategori:</strong> Pada daftar kategori di bawahnya, klik <strong>Edit</strong> untuk mengganti nama, atau klik <strong>Hapus</strong> jika kategori tidak dipakai lagi (menghapus kategori tidak menghapus menu di dalamnya).</li>
        <li>Kategori yang aktif otomatis tampil sebagai <strong>Chip Selector</strong> cepat di halaman kasir dan filter katalog.</li>
      </ol>
    </div>

    <div class="card">
      <div class="card-title">10.2 Cara Menambah Menu Baru (Produk Katalog)</div>
      <ol class="steps">
        <li>Di halaman <strong>Menu & resep</strong>, klik tombol utama <span class="btn btn-primary">Tambah menu</span> (atau klik nama menu di tabel untuk edit).</li>
        <li><strong>Nama menu:</strong> Tuliskan nama produk secara menarik (contoh: <em>Butterscotch Sea Salt Latte</em>).</li>
        <li><strong>Harga (Rp):</strong> Masukkan harga jual resmi yang akan dibayar oleh pelanggan (contoh: <code>35000</code>).</li>
        <li><strong>Kategori:</strong> Pilih kategori yang sesuai dari dropdown (misal: <em>Ice/Hot Coffee</em>).</li>
        <li><strong>Status:</strong> Pilih <strong>Aktif</strong> agar langsung bisa dipesan di kasir, atau <em>Arsip</em> jika produk sedang off-season.</li>
        <li><strong>Foto Produk (Auto-Compress):</strong> Klik area foto ➔ pilih gambar makanan/minuman dari perangkat. Sistem Posmivo secara otomatis mengompresi gambar tanpa mengurangi ketajaman, sehingga layar kasir tetap super cepat.</li>
        <li>Klik <span class="btn btn-primary">Simpan menu</span>. SKU produk dibuat otomatis oleh sistem.</li>
      </ol>
    </div>

    <!-- TUGAS 11 -->
    <div class="section-title">
      <span class="section-badge">TUGAS 11</span>
      Formulasi Resep Bahan Baku (HPP) & Pilihan Varian (Add-on)
    </div>

    <div class="card">
      <div class="card-title">11.1 Mengatur Resep Bahan Baku per Porsi (Recipe Formulation)</div>
      <p style="margin: 0 0 6px; font-size: 8.5pt;">Resep menghubungkan menu jual dengan bahan baku persediaan untuk pemotongan stok otomatis dan perhitungan HPP:</p>
      <ol class="steps">
        <li>Pada baris menu di tabel, klik tombol <span class="btn btn-secondary">Resep</span>.</li>
        <li>Pilih bahan baku dari persediaan (contoh: <em>Biji Kopi House Blend</em>) dan masukkan takaran per porsi (contoh: <code>18</code> gram).</li>
        <li>Klik tombol <em>Tambah bahan resep</em> untuk menambahkan bahan berikutnya:
          <ul>
            <li>Fresh Milk: <code>150</code> ml</li>
            <li>Sirup Butterscotch: <code>20</code> ml</li>
            <li>Paper Cup 8oz: <code>1</code> pcs</li>
          </ul>
        </li>
        <li><strong>Estimasi HPP (Harga Pokok Penjualan):</strong> Sistem otomatis menghitung total biaya bahan modal per porsi berdasarkan harga beli bahan di inventaris.</li>
        <li>Klik <span class="btn btn-primary">Simpan resep</span>. Setiap transaksi menu ini lunas, semua bahan di atas otomatis berkurang!</li>
      </ol>
    </div>

    <div class="card">
      <div class="card-title">11.2 Mengatur Pilihan Tambahan & Varian (Options & Modifiers)</div>
      <p style="margin: 0 0 6px; font-size: 8.5pt;">Gunakan untuk opsi rasa, ukuran cup, atau topping tambahan:</p>
      <ol class="steps">
        <li>Pada baris menu di tabel, klik tombol <span class="btn btn-secondary">Opsi</span>.</li>
        <li>Masukkan nama pilihan (contoh: <em>"Extra Shot Espresso"</em>, <em>"Ganti Oat Milk"</em>, <em>"Less Sugar"</em>).</li>
        <li>Tentukan tambahan harga (Rp) (contoh: <code>5000</code> untuk Extra Shot, atau <code>0</code> jika tanpa biaya tambahan).</li>
        <li><strong>Tautkan Bahan Baku (Opsional):</strong> Bila opsi ini memakai bahan tambahan, pilih bahan dan takarannya (contoh: Extra Shot memakai <code>9</code> gram Biji Kopi). Bahan ini akan ikut terpotong saat pelanggan memilih opsi tersebut di kasir!</li>
      </ol>
      <div class="tip-box">
        <strong>Pengaturan Tiket Produksi:</strong> Agar kategori menu baru dicetak ke printer yang tepat (Bar vs Dapur), masuk ke menu <strong>Pengaturan</strong> ➔ di bagian <em>"Kategori untuk tiket produksi"</em>, centang printer tujuan untuk kategori tersebut.
      </div>
    </div>

    <!-- Footer Halaman 5 -->
    <div class="doc-footer">
      <span>Posmivo Signature POS · Panduan Operasional Kedai</span>
      <span>Halaman 5 dari 6</span>
    </div>
  </div>


  <!-- ==================== HALAMAN 6 ==================== -->
  <div class="page">
    <div class="page-header-mini">
      <span><img class="logo-mini" src="${logoDataUri}"> <strong>POSMIVO SIGNATURE</strong> · Panduan Pelatihan Kasir</span>
      <span>Tugas 12, 13 & 14: Tutup Shift, Rekonsiliasi & Bantuan</span>
    </div>

    <!-- TUGAS 12 -->
    <div class="section-title">
      <span class="section-badge">TUGAS 12</span>
      Prosedur Darurat: Transaksi Tanpa Internet (Offline Mode)
    </div>

    <div class="card">
      <div class="card-title">Apa yang Harus Dilakukan Saat Internet Kedai Mati?</div>
      <div class="success-box">
        <strong>Aplikasi Posmivo POS Dilengkapi Fitur Full Offline Mode:</strong> Operasional kasir TIDAK AKAN BERHENTI meskipun koneksi Wi-Fi kedai mati mendadak!
      </div>
      <ol class="steps">
        <li>Indikator status di kanan atas akan berubah warna menjadi kuning bertuliskan <strong>"Offline (X antrean)"</strong>.</li>
        <li><strong>Tetap Layani Pelanggan Normal:</strong> Anda tetap bisa membuat pesanan, simpan tagihan, terima tunai, dan cetak struk bluetooth.</li>
        <li><strong>PENTING:</strong> <u>JANGAN logout akun</u> dan <u>JANGAN bersihkan riwayat (clear cache) browser</u> saat offline.</li>
        <li><strong>Saat Internet Kembali Nyala:</strong> Sistem secara otomatis mengirim seluruh antrean transaksi lokal ke cloud server (Auto-Sync). Indikator akan kembali hijau <span class="badge-pill badge-success">● Terhubung</span>.</li>
      </ol>
    </div>

    <!-- TUGAS 13 -->
    <div class="section-title">
      <span class="section-badge">TUGAS 13</span>
      Prosedur Tutup Shift Kasir & Rekonsiliasi Kas (Closing SOP)
    </div>

    <div class="card">
      <div class="card-title">Langkah Rekonsiliasi Uang Fisik Laci Kasir</div>
      <ol class="steps">
        <li><strong>Pastikan Tidak Ada Tagihan Menggantung:</strong> Buka tab <em>Tagihan aktif</em>, pastikan semua meja sudah dibayar atau diselesaikan.</li>
        <li><strong>Masuk ke Menu Shift & Kas:</strong> Buka menu samping ➔ klik <strong>Shift & kas</strong>.</li>
        <li><strong>Klik Tutup Shift:</strong> Di kanan atas layar, tekan tombol utama <span class="btn btn-primary">Tutup shift</span>.</li>
        <li><strong>Hitung Fisik Uang Laci Kasir:</strong> Keluarkan seluruh uang kertas dan koin di laci kasir, lalu hitung totalnya secara teliti.</li>
        <li><strong>Masukkan Kas Aktual:</strong> Ketikkan total uang fisik hasil hitungan ke kolom <strong>Kas aktual</strong>.</li>
        <li><strong>Verifikasi Selisih Kas:</strong> Periksa baris <strong>Selisih</strong>:
          <ul>
            <li>Jika <strong>Rp 0 (Seimbang)</strong>: Pembukuan kasir Anda sempurna!</li>
            <li>Jika ada selisih minus/plus: Cek kembali apakah ada nota kas keluar (beli es/galon) yang lupa dicatat.</li>
          </ul>
        </li>
        <li><strong>Cetak Struk Rekap:</strong> Klik <span class="btn btn-secondary">Cetak rekap</span> untuk mencetak bukti serah terima shift sebagai arsip fisik owner/manajer.</li>
      </ol>
    </div>

    <!-- TUGAS 14 -->
    <div class="section-title">
      <span class="section-badge">TUGAS 14</span>
      Troubleshooting Kasir & Pembatalan Pesanan (Void)
    </div>

    <div class="card">
      <div class="card-title">Solusi Kendala Lapangan & Pembatalan Pesanan</div>
      <div class="grid-2">
        <div style="background: #ffffff; padding: 6px 8px; border-radius: 5px; border: 1px solid var(--line);">
          <strong>🖨️ Printer Macet / Kertas Habis:</strong>
          <p style="margin: 2px 0 0; font-size: 7.5pt; color: var(--muted);">Buka penutup printer, pasang roll kertas baru dengan posisi menghadap ke atas. Di aplikasi buka <em>Pesanan</em> ➔ klik <em>Cetak struk</em>.</p>
        </div>
        <div style="background: #ffffff; padding: 6px 8px; border-radius: 5px; border: 1px solid var(--line);">
          <strong>🚫 Pembatalan Pesanan (Void / Batal):</strong>
          <p style="margin: 2px 0 0; font-size: 7.5pt; color: var(--muted);">Buka detail pesanan ➔ klik <em>Batalkan / kembalikan uang</em> ➔ pilih alasan pembatalan. Hak akses kasir/manajer diatur di Tim & Akses.</p>
        </div>
      </div>
    </div>

    <!-- Lembar Tanda Tangan Pelatihan -->
    <div class="card" style="margin-bottom: 0;">
      <div class="card-title" style="margin-bottom: 3px;">Lembar Verifikasi & Persetujuan Pelatihan SOP Kasir</div>
      <div class="sign-grid">
        <div class="sign-box">
          <strong>KASIR / PESERTA</strong>
          <div class="sign-space"></div>
          <div>( .................................................. )</div>
          <span style="color: var(--muted); font-size: 7pt;">Tanda Tangan & Nama Terang</span>
        </div>
        <div class="sign-box">
          <strong>TRAINER / HEAD BAR</strong>
          <div class="sign-space"></div>
          <div>( .................................................. )</div>
          <span style="color: var(--muted); font-size: 7pt;">Tanda Tangan & Nama Terang</span>
        </div>
        <div class="sign-box">
          <strong>OUTLET MANAGER / OWNER</strong>
          <div class="sign-space"></div>
          <div>( .................................................. )</div>
          <span style="color: var(--muted); font-size: 7pt;">Tanggal Disahkan: ___ / ___ / 2026</span>
        </div>
      </div>
    </div>

    <!-- Footer Halaman 6 -->
    <div class="doc-footer">
      <span>Posmivo Signature POS · Panduan Operasional Kedai</span>
      <span>Halaman 6 dari 6</span>
    </div>
  </div>

</body>
</html>
`;

const htmlPath = path.join(rootDir, 'scripts/manual-book.html');
const pdfPath = path.join(rootDir, 'MANUAL_BOOK_POSMIVO_POS.pdf');
const publicPdfPath = path.join(rootDir, 'apps/web/public/images/MANUAL_BOOK_POSMIVO_POS.pdf');
const docsPdfPath = path.join(rootDir, 'apps/web/public/docs/MANUAL_BOOK_POSMIVO_POS.pdf');

fs.writeFileSync(htmlPath, htmlContent, 'utf-8');
console.log('HTML manual book written to:', htmlPath);

const chromePath = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

if (fs.existsSync(chromePath)) {
  console.log('Generating PDF via Google Chrome headless...');
  const cmd = `"${chromePath}" --headless=new --disable-gpu --no-pdf-header-footer --print-to-pdf="${pdfPath}" "${htmlPath}"`;
  execSync(cmd, { stdio: 'inherit' });
  console.log('PDF successfully generated at:', pdfPath);

  fs.copyFileSync(pdfPath, publicPdfPath);
  fs.copyFileSync(pdfPath, docsPdfPath);
  console.log('PDF copied to public web images and docs directories.');
} else {
  console.error('Chrome executable not found at:', chromePath);
}
