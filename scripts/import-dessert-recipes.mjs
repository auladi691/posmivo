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

const dessertRecipes = [
  {
    category: 'DESSERT',
    productName: 'Milo Lava Toast',
    items: [
      { ingredientName: 'Roti', quantity: 3, unitInRecipe: '3 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Adonan French Toast', quantity: 50, unitInRecipe: '50gr', dbUnit: 'g', isNew: true },
      { ingredientName: 'Milk Based', quantity: 20, unitInRecipe: '20ml', dbUnit: 'ml', isNew: true },
      { ingredientName: 'Milo', quantity: 0.5, unitInRecipe: '11gr (~0.5 sachet)', dbUnit: 'pcs' },
    ],
  },
  {
    category: 'DESSERT',
    productName: 'French Toast',
    isNewProduct: true,
    items: [
      { ingredientName: 'Roti', quantity: 2, unitInRecipe: '2 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Adonan French Toast', quantity: 50, unitInRecipe: '50gr', dbUnit: 'g', isNew: true },
      { ingredientName: 'Eskrim', quantity: 50, unitInRecipe: '50gr', dbUnit: 'g', isNew: true },
      { ingredientName: 'Tuiled', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs', isNew: true },
      { ingredientName: 'Gula Pasir', quantity: 15, unitInRecipe: '15gr', dbUnit: 'g' },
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

    // Ambil kategori SNACK / DESSERT
    let [snackCat] = await sql`
      select id, name from categories 
      where organization_id=${org.id} and (upper(name) = 'SNACK' or upper(name) = 'DESSERT')
      order by sort_order asc limit 1
    `;
    if (!snackCat) {
      const [newCat] = await sql`
        insert into categories (organization_id, name, sort_order, active)
        values (${org.id}, 'SNACK', 5, true)
        returning id, name
      `;
      snackCat = newCat;
    }
    console.log(`Kategori Snack/Dessert: ${snackCat.name} (${snackCat.id})`);

    // 1. Pastikan bahan baru terdaftar di tabel ingredients
    const newIngredientsToEnsure = [
      { name: 'Adonan French Toast', unit: 'g', area: 'kitchen' },
      { name: 'Milk Based', unit: 'ml', area: 'kitchen' },
      { name: 'Eskrim', unit: 'g', area: 'kitchen' },
      { name: 'Tuiled', unit: 'pcs', area: 'kitchen' },
    ];

    console.log('\n--- 1. Memeriksa & Mendaftarkan Bahan Baru DESSERT ke Persediaan ---');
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
      if (lower === 'es krim' && ingMap.has('eskrim')) return ingMap.get('eskrim');
      if (lower === 'eskrim' && ingMap.has('es krim')) return ingMap.get('es krim');
      if (lower === 'tuile' && ingMap.has('tuiled')) return ingMap.get('tuiled');
      return null;
    };

    // 3. Pastikan menu produk ada, atau daftarkan jika belum ada
    console.log('\n--- 2. Memeriksa & Menghubungkan Produk Menu DESSERT ---');
    const allProducts = await sql`select id, name, sku, category_id, price from products where organization_id=${org.id}`;
    const prodMap = new Map();
    for (const p of allProducts) {
      prodMap.set(p.name.toLowerCase(), p);
    }

    const processedRecipes = [];

    await sql.begin(async (tx) => {
      for (const recipeDef of dessertRecipes) {
        let product = prodMap.get(recipeDef.productName.toLowerCase());

        if (!product) {
          const sku = automaticSku(recipeDef.productName);
          const [created] = await tx`
            insert into products (
              organization_id, category_id, sku, name, image_url, price, active
            ) values (
              ${org.id}, ${snackCat.id}, ${sku}, ${recipeDef.productName}, '', 25000.00, true
            ) returning id, name, sku, category_id, price
          `;
          product = created;
          prodMap.set(product.name.toLowerCase(), product);
          console.log(`+ Menu baru didaftarkan ke POS: ${product.name} (SKU: ${product.sku}, Harga: Rp 25.000)`);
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

    console.log(`\n🎉 SUKSES! ${processedRecipes.length} resep DESSERT berhasil diinput ke database POS!`);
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
  console.error('Fatal Error input resep DESSERT:', err);
  process.exit(1);
});
