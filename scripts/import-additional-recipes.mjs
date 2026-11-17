import { randomUUID } from 'node:crypto';
import { createDatabase } from '../packages/database/dist/index.js';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL is required');

function automaticSku(label) {
  const prefix = label
    .normalize('NFKD')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 18)
    .toUpperCase();
  return `${prefix || 'ITEM'}-${randomUUID().replaceAll('-', '').slice(0, 6).toUpperCase()}`;
}

const additionalRecipes = [
  {
    category: 'ADDITIONAL',
    productName: 'Tahu',
    matchNames: ['Tahu', 'ADD ON TAHU', 'Add On Tahu'],
    items: [
      { ingredientName: 'Tahu', quantity: 2, unitInRecipe: '2 pcs', dbUnit: 'pcs' },
    ],
  },
  {
    category: 'ADDITIONAL',
    productName: 'Nasi Daun Jeruk',
    matchNames: ['Nasi Daun Jeruk', 'ADD ON NASI DAUN JERUK', 'Add On Nasi Daun Jeruk'],
    items: [
      { ingredientName: 'Nasi', quantity: 200, unitInRecipe: '200gr', dbUnit: 'g', isNew: true },
      { ingredientName: 'Kaldu Jamur', quantity: 0.5, unitInRecipe: '5gr (~0.5 sachet)', dbUnit: 'pcs' },
      { ingredientName: 'Daun Jeruk', quantity: 2, unitInRecipe: '2 pcs', dbUnit: 'g' },
    ],
  },
  {
    category: 'ADDITIONAL',
    productName: 'Add On Capcay',
    matchNames: ['Add On Capcay', 'ADD ON CAPCAY', 'Capcay'],
    isNewProduct: true,
    items: [
      { ingredientName: 'Capcay', quantity: 1, unitInRecipe: '1 pack', dbUnit: 'pcs', isNew: true },
      { ingredientName: 'Base NG', quantity: 15, unitInRecipe: '15ml', dbUnit: 'ml', isNew: true },
      { ingredientName: 'Saos Tiram', quantity: 5, unitInRecipe: '5ml', dbUnit: 'g' },
      { ingredientName: 'Masako', quantity: 2.5, unitInRecipe: '2,5gr', dbUnit: 'g' },
      { ingredientName: 'Gula Pasir', quantity: 2.5, unitInRecipe: '2,5gr', dbUnit: 'g' },
      { ingredientName: 'Micin', quantity: 2.5, unitInRecipe: '2,5gr', dbUnit: 'g' },
      { ingredientName: 'Seafood', quantity: 1, unitInRecipe: '1 pack', dbUnit: 'pcs' },
      { ingredientName: 'Maizena', quantity: 15, unitInRecipe: '15gr', dbUnit: 'g', isNew: true },
      { ingredientName: 'Minyak Wijen', quantity: 2.5, unitInRecipe: '2,5ml', dbUnit: 'ml' },
    ],
  },
  {
    category: 'ADDITIONAL',
    productName: 'Add On Garlic Pakcoy',
    matchNames: ['Add On Garlic Pakcoy', 'ADD ON GARLIC PAKCOY', 'Garlic Pakcoy'],
    isNewProduct: true,
    items: [
      { ingredientName: 'Chop Garlic', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g', isNew: true },
      { ingredientName: 'Masako', quantity: 2.5, unitInRecipe: '2,5gr', dbUnit: 'g' },
      { ingredientName: 'Gula Pasir', quantity: 1, unitInRecipe: '1gr', dbUnit: 'g' },
      { ingredientName: 'Micin', quantity: 2.5, unitInRecipe: '2,5gr', dbUnit: 'g' },
      { ingredientName: 'Pakcoy', quantity: 100, unitInRecipe: '100gr', dbUnit: 'g', isNew: true },
      { ingredientName: 'Maizena', quantity: 15, unitInRecipe: '15gr', dbUnit: 'g', isNew: true },
      { ingredientName: 'Minyak Wijen', quantity: 5, unitInRecipe: '5ml (2,5ml + 2,5ml)', dbUnit: 'ml' },
    ],
  },
];

async function main() {
  console.log(`Connecting to: ${databaseUrl.replace(/:[^:]*@/, ':***@')}`);
  const { client: sql, close } = createDatabase(databaseUrl);

  try {
    const [org] = await sql`select id, name from organizations limit 1`;
    if (!org) throw new Error('Organisasi tidak ditemukan.');
    console.log(`Organisasi: ${org.name} (${org.id})`);

    const [outlet] = await sql`select id, name from outlets where organization_id=${org.id} limit 1`;
    if (!outlet) throw new Error('Outlet tidak ditemukan.');
    console.log(`Outlet: ${outlet.name} (${outlet.id})`);

    // Ambil kategori Additional
    let [addCat] = await sql`
      select id, name from categories 
      where organization_id=${org.id} and (upper(name) = 'ADDITIONAL' or upper(name) like '%ADD%')
      order by sort_order asc limit 1
    `;
    if (!addCat) {
      const [newCat] = await sql`
        insert into categories (organization_id, name, sort_order, active)
        values (${org.id}, 'Additional', 6, true)
        returning id, name
      `;
      addCat = newCat;
    }
    console.log(`Kategori Additional: ${addCat.name} (${addCat.id})`);

    // 1. Pastikan bahan baru terdaftar di tabel ingredients
    const newIngredientsToEnsure = [
      { name: 'Nasi', unit: 'g', area: 'kitchen' },
      { name: 'Capcay', unit: 'pcs', area: 'kitchen' },
      { name: 'Base NG', unit: 'ml', area: 'kitchen' },
      { name: 'Maizena', unit: 'g', area: 'kitchen' },
      { name: 'Chop Garlic', unit: 'g', area: 'kitchen' },
      { name: 'Pakcoy', unit: 'g', area: 'kitchen' },
      { name: 'Seafood', unit: 'pcs', area: 'kitchen' },
    ];

    console.log('\n--- 1. Memeriksa & Mendaftarkan Bahan Baru ADDITIONAL ke Persediaan ---');
    for (const ni of newIngredientsToEnsure) {
      const [existing] = await sql`
        select id, name, sku from ingredients 
        where organization_id=${org.id} and lower(name) = lower(${ni.name})
      `;
      if (!existing) {
        const sku = automaticSku(ni.name);
        const [inserted] = await sql`
          insert into ingredients (
            organization_id, name, sku, base_unit, unit_cost, reorder_point, preparation_area, active
          ) values (
            ${org.id}, ${ni.name}, ${sku}, ${ni.unit}, 0, 0, ${ni.area}, true
          ) returning id, name, sku, base_unit
        `;
        console.log(`+ Bahan baru terdaftar: ${inserted.name} (SKU: ${inserted.sku}, Satuan: ${inserted.base_unit}) - Stok: 0`);
      } else {
        console.log(`= Bahan sudah ada: ${existing.name} (SKU: ${existing.sku})`);
      }
    }

    // 2. Ambil peta seluruh ingredients
    const allIngredients = await sql`select id, name, sku, base_unit from ingredients where organization_id=${org.id}`;
    const ingMap = new Map();
    for (const ing of allIngredients) {
      ingMap.set(ing.name.toLowerCase(), ing);
    }

    const findIng = (name) => {
      const lower = name.toLowerCase();
      if (ingMap.has(lower)) return ingMap.get(lower);
      if (lower === 'gula' && ingMap.has('gula pasir')) return ingMap.get('gula pasir');
      if (lower === 'saori' && ingMap.has('saos tiram')) return ingMap.get('saos tiram');
      if (lower === 'chop garliic' && ingMap.has('chop garlic')) return ingMap.get('chop garlic');
      return null;
    };

    // 3. Pastikan menu produk ada, atau daftarkan jika belum ada
    console.log('\n--- 2. Memeriksa & Menghubungkan Produk Menu ADDITIONAL ---');
    const allProducts = await sql`select id, name, sku, category_id, price from products where organization_id=${org.id}`;
    const prodMap = new Map();
    for (const p of allProducts) {
      prodMap.set(p.name.toLowerCase(), p);
    }

    const processedRecipes = [];

    await sql.begin(async (tx) => {
      for (const recipeDef of additionalRecipes) {
        let product = null;
        for (const name of recipeDef.matchNames) {
          if (prodMap.has(name.toLowerCase())) {
            product = prodMap.get(name.toLowerCase());
            break;
          }
        }

        if (!product) {
          const sku = automaticSku(recipeDef.productName);
          const [created] = await tx`
            insert into products (
              organization_id, category_id, sku, name, image_url, price, active
            ) values (
              ${org.id}, ${addCat.id}, ${sku}, ${recipeDef.productName}, '', 15000.00, true
            ) returning id, name, sku, category_id, price
          `;
          product = created;
          prodMap.set(product.name.toLowerCase(), product);
          console.log(`+ Menu baru didaftarkan ke POS: ${product.name} (SKU: ${product.sku}, Harga: Rp 15.000)`);
        } else {
          console.log(`= Menu terdeteksi: ${product.name} (${product.id})`);
        }

        // Deaktivasi resep lama jika ada
        await tx`update recipes set active=false where product_id=${product.id}`;

        // Hitung versi resep berikutnya
        const [vRow] = await tx`select coalesce(max(version), 0) + 1 as next from recipes where product_id=${product.id}`;
        const nextVersion = Number(vRow?.next || 1);

        // Buat resep aktif baru
        const [newRecipe] = await tx`
          insert into recipes (product_id, version, yield_quantity, active)
          values (${product.id}, ${nextVersion}, 1, true)
          returning id, version
        `;

        // Masukkan item resep
        const lineSummaries = [];
        for (const item of recipeDef.items) {
          const ing = findIng(item.ingredientName);
          if (!ing) {
            throw new Error(`Bahan '${item.ingredientName}' tidak ditemukan dalam katalog ingredients!`);
          }

          await tx`
            insert into recipe_items (recipe_id, ingredient_id, quantity)
            values (${newRecipe.id}, ${ing.id}, ${item.quantity})
          `;

          lineSummaries.push(`${ing.name} ${item.unitInRecipe}`);
        }

        processedRecipes.push({
          category: recipeDef.category,
          menuName: product.name,
          recipeSummary: lineSummaries.join(', '),
          itemsCount: lineSummaries.length,
          version: nextVersion,
        });
      }
    });

    console.log(`\n🎉 SUKSES! ${processedRecipes.length} resep ADDITIONAL berhasil diinput ke database POS!`);
    console.table(
      processedRecipes.map((r) => ({
        Kategori: r.category,
        'Nama Menu': r.menuName,
        'Jumlah Bahan': r.itemsCount,
        Resep: r.recipeSummary,
      }))
    );
  } finally {
    await close();
  }
}

main().catch((err) => {
  console.error('Fatal Error input resep ADDITIONAL:', err);
  process.exit(1);
});
