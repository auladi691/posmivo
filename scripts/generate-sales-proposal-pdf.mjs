import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const logoPath = path.join(rootDir, 'apps/web/public/images/halmit-logo.png');
let logoDataUri = '';
if (fs.existsSync(logoPath)) {
  const logoBase64 = fs.readFileSync(logoPath).toString('base64');
  logoDataUri = `data:image/png;base64,${logoBase64}`;
}

const htmlContent = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>Proposal Implementasi & Lisensi POS Coffee & Resto</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 12mm 14mm 13mm 14mm;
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
      color: #1a201c;
      background: #ffffff;
      font-size: 9pt;
      line-height: 1.4;
    }

    :root {
      --primary: #294b38;
      --primary-dark: #1b3326;
      --primary-soft: #edf3ef;
      --primary-border: #b8c7bc;
      --ink: #19201b;
      --muted: #57655b;
      --line: #e2e8e3;
      --card-bg: #f9fbf9;
      --card-border: #d4ded6;
      --gold: #856404;
      --gold-soft: #fff9e6;
      --gold-border: #ffeeba;
      --success: #15803d;
      --success-soft: #f0fdf4;
    }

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

    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 2px solid var(--primary);
      padding-bottom: 10px;
      margin-bottom: 12px;
    }
    .brand-group {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .logo {
      width: 44px;
      height: 44px;
      border-radius: 8px;
      border: 1px solid var(--primary-border);
      object-fit: cover;
    }
    .title h1 {
      margin: 0;
      font-size: 14pt;
      font-weight: 800;
      color: var(--primary);
      letter-spacing: -0.02em;
      line-height: 1.15;
    }
    .title p {
      margin: 2px 0 0;
      font-size: 8.5pt;
      color: var(--muted);
      font-weight: 500;
    }
    .meta-box {
      text-align: right;
      font-size: 8pt;
      color: var(--muted);
    }
    .meta-box strong {
      display: block;
      color: var(--primary);
      font-size: 9.5pt;
    }

    .page-mini-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid var(--line);
      padding-bottom: 6px;
      margin-bottom: 12px;
      font-size: 8pt;
      color: var(--muted);
    }

    .footer {
      margin-top: auto;
      border-top: 1px solid var(--line);
      padding-top: 6px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 7.5pt;
      color: var(--muted);
    }

    .section-h {
      font-size: 10.5pt;
      font-weight: 700;
      color: var(--primary);
      margin: 8px 0 5px 0;
      display: flex;
      align-items: center;
      gap: 6px;
      border-left: 3.5px solid var(--primary);
      padding-left: 7px;
    }
    .badge {
      font-size: 7pt;
      font-weight: 700;
      background: var(--primary-soft);
      color: var(--primary);
      padding: 1.5px 6px;
      border-radius: 4px;
      text-transform: uppercase;
    }

    .card {
      background: var(--card-bg);
      border: 1px solid var(--card-border);
      border-radius: 6px;
      padding: 8px 10px;
      margin-bottom: 8px;
    }
    .card-title {
      font-size: 9pt;
      font-weight: 700;
      color: var(--ink);
      margin-bottom: 4px;
    }

    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }

    table.data-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 8pt;
      margin-top: 4px;
    }
    table.data-table th {
      background: var(--primary-soft);
      color: var(--primary);
      font-weight: 700;
      text-align: left;
      padding: 5px 7px;
      border: 1px solid var(--card-border);
    }
    table.data-table td {
      padding: 4.5px 7px;
      border: 1px solid var(--card-border);
      background: #ffffff;
      vertical-align: top;
      line-height: 1.35;
    }
    table.data-table tr:nth-child(even) td {
      background: #fafbfa;
    }

    .price-highlight {
      background: #ffffff;
      border: 1.5px solid var(--primary);
      border-radius: 6px;
      padding: 8px 10px;
      position: relative;
    }
    .price-highlight.recommended {
      background: var(--primary-soft);
      border-color: var(--primary);
    }
    .ribbon {
      position: absolute;
      top: -9px;
      right: 10px;
      background: var(--primary);
      color: #ffffff;
      font-size: 6.5pt;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 10px;
      letter-spacing: 0.04em;
    }

    .tip-box {
      background: var(--primary-soft);
      border-left: 3px solid var(--primary);
      border-radius: 0 5px 5px 0;
      padding: 5px 8px;
      font-size: 8pt;
      color: var(--primary);
      margin-top: 5px;
      line-height: 1.35;
    }
    .alert-box {
      background: var(--gold-soft);
      border-left: 3px solid var(--gold);
      border-radius: 0 5px 5px 0;
      padding: 5px 8px;
      font-size: 8pt;
      color: #634a00;
      margin-top: 5px;
      line-height: 1.35;
    }

    .sign-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 10px;
    }
    .sign-table td {
      border: 1px dashed var(--primary-border);
      background: #ffffff;
      padding: 10px;
      text-align: center;
      font-size: 8pt;
      width: 50%;
    }
    .sign-space {
      height: 48px;
    }
  </style>
</head>
<body>

  <!-- ==================== HALAMAN 1 ==================== -->
  <div class="page">
    <div class="header">
      <div class="brand-group">
        ${logoDataUri ? `<img class="logo" src="${logoDataUri}" alt="Logo">` : ''}
        <div class="title">
          <h1>PROPOSAL LISENSI & IMPLEMENTASI POS</h1>
          <p>Sistem Kasir, Tiket Dapur/Bar & Manajemen Inventaris Resep</p>
        </div>
      </div>
      <div class="meta-box">
        <strong>DOKUMEN PENAWARAN RESMI</strong>
        <span>Ref: PROP-POS/2026/11/001</span>
      </div>
    </div>

    <div class="card" style="margin-bottom: 8px;">
      <table style="width: 100%; font-size: 8pt; border: none;">
        <tr>
          <td style="width: 50%; border: none; padding: 0;">
            <strong>Ditujukan Kepada:</strong> Halmit Coffee & Resto (Client)<br>
            <strong>Alamat:</strong> Jl. Operasional No. 43, Jawa Barat
          </td>
          <td style="width: 50%; border: none; padding: 0; text-align: right;">
            <strong>Penyedia Solusi:</strong> Pengembang Sistem POS<br>
            <strong>Masa Berlaku:</strong> 14 hari sejak diterbitkan
          </td>
        </tr>
      </table>
    </div>

    <div class="section-h">
      <span class="badge">PILIHAN MODEL</span>
      2 Skema Penawaran Lisensi & Biaya
    </div>

    <div class="grid-2">
      <!-- MODEL A -->
      <div class="price-highlight recommended">
        <div class="ribbon">REKOMENDASI TERBAIK ⭐⭐⭐</div>
        <div style="font-size: 8pt; font-weight: 700; color: var(--primary);">MODEL A: BELI PUTUS (LIFETIME)</div>
        <div style="font-size: 15pt; font-weight: 800; color: var(--primary); margin: 3px 0;">Rp 3.000.000</div>
        <div style="font-size: 7.5pt; color: var(--muted); margin-bottom: 6px;">Sekali bayar untuk penggunaan seumur hidup (1 Outlet)</div>
        <ul style="margin: 0; padding-left: 14px; font-size: 7.5pt; line-height: 1.4;">
          <li><strong>Bebas biaya langganan bulanan/tahunan selamanya.</strong></li>
          <li>Hak penggunaan penuh tanpa batas waktu pada versi rilis.</li>
          <li>Sudah termasuk modul lengkap: Kasir, Meja, Resep & Dapur.</li>
          <li><strong>Garansi bug 30 hari</strong> & hak <strong>5x revisi fitur</strong> minor.</li>
          <li><strong>Skema aman:</strong> 50% di awal, 50% setelah garansi 30 hari selesai.</li>
        </ul>
      </div>

      <!-- MODEL B -->
      <div class="price-highlight">
        <div style="font-size: 8pt; font-weight: 700; color: var(--muted);">MODEL B: SEWA TAHUNAN (SUBSCRIPTION)</div>
        <div style="font-size: 15pt; font-weight: 800; color: var(--ink); margin: 3px 0;">Rp 1.800.000 <span style="font-size: 8pt; font-weight: 500;">/ tahun</span></div>
        <div style="font-size: 7.5pt; color: var(--muted); margin-bottom: 6px;">Setara hanya ~Rp 150.000 / bulan (Jauh di bawah Moka POS)</div>
        <ul style="margin: 0; padding-left: 14px; font-size: 7.5pt; line-height: 1.4;">
          <li>Cocok untuk fleksibilitas jangka pendek.</li>
          <li>Harga jauh lebih terjangkau dibanding Moka POS (~Rp 4jt+/thn).</li>
          <li>Semua modul premium sudah terbuka tanpa biaya add-on tersembunyi.</li>
          <li>Diperpanjang setiap 12 bulan operasional.</li>
          <li>Pembayaran penuh 100% di awal periode tahunan.</li>
        </ul>
      </div>
    </div>

    <div class="tip-box">
      <strong>Saran Rekomendasi Jangka Panjang:</strong><br>
      <em>"Pilihan paling tenang dan hemat adalah mengambil <strong>Model Beli Putus Rp 3.000.000</strong>. Anda tidak akan dibebani biaya sewa rutin tiap tahun, dan dalam 1 tahun pertama saja biayanya sudah jauh lebih hemat daripada menyewa Moka POS."</em>
    </div>

    <div class="section-h">
      <span class="badge">SIMULASI ROI</span>
      Perbandingan Biaya Nyata vs Moka POS (3 Tahun Operasional)
    </div>

    <table class="data-table">
      <thead>
        <tr>
          <th style="width: 25%;">Periode Waktu</th>
          <th style="width: 25%;">Sistem Kami (Beli Putus)</th>
          <th style="width: 25%;">Sistem Kami (Sewa Tahunan)</th>
          <th style="width: 25%;">Moka POS (Paket + Add-on)*</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>Tahun ke-1</strong></td>
          <td><strong>Rp 3.000.000</strong></td>
          <td>Rp 1.800.000</td>
          <td>~Rp 4.200.000</td>
        </tr>
        <tr>
          <td><strong>Tahun ke-2</strong></td>
          <td><strong>Rp 0 (GRATIS)</strong></td>
          <td>Rp 1.800.000</td>
          <td>~Rp 4.200.000</td>
        </tr>
        <tr>
          <td><strong>Tahun ke-3</strong></td>
          <td><strong>Rp 0 (GRATIS)</strong></td>
          <td>Rp 1.800.000</td>
          <td>~Rp 4.200.000</td>
        </tr>
        <tr style="background: var(--primary-soft); font-weight: 700;">
          <td>Total Biaya 3 Tahun</td>
          <td><strong style="color: var(--primary);">Rp 3.000.000</strong></td>
          <td>Rp 5.400.000</td>
          <td style="color: #991b1b;">~Rp 12.600.000+</td>
        </tr>
        <tr>
          <td><strong>Total Efisiensi</strong></td>
          <td><strong style="color: var(--success);">HEMAT Rp 9.600.000+</strong></td>
          <td>HEMAT Rp 7.200.000</td>
          <td>Biaya sewa terus berjalan</td>
        </tr>
      </tbody>
    </table>
    <div style="font-size: 7pt; color: var(--muted); margin-top: 2px;">
      *Moka POS mengenakan langganan Rp 299rb/bln (~Rp 3,6jt/thn) belum termasuk add-on inventaris bahan resep & table management yang totalnya mencapai ~Rp 4,2jt - 5,5jt per tahun.
    </div>

    <div class="footer">
      <span>Proposal Penawaran & Lisensi POS Coffee & Resto</span>
      <span>Halaman 1 dari 3</span>
    </div>
  </div>


  <!-- ==================== HALAMAN 2 ==================== -->
  <div class="page">
    <div class="page-mini-header">
      <span><strong>PROPOSAL PENAWARAN POS</strong> · Halmit Coffee & Resto</span>
      <span>Cakupan Fitur & Ruang Lingkup Sistem</span>
    </div>

    <div class="section-h">
      <span class="badge">FITUR LENGKAP</span>
      Seluruh Modul Termasuk Tanpa Biaya Tambahan
    </div>

    <table class="data-table">
      <thead>
        <tr>
          <th style="width: 25%;">Area Operasional</th>
          <th style="width: 75%;">Rincian Fitur & Keunggulan Nyata</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>Kasir & Pemesanan</strong></td>
          <td>
            • <strong>Dine-in (Makan di Sini):</strong> Manajemen Meja 1–15, jumlah tamu & nama pelanggan.<br>
            • <strong>Takeaway (Bawa Pulang):</strong> Cetak nama pelanggan di struk & cup.<br>
            • <strong>Open Bill (Simpan Tagihan):</strong> Tamu pesan dulu bayar nanti; pesanan langsung terkirim ke dapur.<br>
            • <strong>Catatan Item Khusus:</strong> Kustomisasi per porsi (<em>"Less Ice, no sugar"</em>, <em>"Pedas sedang"</em>).<br>
            • <strong>Diskon Fleksibel:</strong> Promo persentase (%) atau potongan rupiah (Rp) per transaksi.
          </td>
        </tr>
        <tr>
          <td><strong>Pembayaran & Split Bill</strong></td>
          <td>
            • <strong>Tunai (Cash):</strong> Shortcut nominal cepat & kalkulasi kembalian otomatis.<br>
            • <strong>QRIS & EDC:</strong> Tampilan QRIS statis resmi di layar tablet & pencatatan nomor referensi EDC.<br>
            • <strong>Split Bill (Bagi Tagihan):</strong> Fleksibel bagi per item belanja, bagi rata rombongan, atau cicil per nominal. Struk cetak terpisah per pembayaran.
          </td>
        </tr>
        <tr>
          <td><strong>Kitchen & Bar Routing</strong></td>
          <td>
            • <strong>Pemisahan Tiket Otomatis:</strong> Printer Bar otomatis mencetak pesanan minuman, Printer Dapur mencetak pesanan makanan.<br>
            • <strong>Monitoring Meja Aktif:</strong> Fitur <em>Pindah Meja</em> dan <em>Gabung Tagihan (Merge Bills)</em>.<br>
            • <strong>Status Pesanan:</strong> Memantau tahapan <em>Menunggu ➔ Disiapkan ➔ Siap Diambil</em>.
          </td>
        </tr>
        <tr>
          <td><strong>Persediaan & Resep HPP</strong></td>
          <td>
            • <strong>Standar Satuan Presisi:</strong> Mendukung gram (<code>g</code>), mililiter (<code>ml</code>), dan buah (<code>pcs</code>).<br>
            • <strong>Formulasi Resep per Porsi:</strong> Hitung estimasi HPP (Harga Pokok Penjualan) modal bahan otomatis.<br>
            • <strong>Auto-Deduct Otomatis:</strong> Stok bahan baku di gudang/bar langsung terpotong saat transaksi kasir lunas.<br>
            • <strong>Stok Masuk & Opname:</strong> Catat restock supplier, bahan terbuang (<em>Waste</em>), dan hitung fisik berkala.
          </td>
        </tr>
        <tr>
          <td><strong>Shift Kasir & Petty Cash</strong></td>
          <td>
            • <strong>Kas Awal (Float Cash):</strong> Input modal laci saat buka shift kasir.<br>
            • <strong>Kas Masuk / Keluar:</strong> Catat belanja darurat laci kasir (beli es batu kristal, gas elpiji, air galon).<br>
            • <strong>Rekonsiliasi Kas:</strong> Pencocokan fisik uang laci vs sistem (target selisih Rp 0) & cetak struk rekap.
          </td>
        </tr>
        <tr>
          <td><strong>Kehandalan & Keamanan</strong></td>
          <td>
            • <strong>Full Offline Mode:</strong> Kasir tetap bisa melayani dan cetak struk saat Wi-Fi kedai mati mendadak; data otomatis tersinkronisasi (<em>Auto-Sync</em>) begitu internet kembali aktif.<br>
            • <strong>Akses Multi-Peran:</strong> Login 4-digit PIN terpisah untuk <em>Kasir</em>, <em>Manajer</em>, dan <em>Owner</em>.
          </td>
        </tr>
      </tbody>
    </table>

    <div class="section-h" style="margin-top: 10px;">
      <span class="badge">KEBIJAKAN LISENSI</span>
      Kepemilikan Data & Hak Penggunaan
    </div>

    <div class="card" style="margin-bottom: 0;">
      <p style="margin: 0; font-size: 7.8pt; line-height: 1.4; color: var(--muted);">
        <strong>Kepemilikan Data:</strong> Seluruh data transaksi, pelanggan, menu, resep, dan laporan finansial kedai adalah 100% milik Client. Client memiliki hak ekspor penuh sewaktu-waktu.<br>
        <strong>Lisensi Penggunaan:</strong> Client diberikan hak lisensi penggunaan permanen untuk 1 outlet operasional. Lisensi tidak dapat disublisensikan atau dijual kembali ke pihak lain.<br>
        <strong>Source Code:</strong> Hak cipta produk dan source code dasar tetap milik Penyedia.
      </p>
    </div>

    <div class="footer">
      <span>Proposal Penawaran & Lisensi POS Coffee & Resto</span>
      <span>Halaman 2 dari 3</span>
    </div>
  </div>


  <!-- ==================== HALAMAN 3 ==================== -->
  <div class="page">
    <div class="page-mini-header">
      <span><strong>PROPOSAL PENAWARAN POS</strong> · Halmit Coffee & Resto</span>
      <span>Ketentuan Layanan & Lembar Kesepakatan</span>
    </div>

    <div class="section-h">
      <span class="badge">SYARAT & KETENTUAN</span>
      Ketentuan Garansi, Revisi, Server & Pembayaran
    </div>

    <table class="data-table">
      <thead>
        <tr>
          <th style="width: 25%;">Ketentuan</th>
          <th style="width: 75%;">Penjelasan & Batasan Kerjasama</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>🛡️ Garansi Bug 30 Hari</strong></td>
          <td>Penyedia memberikan jaminan perbaikan bug dan error pemrograman selama <strong>30 (tiga puluh) hari kalender</strong> terhitung sejak tanggal Berita Acara Serah Terima (BAST). Error fungsi yang tidak sesuai kesepakatan diperbaiki tanpa biaya tambahan.</td>
        </tr>
        <tr>
          <td><strong>✏️ Revisi Fitur (5x Revisi)</strong></td>
          <td>Klien memiliki hak hingga <strong>5 (lima) kali putaran revisi minor/penyesuaian</strong> setelah deal. Mencakup penyesuaian label nama, penataan tombol, format struk printer, warna tema identitas, dan konfigurasi alur kerja kedai.</td>
        </tr>
        <tr>
          <td><strong>🌐 Server & Domain</strong></td>
          <td>Biaya sewa cloud VPS dan nama domain internet <strong>ditanggung oleh Klien</strong>. Penyedia memberikan <strong>bantuan instalasi, setup server, database, dan sertifikat keamanan SSL/HTTPS gratis</strong> pada saat implementasi.</td>
        </tr>
        <tr>
          <td><strong>🚀 Fitur Baru Terpisah</strong></td>
          <td>Permintaan penambahan fitur di luar ruang lingkup (misal integrasi kurir delivery online, loyalty poin advance, multi-cabang terpusat) akan dihitung melalui penawaran add-on terpisah sesuai estimasi pengerjaan.</td>
        </tr>
        <tr>
          <td><strong>🤝 Skema Pembayaran 50:50<br>(Aman bagi Klien)</strong></td>
          <td>
            • <strong>Termin 1 (50% DP):</strong> Rp 1.500.000 saat proposal disetujui & mulai pengerjaan/setup.<br>
            • <strong>Termin 2 (50% Pelunasan):</strong> Rp 1.500.000 dibayarkan <strong>setelah masa garansi bug 30 hari selesai</strong>.<br>
            <em>(Memberikan rasa aman maksimal bahwa sistem terbukti stabil digunakan dalam operasional riil).</em>
          </td>
        </tr>
      </tbody>
    </table>

    <div class="section-h" style="margin-top: 10px;">
      <span class="badge">ALUR PENERIMAAN</span>
      Tahapan Kerja Implementasi
    </div>

    <div class="card" style="margin-bottom: 8px;">
      <div style="font-size: 7.8pt; line-height: 1.45;">
        <strong>1. Konfirmasi Deal & DP 50%:</strong> Pembayaran uang muka Rp 1.500.000 dan pengumpulan data menu/resep.<br>
        <strong>2. Konfigurasi & Pairing:</strong> Setup server, input data awal, dan uji coba printer bluetooth/LAN di lokasi.<br>
        <strong>3. Pelatihan & UAT:</strong> Sesi pelatihan operasional kasir & penandatanganan Berita Acara Serah Terima (BAST).<br>
        <strong>4. Masa Garansi 30 Hari:</strong> Pendampingan operasional langsung & penyelesaian 5x revisi fitur bila ada.<br>
        <strong>5. Pelunasan 50%:</strong> Pembayaran sisa tagihan Rp 1.500.000 setelah garansi 30 hari tuntas dengan sukses.
      </div>
    </div>

    <div class="section-h">
      <span class="badge">PERSETUJUAN</span>
      Lembar Pengesahan Kerjasama
    </div>

    <table class="sign-table">
      <tr>
        <td>
          <strong>PIHAK PENYEDIA</strong>
          <div class="sign-space"></div>
          <div>( ............................................................ )</div>
          <span style="color: var(--muted); font-size: 7pt;">Tanggal: _____ / _____ / 2026</span>
        </td>
        <td>
          <strong>PIHAK KLIEN (PEMILIK USAHA)</strong>
          <div class="sign-space"></div>
          <div>( ............................................................ )</div>
          <span style="color: var(--muted); font-size: 7pt;">Tanggal: _____ / _____ / 2026</span>
        </td>
      </tr>
    </table>

    <div class="footer">
      <span>Proposal Penawaran & Lisensi POS Coffee & Resto</span>
      <span>Halaman 3 dari 3</span>
    </div>
  </div>

</body>
</html>
`;

const htmlPath = path.join(rootDir, 'scripts/proposal-penjualan.html');
const pdfPath = path.join(rootDir, 'PROPOSAL_PENJUALAN_POS.pdf');
const docsPdfPath = path.join(rootDir, 'docs/penjualan/PROPOSAL_PENJUALAN_POS.pdf');
const publicPdfPath = path.join(rootDir, 'apps/web/public/images/PROPOSAL_PENJUALAN_POS.pdf');

fs.writeFileSync(htmlPath, htmlContent, 'utf-8');
console.log('HTML proposal written to:', htmlPath);

const chromePath = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

if (fs.existsSync(chromePath)) {
  console.log('Generating PDF via Google Chrome headless...');
  const cmd = `"${chromePath}" --headless=new --disable-gpu --no-pdf-header-footer --print-to-pdf="${pdfPath}" "${htmlPath}"`;
  execSync(cmd, { stdio: 'inherit' });
  console.log('PDF successfully generated at:', pdfPath);

  fs.copyFileSync(pdfPath, docsPdfPath);
  fs.copyFileSync(pdfPath, publicPdfPath);
  console.log('PDF copied to docs and web public directories.');
} else {
  console.error('Chrome executable not found at:', chromePath);
}
