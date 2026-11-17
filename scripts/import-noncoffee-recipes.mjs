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

const nonCoffeeRecipes = [
  {
    category: 'NON COFFEE',
    productName: 'Matcha',
    items: [
      { ingredientName: 'Ceremonial Matcha', fallback: 'Powder Matcha', quantity: 4, unitInRecipe: '3-5 gr (4gr)', dbUnit: 'g', isNew: true },
      { ingredientName: 'Simple Syrup', quantity: 20, unitInRecipe: '20 ml', dbUnit: 'ml' },
      { ingredientName: 'Milk Based', quantity: 120, unitInRecipe: '120 ml', dbUnit: 'ml' },
    ],
  },
  {
    category: 'NON COFFEE',
    productName: 'Red Velvet',
    items: [
      { ingredientName: 'Powder Red Velvet', quantity: 20, unitInRecipe: '20 gr', dbUnit: 'g' },
      { ingredientName: 'Milk Based', quantity: 120, unitInRecipe: '120 ml', dbUnit: 'ml' },
    ],
  },
  {
    category: 'NON COFFEE',
    productName: 'Taro',
    items: [
      { ingredientName: 'Powder Taro', quantity: 20, unitInRecipe: '20 gr', dbUnit: 'g' },
      { ingredientName: 'Milk Based', quantity: 120, unitInRecipe: '120 ml', dbUnit: 'ml' },
    ],
  },
  {
    category: 'NON COFFEE',
    productName: 'Chocolate',
    items: [
      { ingredientName: 'Powder Dark Chocolate', quantity: 5, unitInRecipe: '5 gr', dbUnit: 'g' },
      { ingredientName: 'Simple Syrup', quantity: 20, unitInRecipe: '20 ml', dbUnit: 'ml' },
      { ingredientName: 'Milk Based', quantity: 120, unitInRecipe: '120 ml', dbUnit: 'ml' },
    ],
  },
  {
    category: 'NON COFFEE',
    productName: 'Strawberry Milk',
    items: [
      { ingredientName: 'Strawberry Jam', quantity: 40, unitInRecipe: '40 gr', dbUnit: 'g' },
      { ingredientName: 'Milk Based', quantity: 120, unitInRecipe: '120 ml', dbUnit: 'ml' },
    ],
  },
  {
    category: 'NON COFFEE',
    productName: 'Blueberry Milk',
    items: [
      { ingredientName: 'Blueberry Jam', quantity: 40, unitInRecipe: '40 gr', dbUnit: 'g' },
      { ingredientName: 'Milk Based', quantity: 120, unitInRecipe: '120 ml', dbUnit: 'ml' },
    ],
  },
  {
    category: 'NON COFFEE',
    productName: 'Choco Berry',
    matchNames: ['Choco Berry', 'Chocoberry', 'Choco-Berry'],
    items: [
      { ingredientName: 'Syrup Strawberry', quantity: 20, unitInRecipe: '20 ml', dbUnit: 'g' },
      { ingredientName: 'Strawberry Jam', quantity: 15, unitInRecipe: '10-15 gr (15gr)', dbUnit: 'g' },
      { ingredientName: 'Milk Based', quantity: 120, unitInRecipe: '120 ml', dbUnit: 'ml' },
      { ingredientName: 'Powder Dark Chocolate', quantity: 4, unitInRecipe: '3-5 gr (4gr)', dbUnit: 'g' },
    ],
  },
  {
    category: 'NON COFFEE',
    productName: 'Choco pistacio',
    matchNames: ['Choco pistacio', 'Chocopistachio', 'Choco Pistachio'],
    items: [
      { ingredientName: 'Syrup Pistachio', quantity: 25, unitInRecipe: '25 ml', dbUnit: 'g' },
      { ingredientName: 'Milk Based', quantity: 120, unitInRecipe: '120 ml', dbUnit: 'ml' },
      { ingredientName: 'Powder Dark Chocolate', quantity: 4, unitInRecipe: '3-5 gr (4gr)', dbUnit: 'g' },
      { ingredientName: 'Omela UHT', quantity: 10, unitInRecipe: '10 ml', dbUnit: 'ml' },
      { ingredientName: 'Transwhip Cream', quantity: 20, unitInRecipe: '20 ml', dbUnit: 'ml' },
      { ingredientName: 'Kacang Pistachio', quantity: 2, unitInRecipe: '2 gr', dbUnit: 'g' },
    ],
  },
  {
    category: 'NON COFFEE',
    productName: 'Vanilla milkshake',
    matchNames: ['Vanilla milkshake', 'Vanilla Milkshake'],
    items: [
      { ingredientName: 'Syrup Vanilla', quantity: 25, unitInRecipe: '25 ml', dbUnit: 'g' },
      { ingredientName: 'Milk Based', quantity: 120, unitInRecipe: '120 ml', dbUnit: 'ml' },
    ],
  },
  {
    category: 'NON COFFEE',
    productName: 'Susu Aren',
    items: [
      { ingredientName: 'Gula Aren', quantity: 25, unitInRecipe: '25 ml', dbUnit: 'g' },
      { ingredientName: 'Milk Based', quantity: 120, unitInRecipe: '120 ml', dbUnit: 'ml' },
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

    // Ambil kategori NON COFFEE
    let [nonCoffeeCat] = await sql`
      select id, name from categories 
      where organization_id=${org.id} and (upper(name) = 'NON COFFEE' or upper(name) like '%NON%COFFEE%')
      order by sort_order asc limit 1
    `;
    if (!nonCoffeeCat) {
      const [newCat] = await sql`
        insert into categories (organization_id, name, sort_order, active)
        values (${org.id}, 'NON COFFEE', 1, true)
        returning id, name
      `;
      nonCoffeeCat = newCat;
    }
    console.log(`Kategori Non Coffee: ${nonCoffeeCat.name} (${nonCoffeeCat.id})`);

    // 1. Pastikan bahan baru terdaftar di tabel ingredients
    const newIngredientsToEnsure = [
      { name: 'Ceremonial Matcha', unit: 'g', area: 'bar' },
      { name: 'Milk Based', unit: 'ml', area: 'bar' },
    ];

    console.log('\n--- 1. Memeriksa & Mendaftarkan Bahan Baru NON COFFEE ke Persediaan ---');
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

    const findIng = (name, fallback) => {
      const lower = name.toLowerCase();
      if (ingMap.has(lower)) return ingMap.get(lower);
      if (lower === 'brown sugar' && ingMap.has('gula aren')) return ingMap.get('gula aren');
      if (fallback && ingMap.has(fallback.toLowerCase())) return ingMap.get(fallback.toLowerCase());
      return null;
    };

    // 3. Pastikan menu produk ada, atau daftarkan jika belum ada
    console.log('\n--- 2. Memeriksa & Menghubungkan Produk Menu NON COFFEE ---');
    const allProducts = await sql`select id, name, sku, category_id, price from products where organization_id=${org.id}`;
    const prodMap = new Map();
    for (const p of allProducts) {
      prodMap.set(p.name.toLowerCase(), p);
    }

    const processedRecipes = [];

    await sql.begin(async (tx) => {
      for (const recipeDef of nonCoffeeRecipes) {
        let product = null;
        const candidates = [recipeDef.productName, ...(recipeDef.matchNames || [])];
        for (const c of candidates) {
          if (prodMap.has(c.toLowerCase())) {
            product = prodMap.get(c.toLowerCase());
            break;
          }
        }

        if (!product) {
          const sku = automaticSku(recipeDef.productName);
          const [created] = await tx`
            insert into products (
              organization_id, category_id, sku, name, image_url, price, active
            ) values (
              ${org.id}, ${nonCoffeeCat.id}, ${sku}, ${recipeDef.productName}, '', 25000.00, true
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
          const ing = findIng(item.ingredientName, item.fallback);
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

    console.log(`\n🎉 SUKSES! ${processedRecipes.length} resep NON COFFEE berhasil diinput ke database POS!`);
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
  console.error('Fatal Error input resep NON COFFEE:', err);
  process.exit(1);
});
