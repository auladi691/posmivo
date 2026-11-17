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

const coldDrinkRecipes = [
  {
    category: 'COLD DRINK',
    productName: 'Mojito Virgin',
    matchNames: ['Mojito Virgin', 'Mojito Orgin'],
    items: [
      { ingredientName: 'Mojito Mint', quantity: 20, unitInRecipe: '20 ml', dbUnit: 'g' },
      { ingredientName: 'Juice Lemon', quantity: 20, unitInRecipe: '20 ml', dbUnit: 'ml', isNew: true },
      { ingredientName: 'Air Soda (Zoda)', quantity: 100, unitInRecipe: '100 ml', dbUnit: 'ml' },
      { ingredientName: 'Daun Mint', quantity: 2, unitInRecipe: '2g', dbUnit: 'g' },
      { ingredientName: 'Slice Lemon', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs', isNew: true },
      { ingredientName: 'Garnish Mint', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs', isNew: true },
      { ingredientName: 'Biji Selasih', quantity: 1, unitInRecipe: '1g', dbUnit: 'g' },
    ],
  },
  {
    category: 'COLD DRINK',
    productName: 'Mojito Lychee',
    matchNames: ['Mojito Lychee', 'Mojito Leci'],
    items: [
      { ingredientName: 'Mojito Mint', quantity: 10, unitInRecipe: '10 ml', dbUnit: 'g' },
      { ingredientName: 'Syrup Leci', quantity: 20, unitInRecipe: '20 ml', dbUnit: 'g' },
      { ingredientName: 'Juice Lemon', quantity: 5, unitInRecipe: '5 ml', dbUnit: 'ml', isNew: true },
      { ingredientName: 'Air Soda (Zoda)', quantity: 100, unitInRecipe: '100 ml', dbUnit: 'ml' },
      { ingredientName: 'Leci Kaleng', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Daun Mint', quantity: 2, unitInRecipe: '2g', dbUnit: 'g' },
      { ingredientName: 'Garnish Mint', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs', isNew: true },
      { ingredientName: 'Biji Selasih', quantity: 1, unitInRecipe: '1g', dbUnit: 'g' },
    ],
  },
  {
    category: 'COLD DRINK',
    productName: 'Mojito Strawberry',
    matchNames: ['Mojito Strawberry'],
    items: [
      { ingredientName: 'Mojito Mint', quantity: 10, unitInRecipe: '10 ml', dbUnit: 'g' },
      { ingredientName: 'Syrup Strawberry', quantity: 20, unitInRecipe: '20 ml', dbUnit: 'g' },
      { ingredientName: 'Juice Lemon', quantity: 5, unitInRecipe: '5 ml', dbUnit: 'ml', isNew: true },
      { ingredientName: 'Air Soda (Zoda)', quantity: 100, unitInRecipe: '100 ml', dbUnit: 'ml' },
      { ingredientName: 'Slice Lemon', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs', isNew: true },
      { ingredientName: 'Daun Mint', quantity: 2, unitInRecipe: '2g', dbUnit: 'g' },
      { ingredientName: 'Garnish Mint', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs', isNew: true },
      { ingredientName: 'Biji Selasih', quantity: 1, unitInRecipe: '1g', dbUnit: 'g' },
    ],
  },
  {
    category: 'COLD DRINK',
    productName: 'Lychee Freeze',
    matchNames: ['Lychee Freeze', 'Leci Freeze'],
    items: [
      { ingredientName: 'Mojito Mint', quantity: 10, unitInRecipe: '10 ml', dbUnit: 'g' },
      { ingredientName: 'Syrup Leci', quantity: 20, unitInRecipe: '20 ml', dbUnit: 'g' },
      { ingredientName: 'Air Soda (Zoda)', quantity: 50, unitInRecipe: '50 ml', dbUnit: 'ml' },
      { ingredientName: 'Yakult', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Leci Kaleng', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Garnish Mint', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs', isNew: true },
      { ingredientName: 'Biji Selasih', quantity: 1, unitInRecipe: '1g', dbUnit: 'g' },
    ],
  },
  {
    category: 'COLD DRINK',
    productName: 'Blue Lemonade',
    matchNames: ['Blue Lemonade'],
    items: [
      { ingredientName: 'Mojito Mint', quantity: 10, unitInRecipe: '10 ml', dbUnit: 'g' },
      { ingredientName: 'Blue Citrus', quantity: 20, unitInRecipe: '20 ml', dbUnit: 'g' },
      { ingredientName: 'Juice Lemon', quantity: 15, unitInRecipe: '15 ml', dbUnit: 'ml', isNew: true },
      { ingredientName: 'Air Soda (Zoda)', quantity: 100, unitInRecipe: '100 ml', dbUnit: 'ml' },
      { ingredientName: 'Lemon Buah', quantity: 3, unitInRecipe: '3g', dbUnit: 'g' },
      { ingredientName: 'Daun Mint', quantity: 2, unitInRecipe: '2g', dbUnit: 'g' },
      { ingredientName: 'Garnish Mint', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs', isNew: true },
      { ingredientName: 'Biji Selasih', quantity: 1, unitInRecipe: '1g', dbUnit: 'g' },
    ],
  },
  {
    category: 'COLD DRINK',
    productName: 'Yoghurt Strawberry',
    matchNames: ['Yoghurt Strawberry'],
    items: [
      { ingredientName: 'Strawberry Jam', quantity: 40, unitInRecipe: '40 gr', dbUnit: 'g' },
      { ingredientName: 'Milk Based', quantity: 120, unitInRecipe: '120 ml', dbUnit: 'ml' },
      { ingredientName: 'Juice Lemon', quantity: 20, unitInRecipe: '20 ml', dbUnit: 'ml', isNew: true },
    ],
  },
  {
    category: 'COLD DRINK',
    productName: 'Yoghurt Blueberry',
    matchNames: ['Yoghurt Blueberry'],
    items: [
      { ingredientName: 'Blueberry Jam', quantity: 40, unitInRecipe: '40 gr', dbUnit: 'g' },
      { ingredientName: 'Milk Based', quantity: 120, unitInRecipe: '120 ml', dbUnit: 'ml' },
      { ingredientName: 'Juice Lemon', quantity: 20, unitInRecipe: '20 ml', dbUnit: 'ml', isNew: true },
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

    // Ambil kategori COLD DRINK
    let [coldCat] = await sql`
      select id, name from categories 
      where organization_id=${org.id} and (upper(name) = 'COLD DRINK' or upper(name) like '%COLD%')
      order by sort_order asc limit 1
    `;
    if (!coldCat) {
      const [newCat] = await sql`
        insert into categories (organization_id, name, sort_order, active)
        values (${org.id}, 'COLD DRINK', 2, true)
        returning id, name
      `;
      coldCat = newCat;
    }
    console.log(`Kategori Cold Drink: ${coldCat.name} (${coldCat.id})`);

    // 1. Pastikan bahan baru terdaftar di tabel ingredients
    const newIngredientsToEnsure = [
      { name: 'Juice Lemon', unit: 'ml', area: 'bar' },
      { name: 'Slice Lemon', unit: 'pcs', area: 'bar' },
      { name: 'Garnish Mint', unit: 'pcs', area: 'bar' },
    ];

    console.log('\n--- 1. Memeriksa & Mendaftarkan Bahan Baru COLD DRINK ke Persediaan ---');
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
      if (lower === 'zoda' && ingMap.has('air soda (zoda)')) return ingMap.get('air soda (zoda)');
      if (lower === 'buah leci' && ingMap.has('leci kaleng')) return ingMap.get('leci kaleng');
      if (lower === 'selasih' && ingMap.has('biji selasih')) return ingMap.get('biji selasih');
      if (lower === 'strawbery jam' && ingMap.has('strawberry jam')) return ingMap.get('strawberry jam');
      if (lower === 'juice lemon' && ingMap.has('lemon juice')) return ingMap.get('lemon juice');
      return null;
    };

    // 3. Pastikan menu produk ada, atau daftarkan jika belum ada
    console.log('\n--- 2. Memeriksa & Menghubungkan Produk Menu COLD DRINK ---');
    const allProducts = await sql`select id, name, sku, category_id, price from products where organization_id=${org.id}`;
    const prodMap = new Map();
    for (const p of allProducts) {
      prodMap.set(p.name.toLowerCase(), p);
    }

    const processedRecipes = [];

    await sql.begin(async (tx) => {
      for (const recipeDef of coldDrinkRecipes) {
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
              ${org.id}, ${coldCat.id}, ${sku}, ${recipeDef.productName}, '', 25000.00, true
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

    console.log(`\n🎉 SUKSES! ${processedRecipes.length} resep COLD DRINK berhasil diinput ke database POS!`);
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
  console.error('Fatal Error input resep COLD DRINK:', err);
  process.exit(1);
});
