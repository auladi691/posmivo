import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createDatabase } from '../packages/database/dist/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL is required');

const logoPath = path.join(rootDir, 'apps/web/public/images/posmivo-logo.png');
let logoDataUri = '';
if (fs.existsSync(logoPath)) {
  const logoBase64 = fs.readFileSync(logoPath).toString('base64');
  logoDataUri = `data:image/png;base64,${logoBase64}`;
}

async function generateReport() {
  console.log(`Connecting to database: ${databaseUrl.replace(/:[^:@]+@/, ':***@')}`);
  const { client: sql, close } = createDatabase(databaseUrl);

  try {
    // 1. Ambil data organisasi & outlet
    const [org] = await sql`select id, name from organizations limit 1`;
    const [outlet] = await sql`select id, name, code from outlets where organization_id=${org.id} limit 1`;

    // 2. Ambil data kategori terurut
    const categories = await sql`
      select id, name, sort_order 
      from categories 
      where organization_id=${org.id} and active=true
      order by sort_order asc, name asc
    `;

    // 3. Ambil data produk dan resep aktif
    const recipesData = await sql`
      select 
        p.id as product_id,
        p.name as product_name,
        p.sku as product_sku,
        p.price as product_price,
        c.id as category_id,
        c.name as category_name,
        r.id as recipe_id,
        r.version as recipe_version,
        r.yield_quantity,
        i.id as ingredient_id,
        i.name as ingredient_name,
        i.sku as ingredient_sku,
        i.base_unit as ingredient_unit,
        i.preparation_area,
        ri.quantity as ingredient_quantity
      from products p
      join categories c on p.category_id = c.id
      join recipes r on r.product_id = p.id and r.active = true
      join recipe_items ri on ri.recipe_id = r.id
      join ingredients i on ri.ingredient_id = i.id
      where p.organization_id = ${org.id} and p.active = true
      order by c.sort_order asc, c.name asc, p.name asc, i.name asc
    `;

    // Group recipes by category and product
    const categoryMap = new Map();
    for (const row of recipesData) {
      if (!categoryMap.has(row.category_name)) {
        categoryMap.set(row.category_name, new Map());
      }
      const prodMap = categoryMap.get(row.category_name);
      if (!prodMap.has(row.product_name)) {
        prodMap.set(row.product_name, {
          id: row.product_id,
          name: row.product_name,
          sku: row.product_sku,
          price: Number(row.product_price),
          version: row.recipe_version,
          items: [],
        });
      }
      prodMap.get(row.product_name).items.push({
        name: row.ingredient_name,
        quantity: Number(row.ingredient_quantity),
        unit: row.ingredient_unit,
        area: row.preparation_area,
      });
    }

    // 4. Ambil statistik keseluruhan
    const [counts] = await sql`
      select 
        (select count(*) from products where organization_id=${org.id} and active=true) as total_products,
        (select count(*) from recipes r join products p on r.product_id=p.id where p.organization_id=${org.id} and r.active=true) as total_recipes,
        (select count(*) from ingredients where organization_id=${org.id} and active=true) as total_ingredients,
        (select count(*) from categories where organization_id=${org.id} and active=true) as total_categories
    `;

    console.log('Report Statistics:', counts);

    // Kategori urutan baku untuk laporan yang rapi
    const categoryOrder = [
      'COFFEE',
      'Ice/Hot Coffee',
      'NON COFFEE',
      'Ice/Hot Non-Coffee',
      'COLD DRINK',
      'Cold Drink',
      'TEA',
      'Tea',
      'SIGNATURE',
      'MAIN COURSE',
      'Main Cours',
      'DAUN JERUK',
      'SNACK',
      'Snack',
      'Additional',
    ];

    // Build HTML
    const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>Laporan & Ringkasan Resep dan Persediaan Bahan Baku - Posmivo POS</title>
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
      color: #1a201c;
      background: #ffffff;
      font-size: 8.5pt;
      line-height: 1.4;
    }

    :root {
      --primary: #1b382b;
      --primary-light: #2a5542;
      --primary-soft: #edf4f0;
      --primary-border: #b9cfc3;
      --accent: #b37424;
      --accent-soft: #fbf5ed;
      --ink: #19201b;
      --muted: #55635a;
      --line: #dfe6e1;
      --card-bg: #f9fbf9;
      --warning-bg: #fff8eb;
      --warning-border: #f0c377;
      --warning-text: #8c5307;
      --danger-bg: #fdf2f2;
      --danger-border: #f1b5b5;
      --danger-text: #991b1b;
      --info-bg: #f0f7ff;
      --info-border: #b8d7ff;
      --info-text: #1d4ed8;
      --success-bg: #eef8f2;
      --success-border: #a3d9b5;
      --success-text: #166534;
    }

    .page {
      page-break-after: always;
      position: relative;
      min-height: 268mm;
      display: flex;
      flex-direction: column;
    }
    .page:last-child {
      page-break-after: auto;
    }

    .header-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px solid var(--primary);
      padding-bottom: 7px;
      margin-bottom: 12px;
    }
    .brand-block {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .logo-img {
      width: 38px;
      height: 38px;
      object-fit: contain;
    }
    .brand-text h1 {
      margin: 0;
      font-size: 14pt;
      font-weight: 800;
      letter-spacing: 0.3px;
      color: var(--primary);
      text-transform: uppercase;
    }
    .brand-text p {
      margin: 1px 0 0;
      font-size: 7.5pt;
      color: var(--muted);
      font-weight: 500;
    }
    .doc-meta {
      text-align: right;
      font-size: 7.5pt;
      color: var(--muted);
    }
    .doc-meta strong {
      color: var(--primary);
      font-size: 8.5pt;
    }

    .footer {
      margin-top: auto;
      padding-top: 8px;
      border-top: 1px solid var(--line);
      display: flex;
      justify-content: space-between;
      font-size: 7pt;
      color: var(--muted);
    }

    h2 {
      font-size: 11pt;
      color: var(--primary);
      margin: 12px 0 6px 0;
      border-left: 3.5px solid var(--primary);
      padding-left: 7px;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    h3 {
      font-size: 9.5pt;
      color: var(--primary-light);
      margin: 10px 0 4px 0;
      font-weight: 700;
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 8px;
      margin-bottom: 12px;
    }
    .stat-card {
      background: var(--card-bg);
      border: 1px solid var(--primary-border);
      border-radius: 6px;
      padding: 8px 10px;
      text-align: center;
    }
    .stat-card .val {
      font-size: 16pt;
      font-weight: 800;
      color: var(--primary);
      line-height: 1.1;
    }
    .stat-card .lbl {
      font-size: 7pt;
      font-weight: 600;
      color: var(--muted);
      text-transform: uppercase;
      letter-spacing: 0.3px;
      margin-top: 2px;
    }

    .alert-box {
      border-radius: 6px;
      padding: 8px 12px;
      margin-bottom: 10px;
      font-size: 8pt;
      line-height: 1.35;
    }
    .alert-warning {
      background: var(--warning-bg);
      border: 1px solid var(--warning-border);
      color: var(--warning-text);
    }
    .alert-info {
      background: var(--info-bg);
      border: 1px solid var(--info-border);
      color: var(--info-text);
    }
    .alert-success {
      background: var(--success-bg);
      border: 1px solid var(--success-border);
      color: var(--success-text);
    }

    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 10px;
      font-size: 7.8pt;
    }
    th {
      background: var(--primary);
      color: #ffffff;
      text-align: left;
      padding: 5px 7px;
      font-weight: 700;
      font-size: 7.5pt;
      letter-spacing: 0.2px;
    }
    td {
      padding: 4.5px 7px;
      border-bottom: 1px solid var(--line);
      vertical-align: top;
    }
    tr:nth-child(even) td {
      background: #fbfdfc;
    }

    .badge {
      display: inline-block;
      padding: 1.5px 5px;
      border-radius: 3px;
      font-size: 6.5pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.2px;
    }
    .badge-bar {
      background: #e0f2fe;
      color: #0369a1;
      border: 1px solid #bae6fd;
    }
    .badge-kitchen {
      background: #fef3c7;
      color: #b45309;
      border: 1px solid #fde68a;
    }
    .badge-danger {
      background: #fee2e2;
      color: #b91c1c;
      border: 1px solid #fecaca;
    }
    .badge-warning {
      background: #fef9c3;
      color: #a16207;
      border: 1px solid #fef08a;
    }
    .badge-success {
      background: #dcfce7;
      color: #15803d;
      border: 1px solid #bbf7d0;
    }

    .recipe-list {
      margin: 0;
      padding-left: 12px;
    }
    .recipe-list li {
      margin-bottom: 1.5px;
    }

    .sign-table {
      width: 100%;
      margin-top: 15px;
      border: 1px solid var(--line);
      border-radius: 6px;
    }
    .sign-table td {
      width: 50%;
      padding: 12px;
      text-align: center;
      border: none;
    }
    .sign-space {
      height: 48px;
    }
  </style>
</head>
<body>

  <!-- ==================== HALAMAN 1: COVER & EXECUTIVE SUMMARY ==================== -->
  <div class="page">
    <div class="header-bar">
      <div class="brand-block">
        ${logoDataUri ? `<img class="logo-img" src="${logoDataUri}" alt="Logo">` : ''}
        <div class="brand-text">
          <h1>Posmivo Coffee & Resto</h1>
          <p>Sistem Operasional Kasir & Persediaan (POS Cloud & Server VPS)</p>
        </div>
      </div>
      <div class="doc-meta">
        <div><strong>LAPORAN RESEP & PERSEDIAAN</strong></div>
        <div>No. Dokumen: HLM-POS-REP-2026/11</div>
        <div>Tanggal: 01 November 2026</div>
      </div>
    </div>

    <div style="background: var(--primary-soft); border: 1.5px solid var(--primary-border); border-radius: 8px; padding: 12px 16px; margin-bottom: 14px;">
      <h2 style="margin: 0 0 6px 0; border: none; padding: 0; font-size: 13pt; color: var(--primary);">
        Ringkasan Eksekutif Sistem POS & Resep Menu
      </h2>
      <p style="margin: 0; font-size: 8.5pt; color: var(--ink); line-height: 1.45;">
        Dokumen resmi ini merupakan rekapitulasi menyeluruh atas seluruh menu, resep baku (BOM / <em>Bill of Materials</em>), dan pemetaan persediaan bahan baku pada <strong>Posmivo Signature Cibadak</strong>. Seluruh formulasi resep telah diinput, diverifikasi, dan <strong>100% aktif</strong> di database server produksi (<code>posmivo.style.dev</code>) serta database lokal. Sistem kasir kini otomatis memotong stok bahan baku setiap transaksi penjualan berlangsung.
      </p>
    </div>

    <div class="stats-grid">
      <div class="stat-card">
        <div class="val">${counts.total_recipes}</div>
        <div class="lbl">Resep Aktif Terhubung</div>
      </div>
      <div class="stat-card">
        <div class="val">${categoryMap.size}</div>
        <div class="lbl">Kategori Menu POS</div>
      </div>
      <div class="stat-card">
        <div class="val">${counts.total_ingredients}</div>
        <div class="lbl">Katalog Bahan Baku</div>
      </div>
      <div class="stat-card">
        <div class="val">19</div>
        <div class="lbl">Menu Baru Terdaftar</div>
      </div>
    </div>

    <h2>1. Gambaran Kategori Menu & Status Integrasi Resep</h2>
    <table>
      <thead>
        <tr>
          <th style="width: 25%;">Kategori Menu</th>
          <th style="width: 15%; text-align: center;">Jumlah Resep</th>
          <th style="width: 20%;">Station / Area</th>
          <th style="width: 40%;">Contoh Menu Utama</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>COFFEE</strong></td>
          <td style="text-align: center;"><strong>14 Menu</strong></td>
          <td><span class="badge badge-bar">Bar Station</span></td>
          <td>Ice Coffee Posmivo, Butterscotch Sea Salt, Americano Berry, Montblanc, Lemon Rock</td>
        </tr>
        <tr>
          <td><strong>NON COFFEE</strong></td>
          <td style="text-align: center;"><strong>10 Menu</strong></td>
          <td><span class="badge badge-bar">Bar Station</span></td>
          <td>Matcha, Red Velvet, Taro, Chocolate, Choco Pistachio, Strawberry Milk</td>
        </tr>
        <tr>
          <td><strong>COLD DRINK</strong></td>
          <td style="text-align: center;"><strong>7 Menu</strong></td>
          <td><span class="badge badge-bar">Bar Station</span></td>
          <td>Mojito Virgin, Mojito Lychee, Mojito Strawberry, Lychee Freeze, Blue Lemonade</td>
        </tr>
        <tr>
          <td><strong>TEA</strong></td>
          <td style="text-align: center;"><strong>5 Menu</strong></td>
          <td><span class="badge badge-bar">Bar Station</span></td>
          <td>Lychee Tea, Lemon Tea, Lemon Grastea, Ice Tea (Sweet), Teh Tawar</td>
        </tr>
        <tr>
          <td><strong>SIGNATURE</strong></td>
          <td style="text-align: center;"><strong>10 Menu</strong></td>
          <td><span class="badge badge-bar">Bar Station</span></td>
          <td>Golden Bloom, Lion Tamer, Apple Cloud, Cotton Cloud Orange, Blue Sunrise, Dirty Latte</td>
        </tr>
        <tr>
          <td><strong>MAIN COURSE</strong></td>
          <td style="text-align: center;"><strong>24 Menu</strong></td>
          <td><span class="badge badge-kitchen">Kitchen Dapur</span></td>
          <td>Nasi Goreng Spesial, Kwetiau Seafood, Ayam Bakar Rujak, Beef Teriyaki, Cumi Saos Padang</td>
        </tr>
        <tr>
          <td><strong>DAUN JERUK</strong></td>
          <td style="text-align: center;"><strong>14 Menu</strong></td>
          <td><span class="badge badge-kitchen">Kitchen Dapur</span></td>
          <td>Nasi Daun Jeruk Ayam Bakar, Nasi Daun Jeruk Beef Teriyaki, Daun Jeruk Cumi Cabe Garam</td>
        </tr>
        <tr>
          <td><strong>SNACK / APPETIZER</strong></td>
          <td style="text-align: center;"><strong>17 Menu</strong></td>
          <td><span class="badge badge-kitchen">Kitchen Dapur</span></td>
          <td>Pop Chicken with Fries, French Fries Cheese, Gyoza Goreng, Dimsum, Cireng Rujak</td>
        </tr>
        <tr>
          <td><strong>DESSERT & ADDITIONAL</strong></td>
          <td style="text-align: center;"><strong>5 Menu</strong></td>
          <td><span class="badge badge-kitchen">Kitchen Dapur</span></td>
          <td>Milo Lava Toast, French Toast, Add On Capcay, Add On Garlic Pakcoy, Nasi Daun Jeruk</td>
        </tr>
      </tbody>
    </table>

    <div class="alert-box alert-success" style="margin-top: 6px;">
      <strong>Status Pembaruan Terkini:</strong> Menu <code>Pop Chicken With Fries</code> telah sukses dipindahkan dari Main Course ke kategori <strong>SNACK</strong> sesuai fungsinya sebagai Appetizer. Seluruh 14 menu rice bowl telah memiliki varian resep <strong>Nasi Daun Jeruk</strong> dengan akurasi pemotongan stok bahan baku mentah (Nasi, Daun Jeruk, Kaldu Jamur).
    </div>

    <div class="footer">
      <span>Posmivo Signature Cibadak · Laporan Manajemen Resep & Persediaan POS</span>
      <span>Halaman 1 dari 8</span>
    </div>
  </div>

  <!-- ==================== HALAMAN 2: ANALISIS KEBUTUHAN PENGADAAN & PREP BAHAN ==================== -->
  <div class="page">
    <div class="header-bar">
      <div class="brand-block">
        ${logoDataUri ? `<img class="logo-img" src="${logoDataUri}" alt="Logo">` : ''}
        <div class="brand-text">
          <h1>Posmivo Coffee & Resto</h1>
          <p>Manajemen Persediaan & Logistik Dapur / Bar</p>
        </div>
      </div>
      <div class="doc-meta">
        <div><strong>ANALISIS PENGADAAN & PREP</strong></div>
        <div>Status Audit: Siap Operasional</div>
      </div>
    </div>

    <h2>2. Bahan Baku Baru yang Memerlukan Pembelian Eksternal (Restock Toko / Supplier)</h2>
    <p style="margin: 0 0 6px 0; font-size: 8pt; color: var(--muted);">
      Berikut adalah bahan baku baru yang telah didaftarkan ke sistem POS dengan saldo awal 0. Diperlukan pembelian/pengadaan fisik ke supplier agar stok sistem tidak menjadi minus saat menu dipesan:
    </p>

    <table>
      <thead>
        <tr>
          <th style="width: 5%;">No</th>
          <th style="width: 25%;">Nama Bahan Baku</th>
          <th style="width: 12%;">Satuan</th>
          <th style="width: 15%;">Area</th>
          <th style="width: 25%;">Kebutuhan Menu</th>
          <th style="width: 18%;">Catatan Pengadaan</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>1</td>
          <td><strong>Selai Ubi</strong></td>
          <td>Gram (g)</td>
          <td><span class="badge badge-bar">Bar</span></td>
          <td>Ubi Matcha</td>
          <td>Selai ubi ungu kemasan</td>
        </tr>
        <tr>
          <td>2</td>
          <td><strong>Juice Cranberry</strong></td>
          <td>Mililiter (ml)</td>
          <td><span class="badge badge-bar">Bar</span></td>
          <td>Americano Berry</td>
          <td>Jus cranberry literan</td>
        </tr>
        <tr>
          <td>3</td>
          <td><strong>Ceremonial Matcha</strong></td>
          <td>Gram (g)</td>
          <td><span class="badge badge-bar">Bar</span></td>
          <td>Matcha, Ubi Matcha, Cheese</td>
          <td>Bubuk matcha grade ceremonial</td>
        </tr>
        <tr>
          <td>4</td>
          <td><strong>Base Kambing</strong></td>
          <td>Pack / Pcs</td>
          <td><span class="badge badge-kitchen">Kitchen</span></td>
          <td>Nasi Goreng Kambing</td>
          <td>Bumbu/daging kambing porsi</td>
        </tr>
        <tr>
          <td>5</td>
          <td><strong>Bubuk Kari</strong></td>
          <td>Gram (g)</td>
          <td><span class="badge badge-kitchen">Kitchen</span></td>
          <td>Nasi Goreng Kambing</td>
          <td>Bubuk kari bumbu instan/kiloan</td>
        </tr>
        <tr>
          <td>6</td>
          <td><strong>Baby Romain</strong></td>
          <td>Gram (g)</td>
          <td><span class="badge badge-kitchen">Kitchen</span></td>
          <td>Omurice Chicken Katsu</td>
          <td>Sayuran segar baby romain</td>
        </tr>
        <tr>
          <td>7</td>
          <td><strong>Tepung Roti</strong></td>
          <td>Gram (g)</td>
          <td><span class="badge badge-kitchen">Kitchen</span></td>
          <td>Omurice Chicken Katsu</td>
          <td>Panko / tepung roti putih</td>
        </tr>
        <tr>
          <td>8</td>
          <td><strong>Cireng & Sambal Cireng</strong></td>
          <td>Pcs / Gram</td>
          <td><span class="badge badge-kitchen">Kitchen</span></td>
          <td>Cireng Rujak</td>
          <td>Cireng mentah frozen & bumbu</td>
        </tr>
        <tr>
          <td>9</td>
          <td><strong>Adonan French Toast</strong></td>
          <td>Gram (g)</td>
          <td><span class="badge badge-kitchen">Kitchen</span></td>
          <td>Milo Lava Toast, French Toast</td>
          <td>Campuran telur, susu, butter</td>
        </tr>
        <tr>
          <td>10</td>
          <td><strong>Eskrim & Tuiled</strong></td>
          <td>Gram / Pcs</td>
          <td><span class="badge badge-kitchen">Kitchen</span></td>
          <td>French Toast</td>
          <td>Ice cream vanilla & tuiled garnish</td>
        </tr>
        <tr>
          <td>11</td>
          <td><strong>Sayur Capcay & Pakcoy</strong></td>
          <td>Pack / Gram</td>
          <td><span class="badge badge-kitchen">Kitchen</span></td>
          <td>Add On Capcay & Garlic Pakcoy</td>
          <td>Sayuran segar pack siap masak</td>
        </tr>
        <tr>
          <td>12</td>
          <td><strong>Maizena</strong></td>
          <td>Gram (g)</td>
          <td><span class="badge badge-kitchen">Kitchen</span></td>
          <td>Kwetiaw Siram, Add On Capcay</td>
          <td>Tepung maizena pengental</td>
        </tr>
        <tr>
          <td>13</td>
          <td><strong>Adonan Pisang & Flaa</strong></td>
          <td>Gram / ml</td>
          <td><span class="badge badge-kitchen">Kitchen</span></td>
          <td>Pisang Caramel</td>
          <td>Bahan adonan celup & vla manis</td>
        </tr>
      </tbody>
    </table>

    <h2>3. Bahan Olahan Prep Mandiri (Dihasilkan dari Stok Mentah Dapur/Bar)</h2>
    <p style="margin: 0 0 6px 0; font-size: 8pt; color: var(--muted);">
      Bahan-bahan di bawah ini tidak perlu dibeli dari luar, melainkan <strong>dipersiapkan (prep) secara mandiri</strong> oleh tim sebelum kedai buka memanfaatkan stok bahan mentah yang sudah tercatat:
    </p>

    <table>
      <thead>
        <tr>
          <th style="width: 25%;">Bahan Olahan (Sistem POS)</th>
          <th style="width: 15%;">Area</th>
          <th style="width: 35%;">Bahan Mentah Asal di Gudang</th>
          <th style="width: 25%;">Rekomendasi Prep Harian</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>Sambel Ijo</strong></td>
          <td><span class="badge badge-kitchen">Kitchen</span></td>
          <td>Cabe Ijo Besar (167g), Cabe Ijo Keriting (112g)</td>
          <td>Giling matang simpan wadah tertutup</td>
        </tr>
        <tr>
          <td><strong>Sambal Geprek</strong></td>
          <td><span class="badge badge-kitchen">Kitchen</span></td>
          <td>Cabe Rawit (132g), Bawang Putih, Minyak</td>
          <td>Ulek pedas takaran per 30 gram</td>
        </tr>
        <tr>
          <td><strong>Sambal Matah</strong></td>
          <td><span class="badge badge-kitchen">Kitchen</span></td>
          <td>Bawang Merah (438g), Sereh (173g), Daun Jeruk (55g)</td>
          <td>Iris tipis siram minyak panas</td>
        </tr>
        <tr>
          <td><strong>Ayam Suir & Dada Slice</strong></td>
          <td><span class="badge badge-kitchen">Kitchen</span></td>
          <td>Ayam Fillet (250g)</td>
          <td>Rebus suir & potong fillet tipis katsu</td>
        </tr>
        <tr>
          <td><strong>Acar Segar</strong></td>
          <td><span class="badge badge-kitchen">Kitchen</span></td>
          <td>Timun (322g), Gula Pasir, Cuka</td>
          <td>Potong dadu rendam air asam manis</td>
        </tr>
        <tr>
          <td><strong>Beef Slice (Pack)</strong></td>
          <td><span class="badge badge-kitchen">Kitchen</span></td>
          <td>Daging Beef Freezer (1.500g)</td>
          <td>Slice tipis kemas per pack porsi</td>
        </tr>
        <tr>
          <td><strong>Nasi Matang & Nasi Daun Jeruk</strong></td>
          <td><span class="badge badge-kitchen">Kitchen</span></td>
          <td>Beras, Daun Jeruk, Kaldu Jamur</td>
          <td>Masak rice cooker porsi harian</td>
        </tr>
        <tr>
          <td><strong>Tea Seduhan Cair</strong></td>
          <td><span class="badge badge-bar">Bar</span></td>
          <td>Tea Sosro (30g) + Air Galon Cleo</td>
          <td>Seduh teko pitcher 1-2 liter di bar</td>
        </tr>
        <tr>
          <td><strong>Juice Lemon & Slice Lemon</strong></td>
          <td><span class="badge badge-bar">Bar</span></td>
          <td>Lemon Buah Segar (356g)</td>
          <td>Peras botol squeeze & potong slice</td>
        </tr>
        <tr>
          <td><strong>Garnish Daun Mint</strong></td>
          <td><span class="badge badge-bar">Bar</span></td>
          <td>Daun Mint (93g)</td>
          <td>Petik tangkai simpan kotak lembab</td>
        </tr>
        <tr>
          <td><strong>Milk Based Racikan</strong></td>
          <td><span class="badge badge-bar">Bar</span></td>
          <td>Fresh Milk (2.865ml) + Omela UHT (30.700ml)</td>
          <td>Racik per botol literan siap tuang</td>
        </tr>
      </tbody>
    </table>

    <div class="footer">
      <span>Posmivo Signature Cibadak · Laporan Manajemen Resep & Persediaan POS</span>
      <span>Halaman 2 dari 8</span>
    </div>
  </div>

  <!-- ==================== HALAMAN 3: REKAPITULASI 19 MENU BARU DIDAFTARKAN ==================== -->
  <div class="page">
    <div class="header-bar">
      <div class="brand-block">
        ${logoDataUri ? `<img class="logo-img" src="${logoDataUri}" alt="Logo">` : ''}
        <div class="brand-text">
          <h1>Posmivo Coffee & Resto</h1>
          <p>Katalog Tambahan Menu Baru Sistem Kasir POS</p>
        </div>
      </div>
      <div class="doc-meta">
        <div><strong>MENU BARU TERDAFTAR</strong></div>
        <div>Total: 19 Menu Baru</div>
      </div>
    </div>

    <h2>4. Rekapitulasi 19 Menu Baru yang Didaftarkan ke Sistem POS</h2>
    <p style="margin: 0 0 6px 0; font-size: 8pt; color: var(--muted);">
      Selama sesi input resep, menu-menu berikut belum ada di sistem awal dan telah berhasil dibuatkan produk barunya lengkap dengan SKU otomatis, kategori, harga jual standar, dan resep aktif:
    </p>

    <table>
      <thead>
        <tr>
          <th style="width: 5%;">No</th>
          <th style="width: 20%;">Kategori</th>
          <th style="width: 32%;">Nama Menu Baru</th>
          <th style="width: 18%;">SKU Produk</th>
          <th style="width: 15%;">Harga Jual</th>
          <th style="width: 10%; text-align: center;">Resep</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>1</td>
          <td><strong>SNACK</strong></td>
          <td>Cireng Rujak</td>
          <td><code>CIRENG-RUJAK-...</code></td>
          <td>Rp 23.000</td>
          <td style="text-align: center;"><span class="badge badge-success">Aktif</span></td>
        </tr>
        <tr>
          <td>2</td>
          <td><strong>SNACK</strong></td>
          <td>Pisang Caramel</td>
          <td><code>PISANG-CARAMEL-...</code></td>
          <td>Rp 23.000</td>
          <td style="text-align: center;"><span class="badge badge-success">Aktif</span></td>
        </tr>
        <tr>
          <td>3</td>
          <td><strong>SNACK</strong></td>
          <td>French Toast</td>
          <td><code>FRENCH-TOAST-...</code></td>
          <td>Rp 25.000</td>
          <td style="text-align: center;"><span class="badge badge-success">Aktif</span></td>
        </tr>
        <tr>
          <td>4</td>
          <td><strong>Additional</strong></td>
          <td>Add On Capcay</td>
          <td><code>ADD-ON-CAPCAY-...</code></td>
          <td>Rp 15.000</td>
          <td style="text-align: center;"><span class="badge badge-success">Aktif</span></td>
        </tr>
        <tr>
          <td>5</td>
          <td><strong>Additional</strong></td>
          <td>Add On Garlic Pakcoy</td>
          <td><code>ADD-ON-GARLIC-...</code></td>
          <td>Rp 15.000</td>
          <td style="text-align: center;"><span class="badge badge-success">Aktif</span></td>
        </tr>
        <tr>
          <td>6</td>
          <td><strong>SIGNATURE</strong></td>
          <td>Golden Bloom</td>
          <td><code>GOLDEN-BLOOM-...</code></td>
          <td>Rp 28.000</td>
          <td style="text-align: center;"><span class="badge badge-success">Aktif</span></td>
        </tr>
        <tr>
          <td>7</td>
          <td><strong>SIGNATURE</strong></td>
          <td>Lion Tamer</td>
          <td><code>LION-TAMER-...</code></td>
          <td>Rp 28.000</td>
          <td style="text-align: center;"><span class="badge badge-success">Aktif</span></td>
        </tr>
        <tr>
          <td>8</td>
          <td><strong>SIGNATURE</strong></td>
          <td>Apple Cloud</td>
          <td><code>APPLE-CLOUD-...</code></td>
          <td>Rp 28.000</td>
          <td style="text-align: center;"><span class="badge badge-success">Aktif</span></td>
        </tr>
        <tr>
          <td>9</td>
          <td><strong>SIGNATURE</strong></td>
          <td>Cotton Cloud Orange</td>
          <td><code>COTTON-CLOUD-...</code></td>
          <td>Rp 28.000</td>
          <td style="text-align: center;"><span class="badge badge-success">Aktif</span></td>
        </tr>
        <tr>
          <td>10</td>
          <td><strong>SIGNATURE</strong></td>
          <td>Ocean Sky Candy</td>
          <td><code>OCEAN-SKY-CANDY-...</code></td>
          <td>Rp 28.000</td>
          <td style="text-align: center;"><span class="badge badge-success">Aktif</span></td>
        </tr>
        <tr>
          <td>11</td>
          <td><strong>SIGNATURE</strong></td>
          <td>Dirty Latte</td>
          <td><code>DIRTY-LATTE-...</code></td>
          <td>Rp 28.000</td>
          <td style="text-align: center;"><span class="badge badge-success">Aktif</span></td>
        </tr>
        <tr>
          <td>12</td>
          <td><strong>SIGNATURE</strong></td>
          <td>Berry Matcha</td>
          <td><code>BERRY-MATCHA-...</code></td>
          <td>Rp 28.000</td>
          <td style="text-align: center;"><span class="badge badge-success">Aktif</span></td>
        </tr>
        <tr>
          <td>13</td>
          <td><strong>SIGNATURE</strong></td>
          <td>Matcha Chesse</td>
          <td><code>MATCHA-CHESSE-...</code></td>
          <td>Rp 28.000</td>
          <td style="text-align: center;"><span class="badge badge-success">Aktif</span></td>
        </tr>
        <tr>
          <td>14</td>
          <td><strong>SIGNATURE</strong></td>
          <td>Ubi Matcha</td>
          <td><code>UBI-MATCHA-...</code></td>
          <td>Rp 28.000</td>
          <td style="text-align: center;"><span class="badge badge-success">Aktif</span></td>
        </tr>
        <tr>
          <td>15</td>
          <td><strong>SIGNATURE</strong></td>
          <td>Blue Sunrise Signature</td>
          <td><code>BLUE-SUNRISE-...</code></td>
          <td>Rp 28.000</td>
          <td style="text-align: center;"><span class="badge badge-success">Aktif</span></td>
        </tr>
        <tr>
          <td>16</td>
          <td><strong>MAIN COURSE</strong></td>
          <td>Nasi Goreng Kambing</td>
          <td><code>NASI-GORENG-KAM...</code></td>
          <td>Rp 38.000</td>
          <td style="text-align: center;"><span class="badge badge-success">Aktif</span></td>
        </tr>
        <tr>
          <td>17</td>
          <td><strong>MAIN COURSE</strong></td>
          <td>Kwetiaw Siram Ayam</td>
          <td><code>KWETIAW-SIRAM-A...</code></td>
          <td>Rp 32.000</td>
          <td style="text-align: center;"><span class="badge badge-success">Aktif</span></td>
        </tr>
        <tr>
          <td>18</td>
          <td><strong>MAIN COURSE</strong></td>
          <td>Kwetiaw Siram Seafood</td>
          <td><code>KWETIAW-SIRAM-S...</code></td>
          <td>Rp 35.000</td>
          <td style="text-align: center;"><span class="badge badge-success">Aktif</span></td>
        </tr>
        <tr>
          <td>19</td>
          <td><strong>MAIN COURSE</strong></td>
          <td>Omurice Chicken Katsu</td>
          <td><code>OMURICE-CHICKE...</code></td>
          <td>Rp 35.000</td>
          <td style="text-align: center;"><span class="badge badge-success">Aktif</span></td>
        </tr>
      </tbody>
    </table>

    <div class="alert-box alert-info">
      <strong>Catatan Sinkronisasi:</strong> Seluruh menu baru di atas telah otomatis muncul pada aplikasi kasir (tablet POS Android dan Web POS). Saat kasir memasukkan pesanan menu-menu ini, status stok bahan baku masing-masing langsung berkurang secara <em>real-time</em>.
    </div>

    <div class="footer">
      <span>Posmivo Signature Cibadak · Laporan Manajemen Resep & Persediaan POS</span>
      <span>Halaman 3 dari 8</span>
    </div>
  </div>

  <!-- ==================== HALAMAN 4: RESEP BAR - COFFEE, TEA & COLD DRINK ==================== -->
  <div class="page">
    <div class="header-bar">
      <div class="brand-block">
        ${logoDataUri ? `<img class="logo-img" src="${logoDataUri}" alt="Logo">` : ''}
        <div class="brand-text">
          <h1>Posmivo Coffee & Resto</h1>
          <p>BOM Resep Baku — Minuman Bar (Bagian 1)</p>
        </div>
      </div>
      <div class="doc-meta">
        <div><strong>KATALOG RESEP BAR (1)</strong></div>
        <div>Coffee, Cold Drink, Tea</div>
      </div>
    </div>

    <h2>5. Resep Kategori COFFEE (14 Menu)</h2>
    <table>
      <thead>
        <tr>
          <th style="width: 25%;">Nama Menu</th>
          <th style="width: 12%;">Harga</th>
          <th style="width: 63%;">Formulasi Resep & Takaran Bahan Baku</th>
        </tr>
      </thead>
      <tbody>
        <tr><td><strong>Ameicano</strong></td><td>Rp 25.000</td><td>Galon Cleo 100 ml, Ice Cube 100g, Espresso Arabica 36 ml</td></tr>
        <tr><td><strong>Americano Orange</strong></td><td>Rp 26.000</td><td>Sunquick 25 ml, Galon Cleo 50 ml, Ice Cube 100g, Espresso 36 ml</td></tr>
        <tr><td><strong>Americano Berry</strong></td><td>Rp 26.000</td><td>Juice Cranberry 120 ml, Ice Cube 100g, Espresso 36 ml</td></tr>
        <tr><td><strong>Montblanc</strong></td><td>Rp 28.000</td><td>Sunquick 25 ml, Espresso 36 ml, Transwhip Cream 30 ml, Omela UHT 10 ml, Syrup Vanilla 5 ml</td></tr>
        <tr><td><strong>Lemon Rock</strong></td><td>Rp 25.000</td><td>Espresso Double Shot 60 ml, Juice Lemon 20 ml, Simple Syrup 20 ml</td></tr>
        <tr><td><strong>Ice Coffee Posmivo</strong></td><td>Rp 25.000</td><td>Gula Aren 25 ml, Milk Based 120 ml, Espresso 36 ml</td></tr>
        <tr><td><strong>Spanish late</strong></td><td>Rp 25.000</td><td>Susu Kental Manis 25 ml, Omela UHT 120 ml, Espresso 36 ml</td></tr>
        <tr><td><strong>Happynuts Late</strong></td><td>Rp 28.000</td><td>Syrup Pistachio 25 ml, Omela UHT 130 ml, Espresso 36 ml, Transwhip Cream 20 ml, Kacang Pistachio 2g</td></tr>
        <tr><td><strong>Vanilla late</strong></td><td>Rp 28.000</td><td>Syrup Vanilla 25 ml, Omela UHT 120 ml, Espresso 36 ml</td></tr>
        <tr><td><strong>Caramel Late</strong></td><td>Rp 28.000</td><td>Syrup Caramel 25 ml, Omela UHT 120 ml, Espresso 36 ml</td></tr>
        <tr><td><strong>Cafe late</strong></td><td>Rp 25.000</td><td>Omela UHT 120 ml, Espresso 36 ml</td></tr>
        <tr><td><strong>Cappucino</strong></td><td>Rp 25.000</td><td>Omela UHT 130 ml, Espresso 50 ml, Transwhip Cream 20 ml</td></tr>
        <tr><td><strong>Caramel machiato</strong></td><td>Rp 28.000</td><td>Syrup Caramel 25 ml, Milk Based 120 ml, Caramel Sauce 10 gr, Espresso 36 ml, Omela UHT 10 ml, Transwhip Cream 20 ml</td></tr>
        <tr><td><strong>Butterscotch Sea Salt</strong></td><td>Rp 28.000</td><td>Syrup Butterscotch 25 ml, Milk Based 120 ml, Espresso 36 ml, Omela UHT 10 ml, Transwhip Cream 20 ml, Roma Kelapa 2g</td></tr>
      </tbody>
    </table>

    <h2>6. Resep Kategori COLD DRINK (7 Menu) & TEA (5 Menu)</h2>
    <table>
      <thead>
        <tr>
          <th style="width: 25%;">Nama Menu</th>
          <th style="width: 12%;">Harga</th>
          <th style="width: 63%;">Formulasi Resep & Takaran Bahan Baku</th>
        </tr>
      </thead>
      <tbody>
        <tr><td><strong>Mojito Virgin</strong></td><td>Rp 25.000</td><td>Mojito Mint 20 ml, Juice Lemon 20 ml, Air Soda 100 ml, Daun Mint 2g, Slice Lemon 1 pcs, Garnish Mint 1 pcs, Biji Selasih 1g</td></tr>
        <tr><td><strong>Mojito Lychee</strong></td><td>Rp 25.000</td><td>Mojito Mint 10 ml, Syrup Leci 20 ml, Juice Lemon 5 ml, Air Soda 100 ml, Leci Kaleng 1 pcs, Daun Mint 2g, Garnish Mint 1 pcs, Biji Selasih 1g</td></tr>
        <tr><td><strong>Mojito Strawberry</strong></td><td>Rp 25.000</td><td>Mojito Mint 10 ml, Syrup Strawberry 20 ml, Juice Lemon 5 ml, Air Soda 100 ml, Slice Lemon 1 pcs, Daun Mint 2g, Garnish Mint 1 pcs, Biji Selasih 1g</td></tr>
        <tr><td><strong>Lychee Freeze</strong></td><td>Rp 28.000</td><td>Mojito Mint 10 ml, Syrup Leci 20 ml, Air Soda 50 ml, Yakult 1 pcs, Leci Kaleng 1 pcs, Garnish Mint 1 pcs, Biji Selasih 1g</td></tr>
        <tr><td><strong>Blue Lemonade</strong></td><td>Rp 28.000</td><td>Mojito Mint 10 ml, Blue Citrus 20 ml, Juice Lemon 15 ml, Air Soda 100 ml, Lemon Buah 3g, Daun Mint 2g, Garnish Mint 1 pcs, Biji Selasih 1g</td></tr>
        <tr><td><strong>Yoghurt Strawberry</strong></td><td>Rp 25.000</td><td>Strawberry Jam 40 gr, Milk Based 120 ml, Juice Lemon 20 ml</td></tr>
        <tr><td><strong>Yoghurt Blueberry</strong></td><td>Rp 25.000</td><td>Blueberry Jam 40 gr, Milk Based 120 ml, Juice Lemon 20 ml</td></tr>
        <tr style="border-top: 1.5px solid var(--primary);"><td colspan="3" style="background: var(--primary-soft); font-weight: 700; color: var(--primary);">KATEGORI TEA</td></tr>
        <tr><td><strong>Lychee Tea</strong></td><td>Rp 25.000</td><td>Syrup Leci 20 ml, Tea (Seduhan) 120 ml, Leci Kaleng 1 pcs</td></tr>
        <tr><td><strong>Lemon Tea</strong></td><td>Rp 25.000</td><td>Powder Lemon Tea 30 gr, Juice Lemon 5 ml, Slice Lemon 1 pcs</td></tr>
        <tr><td><strong>Lemon Grastea</strong></td><td>Rp 28.000</td><td>Powder Lemongrass Tea 30 gr, Juice Lemon 5 ml, Slice Lemon 1 pcs, Sereh 3g</td></tr>
        <tr><td><strong>Ice tea (Sweet)</strong></td><td>Rp 12.000</td><td>Simple Syrup 20 ml, Tea (Seduhan) 120 ml</td></tr>
        <tr><td><strong>Teh Tawar (Flat)</strong></td><td>Rp 8.000</td><td>Tea (Seduhan) 120 ml</td></tr>
      </tbody>
    </table>

    <div class="footer">
      <span>Posmivo Signature Cibadak · Laporan Manajemen Resep & Persediaan POS</span>
      <span>Halaman 4 dari 8</span>
    </div>
  </div>

  <!-- ==================== HALAMAN 5: RESEP BAR - NON-COFFEE & SIGNATURE ==================== -->
  <div class="page">
    <div class="header-bar">
      <div class="brand-block">
        ${logoDataUri ? `<img class="logo-img" src="${logoDataUri}" alt="Logo">` : ''}
        <div class="brand-text">
          <h1>Posmivo Coffee & Resto</h1>
          <p>BOM Resep Baku — Minuman Bar (Bagian 2)</p>
        </div>
      </div>
      <div class="doc-meta">
        <div><strong>KATALOG RESEP BAR (2)</strong></div>
        <div>Non-Coffee & Signature Drinks</div>
      </div>
    </div>

    <h2>7. Resep Kategori NON COFFEE (10 Menu)</h2>
    <table>
      <thead>
        <tr>
          <th style="width: 25%;">Nama Menu</th>
          <th style="width: 12%;">Harga</th>
          <th style="width: 63%;">Formulasi Resep & Takaran Bahan Baku</th>
        </tr>
      </thead>
      <tbody>
        <tr><td><strong>Matcha</strong></td><td>Rp 28.000</td><td>Ceremonial Matcha 4 gr, Simple Syrup 20 ml, Milk Based 120 ml</td></tr>
        <tr><td><strong>Red Velvet</strong></td><td>Rp 28.000</td><td>Powder Red Velvet 20 gr, Milk Based 120 ml</td></tr>
        <tr><td><strong>Taro</strong></td><td>Rp 28.000</td><td>Powder Taro 20 gr, Milk Based 120 ml</td></tr>
        <tr><td><strong>Chocolate</strong></td><td>Rp 28.000</td><td>Powder Dark Chocolate 5 gr, Simple Syrup 20 ml, Milk Based 120 ml</td></tr>
        <tr><td><strong>Strawberry Milk</strong></td><td>Rp 25.000</td><td>Strawberry Jam 40 gr, Milk Based 120 ml</td></tr>
        <tr><td><strong>Blueberry Milk</strong></td><td>Rp 25.000</td><td>Blueberry Jam 40 gr, Milk Based 120 ml</td></tr>
        <tr><td><strong>Choco Berry</strong></td><td>Rp 28.000</td><td>Syrup Strawberry 20 ml, Strawberry Jam 15 gr, Milk Based 120 ml, Powder Dark Chocolate 4 gr</td></tr>
        <tr><td><strong>Choco pistacio</strong></td><td>Rp 28.000</td><td>Syrup Pistachio 25 ml, Milk Based 120 ml, Powder Dark Chocolate 4 gr, Omela UHT 10 ml, Transwhip Cream 20 ml, Kacang Pistachio 2 gr</td></tr>
        <tr><td><strong>Vanilla milkshake</strong></td><td>Rp 25.000</td><td>Syrup Vanilla 25 ml, Milk Based 120 ml</td></tr>
        <tr><td><strong>Susu Aren</strong></td><td>Rp 25.000</td><td>Gula Aren (Brown Sugar) 25 ml, Milk Based 120 ml</td></tr>
      </tbody>
    </table>

    <h2>8. Resep Kategori SIGNATURE (10 Menu House Specials)</h2>
    <table>
      <thead>
        <tr>
          <th style="width: 25%;">Nama Menu</th>
          <th style="width: 12%;">Harga</th>
          <th style="width: 63%;">Formulasi Resep & Takaran Bahan Baku</th>
        </tr>
      </thead>
      <tbody>
        <tr><td><strong>Golden Bloom</strong></td><td>Rp 28.000</td><td>Milk Based 80 ml, Espresso 36 ml, Omela UHT 10 ml, Transwhip Cream 20 ml, Syrup Vanilla 15 ml, Powder Dark Chocolate 10 gr</td></tr>
        <tr><td><strong>Lion Tamer</strong></td><td>Rp 28.000</td><td>Milk Based 80 ml, Syrup Caramel 20 ml, Espresso 36 ml, Sunquick 15 ml, Transwhip Cream 30 ml, Fresh Milk 10 ml</td></tr>
        <tr><td><strong>Apple Cloud</strong></td><td>Rp 28.000</td><td>Apple Juice 140 ml (120ml+20ml), Espresso 36 ml, Gula Aren 5 ml, Syrup Caramel 5 ml, Omela UHT 10 ml, Transwhip Cream 20 ml</td></tr>
        <tr><td><strong>Cotton Cloud Orange</strong></td><td>Rp 28.000</td><td>Orange Juice 100 ml, Sunquick 40 ml, Simple Syrup 15 ml, Espresso 36 ml, Transwhip Cream 20 ml, Syrup Cheese 15 ml, Omela UHT 10 ml</td></tr>
        <tr><td><strong>Ocean Sky Candy</strong></td><td>Rp 28.000</td><td>Blue Citrus 17 ml, Mojito Mint 8 ml, Air Soda 100 ml, Transwhip Cream 20 ml, Syrup Caramel 10 ml, Omela UHT 10 ml</td></tr>
        <tr><td><strong>Dirty Latte</strong></td><td>Rp 28.000</td><td>Transwhip Cream 30 ml, Fresh Milk 80 ml, Susu Kental Manis 10 ml, Espresso 36 ml</td></tr>
        <tr><td><strong>Berry Matcha</strong></td><td>Rp 28.000</td><td>Strawberry Jam 15 gr, Syrup Strawberry 15 ml, Omela UHT 110 ml, Transwhip Cream 30 ml, Creamer 10 gr, Ceremonial Matcha 3 gr, Simple Syrup 20 ml</td></tr>
        <tr><td><strong>Matcha Chesse</strong></td><td>Rp 28.000</td><td>Ceremonial Matcha 4 gr, Simple Syrup 20 ml, Milk Based 120 ml, Transwhip Cream 20 ml, Omela UHT 10 ml, Syrup Cheese 15 ml, Parudan Keju 5 gr</td></tr>
        <tr><td><strong>Ubi Matcha</strong></td><td>Rp 28.000</td><td>Selai Ubi 50 gr, Susu Kental Manis 10 ml, Milk Based 120 ml, Transwhip Cream 20 ml, Omela UHT 10 ml, Ceremonial Matcha 5 gr, Simple Syrup 15 ml</td></tr>
        <tr><td><strong>Blue Sunrise Signature</strong></td><td>Rp 28.000</td><td>Syrup Grenadine 25 ml, Orange Juice 50 ml, Sunquick 15 ml, Blue Citrus 10 ml, Air Soda 30 ml, Garnish Mint 1 pcs, Slice Lemon 1 pcs</td></tr>
      </tbody>
    </table>

    <div class="footer">
      <span>Posmivo Signature Cibadak · Laporan Manajemen Resep & Persediaan POS</span>
      <span>Halaman 5 dari 8</span>
    </div>
  </div>

  <!-- ==================== HALAMAN 6: RESEP DAPUR - MAIN COURSE ==================== -->
  <div class="page">
    <div class="header-bar">
      <div class="brand-block">
        ${logoDataUri ? `<img class="logo-img" src="${logoDataUri}" alt="Logo">` : ''}
        <div class="brand-text">
          <h1>Posmivo Coffee & Resto</h1>
          <p>BOM Resep Baku — Makanan Dapur (Main Course)</p>
        </div>
      </div>
      <div class="doc-meta">
        <div><strong>KATALOG RESEP DAPUR (1)</strong></div>
        <div>Main Course (24 Menu)</div>
      </div>
    </div>

    <h2>9. Resep Kategori MAIN COURSE (24 Menu Hidangan Utama)</h2>
    <table>
      <thead>
        <tr>
          <th style="width: 25%;">Nama Menu</th>
          <th style="width: 10%;">Harga</th>
          <th style="width: 65%;">Formulasi Resep & Takaran Bahan Baku</th>
        </tr>
      </thead>
      <tbody>
        <tr><td><strong>Nasi Ayam Bakar Rujak</strong></td><td>Rp 31.000</td><td>Ayam Besar 1 pcs, Cabe Bakar 20g, Masako 2,5g, Gula 1,5g, Kecap 15g, Tahu 1 pcs, Slada 5g, Timun 15g, Sambal Merah 20g, Nasi 200g</td></tr>
        <tr><td><strong>Nasi Ayam Bakar Manis</strong></td><td>Rp 31.000</td><td>Ayam Besar 1 pcs, Minyak Wijen 5ml, Masako 2,5g, Kecap 15g, Air 15ml, Tahu 1 pcs, Sambal Merah 20g, Slada 5g, Timun 15g, Wijen 1g, Nasi 200g</td></tr>
        <tr><td><strong>Nasi Ayam Serundeng</strong></td><td>Rp 31.000</td><td>Ayam Besar 1 pcs, Serundeng 30g, Timun 15g, Slada 5g, Tahu 1 pcs, Sambal Merah 20g, Nasi 200g</td></tr>
        <tr><td><strong>Nasi Ayam Cabe Ijo</strong></td><td>Rp 31.000</td><td>Ayam Besar 1 pcs, Sambel Ijo 30g, Tahu 1 pcs, Slada 5g, Timun 15g, Nasi 200g</td></tr>
        <tr><td><strong>Nasi Ayam Geprek</strong></td><td>Rp 31.000</td><td>Ayam Geprek 1 pcs, Sambal Geprek 30g, Tahu 1 pcs, Slada 5g, Timun 15g, Nasi 200g</td></tr>
        <tr><td><strong>Nasi Ayam Teriyaki</strong></td><td>Rp 31.000</td><td>Ayam Kecil 1 pcs, Minyak Wijen 2,5ml, Base NG 15ml, Saos Teriyaki 20ml, Kecap 15g, Masako 2,5g, Micin 1g, Ladaku 0,5g, Gula 1g, Slada, Timun, Sambal Merah 30g, Nasi 200g</td></tr>
        <tr><td><strong>Nasi Beef teriyaki</strong></td><td>Rp 35.000</td><td>Beef Slice 1 pack, Base NG 15ml, Saos Teriyaki 20ml, Masako 5g, Ladaku 0,5g, Micin 5g, Kecap 10g, Gula 5g, Slada, Timun, Wijen 5g, Sambal Merah 30g, Nasi 200g</td></tr>
        <tr><td><strong>Nasi Beef Sambal Matah</strong></td><td>Rp 38.000</td><td>Beef Slice 1 pack, Sambal Matah 30g, Masako 5g, Slada 5g, Timun 15g, Nasi 200g</td></tr>
        <tr><td><strong>Nasi Ayam Sambal Matah</strong></td><td>Rp 31.000</td><td>Ayam Kecil 1 pcs, Sambal Matah 30g, Nasi 200g, Slada 5g, Timun 15g</td></tr>
        <tr><td><strong>Nasi Dori Sambal Matah</strong></td><td>Rp 35.000</td><td>Dori 1 pcs, Mix Flour 30g, Sambal Matah 30g, Nasi 200g, Slada 5g, Timun 15g</td></tr>
        <tr><td><strong>Nasi Goreng Spesial</strong></td><td>Rp 32.000</td><td>Base NG 15ml, Cabe Bakar 20g, Ayam Suir 10g, Baso Slice 10g, Kol/Sawi 40g, Minyak Wijen 5ml, Kecap 20g, Masako 5g, Micin 5g, Bawang Daun 10g, Telor 1 pcs, Nasi 200g, Slada, Acar 15g, Kerupuk 10g</td></tr>
        <tr><td><strong>Nasi Goreng Seafood</strong></td><td>Rp 32.000</td><td>Base NG 30ml, Cabe Bakar 20g, Seafood 1 pack, Kol/Sawi 40g, Minyak Wijen 5ml, Kecap 20g, Micin 2,5g, Masako 5g, Bawang Daun 10g, Nasi 200g, Slada, Acar 30g, Kerupuk 10g</td></tr>
        <tr><td><strong>Nasi Goreng Sambal Matah</strong></td><td>Rp 35.000</td><td>Ayam Pop 70g, Mix Flour 30g, Base NG 30ml, Telor 1 pcs, Kaldu Jamur 5g, Sambal Matah 30g, Nasi 200g, Slada, Acar 15g, Kerupuk 10g</td></tr>
        <tr><td><strong>Nasi Goreng Kambing</strong></td><td>Rp 38.000</td><td>Telor 1 pcs, Base NG 25ml, Base Kambing 1 pack, Nasi 200g, Kecap 15g, Bubuk Kari 15g, Masako 20g, Bawang Daun 15g, Gula 10g, Micin 5g</td></tr>
        <tr><td><strong>Nasi Cumi Saos Padang</strong></td><td>Rp 32.000</td><td>Sereh, Lengkuas, Daun Jeruk 1 pcs, Cumi 60g, Bawang Bombay, Cabe Merah Besar 2 pcs, Saos Cabe 50ml, Masako 5g, Micin 2,5g, Gula 2g, Nasi 200g, Slada, Timun</td></tr>
        <tr><td><strong>Nasi Udang Saos Padang</strong></td><td>Rp 32.000</td><td>Sereh, Lengkuas, Daun Jeruk 1 pcs, Udang 60g, Bawang Bombay, Cabe Merah Besar 2 pcs, Saos Cabe 50ml, Masako 5g, Micin 2,5g, Gula 2,5g, Nasi 200g, Slada, Timun</td></tr>
        <tr><td><strong>Nasi Cumi Cabe Garam</strong></td><td>Rp 35.000</td><td>Cumi 60g, Mix Flour 30g, Chop Garlic 10g, Saos Tiram 20ml, Gula 10g, Cabe Rawit 10g, Bawang Daun 10g, Cabe Ijo Keriting 10g, Nasi 200g, Slada, Timun</td></tr>
        <tr><td><strong>Nasi udang Cabe Garam</strong></td><td>Rp 35.000</td><td>Udang 60g, Mix Flour 30g, Chop Garlic 10g, Saos Tiram 20ml, Gula 10g, Cabe Rawit 10g, Bawang Daun 10g, Cabe Ijo Keriting 10g, Nasi 200g, Slada, Timun</td></tr>
        <tr><td><strong>Kwetiau Goreng Seafood</strong></td><td>Rp 32.000</td><td>Seafood 1 pack, Kwetiau 1 pack, Telor 1 pcs, Masako 5g, Gula 5g, Micin 2,5g, Minyak Ikan 5ml, Kol 40g, Kecap 20g, Acar 15g</td></tr>
        <tr><td><strong>Kwetiau Goreng Ayam</strong></td><td>Rp 32.000</td><td>Ayam Suir 20g, Baso 20g, Kwetiau 1 pack, Telor 1 pcs, Masako 5g, Gula 2,5g, Micin 2,5g, Minyak Wijen 5ml, Kol 40g, Kecap 20g, Acar 15g</td></tr>
        <tr><td><strong>Kwetiaw Siram Ayam</strong></td><td>Rp 32.000</td><td>Kwetiau 1 pack, Telor 1 pcs, Ayam Suir 20g, Baso 20g, Maizena 10g, Kol 40g, Minyak Wijen 5ml, Masako 5g, Micin 2,5g, Gula 2,5g, Kerupuk 10g</td></tr>
        <tr><td><strong>Kwetiaw Siram Seafood</strong></td><td>Rp 35.000</td><td>Kwetiau 1 pack, Telor 1 pcs, Seafood 1 pack, Saos Tiram 5g, Maizena 10g, Kol 40g, Minyak Ikan 5ml, Masako 5g, Micin 2,5g, Gula 2,5g, Kerupuk 10g</td></tr>
        <tr><td><strong>Mie Godog Posmivo</strong></td><td>Rp 28.000</td><td>Bumbu Kuning 20g, Cabe Bakar 15g, Base NG 30ml, Baso 20g, Ayam Suir 20g, Telor 1, Saos 10ml, Kecap 15g, Ladaku 2,5g, Masako 5g, Gula 2,5g, Micin 2,5g, Kol 40g, Mie 1 pack</td></tr>
        <tr><td><strong>Mie Goreng Posmivo</strong></td><td>Rp 28.000</td><td>Mie Burung Dara 1 pack, Ayam Suir 20g, Baso 20g, Kol 40g, Masako 5g, Micin 2,5g, Gula 5g, Minyak Wijen 10ml, Telor 1, Saos 10ml, Kecap 15g, Base NG 15ml</td></tr>
        <tr><td><strong>Omurice Chicken Katsu</strong></td><td>Rp 35.000</td><td>Dada Slice 60g, Telor 2 pcs, Masako 2,5g, Baby Romain 10g, Timun 15g, Tepung Roti 20g, Nasi 200g</td></tr>
      </tbody>
    </table>

    <div class="footer">
      <span>Posmivo Signature Cibadak · Laporan Manajemen Resep & Persediaan POS</span>
      <span>Halaman 6 dari 8</span>
    </div>
  </div>

  <!-- ==================== HALAMAN 7: RESEP DAPUR - DAUN JERUK, SNACK & DESSERT ==================== -->
  <div class="page">
    <div class="header-bar">
      <div class="brand-block">
        ${logoDataUri ? `<img class="logo-img" src="${logoDataUri}" alt="Logo">` : ''}
        <div class="brand-text">
          <h1>Posmivo Coffee & Resto</h1>
          <p>BOM Resep Baku — Makanan Dapur (Bagian 2)</p>
        </div>
      </div>
      <div class="doc-meta">
        <div><strong>KATALOG RESEP DAPUR (2)</strong></div>
        <div>Daun Jeruk, Snack & Dessert</div>
      </div>
    </div>

    <h2>10. Resep Kategori DAUN JERUK (14 Menu Nasi Daun Jeruk Spesial)</h2>
    <p style="margin: 0 0 5px 0; font-size: 7.5pt; color: var(--muted);">
      Seluruh hidangan nasi daun jeruk mengadopsi lauk Main Course dengan racikan <strong>Nasi Daun Jeruk</strong> (Nasi 200g + Daun Jeruk 2 pcs/2g + Kaldu Jamur 5g):
    </p>
    <table>
      <thead>
        <tr>
          <th style="width: 27%;">Nama Menu</th>
          <th style="width: 10%;">Harga</th>
          <th style="width: 63%;">Formulasi Resep & Takaran Bahan Baku</th>
        </tr>
      </thead>
      <tbody>
        <tr><td><strong>Nasi Daun Jeruk Bakar Rujak</strong></td><td>Rp 35.000</td><td>Ayam Besar 1 pcs, Nasi 200g, Daun Jeruk 2g, Kaldu Jamur 5g, Cabe Bakar 20g, Masako, Gula, Kecap, Tahu, Slada, Timun, Sambal Merah</td></tr>
        <tr><td><strong>Nasi Daun Jeruk Bakar Manis</strong></td><td>Rp 35.000</td><td>Ayam Besar 1 pcs, Nasi 200g, Daun Jeruk 2g, Kaldu Jamur 5g, Minyak Wijen, Masako, Kecap, Air, Tahu, Sambal Merah, Slada, Timun, Wijen</td></tr>
        <tr><td><strong>Nasi Daun Jeruk Ayam Serundeng</strong></td><td>Rp 35.000</td><td>Ayam Besar 1 pcs, Nasi 200g, Daun Jeruk 2g, Kaldu Jamur 5g, Serundeng 30g, Timun, Slada, Tahu, Sambal Merah 20g</td></tr>
        <tr><td><strong>Nasi Daun Jeruk Ayam Cabe Ijo</strong></td><td>Rp 35.000</td><td>Ayam Besar 1 pcs, Nasi 200g, Daun Jeruk 2g, Kaldu Jamur 5g, Sambel Ijo 30g, Tahu, Slada, Timun</td></tr>
        <tr><td><strong>Nasi Daun Jeruk Ayam Geprek</strong></td><td>Rp 35.000</td><td>Ayam Geprek 1 pcs, Nasi 200g, Daun Jeruk 2g, Kaldu Jamur 5g, Sambal Geprek 30g, Tahu, Slada, Timun</td></tr>
        <tr><td><strong>Nasi Daun Jeruk Ayam Teriyaki</strong></td><td>Rp 35.000</td><td>Ayam Kecil 1 pcs, Nasi 200g, Daun Jeruk 2g, Kaldu Jamur 5g, Minyak Wijen, Base NG, Teriyaki 20ml, Kecap, Masako, Micin, Ladaku, Gula, Slada, Timun, Sambal Merah</td></tr>
        <tr><td><strong>Nasi Daun Jeruk Beef Teriyaki</strong></td><td>Rp 39.000</td><td>Beef Slice 1 pack, Nasi 200g, Daun Jeruk 2g, Kaldu Jamur 5g, Base NG, Teriyaki 20ml, Masako, Ladaku, Micin, Kecap, Gula, Slada, Timun, Wijen, Sambal Merah</td></tr>
        <tr><td><strong>Daun Jeruk Beef Sambal Matah</strong></td><td>Rp 42.000</td><td>Beef Slice 1 pack, Nasi 200g, Daun Jeruk 2g, Kaldu Jamur 5g, Sambal Matah 30g, Masako 5g, Slada, Timun</td></tr>
        <tr><td><strong>Daun Jeruk Ayam Sambal Matah</strong></td><td>Rp 35.000</td><td>Ayam Kecil 1 pcs, Nasi 200g, Daun Jeruk 2g, Kaldu Jamur 5g, Sambal Matah 30g, Slada, Timun</td></tr>
        <tr><td><strong>Daun Jeruk Dori Sambal Matah</strong></td><td>Rp 39.000</td><td>Dori 1 pcs, Mix Flour 30g, Sambal Matah 30g, Nasi 200g, Daun Jeruk 2g, Kaldu Jamur 5g, Slada, Timun</td></tr>
        <tr><td><strong>Daun Jeruk Cumi Saos Padang</strong></td><td>Rp 36.000</td><td>Cumi 60g, Nasi 200g, Kaldu Jamur 5g, Daun Jeruk 3 pcs (saos+nasi), Sereh, Lengkuas, Bombay, Cabe Besar 2 pcs, Saos Cabe 50ml, Masako, Micin, Gula, Slada, Timun</td></tr>
        <tr><td><strong>Daun Jeruk Udang Saos Padang</strong></td><td>Rp 36.000</td><td>Udang 60g, Nasi 200g, Kaldu Jamur 5g, Daun Jeruk 3 pcs (saos+nasi), Sereh, Lengkuas, Bombay, Cabe Besar 2 pcs, Saos Cabe 50ml, Masako, Micin, Gula, Slada, Timun</td></tr>
        <tr><td><strong>Daun Jeruk Cumi Cabe Garam</strong></td><td>Rp 39.000</td><td>Cumi 60g, Mix Flour 30g, Chop Garlic 10g, Saos Tiram 20ml, Gula 10g, Cabe Rawit 10g, Bawang Daun 10g, Cabe Ijo 10g, Nasi 200g, Daun Jeruk 2g, Kaldu Jamur 5g, Slada, Timun</td></tr>
        <tr><td><strong>Daun Jeruk Udang Cabe Garam</strong></td><td>Rp 39.000</td><td>Udang 60g, Mix Flour 30g, Chop Garlic 10g, Saos Tiram 20ml, Gula 10g, Cabe Rawit 10g, Bawang Daun 10g, Cabe Ijo 10g, Nasi 200g, Daun Jeruk 2g, Kaldu Jamur 5g, Slada, Timun</td></tr>
      </tbody>
    </table>

    <h2>11. Resep Kategori SNACK / APPETIZER (17 Menu) & DESSERT (2 Menu)</h2>
    <table>
      <thead>
        <tr>
          <th style="width: 27%;">Nama Menu</th>
          <th style="width: 10%;">Harga</th>
          <th style="width: 63%;">Formulasi Resep & Takaran Bahan Baku</th>
        </tr>
      </thead>
      <tbody>
        <tr><td><strong>Pop Chicken With Fries</strong></td><td>Rp 35.000</td><td>Kentang 1 pack, Ayam Pop 70gr, Selada 5gr, Saos Cabe 20ml, Saos Tomat 20ml</td></tr>
        <tr><td><strong>French Fries</strong></td><td>Rp 23.000</td><td>Kentang 1 pack, Masako 5gr, Parsley 2,5gr, Saos Cabe 20ml</td></tr>
        <tr><td><strong>French Fries Melted Cheese</strong></td><td>Rp 25.000</td><td>Kentang 1 pack, Masako 5gr, Parsley 2,5gr, Saus Keju 20ml, Saos Cabe 20ml</td></tr>
        <tr><td><strong>Gyoza Goreng / Kukus</strong></td><td>Rp 23.000</td><td>Gyoza 1 pack, Saos Cabe 20ml</td></tr>
        <tr><td><strong>Gyoza Kuah</strong></td><td>Rp 23.000</td><td>Gyoza 1 pack, Bawang Daun 5gr, Cabe Rawit 5gr, Masako 5gr, Micin 2,5gr, Ladaku 1gr</td></tr>
        <tr><td><strong>Dimsum Goreng / Kukus</strong></td><td>Rp 23.000</td><td>Dimsum 1 pack, Saos Cabe 20ml</td></tr>
        <tr><td><strong>Flater Mix</strong></td><td>Rp 28.000</td><td>Flater Mix 1 pack, Saos Cabe 20ml</td></tr>
        <tr><td><strong>Cheese Roll</strong></td><td>Rp 22.000</td><td>Cheese Roll 6 pcs, Keju 40gr, SKM 30ml</td></tr>
        <tr><td><strong>Pisang Bakar Keju Coklat</strong></td><td>Rp 32.000</td><td>Pisang 3 pcs, Mentega 20gr, Keju 40gr, SKM 30ml, Meses 5gr</td></tr>
        <tr><td><strong>Tempe Mendoan</strong></td><td>Rp 23.000</td><td>Tempe 4 slice, Cabe Rawit 10gr, Bawang Daun 10gr, Kecap 20ml, Masako 1gr</td></tr>
        <tr><td><strong>Tahu Cabe Garam</strong></td><td>Rp 25.000</td><td>Tahu 3 pcs, Cabe Rawit 10gr, Bawang Daun 5gr, Cabe Keriting 5gr, Saos Tiram 15ml, Gula 5gr</td></tr>
        <tr><td><strong>Cireng Rujak</strong></td><td>Rp 23.000</td><td>Cireng 1 pack, Sambal Cireng 20gr</td></tr>
        <tr><td><strong>Pisang Caramel</strong></td><td>Rp 23.000</td><td>Pisang 3 pcs, Adonan Pisang 30gr, Caramel Sauce 10ml, Wijen 0,5gr, Flaa 20ml</td></tr>
        <tr style="border-top: 1.5px solid var(--primary);"><td colspan="3" style="background: var(--primary-soft); font-weight: 700; color: var(--primary);">KATEGORI DESSERT & ADDITIONAL</td></tr>
        <tr><td><strong>Milo Lava Toast</strong></td><td>Rp 25.000</td><td>Roti 3 pcs, Adonan French Toast 50gr, Milk Based 20ml, Milo 11gr (~0.5 pcs)</td></tr>
        <tr><td><strong>French Toast</strong></td><td>Rp 25.000</td><td>Roti 2 pcs, Adonan French Toast 50gr, Eskrim 50gr, Tuiled 1 pcs, Gula 15gr</td></tr>
        <tr><td><strong>Add On Capcay</strong></td><td>Rp 15.000</td><td>Capcay 1 pack, Base NG 15ml, Saos Tiram 5ml, Masako 2,5g, Gula 2,5g, Micin 2,5g, Seafood 1 pack, Maizena 15g, Minyak Wijen 2,5ml</td></tr>
        <tr><td><strong>Add On Garlic Pakcoy</strong></td><td>Rp 15.000</td><td>Chop Garlic 5g, Masako 2,5g, Gula 1g, Micin 2,5g, Pakcoy 100g, Minyak Wijen 5ml, Maizena 15g</td></tr>
      </tbody>
    </table>

    <div class="footer">
      <span>Posmivo Signature Cibadak · Laporan Manajemen Resep & Persediaan POS</span>
      <span>Halaman 7 dari 8</span>
    </div>
  </div>

  <!-- ==================== HALAMAN 8: SOP OPERASIONAL & PENGESAHAN ==================== -->
  <div class="page">
    <div class="header-bar">
      <div class="brand-block">
        ${logoDataUri ? `<img class="logo-img" src="${logoDataUri}" alt="Logo">` : ''}
        <div class="brand-text">
          <h1>Posmivo Coffee & Resto</h1>
          <p>Standar Operasional Prosedur (SOP) & Lembar Pengesahan</p>
        </div>
      </div>
      <div class="doc-meta">
        <div><strong>SOP & PENGESAHAN RESEP</strong></div>
        <div>Status: Berlaku Efektif</div>
      </div>
    </div>

    <h2>12. Standar Prosedur Operasional (SOP) Kontrol Stok & Resep POS</h2>
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 12px;">
      <div style="background: var(--card-bg); border: 1px solid var(--line); border-radius: 6px; padding: 10px;">
        <h3 style="margin-top: 0; color: var(--primary);">A. Aturan Kerja Barista & Bar</h3>
        <ol style="margin: 0; padding-left: 14px; font-size: 7.8pt; line-height: 1.45;">
          <li><strong>Disiplin Takaran:</strong> Gunakan jigger/timbangan digital untuk takaran sirup, susu, dan bubuk powder.</li>
          <li><strong>Prep Pagi:</strong> Pastikan seduhan teh cair dan perasan lemon sudah dibuat sebelum jam buka kedai.</li>
          <li><strong>Pencatatan Wastage:</strong> Jika terjadi tumpah atau kesalahan tuang, segera catat di menu penyesuaian stok kasir agar fisik tetap akurat.</li>
          <li><strong>Kebersihan Grinder:</strong> Pastikan settingan espresso gilingan kalibrasi 18g yielding 36ml liquid espresso.</li>
        </ol>
      </div>

      <div style="background: var(--card-bg); border: 1px solid var(--line); border-radius: 6px; padding: 10px;">
        <h3 style="margin-top: 0; color: var(--primary);">B. Aturan Kerja Dapur (Kitchen)</h3>
        <ol style="margin: 0; padding-left: 14px; font-size: 7.8pt; line-height: 1.45;">
          <li><strong>Porsi Protein Tetap:</strong> Ayam Besar (1 potong), Ayam Kecil (1 potong), Cumi & Udang (60 gram timbang).</li>
          <li><strong>Prep Nasi Daun Jeruk:</strong> Nasi daun jeruk dimasak sesuai porsi harian (200g per porsi bowl).</li>
          <li><strong>Porsi Sambal Standar:</strong> Semua sambal (Merah, Ijo, Geprek, Matah) disajikan tepat 30 gram.</li>
          <li><strong>FIFO (First In First Out):</strong> Gunakan bahan mentah sayur & daging beku yang masuk lebih awal terlebih dahulu.</li>
        </ol>
      </div>
    </div>

    <h2>13. Pengesahan Laporan Implementasi Resep & Persediaan</h2>
    <p style="margin: 0 0 10px 0; font-size: 8pt; color: var(--muted);">
      Dokumen ini disahkan sebagai acuan operasional resmi kedai dalam pengendalian biaya pokok penjualan (COGS), pemantauan stok real-time, dan standar mutu produk pada sistem POS Posmivo:
    </p>

    <table class="sign-table">
      <tr>
        <td>
          <strong style="color: var(--primary); font-size: 8.5pt;">DIPERIKSA & DISUSUN OLEH</strong>
          <div style="font-size: 7.5pt; color: var(--muted); margin-top: 2px;">Head Barista & Kitchen Leader</div>
          <div class="sign-space"></div>
          <div style="font-weight: 700;">( ............................................................ )</div>
          <span style="color: var(--muted); font-size: 7pt;">Tanggal: _____ / _____ / 2026</span>
        </td>
        <td>
          <strong style="color: var(--primary); font-size: 8.5pt;">DISETUJUI & DISAHKAN OLEH</strong>
          <div style="font-size: 7.5pt; color: var(--muted); margin-top: 2px;">Pemilik Usaha (Owner / Manajemen)</div>
          <div class="sign-space"></div>
          <div style="font-weight: 700;">( ............................................................ )</div>
          <span style="color: var(--muted); font-size: 7pt;">Tanggal: _____ / _____ / 2026</span>
        </td>
      </tr>
    </table>

    <div class="footer">
      <span>Posmivo Signature Cibadak · Laporan Manajemen Resep & Persediaan POS</span>
      <span>Halaman 8 dari 8</span>
    </div>
  </div>

</body>
</html>
`;

    // 5. Tulis file HTML
    const htmlPath = path.join(rootDir, 'scripts/report-resep-persediaan.html');
    const pdfPath = path.join(rootDir, 'REPORT_PERSEDIAAN_DAN_RESEP_POSMIVO_POS.pdf');
    const docsPdfPath = path.join(rootDir, 'docs/REPORT_PERSEDIAAN_DAN_RESEP_POSMIVO_POS.pdf');
    const publicPdfPath = path.join(rootDir, 'apps/web/public/images/REPORT_PERSEDIAAN_DAN_RESEP_POSMIVO_POS.pdf');
    const artifactPdfPath = path.join(
      process.env.HOME || '',
      '.gemini/antigravity/brain/b77c7442-40c3-4537-94bb-b38dc4b69393/REPORT_PERSEDIAAN_DAN_RESEP_POSMIVO_POS.pdf'
    );

    fs.writeFileSync(htmlPath, html, 'utf-8');
    console.log('HTML report written to:', htmlPath);

    // 6. Generate PDF via Chrome headless
    const chromePath = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
    if (fs.existsSync(chromePath)) {
      console.log('Generating PDF via Google Chrome headless...');
      const cmd = `"${chromePath}" --headless=new --disable-gpu --no-pdf-header-footer --print-to-pdf="${pdfPath}" "${htmlPath}"`;
      execSync(cmd, { stdio: 'inherit' });
      console.log('PDF generated at:', pdfPath);

      fs.copyFileSync(pdfPath, docsPdfPath);
      fs.copyFileSync(pdfPath, publicPdfPath);
      if (fs.existsSync(path.dirname(artifactPdfPath))) {
        fs.copyFileSync(pdfPath, artifactPdfPath);
      }
      console.log('PDF successfully distributed to docs, web public, and artifact folder!');

      // Convert pages to PNG for preview using PyMuPDF (fitz)
      const artifactDir = path.dirname(artifactPdfPath);
      const pythonScript = `
import fitz
import os

doc = fitz.open("${pdfPath}")
print(f"Total pages in PDF: {len(doc)}")
for i, page in enumerate(doc):
    pix = page.get_pixmap(dpi=150)
    out_path = os.path.join("${artifactDir}", f"report_page_{i+1}.png")
    pix.save(out_path)
    print(f"Saved: {out_path}")
`;
      try {
        execSync(`python3 -c '${pythonScript}'`, { stdio: 'inherit' });
        console.log('PDF pages converted to preview images in artifact folder!');
      } catch (err) {
        console.warn('Warning: Could not convert pages to images:', err.message);
      }
    } else {
      console.error('Google Chrome not found at:', chromePath);
    }
  } catch (error) {
    console.error('❌ GAGAL:', error);
    process.exit(1);
  } finally {
    await close();
    process.exit(0);
  }
}

generateReport();
