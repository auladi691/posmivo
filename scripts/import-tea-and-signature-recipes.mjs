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

const batch6Recipes = [
  // 1. Leci Tea
  {
    category: 'TEA',
    productName: 'Lychee Tea',
    matchNames: ['Lychee Tea', 'Leci Tea'],
    items: [
      { ingredientName: 'Syrup Leci', quantity: 20, unitInRecipe: '20 ml', dbUnit: 'g' },
      { ingredientName: 'Tea (Seduhan)', quantity: 120, unitInRecipe: '120 ml', dbUnit: 'ml', isNew: true },
      { ingredientName: 'Leci Kaleng', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs' },
    ],
  },
  // 2. Lemon Tea
  {
    category: 'TEA',
    productName: 'Lemon Tea',
    matchNames: ['Lemon Tea'],
    items: [
      { ingredientName: 'Powder Lemon Tea', quantity: 30, unitInRecipe: '30 gr', dbUnit: 'g' },
      { ingredientName: 'Juice Lemon', quantity: 5, unitInRecipe: '5 ml', dbUnit: 'ml' },
      { ingredientName: 'Slice Lemon', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs' },
    ],
  },
  // 3. Lemongras Tea
  {
    category: 'TEA',
    productName: 'Lemon Grastea',
    matchNames: ['Lemon Grastea', 'Lemongrass Tea', 'Lemongras Tea'],
    items: [
      { ingredientName: 'Powder Lemongrass Tea', quantity: 30, unitInRecipe: '30 gr', dbUnit: 'g' },
      { ingredientName: 'Juice Lemon', quantity: 5, unitInRecipe: '5 ml', dbUnit: 'ml' },
      { ingredientName: 'Slice Lemon', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Sereh', quantity: 3, unitInRecipe: '3g', dbUnit: 'g' },
    ],
  },
  // 4. Sweet Tea
  {
    category: 'TEA',
    productName: 'Ice tea',
    matchNames: ['Ice tea', 'Sweet Tea', 'Es Teh'],
    items: [
      { ingredientName: 'Simple Syrup', quantity: 20, unitInRecipe: '20 ml', dbUnit: 'ml' },
      { ingredientName: 'Tea (Seduhan)', quantity: 120, unitInRecipe: '120 ml', dbUnit: 'ml', isNew: true },
    ],
  },
  // 5. Flat Tea
  {
    category: 'TEA',
    productName: 'Teh Tawar',
    matchNames: ['Teh Tawar', 'Flat Tea'],
    items: [
      { ingredientName: 'Tea (Seduhan)', quantity: 120, unitInRecipe: '120 ml', dbUnit: 'ml', isNew: true },
    ],
  },
  // 6. Golden Bloom
  {
    category: 'SIGNATURE',
    productName: 'Golden Bloom',
    matchNames: ['Golden Bloom'],
    defaultPrice: 28000.0,
    items: [
      { ingredientName: 'Milk Based', quantity: 80, unitInRecipe: '80 ml', dbUnit: 'ml' },
      { ingredientName: 'Espresso', quantity: 36, unitInRecipe: '36 ml', dbUnit: 'ml', isNew: true },
      { ingredientName: 'Omela UHT', quantity: 10, unitInRecipe: '10 ml', dbUnit: 'ml' },
      { ingredientName: 'Transwhip Cream', quantity: 20, unitInRecipe: '20 ml', dbUnit: 'ml' },
      { ingredientName: 'Syrup Vanilla', quantity: 15, unitInRecipe: '15 ml', dbUnit: 'g' },
      { ingredientName: 'Powder Dark Chocolate', quantity: 10, unitInRecipe: '10 gr', dbUnit: 'g' },
    ],
  },
  // 7. Lion Tamer
  {
    category: 'SIGNATURE',
    productName: 'Lion Tamer',
    matchNames: ['Lion Tamer'],
    defaultPrice: 28000.0,
    items: [
      { ingredientName: 'Milk Based', quantity: 80, unitInRecipe: '80 ml', dbUnit: 'ml' },
      { ingredientName: 'Syrup Caramel', quantity: 20, unitInRecipe: '20 ml', dbUnit: 'g' },
      { ingredientName: 'Espresso', quantity: 36, unitInRecipe: '36 ml', dbUnit: 'ml', isNew: true },
      { ingredientName: 'Sunquick', quantity: 15, unitInRecipe: '15 ml', dbUnit: 'ml' },
      { ingredientName: 'Transwhip Cream', quantity: 30, unitInRecipe: '30 ml', dbUnit: 'ml' },
      { ingredientName: 'Fresh Milk', quantity: 10, unitInRecipe: '10 ml', dbUnit: 'ml' },
    ],
  },
  // 8. Apple Cloud
  {
    category: 'SIGNATURE',
    productName: 'Apple Cloud',
    matchNames: ['Apple Cloud'],
    defaultPrice: 28000.0,
    items: [
      { ingredientName: 'Apple Juice', quantity: 140, unitInRecipe: '140 ml (120ml + 20ml)', dbUnit: 'ml' },
      { ingredientName: 'Espresso', quantity: 36, unitInRecipe: '36 ml', dbUnit: 'ml', isNew: true },
      { ingredientName: 'Gula Aren', quantity: 5, unitInRecipe: '5 ml', dbUnit: 'g' },
      { ingredientName: 'Syrup Caramel', quantity: 5, unitInRecipe: '5 ml', dbUnit: 'g' },
      { ingredientName: 'Omela UHT', quantity: 10, unitInRecipe: '10 ml', dbUnit: 'ml' },
      { ingredientName: 'Transwhip Cream', quantity: 20, unitInRecipe: '20 ml', dbUnit: 'ml' },
    ],
  },
  // 9. Cotton Cloud Orange
  {
    category: 'SIGNATURE',
    productName: 'Cotton Cloud Orange',
    matchNames: ['Cotton Cloud Orange'],
    defaultPrice: 28000.0,
    items: [
      { ingredientName: 'Orange Juice', quantity: 100, unitInRecipe: '100 ml', dbUnit: 'ml' },
      { ingredientName: 'Sunquick', quantity: 40, unitInRecipe: '40 ml', dbUnit: 'ml' },
      { ingredientName: 'Simple Syrup', quantity: 15, unitInRecipe: '15 ml', dbUnit: 'ml' },
      { ingredientName: 'Espresso', quantity: 36, unitInRecipe: '36 ml', dbUnit: 'ml', isNew: true },
      { ingredientName: 'Transwhip Cream', quantity: 20, unitInRecipe: '20 ml', dbUnit: 'ml' },
      { ingredientName: 'Syrup Cheese', quantity: 15, unitInRecipe: '15 ml', dbUnit: 'g' },
      { ingredientName: 'Omela UHT', quantity: 10, unitInRecipe: '10 ml', dbUnit: 'ml' },
    ],
  },
  // 10. Ocean Sky Candy
  {
    category: 'SIGNATURE',
    productName: 'Ocean Sky Candy',
    matchNames: ['Ocean Sky Candy'],
    defaultPrice: 28000.0,
    items: [
      { ingredientName: 'Blue Citrus', quantity: 17, unitInRecipe: '17 ml', dbUnit: 'g' },
      { ingredientName: 'Mojito Mint', quantity: 8, unitInRecipe: '8 ml', dbUnit: 'g' },
      { ingredientName: 'Air Soda (Zoda)', quantity: 100, unitInRecipe: '100 ml', dbUnit: 'ml' },
      { ingredientName: 'Transwhip Cream', quantity: 20, unitInRecipe: '20 ml', dbUnit: 'ml' },
      { ingredientName: 'Syrup Caramel', quantity: 10, unitInRecipe: '10 ml', dbUnit: 'g' },
      { ingredientName: 'Omela UHT', quantity: 10, unitInRecipe: '10 ml', dbUnit: 'ml' },
    ],
  },
  // 11. Dirty Latte
  {
    category: 'SIGNATURE',
    productName: 'Dirty Latte',
    matchNames: ['Dirty Latte'],
    defaultPrice: 28000.0,
    items: [
      { ingredientName: 'Transwhip Cream', quantity: 30, unitInRecipe: '30 ml', dbUnit: 'ml' },
      { ingredientName: 'Fresh Milk', quantity: 80, unitInRecipe: '80 ml', dbUnit: 'ml' },
      { ingredientName: 'Susu kental manis kitchen', quantity: 10, unitInRecipe: '10 ml', dbUnit: 'g' },
      { ingredientName: 'Espresso', quantity: 36, unitInRecipe: '36 ml', dbUnit: 'ml', isNew: true },
    ],
  },
  // 12. Berry Matcha
  {
    category: 'SIGNATURE',
    productName: 'Berry Matcha',
    matchNames: ['Berry Matcha'],
    defaultPrice: 28000.0,
    items: [
      { ingredientName: 'Strawberry Jam', quantity: 15, unitInRecipe: '15 gr', dbUnit: 'g' },
      { ingredientName: 'Syrup Strawberry', quantity: 15, unitInRecipe: '15 ml', dbUnit: 'g' },
      { ingredientName: 'Omela UHT', quantity: 110, unitInRecipe: '110 ml (100g + 10ml)', dbUnit: 'ml' },
      { ingredientName: 'Transwhip Cream', quantity: 30, unitInRecipe: '30 ml (10g + 20ml)', dbUnit: 'ml' },
      { ingredientName: 'Creamer', quantity: 10, unitInRecipe: '10 gr', dbUnit: 'g' },
      { ingredientName: 'Ceremonial Matcha', quantity: 3, unitInRecipe: '3 gr', dbUnit: 'g' },
      { ingredientName: 'Simple Syrup', quantity: 20, unitInRecipe: '20 ml', dbUnit: 'ml' },
    ],
  },
  // 13. Matcha Chesse
  {
    category: 'SIGNATURE',
    productName: 'Matcha Chesse',
    matchNames: ['Matcha Chesse', 'Matcha Cheese'],
    defaultPrice: 28000.0,
    items: [
      { ingredientName: 'Ceremonial Matcha', quantity: 4, unitInRecipe: '3-5 gr (4gr)', dbUnit: 'g' },
      { ingredientName: 'Simple Syrup', quantity: 20, unitInRecipe: '20 ml', dbUnit: 'ml' },
      { ingredientName: 'Milk Based', quantity: 120, unitInRecipe: '120 ml', dbUnit: 'ml' },
      { ingredientName: 'Transwhip Cream', quantity: 20, unitInRecipe: '20 ml', dbUnit: 'ml' },
      { ingredientName: 'Omela UHT', quantity: 10, unitInRecipe: '10 ml', dbUnit: 'ml' },
      { ingredientName: 'Syrup Cheese', quantity: 15, unitInRecipe: '10-15 ml (15ml)', dbUnit: 'g' },
      { ingredientName: 'Keju', quantity: 5, unitInRecipe: 'parudan keju 5 gr', dbUnit: 'g' },
    ],
  },
  // 14. Ubi Matcha
  {
    category: 'SIGNATURE',
    productName: 'Ubi Matcha',
    matchNames: ['Ubi Matcha'],
    defaultPrice: 28000.0,
    items: [
      { ingredientName: 'Selai Ubi', quantity: 50, unitInRecipe: '50 gr', dbUnit: 'g', isNew: true },
      { ingredientName: 'Susu kental manis kitchen', quantity: 10, unitInRecipe: '10 ml', dbUnit: 'g' },
      { ingredientName: 'Milk Based', quantity: 120, unitInRecipe: '120 ml', dbUnit: 'ml' },
      { ingredientName: 'Transwhip Cream', quantity: 20, unitInRecipe: '20 ml', dbUnit: 'ml' },
      { ingredientName: 'Omela UHT', quantity: 10, unitInRecipe: '10 ml', dbUnit: 'ml' },
      { ingredientName: 'Ceremonial Matcha', quantity: 5, unitInRecipe: '5 gr', dbUnit: 'g' },
      { ingredientName: 'Simple Syrup', quantity: 15, unitInRecipe: '15 ml', dbUnit: 'ml' },
    ],
  },
  // 15. Blue Sunrise Signature
  {
    category: 'SIGNATURE',
    productName: 'Blue Sunrise Signature',
    matchNames: ['Blue Sunrise Signature', 'Blue Sunrise'],
    defaultPrice: 28000.0,
    items: [
      { ingredientName: 'Syrup Grenadine', quantity: 25, unitInRecipe: '25 ml', dbUnit: 'g' },
      { ingredientName: 'Orange Juice', quantity: 50, unitInRecipe: '50 ml', dbUnit: 'ml' },
      { ingredientName: 'Sunquick', quantity: 15, unitInRecipe: '15 ml', dbUnit: 'ml' },
      { ingredientName: 'Blue Citrus', quantity: 10, unitInRecipe: '10 ml', dbUnit: 'g' },
      { ingredientName: 'Air Soda (Zoda)', quantity: 30, unitInRecipe: '30 ml', dbUnit: 'ml' },
      { ingredientName: 'Garnish Mint', quantity: 1, unitInRecipe: '1 gr (1 pcs)', dbUnit: 'pcs' },
      { ingredientName: 'Slice Lemon', quantity: 1, unitInRecipe: '1 gr (1 pcs)', dbUnit: 'pcs' },
    ],
  },
];

async function main() {
  console.log(`Connecting to: ${databaseUrl.replace(/:[^:@]+@/, ':***@')}`);
  const { client: sql, close } = createDatabase(databaseUrl);

  try {
    const [org] = await sql`select id, name from organizations limit 1`;
    if (!org) throw new Error('Organisasi tidak ditemukan.');
    console.log(`Organisasi: ${org.name} (${org.id})`);

    const [outlet] = await sql`select id, name from outlets where organization_id=${org.id} limit 1`;
    if (!outlet) throw new Error('Outlet tidak ditemukan.');
    console.log(`Outlet: ${outlet.name} (${outlet.id})`);

    // Ambil atau buat Kategori TEA
    let [teaCat] = await sql`
      select id, name from categories 
      where organization_id=${org.id} and upper(name) = 'TEA'
      limit 1
    `;
    if (!teaCat) {
      const [newCat] = await sql`
        insert into categories (organization_id, name, sort_order, active)
        values (${org.id}, 'TEA', 5, true)
        returning id, name
      `;
      teaCat = newCat;
    }
    console.log(`Kategori TEA: ${teaCat.name} (${teaCat.id})`);

    // Ambil atau buat Kategori SIGNATURE
    let [sigCat] = await sql`
      select id, name from categories 
      where organization_id=${org.id} and (upper(name) = 'SIGNATURE' or upper(name) like '%SIGNATURE%')
      limit 1
    `;
    if (!sigCat) {
      const [newCat] = await sql`
        insert into categories (organization_id, name, sort_order, active)
        values (${org.id}, 'SIGNATURE', 4, true)
        returning id, name
      `;
      sigCat = newCat;
    }
    console.log(`Kategori SIGNATURE: ${sigCat.name} (${sigCat.id})`);

    // 1. Pastikan bahan baru terdaftar di tabel ingredients
    const newIngredientsToEnsure = [
      { name: 'Tea (Seduhan)', unit: 'ml', area: 'bar' },
      { name: 'Espresso', unit: 'ml', area: 'bar' },
      { name: 'Selai Ubi', unit: 'g', area: 'bar' },
    ];

    console.log('\n--- 1. Memeriksa & Mendaftarkan Bahan Baru ke Persediaan ---');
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
        console.log(`= Bahan sudah terdaftar: ${existing.name} (SKU: ${existing.sku})`);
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
      if (lower === 'syrup mint' && ingMap.has('mojito mint')) return ingMap.get('mojito mint');
      if (lower === 'gula aren' && ingMap.has('brown sugar')) return ingMap.get('brown sugar');
      if (lower === 'caramel' && ingMap.has('syrup caramel')) return ingMap.get('syrup caramel');
      if (lower === 'susu kental manis (skm)' && ingMap.has('susu kental manis kitchen')) return ingMap.get('susu kental manis kitchen');
      if (lower === 'susu kental manis' && ingMap.has('susu kental manis kitchen')) return ingMap.get('susu kental manis kitchen');
      if (lower === 'best milk' && ingMap.has('milk based')) return ingMap.get('milk based');
      if (lower === 'milk base' && ingMap.has('milk based')) return ingMap.get('milk based');
      return null;
    };

    // 3. Pastikan menu produk ada, atau daftarkan jika belum ada
    console.log('\n--- 2. Memeriksa & Menghubungkan Produk Menu ---');
    const allProducts = await sql`select id, name, sku, category_id, price from products where organization_id=${org.id}`;
    const prodMap = new Map();
    for (const p of allProducts) {
      prodMap.set(p.name.toLowerCase(), p);
    }

    const processedRecipes = [];

    await sql.begin(async (tx) => {
      for (const recipeDef of batch6Recipes) {
        let product = null;
        const candidates = [recipeDef.productName, ...(recipeDef.matchNames || [])];
        for (const c of candidates) {
          if (prodMap.has(c.toLowerCase())) {
            product = prodMap.get(c.toLowerCase());
            break;
          }
        }

        const targetCatId = recipeDef.category === 'TEA' ? teaCat.id : sigCat.id;

        if (!product) {
          const sku = automaticSku(recipeDef.productName);
          const price = recipeDef.defaultPrice || 28000.0;
          const [created] = await tx`
            insert into products (
              organization_id, category_id, sku, name, image_url, price, active
            ) values (
              ${org.id}, ${targetCatId}, ${sku}, ${recipeDef.productName}, '', ${price}, true
            ) returning id, name, sku, category_id, price
          `;
          product = created;
          prodMap.set(product.name.toLowerCase(), product);
          console.log(`+ Menu baru didaftarkan ke POS: ${product.name} (SKU: ${product.sku}, Harga: Rp ${Number(price).toLocaleString('id-ID')})`);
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

    console.log(`\n🎉 SUKSES! ${processedRecipes.length} resep (TEA & SIGNATURE) berhasil diinput ke database POS!`);
    console.table(
      processedRecipes.map((r, i) => ({
        index: i + 1,
        Kategori: r.category,
        'Nama Menu': r.menuName,
        'Jumlah Bahan': r.itemsCount,
        Resep: r.recipeSummary,
      }))
    );
  } catch (error) {
    console.error('❌ GAGAL:', error);
    process.exit(1);
  } finally {
    await close();
    process.exit(0);
  }
}

main();
