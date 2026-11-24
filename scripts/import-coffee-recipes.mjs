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

const coffeeRecipes = [
  // 1. Americano Orange
  {
    category: 'COFFEE',
    productName: 'Americano Orange',
    matchNames: ['Americano Orange'],
    items: [
      { ingredientName: 'Sunquick', quantity: 25, unitInRecipe: '25 ml (Sunquick Orange)', dbUnit: 'ml' },
      { ingredientName: 'Galon Cleo', quantity: 50, unitInRecipe: '50 ml (Air Mineral)', dbUnit: 'ml' },
      { ingredientName: 'Ice Cube', quantity: 100, unitInRecipe: '100g (Ice Cube)', dbUnit: 'g' },
      { ingredientName: 'Espresso', quantity: 36, unitInRecipe: '36 ml', dbUnit: 'ml' },
    ],
  },
  // 2. Americano Berry
  {
    category: 'COFFEE',
    productName: 'Americano Berry',
    matchNames: ['Americano Berry'],
    items: [
      { ingredientName: 'Juice Cranberry', quantity: 120, unitInRecipe: '120 ml', dbUnit: 'ml', isNew: true },
      { ingredientName: 'Ice Cube', quantity: 100, unitInRecipe: '100g (Ice Cube)', dbUnit: 'g' },
      { ingredientName: 'Espresso', quantity: 36, unitInRecipe: '36 ml', dbUnit: 'ml' },
    ],
  },
  // 3. Mont Blanc
  {
    category: 'COFFEE',
    productName: 'Montblanc',
    matchNames: ['Montblanc', 'Mont Blanc'],
    items: [
      { ingredientName: 'Sunquick', quantity: 25, unitInRecipe: '25 ml', dbUnit: 'ml' },
      { ingredientName: 'Espresso', quantity: 36, unitInRecipe: '36 ml (Espresso Arabica)', dbUnit: 'ml' },
      { ingredientName: 'Transwhip Cream', quantity: 30, unitInRecipe: '30 ml (Whip Cream)', dbUnit: 'ml' },
      { ingredientName: 'Omela UHT', quantity: 10, unitInRecipe: '10 ml', dbUnit: 'ml' },
      { ingredientName: 'Syrup Vanilla', quantity: 5, unitInRecipe: '5 ml', dbUnit: 'g' },
    ],
  },
  // 4. Lemon Rock
  {
    category: 'COFFEE',
    productName: 'Lemon Rock',
    matchNames: ['Lemon Rock'],
    items: [
      { ingredientName: 'Espresso', quantity: 60, unitInRecipe: '60 ml (Double Espresso)', dbUnit: 'ml' },
      { ingredientName: 'Juice Lemon', quantity: 20, unitInRecipe: '20 ml', dbUnit: 'ml' },
      { ingredientName: 'Simple Syrup', quantity: 20, unitInRecipe: '20 ml', dbUnit: 'ml' },
    ],
  },
  // 5. Ice Coffee Posmivo
  {
    category: 'COFFEE',
    productName: 'Ice Coffee Posmivo',
    matchNames: ['Ice Coffee Posmivo', 'Ice Coffe Posmivo'],
    items: [
      { ingredientName: 'Gula Aren', quantity: 25, unitInRecipe: '25 ml (Brown Sugar)', dbUnit: 'g' },
      { ingredientName: 'Milk Based', quantity: 120, unitInRecipe: '120 ml', dbUnit: 'ml' },
      { ingredientName: 'Espresso', quantity: 36, unitInRecipe: '36 ml', dbUnit: 'ml' },
    ],
  },
  // 6. Spanish Latte
  {
    category: 'COFFEE',
    productName: 'Spanish late',
    matchNames: ['Spanish late', 'Spanish Latte'],
    items: [
      { ingredientName: 'Susu kental manis kitchen', quantity: 25, unitInRecipe: '25 ml (SKM)', dbUnit: 'g' },
      { ingredientName: 'Omela UHT', quantity: 120, unitInRecipe: '120 ml', dbUnit: 'ml' },
      { ingredientName: 'Espresso', quantity: 36, unitInRecipe: '36 ml', dbUnit: 'ml' },
    ],
  },
  // 7. Happynuts Latte
  {
    category: 'COFFEE',
    productName: 'Happynuts Late',
    matchNames: ['Happynuts Late', 'Happynuts Latte'],
    items: [
      { ingredientName: 'Syrup Pistachio', quantity: 25, unitInRecipe: '25 ml', dbUnit: 'g' },
      { ingredientName: 'Omela UHT', quantity: 130, unitInRecipe: '130 ml (120ml + 10ml)', dbUnit: 'ml' },
      { ingredientName: 'Espresso', quantity: 36, unitInRecipe: '36 ml', dbUnit: 'ml' },
      { ingredientName: 'Transwhip Cream', quantity: 20, unitInRecipe: '20 ml', dbUnit: 'ml' },
      { ingredientName: 'Kacang Pistachio', quantity: 2, unitInRecipe: '2g', dbUnit: 'g' },
    ],
  },
  // 8. Vanilla Latte
  {
    category: 'COFFEE',
    productName: 'Vanilla late',
    matchNames: ['Vanilla late', 'Vanilla Latte'],
    items: [
      { ingredientName: 'Syrup Vanilla', quantity: 25, unitInRecipe: '25 ml', dbUnit: 'g' },
      { ingredientName: 'Omela UHT', quantity: 120, unitInRecipe: '120 ml', dbUnit: 'ml' },
      { ingredientName: 'Espresso', quantity: 36, unitInRecipe: '36 ml', dbUnit: 'ml' },
    ],
  },
  // 9. Caramel Latte
  {
    category: 'COFFEE',
    productName: 'Caramel Late',
    matchNames: ['Caramel Late', 'Caramel Latte'],
    items: [
      { ingredientName: 'Syrup Caramel', quantity: 25, unitInRecipe: '25 ml', dbUnit: 'g' },
      { ingredientName: 'Omela UHT', quantity: 120, unitInRecipe: '120 ml', dbUnit: 'ml' },
      { ingredientName: 'Espresso', quantity: 36, unitInRecipe: '36 ml', dbUnit: 'ml' },
    ],
  },
  // 10. Cafe Latte
  {
    category: 'COFFEE',
    productName: 'Cafe late',
    matchNames: ['Cafe late', 'Cafe Latte'],
    items: [
      { ingredientName: 'Omela UHT', quantity: 120, unitInRecipe: '120 ml', dbUnit: 'ml' },
      { ingredientName: 'Espresso', quantity: 36, unitInRecipe: '36 ml', dbUnit: 'ml' },
    ],
  },
  // 11. Cappucino
  {
    category: 'COFFEE',
    productName: 'Cappucino',
    matchNames: ['Cappucino', 'Cappuccino'],
    items: [
      { ingredientName: 'Omela UHT', quantity: 130, unitInRecipe: '130 ml (120ml + 10ml)', dbUnit: 'ml' },
      { ingredientName: 'Espresso', quantity: 50, unitInRecipe: '50 ml', dbUnit: 'ml' },
      { ingredientName: 'Transwhip Cream', quantity: 20, unitInRecipe: '20 ml', dbUnit: 'ml' },
    ],
  },
  // 12. Caramel Machiato
  {
    category: 'COFFEE',
    productName: 'Caramel machiato',
    matchNames: ['Caramel machiato', 'Caramel Macchiato'],
    items: [
      { ingredientName: 'Syrup Caramel', quantity: 25, unitInRecipe: '25 ml', dbUnit: 'g' },
      { ingredientName: 'Milk Based', quantity: 120, unitInRecipe: '120 ml', dbUnit: 'ml' },
      { ingredientName: 'Caramel Sauce', quantity: 10, unitInRecipe: '5-10 gr (10gr)', dbUnit: 'g' },
      { ingredientName: 'Espresso', quantity: 36, unitInRecipe: '36 ml', dbUnit: 'ml' },
      { ingredientName: 'Omela UHT', quantity: 10, unitInRecipe: '10 ml', dbUnit: 'ml' },
      { ingredientName: 'Transwhip Cream', quantity: 20, unitInRecipe: '20 ml', dbUnit: 'ml' },
    ],
  },
  // 13. Americano
  {
    category: 'COFFEE',
    productName: 'Ameicano',
    matchNames: ['Ameicano', 'Americano'],
    items: [
      { ingredientName: 'Galon Cleo', quantity: 100, unitInRecipe: '100 ml (Air Mineral Cleo)', dbUnit: 'ml' },
      { ingredientName: 'Ice Cube', quantity: 100, unitInRecipe: '100g', dbUnit: 'g' },
      { ingredientName: 'Espresso', quantity: 36, unitInRecipe: '36 ml (Espresso Arabica)', dbUnit: 'ml' },
    ],
  },
  // 14. Butterscotch Sea Salt
  {
    category: 'COFFEE',
    productName: 'Butterscotch Sea Salt',
    matchNames: ['Butterscotch Sea Salt'],
    items: [
      { ingredientName: 'Syrup Butterscotch', quantity: 25, unitInRecipe: '25 ml', dbUnit: 'g' },
      { ingredientName: 'Milk Based', quantity: 120, unitInRecipe: '120 ml', dbUnit: 'ml' },
      { ingredientName: 'Espresso', quantity: 36, unitInRecipe: '36 ml', dbUnit: 'ml' },
      { ingredientName: 'Omela UHT', quantity: 10, unitInRecipe: '10 ml', dbUnit: 'ml' },
      { ingredientName: 'Transwhip Cream', quantity: 20, unitInRecipe: '20 ml', dbUnit: 'ml' },
      { ingredientName: 'Roma Kelapa', quantity: 2, unitInRecipe: '2g', dbUnit: 'g' },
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

    // Ambil Kategori COFFEE
    let [coffeeCat] = await sql`
      select id, name from categories 
      where organization_id=${org.id} and (upper(name) = 'COFFEE' or upper(name) like '%COFFEE%' or upper(name) like '%KOPI%')
      order by sort_order asc limit 1
    `;
    if (!coffeeCat) {
      const [newCat] = await sql`
        insert into categories (organization_id, name, sort_order, active)
        values (${org.id}, 'COFFEE', 1, true)
        returning id, name
      `;
      coffeeCat = newCat;
    }
    console.log(`Kategori COFFEE: ${coffeeCat.name} (${coffeeCat.id})`);

    // 1. Pastikan bahan baru terdaftar di tabel ingredients
    const newIngredientsToEnsure = [
      { name: 'Juice Cranberry', unit: 'ml', area: 'bar' },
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
      if (lower === 'mineral' && ingMap.has('galon cleo')) return ingMap.get('galon cleo');
      if (lower === 'sunquick orange' && ingMap.has('sunquick')) return ingMap.get('sunquick');
      if (lower === 'espresso arabica' && ingMap.has('espresso')) return ingMap.get('espresso');
      if (lower === 'double espresso' && ingMap.has('espresso')) return ingMap.get('espresso');
      if (lower === 'whip cream' && ingMap.has('transwhip cream')) return ingMap.get('transwhip cream');
      if (lower === 'vanilla' && ingMap.has('syrup vanilla')) return ingMap.get('syrup vanilla');
      if (lower === 'brown sugar' && ingMap.has('gula aren')) return ingMap.get('gula aren');
      if (lower === 'susu kental manis (skm)' && ingMap.has('susu kental manis kitchen')) return ingMap.get('susu kental manis kitchen');
      if (lower === 'susu kental manis' && ingMap.has('susu kental manis kitchen')) return ingMap.get('susu kental manis kitchen');
      if (lower === 'uht' && ingMap.has('omela uht')) return ingMap.get('omela uht');
      if (lower === 'caramel' && ingMap.has('syrup caramel')) return ingMap.get('syrup caramel');
      return null;
    };

    // 3. Hubungkan ke produk COFFEE
    console.log('\n--- 2. Memeriksa & Menghubungkan Produk Menu COFFEE ---');
    const allProducts = await sql`select id, name, sku, category_id, price from products where organization_id=${org.id}`;
    const prodMap = new Map();
    for (const p of allProducts) {
      prodMap.set(p.name.toLowerCase(), p);
    }

    const processedRecipes = [];

    await sql.begin(async (tx) => {
      for (const recipeDef of coffeeRecipes) {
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
              ${org.id}, ${coffeeCat.id}, ${sku}, ${recipeDef.productName}, '', 25000.00, true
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

    console.log(`\n🎉 SUKSES! ${processedRecipes.length} resep COFFEE berhasil diinput ke database POS!`);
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
