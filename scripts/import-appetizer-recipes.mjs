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

const appetizerRecipes = [
  {
    category: 'APPETAIZER',
    productName: 'Pop Chicken With Fries',
    fallbackProductName: 'POPCHICKEN WITH FRIES',
    items: [
      { ingredientName: 'Kentang', quantity: 1, unitInRecipe: '1 pack', dbUnit: 'pcs' },
      { ingredientName: 'Ayam Pop', quantity: 70, unitInRecipe: '70gr', dbUnit: 'g', isNewIngredient: true },
      { ingredientName: 'Selada', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
      { ingredientName: 'Saos Cabe', quantity: 20, unitInRecipe: '20ml', dbUnit: 'ml' },
      { ingredientName: 'Saos Tomat', quantity: 20, unitInRecipe: '20ml', dbUnit: 'g' },
    ],
  },
  {
    category: 'APPETAIZER',
    productName: 'French Fries',
    items: [
      { ingredientName: 'Kentang', quantity: 1, unitInRecipe: '1 pack', dbUnit: 'pcs' },
      { ingredientName: 'Masako', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
      { ingredientName: 'Parsley', quantity: 2.5, unitInRecipe: '2,5gr', dbUnit: 'g' },
      { ingredientName: 'Saos Cabe', quantity: 20, unitInRecipe: '20ml', dbUnit: 'ml' },
    ],
  },
  {
    category: 'APPETAIZER',
    productName: 'French Fries melted cheese',
    fallbackProductName: 'FRENCH FRIES MELTED CHEESE',
    items: [
      { ingredientName: 'Kentang', quantity: 1, unitInRecipe: '1 pack', dbUnit: 'pcs' },
      { ingredientName: 'Masako', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
      { ingredientName: 'Parsley', quantity: 2.5, unitInRecipe: '2,5gr', dbUnit: 'g' },
      { ingredientName: 'Saus Keju', quantity: 20, unitInRecipe: '20ml', dbUnit: 'g' },
      { ingredientName: 'Saos Cabe', quantity: 20, unitInRecipe: '20ml', dbUnit: 'ml' },
    ],
  },
  {
    category: 'APPETAIZER',
    productName: 'Gyoza Goreng',
    items: [
      { ingredientName: 'Gyoza', quantity: 1, unitInRecipe: '1 pack', dbUnit: 'pcs' },
      { ingredientName: 'Saos Cabe', quantity: 20, unitInRecipe: '20ml', dbUnit: 'ml' },
    ],
  },
  {
    category: 'APPETAIZER',
    productName: 'Gyoza Kuah',
    items: [
      { ingredientName: 'Gyoza', quantity: 1, unitInRecipe: '1 pack', dbUnit: 'pcs' },
      { ingredientName: 'Bawang Daun', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
      { ingredientName: 'Cabe Rawit', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
      { ingredientName: 'Masako', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
      { ingredientName: 'Micin', quantity: 2.5, unitInRecipe: '2,5gr', dbUnit: 'g' },
      { ingredientName: 'Ladaku', quantity: 0.2, unitInRecipe: '1gr', dbUnit: 'pcs' },
    ],
  },
  {
    category: 'APPETAIZER',
    productName: 'Gyoza Kukus',
    items: [
      { ingredientName: 'Gyoza', quantity: 1, unitInRecipe: '1 pack', dbUnit: 'pcs' },
      { ingredientName: 'Saos Cabe', quantity: 20, unitInRecipe: '20ml', dbUnit: 'ml' },
    ],
  },
  {
    category: 'APPETAIZER',
    productName: 'Dimsum Goreng',
    items: [
      { ingredientName: 'Dimsum', quantity: 1, unitInRecipe: '1 pack', dbUnit: 'pcs' },
      { ingredientName: 'Saos Cabe', quantity: 20, unitInRecipe: '20ml', dbUnit: 'ml' },
    ],
  },
  {
    category: 'APPETAIZER',
    productName: 'Dimsum Kukus',
    items: [
      { ingredientName: 'Dimsum', quantity: 1, unitInRecipe: '1 pack', dbUnit: 'pcs' },
      { ingredientName: 'Saos Cabe', quantity: 20, unitInRecipe: '20ml', dbUnit: 'ml' },
    ],
  },
  {
    category: 'APPETAIZER',
    productName: 'Flater Mix',
    items: [
      { ingredientName: 'Flater Mix', quantity: 1, unitInRecipe: '1 pack', dbUnit: 'pcs' },
      { ingredientName: 'Saos Cabe', quantity: 20, unitInRecipe: '20ml', dbUnit: 'ml' },
    ],
  },
  {
    category: 'APPETAIZER',
    productName: 'Cheese Roll',
    items: [
      { ingredientName: 'Cheese roll', quantity: 6, unitInRecipe: '6pcs', dbUnit: 'pcs' },
      { ingredientName: 'Keju', quantity: 40, unitInRecipe: '40gr', dbUnit: 'g' },
      { ingredientName: 'Susu kental manis kitchen', quantity: 30, unitInRecipe: '30ml', dbUnit: 'g' },
    ],
  },
  {
    category: 'APPETAIZER',
    productName: 'Pisang Bakar Keju Coklat',
    fallbackProductName: 'Pisang Bakar',
    items: [
      { ingredientName: 'Pisang', quantity: 3, unitInRecipe: '3 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Mentega', quantity: 20, unitInRecipe: '20gr', dbUnit: 'g' },
      { ingredientName: 'Keju', quantity: 40, unitInRecipe: '40gr', dbUnit: 'g' },
      { ingredientName: 'Susu kental manis kitchen', quantity: 30, unitInRecipe: '30ml', dbUnit: 'g' },
      { ingredientName: 'Meses', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
    ],
  },
  {
    category: 'APPETAIZER',
    productName: 'Tempe Mendoan',
    items: [
      { ingredientName: 'Tempe', quantity: 4, unitInRecipe: '4 slice', dbUnit: 'pcs' },
      { ingredientName: 'Cabe Rawit', quantity: 10, unitInRecipe: '10gr', dbUnit: 'g' },
      { ingredientName: 'Bawang Daun', quantity: 10, unitInRecipe: '10gr', dbUnit: 'g' },
      { ingredientName: 'Kecap', quantity: 20, unitInRecipe: '20ml', dbUnit: 'g' },
      { ingredientName: 'Masako', quantity: 1, unitInRecipe: '1gr', dbUnit: 'g' },
    ],
  },
  {
    category: 'APPETAIZER',
    productName: 'Tahu Cabe Garam',
    items: [
      { ingredientName: 'Tahu', quantity: 3, unitInRecipe: '3pcs', dbUnit: 'pcs' },
      { ingredientName: 'Cabe Rawit', quantity: 10, unitInRecipe: '10gr', dbUnit: 'g' },
      { ingredientName: 'Bawang Daun', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
      { ingredientName: 'Cabe Ijo Keriting', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
      { ingredientName: 'Saos Tiram', quantity: 15, unitInRecipe: '15ml', dbUnit: 'g' },
      { ingredientName: 'Gula Pasir', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
    ],
  },
  {
    category: 'APPETAIZER',
    productName: 'Cireng Rujak',
    isNewProduct: true,
    items: [
      { ingredientName: 'Cireng', quantity: 1, unitInRecipe: '1 pack', dbUnit: 'pcs', isNewIngredient: true },
      { ingredientName: 'Sambal Cireng', quantity: 20, unitInRecipe: '20gr', dbUnit: 'g', isNewIngredient: true },
    ],
  },
  {
    category: 'APPETAIZER',
    productName: 'Pisang Caramel',
    isNewProduct: true,
    items: [
      { ingredientName: 'Pisang', quantity: 3, unitInRecipe: '3pcs', dbUnit: 'pcs' },
      { ingredientName: 'Adonan Pisang', quantity: 30, unitInRecipe: '30gr', dbUnit: 'g', isNewIngredient: true },
      { ingredientName: 'Caramel Sauce', quantity: 10, unitInRecipe: '10ml', dbUnit: 'g' },
      { ingredientName: 'Wijen', quantity: 0.5, unitInRecipe: '0,5gr', dbUnit: 'g' },
      { ingredientName: 'Flaa', quantity: 20, unitInRecipe: '20ml', dbUnit: 'ml', isNewIngredient: true },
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

    // Ambil kategori SNACK untuk produk baru jika diperlukan
    let [snackCat] = await sql`
      select id, name from categories 
      where organization_id=${org.id} and (upper(name) = 'SNACK' or upper(name) = 'APPETAIZER')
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
    console.log(`Kategori Snack/Appetizer: ${snackCat.name} (${snackCat.id})`);

    // 1. Pastikan semua bahan yang dibutuhkan dalam resep terdaftar di tabel ingredients
    const requiredIngredients = [
      { name: 'Kentang', unit: 'pcs', area: 'kitchen' },
      { name: 'Ayam Pop', unit: 'g', area: 'kitchen' },
      { name: 'Selada', unit: 'g', area: 'kitchen' },
      { name: 'Saos Cabe', unit: 'ml', area: 'kitchen' },
      { name: 'Saos Tomat', unit: 'g', area: 'kitchen' },
      { name: 'Masako', unit: 'g', area: 'kitchen' },
      { name: 'Parsley', unit: 'g', area: 'kitchen' },
      { name: 'Saus Keju', unit: 'g', area: 'kitchen' },
      { name: 'Gyoza', unit: 'pcs', area: 'kitchen' },
      { name: 'Bawang Daun', unit: 'g', area: 'kitchen' },
      { name: 'Cabe Rawit', unit: 'g', area: 'kitchen' },
      { name: 'Micin', unit: 'g', area: 'kitchen' },
      { name: 'Ladaku', unit: 'pcs', area: 'kitchen' },
      { name: 'Dimsum', unit: 'pcs', area: 'kitchen' },
      { name: 'Flater Mix', unit: 'pcs', area: 'kitchen' },
      { name: 'Cheese roll', unit: 'pcs', area: 'kitchen' },
      { name: 'Keju', unit: 'g', area: 'kitchen' },
      { name: 'Susu kental manis kitchen', unit: 'g', area: 'kitchen' },
      { name: 'Pisang', unit: 'pcs', area: 'kitchen' },
      { name: 'Mentega', unit: 'g', area: 'kitchen' },
      { name: 'Meses', unit: 'g', area: 'kitchen' },
      { name: 'Tempe', unit: 'pcs', area: 'kitchen' },
      { name: 'Kecap', unit: 'g', area: 'kitchen' },
      { name: 'Tahu', unit: 'pcs', area: 'kitchen' },
      { name: 'Cabe Ijo Keriting', unit: 'g', area: 'kitchen' },
      { name: 'Saos Tiram', unit: 'g', area: 'kitchen' },
      { name: 'Gula Pasir', unit: 'g', area: 'kitchen' },
      { name: 'Cireng', unit: 'pcs', area: 'kitchen' },
      { name: 'Sambal Cireng', unit: 'g', area: 'kitchen' },
      { name: 'Adonan Pisang', unit: 'g', area: 'kitchen' },
      { name: 'Caramel Sauce', unit: 'g', area: 'bar' },
      { name: 'Wijen', unit: 'g', area: 'kitchen' },
      { name: 'Flaa', unit: 'ml', area: 'kitchen' },
    ];

    console.log('\n--- 1. Memeriksa & Mendaftarkan Bahan ke Katalog Persediaan ---');
    for (const ri of requiredIngredients) {
      const [existing] = await sql`
        select id, name, sku from ingredients 
        where organization_id=${org.id} and lower(name) = lower(${ri.name})
      `;
      if (!existing) {
        const sku = automaticSku(ri.name);
        const [inserted] = await sql`
          insert into ingredients (
            organization_id, name, sku, base_unit, unit_cost, reorder_point, preparation_area, active
          ) values (
            ${org.id}, ${ri.name}, ${sku}, ${ri.unit}, 0, 0, ${ri.area}, true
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

    // Helper pencarian bahan dengan alias
    const findIng = (name) => {
      const lower = name.toLowerCase();
      if (ingMap.has(lower)) return ingMap.get(lower);
      if (lower === 'selada' && ingMap.has('slada')) return ingMap.get('slada');
      if (lower === 'slada' && ingMap.has('selada')) return ingMap.get('selada');
      if (lower === 'saos cabe' && ingMap.has('saus cabe')) return ingMap.get('saus cabe');
      if (lower === 'saus cabe' && ingMap.has('saos cabe')) return ingMap.get('saos cabe');
      if (lower === 'saus keju' && ingMap.has('melted cheese')) return ingMap.get('melted cheese');
      if (lower === 'saus keju' && ingMap.has('saus keju')) return ingMap.get('saus keju');
      if (lower === 'caramel sauce' && ingMap.has('syrup caramel')) return ingMap.get('syrup caramel');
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
      for (const recipeDef of appetizerRecipes) {
        let product =
          prodMap.get(recipeDef.productName.toLowerCase()) ||
          (recipeDef.fallbackProductName ? prodMap.get(recipeDef.fallbackProductName.toLowerCase()) : null);

        if (!product) {
          // Buat produk baru
          const sku = automaticSku(recipeDef.productName);
          const [created] = await tx`
            insert into products (
              organization_id, category_id, sku, name, image_url, price, active
            ) values (
              ${org.id}, ${snackCat.id}, ${sku}, ${recipeDef.productName}, '', 23000.00, true
            ) returning id, name, sku, category_id, price
          `;
          product = created;
          prodMap.set(product.name.toLowerCase(), product);
          console.log(`+ Menu baru didaftarkan ke POS: ${product.name} (SKU: ${product.sku}, Harga: Rp 23.000)`);
        } else {
          console.log(`= Menu terdeteksi: ${product.name} (${product.id})`);
        }

        // Deaktivasi resep lama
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

    console.log(`\n🎉 SUKSES! ${processedRecipes.length} resep berhasil diinput ke database POS!`);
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
  console.error('Fatal Error input resep:', err);
  process.exit(1);
});
