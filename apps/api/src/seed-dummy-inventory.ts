import { createDatabase } from '@pos/database';

type Unit = 'g' | 'ml' | 'pcs';
type Ingredient = {
  sku: string;
  name: string;
  unit: Unit;
  unitCost: number;
  reorderPoint: number;
  openingStock: number;
};
type RecipeLine = readonly [sku: string, quantity: number];

const organizationId = '2acebef7-5753-4c07-9cb4-8e8b49598759';
const outletId = '1d5dbbd5-ed35-44c2-8cef-cf2ca8cbb5d1';
const ownerEmail = 'aldi@admin.com';
const openingStockReason = 'DATA DUMMY: Stok awal menu HALMIT (dapat diedit)';

// Harga, resep, dan stok di bawah ini adalah data dummy yang masuk akal untuk
// demonstrasi alur POS. Data ini tidak boleh dipakai sebagai cost card produksi.
const ingredients: Ingredient[] = [
  ['DUM-COFFEE', 'Biji Kopi Arabica', 'g', 220, 5000, 30000],
  ['DUM-MILK', 'Susu UHT Full Cream', 'ml', 18, 5000, 36000],
  ['DUM-SKM', 'Susu Kental Manis', 'ml', 28, 1000, 8000],
  ['DUM-PALM', 'Gula Aren Cair', 'ml', 45, 1500, 12000],
  ['DUM-VANILLA', 'Sirup Vanilla', 'ml', 55, 500, 4000],
  ['DUM-CARAMEL', 'Sirup Caramel', 'ml', 60, 500, 4000],
  ['DUM-BUTTER', 'Sirup Butterscotch', 'ml', 65, 500, 4000],
  ['DUM-MINT', 'Sirup Mint', 'ml', 70, 300, 2500],
  ['DUM-SEASALT', 'Sea Salt Powder', 'g', 85, 200, 1500],
  ['DUM-CHOCO', 'Bubuk Cokelat', 'g', 120, 500, 5000],
  ['DUM-TARO', 'Bubuk Taro', 'g', 125, 500, 5000],
  ['DUM-MATCHA', 'Bubuk Matcha', 'g', 250, 300, 2500],
  ['DUM-REDVELVET', 'Bubuk Red Velvet', 'g', 135, 500, 4000],
  ['DUM-STRAWBERRY', 'Sirup Strawberry', 'ml', 60, 400, 3500],
  ['DUM-BLUEBERRY', 'Sirup Blueberry', 'ml', 60, 400, 3500],
  ['DUM-LEMON-SYRUP', 'Sirup Lemon', 'ml', 55, 400, 3500],
  ['DUM-LYCHEE', 'Sirup Lychee', 'ml', 70, 400, 3500],
  ['DUM-YOGURT', 'Minuman Yoghurt', 'ml', 26, 3000, 18000],
  ['DUM-SODA', 'Air Soda', 'ml', 16, 4000, 24000],
  ['DUM-TEA', 'Teh Celup', 'pcs', 600, 40, 500],
  ['DUM-LEMON-JUICE', 'Perasan Lemon', 'ml', 55, 500, 4000],
  ['DUM-ICE', 'Es Batu', 'g', 3, 5000, 35000],
  ['DUM-WATER', 'Air Mineral', 'ml', 1.5, 10000, 100000],
  ['DUM-CUP16', 'Gelas Plastik 16 oz', 'pcs', 900, 100, 800],
  ['DUM-STRAW', 'Sedotan', 'pcs', 100, 100, 1000],
  ['DUM-RICE', 'Beras Premium', 'g', 16, 10000, 60000],
  ['DUM-CHICKEN', 'Daging Ayam Fillet', 'g', 48, 4000, 30000],
  ['DUM-DORY', 'Fillet Dori', 'g', 92, 2500, 18000],
  ['DUM-BEEF', 'Daging Sapi Iris', 'g', 135, 2500, 18000],
  ['DUM-SHRIMP', 'Udang Kupas', 'g', 115, 2000, 15000],
  ['DUM-SQUID', 'Cumi Bersih', 'g', 95, 2000, 15000],
  ['DUM-EGG', 'Telur Ayam', 'pcs', 2100, 50, 500],
  ['DUM-OIL', 'Minyak Goreng', 'ml', 19, 4000, 24000],
  ['DUM-KWETIAU', 'Kwetiau Basah', 'g', 34, 3000, 18000],
  ['DUM-NOODLE', 'Mie Telur', 'g', 26, 2500, 15000],
  ['DUM-GARLIC', 'Bawang Putih', 'g', 52, 800, 5000],
  ['DUM-SHALLOT', 'Bawang Merah', 'g', 72, 800, 5000],
  ['DUM-CHILI', 'Cabai Merah', 'g', 75, 800, 5000],
  ['DUM-GREEN-CHILI', 'Cabai Hijau', 'g', 58, 800, 5000],
  ['DUM-TERIYAKI', 'Saus Teriyaki', 'ml', 32, 800, 6000],
  ['DUM-PADANG', 'Saus Padang', 'ml', 35, 800, 6000],
  ['DUM-MATAH', 'Bumbu Sambal Matah', 'g', 48, 800, 5000],
  ['DUM-KAFFIR', 'Daun Jeruk', 'g', 55, 300, 2500],
  ['DUM-SERUNDENG', 'Kelapa Serundeng', 'g', 42, 600, 4000],
  ['DUM-RUJAK', 'Bumbu Rujak', 'g', 38, 600, 4000],
  ['DUM-SWEET-SOY', 'Kecap Manis', 'ml', 20, 1000, 8000],
  ['DUM-SEASONING', 'Bumbu Ayam Serbaguna', 'g', 45, 500, 4000],
  ['DUM-VEG', 'Sayuran Campur', 'g', 28, 1500, 10000],
  ['DUM-FOOD-BOX', 'Kotak Makan', 'pcs', 700, 100, 600],
  ['DUM-CUTLERY', 'Sendok Garpu Kayu', 'pcs', 180, 100, 700],
  ['DUM-TOFU', 'Tahu Putih', 'pcs', 650, 100, 700],
  ['DUM-BANANA', 'Pisang Raja', 'pcs', 1800, 40, 350],
  ['DUM-CHEESE', 'Keju Parut', 'g', 105, 500, 4000],
  ['DUM-CHOCOSPRINKLE', 'Meses Cokelat', 'g', 95, 300, 2500],
  ['DUM-BREAD', 'Roti Tawar', 'pcs', 950, 50, 400],
  ['DUM-FRIES', 'Kentang Goreng Beku', 'g', 38, 3000, 20000],
  ['DUM-MALTED', 'Bubuk Malted Cheese', 'g', 120, 300, 2500],
  ['DUM-GYOZA', 'Gyoza Beku', 'pcs', 1350, 60, 500],
  ['DUM-DIMSUM', 'Dimsum Beku', 'pcs', 1200, 60, 500],
  ['DUM-CHEESE-ROLL', 'Cheese Roll Beku', 'pcs', 1150, 60, 500],
  ['DUM-SNACK-BOX', 'Kemasan Snack', 'pcs', 500, 100, 600],
  ['DUM-DIP', 'Saus Cocol', 'ml', 22, 500, 4000],
].map(([sku, name, unit, unitCost, reorderPoint, openingStock]) => ({
  sku: sku as string,
  name: name as string,
  unit: unit as Unit,
  unitCost: unitCost as number,
  reorderPoint: reorderPoint as number,
  openingStock: openingStock as number,
}));

const drinks = (items: RecipeLine[]): RecipeLine[] => [
  ...items,
  ['DUM-ICE', 150],
  ['DUM-CUP16', 1],
  ['DUM-STRAW', 1],
];
const meal = (
  protein: RecipeLine[],
  sauce: RecipeLine[] = [],
): RecipeLine[] => [
  ['DUM-RICE', 180],
  ...protein,
  ...sauce,
  ['DUM-FOOD-BOX', 1],
  ['DUM-CUTLERY', 1],
];

const recipes: Record<string, RecipeLine[]> = {
  Americano: drinks([
    ['DUM-COFFEE', 18],
    ['DUM-WATER', 180],
  ]),
  'Ice Coffee Halmit': drinks([
    ['DUM-COFFEE', 18],
    ['DUM-MILK', 120],
    ['DUM-PALM', 25],
  ]),
  'Caramel Machiato': drinks([
    ['DUM-COFFEE', 18],
    ['DUM-MILK', 130],
    ['DUM-CARAMEL', 20],
  ]),
  'Mint Latte Vanilla': drinks([
    ['DUM-COFFEE', 18],
    ['DUM-MILK', 130],
    ['DUM-VANILLA', 15],
    ['DUM-MINT', 8],
  ]),
  'Butterscoth Sea Salt': drinks([
    ['DUM-COFFEE', 18],
    ['DUM-MILK', 130],
    ['DUM-BUTTER', 20],
    ['DUM-SEASALT', 2],
  ]),
  'Taro Milk': drinks([
    ['DUM-TARO', 28],
    ['DUM-MILK', 170],
    ['DUM-SKM', 15],
  ]),
  'Susu Aren': drinks([
    ['DUM-MILK', 180],
    ['DUM-PALM', 30],
  ]),
  'Strawberry Milk': drinks([
    ['DUM-MILK', 170],
    ['DUM-STRAWBERRY', 25],
    ['DUM-SKM', 15],
  ]),
  'Red Velvet': drinks([
    ['DUM-REDVELVET', 28],
    ['DUM-MILK', 170],
    ['DUM-SKM', 15],
  ]),
  Matcha: drinks([
    ['DUM-MATCHA', 12],
    ['DUM-MILK', 170],
    ['DUM-SKM', 15],
  ]),
  Chocolate: drinks([
    ['DUM-CHOCO', 30],
    ['DUM-MILK', 170],
    ['DUM-SKM', 15],
  ]),
  'Blueberry Milk': drinks([
    ['DUM-MILK', 170],
    ['DUM-BLUEBERRY', 25],
    ['DUM-SKM', 15],
  ]),
  'Yoghurt Strawberry': drinks([
    ['DUM-YOGURT', 150],
    ['DUM-STRAWBERRY', 25],
    ['DUM-WATER', 60],
  ]),
  'Yoghurt Blueberry': drinks([
    ['DUM-YOGURT', 150],
    ['DUM-BLUEBERRY', 25],
    ['DUM-WATER', 60],
  ]),
  'Mojito Orgin': drinks([
    ['DUM-SODA', 180],
    ['DUM-LEMON-SYRUP', 25],
    ['DUM-LEMON-JUICE', 15],
  ]),
  'Mojito Lychee': drinks([
    ['DUM-SODA', 180],
    ['DUM-LYCHEE', 25],
    ['DUM-LEMON-JUICE', 15],
  ]),
  'Lychee Freeze': drinks([
    ['DUM-SODA', 140],
    ['DUM-LYCHEE', 30],
    ['DUM-WATER', 50],
  ]),
  'Blue Lemonade': drinks([
    ['DUM-SODA', 180],
    ['DUM-BLUEBERRY', 15],
    ['DUM-LEMON-SYRUP', 20],
  ]),
  'Lychee Tea': drinks([
    ['DUM-TEA', 1],
    ['DUM-WATER', 220],
    ['DUM-LYCHEE', 25],
  ]),
  'Lemon Tea': drinks([
    ['DUM-TEA', 1],
    ['DUM-WATER', 220],
    ['DUM-LEMON-SYRUP', 25],
    ['DUM-LEMON-JUICE', 10],
  ]),
  'Nasi Ayam Cabe Ijo': meal(
    [['DUM-CHICKEN', 120]],
    [
      ['DUM-GREEN-CHILI', 35],
      ['DUM-GARLIC', 8],
      ['DUM-OIL', 12],
    ],
  ),
  'Nasi Ayam Serundeng': meal(
    [['DUM-CHICKEN', 120]],
    [
      ['DUM-SERUNDENG', 35],
      ['DUM-SEASONING', 10],
      ['DUM-OIL', 12],
    ],
  ),
  'Nasi Ayam Bakar Bumbu Rujak': meal(
    [['DUM-CHICKEN', 130]],
    [
      ['DUM-RUJAK', 35],
      ['DUM-SWEET-SOY', 15],
    ],
  ),
  'Nasi Ayam Bakar Manis': meal(
    [['DUM-CHICKEN', 130]],
    [
      ['DUM-SWEET-SOY', 30],
      ['DUM-GARLIC', 8],
    ],
  ),
  'Nasi Ayam Geprek': meal(
    [['DUM-CHICKEN', 120]],
    [
      ['DUM-CHILI', 30],
      ['DUM-GARLIC', 10],
      ['DUM-OIL', 15],
    ],
  ),
  'Nasi Daun Jeruk Ayam Geprek': meal(
    [['DUM-CHICKEN', 120]],
    [
      ['DUM-CHILI', 30],
      ['DUM-KAFFIR', 5],
      ['DUM-GARLIC', 10],
      ['DUM-OIL', 15],
    ],
  ),
  'Nasi Daun Jeruk Ayam Bakar': meal(
    [['DUM-CHICKEN', 130]],
    [
      ['DUM-KAFFIR', 5],
      ['DUM-SWEET-SOY', 20],
      ['DUM-GARLIC', 8],
    ],
  ),
  'Nasi Dori Sambal Matah': meal(
    [['DUM-DORY', 130]],
    [
      ['DUM-MATAH', 40],
      ['DUM-OIL', 12],
    ],
  ),
  'Nasi Ayam Teriyaki': meal(
    [['DUM-CHICKEN', 120]],
    [
      ['DUM-TERIYAKI', 40],
      ['DUM-VEG', 50],
    ],
  ),
  'Nasi Ayam Sambal Matah': meal(
    [['DUM-CHICKEN', 120]],
    [
      ['DUM-MATAH', 40],
      ['DUM-OIL', 12],
    ],
  ),
  'Nasi Beef Teriyaki': meal(
    [['DUM-BEEF', 110]],
    [
      ['DUM-TERIYAKI', 40],
      ['DUM-VEG', 50],
    ],
  ),
  'Nasi Beef Sambal Matah': meal(
    [['DUM-BEEF', 110]],
    [
      ['DUM-MATAH', 40],
      ['DUM-OIL', 12],
    ],
  ),
  'Nasi Goreng Special': meal(
    [
      ['DUM-EGG', 1],
      ['DUM-CHICKEN', 70],
    ],
    [
      ['DUM-GARLIC', 10],
      ['DUM-SHALLOT', 10],
      ['DUM-SWEET-SOY', 20],
      ['DUM-VEG', 60],
      ['DUM-OIL', 15],
    ],
  ),
  'Nasi Goreng Seafood': meal(
    [
      ['DUM-SHRIMP', 60],
      ['DUM-SQUID', 60],
      ['DUM-EGG', 1],
    ],
    [
      ['DUM-GARLIC', 10],
      ['DUM-SHALLOT', 10],
      ['DUM-SWEET-SOY', 20],
      ['DUM-VEG', 60],
      ['DUM-OIL', 15],
    ],
  ),
  'Kwetiaw Goreng Ayam': [
    ['DUM-KWETIAU', 180],
    ['DUM-CHICKEN', 100],
    ['DUM-EGG', 1],
    ['DUM-GARLIC', 10],
    ['DUM-SWEET-SOY', 20],
    ['DUM-VEG', 70],
    ['DUM-OIL', 15],
    ['DUM-FOOD-BOX', 1],
    ['DUM-CUTLERY', 1],
  ],
  'Kwetiaw Goreng Seafood': [
    ['DUM-KWETIAU', 180],
    ['DUM-SHRIMP', 60],
    ['DUM-SQUID', 60],
    ['DUM-EGG', 1],
    ['DUM-GARLIC', 10],
    ['DUM-SWEET-SOY', 20],
    ['DUM-VEG', 70],
    ['DUM-OIL', 15],
    ['DUM-FOOD-BOX', 1],
    ['DUM-CUTLERY', 1],
  ],
  'Mie Godog Halmit': [
    ['DUM-NOODLE', 160],
    ['DUM-CHICKEN', 80],
    ['DUM-EGG', 1],
    ['DUM-GARLIC', 10],
    ['DUM-VEG', 80],
    ['DUM-WATER', 250],
    ['DUM-OIL', 10],
    ['DUM-FOOD-BOX', 1],
    ['DUM-CUTLERY', 1],
  ],
  'Nasi Udang Cabe Garam': meal(
    [['DUM-SHRIMP', 130]],
    [
      ['DUM-GARLIC', 15],
      ['DUM-CHILI', 20],
      ['DUM-OIL', 15],
    ],
  ),
  'Nasi Udang Saos Padang': meal(
    [['DUM-SHRIMP', 130]],
    [
      ['DUM-PADANG', 50],
      ['DUM-GARLIC', 8],
      ['DUM-OIL', 12],
    ],
  ),
  'Nasi Cumi Cabe Garam': meal(
    [['DUM-SQUID', 130]],
    [
      ['DUM-GARLIC', 15],
      ['DUM-CHILI', 20],
      ['DUM-OIL', 15],
    ],
  ),
  'Nasi Cumi Saos Padang': meal(
    [['DUM-SQUID', 130]],
    [
      ['DUM-PADANG', 50],
      ['DUM-GARLIC', 8],
      ['DUM-OIL', 12],
    ],
  ),
  'Tahu Cabe Garam': [
    ['DUM-TOFU', 8],
    ['DUM-GARLIC', 12],
    ['DUM-CHILI', 18],
    ['DUM-OIL', 25],
    ['DUM-SNACK-BOX', 1],
  ],
  'Pisang Bakar Keju Coklat': [
    ['DUM-BANANA', 2],
    ['DUM-CHEESE', 25],
    ['DUM-CHOCOSPRINKLE', 20],
    ['DUM-BREAD', 1],
    ['DUM-SNACK-BOX', 1],
  ],
  'Gyoza Goreng/Kukus': [
    ['DUM-GYOZA', 5],
    ['DUM-OIL', 15],
    ['DUM-DIP', 25],
    ['DUM-SNACK-BOX', 1],
  ],
  'French Fries Malted Cheese': [
    ['DUM-FRIES', 150],
    ['DUM-MALTED', 20],
    ['DUM-OIL', 25],
    ['DUM-SNACK-BOX', 1],
  ],
  'French Fries': [
    ['DUM-FRIES', 150],
    ['DUM-OIL', 25],
    ['DUM-DIP', 25],
    ['DUM-SNACK-BOX', 1],
  ],
  'Flater Mix': [
    ['DUM-GYOZA', 2],
    ['DUM-DIMSUM', 2],
    ['DUM-CHEESE-ROLL', 2],
    ['DUM-FRIES', 100],
    ['DUM-OIL', 35],
    ['DUM-DIP', 40],
    ['DUM-SNACK-BOX', 1],
  ],
  'Dimsum Goreng/Kukus': [
    ['DUM-DIMSUM', 5],
    ['DUM-OIL', 15],
    ['DUM-DIP', 25],
    ['DUM-SNACK-BOX', 1],
  ],
  'Cheese Roll': [
    ['DUM-CHEESE-ROLL', 5],
    ['DUM-OIL', 20],
    ['DUM-DIP', 25],
    ['DUM-SNACK-BOX', 1],
  ],
};

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL harus diatur.');
  const { client: sql, close } = createDatabase(databaseUrl);

  try {
    await sql.begin(async (tx) => {
      const [owner] = await tx`
        select id from users where lower(email) = ${ownerEmail} and active
      `;
      if (!owner) throw new Error('Akun owner tidak ditemukan.');

      const ingredientIds = new Map<string, string>();
      for (const ingredient of ingredients) {
        await tx`
          insert into ingredients (organization_id,sku,name,base_unit,unit_cost,reorder_point)
          values (${organizationId},${ingredient.sku},${ingredient.name},${ingredient.unit},${ingredient.unitCost},${ingredient.reorderPoint})
          on conflict (organization_id,sku) do nothing
        `;
        const [row] = await tx`
          select id from ingredients where organization_id=${organizationId} and sku=${ingredient.sku}
        `;
        ingredientIds.set(ingredient.sku, row!.id);

        const [seeded] = await tx`
          select id from inventory_movements
          where organization_id=${organizationId}
            and outlet_id=${outletId}
            and ingredient_id=${row!.id}
            and reason=${openingStockReason}
          limit 1
        `;
        if (!seeded)
          await tx`
            insert into inventory_movements
              (organization_id,outlet_id,ingredient_id,type,quantity,reason,actor_user_id,occurred_at)
            values
              (${organizationId},${outletId},${row!.id},'receiving',${ingredient.openingStock},${openingStockReason},${owner.id},now())
          `;
      }

      const products = (await tx`
        select id,name from products where organization_id=${organizationId} and active
      `) as Array<{ id: string; name: string }>;
      const productsByName = new Map(
        products.map((product) => [product.name, product.id]),
      );
      const missingProducts = Object.keys(recipes).filter(
        (name) => !productsByName.has(name),
      );
      if (missingProducts.length)
        throw new Error(
          `Produk tidak ditemukan: ${missingProducts.join(', ')}`,
        );

      for (const [productName, lines] of Object.entries(recipes)) {
        const productId = productsByName.get(productName)!;
        const [activeRecipe] = await tx`
          select id from recipes where product_id=${productId} and active limit 1
        `;
        if (activeRecipe) continue;
        const [recipe] = await tx`
          insert into recipes (product_id,version,yield_quantity) values (${productId},1,1) returning id
        `;
        for (const [sku, quantity] of lines) {
          const ingredientId = ingredientIds.get(sku);
          if (!ingredientId) throw new Error(`Bahan ${sku} belum dibuat.`);
          await tx`
            insert into recipe_items (recipe_id,ingredient_id,quantity)
            values (${recipe!.id},${ingredientId},${quantity})
          `;
        }
      }

      const recipeCount = await tx`
        select count(*)::int as count from recipes r
        join products p on p.id=r.product_id
        where p.organization_id=${organizationId} and r.active
      `;
      if (recipeCount[0]!.count !== products.length)
        throw new Error(
          `Resep aktif belum lengkap (${recipeCount[0]!.count}/${products.length}).`,
        );

      await tx`
        insert into audit_logs
          (organization_id,outlet_id,actor_user_id,action,entity_type,entity_id,metadata)
        values
          (${organizationId},${outletId},${owner.id},'inventory.dummy_seeded','inventory',${outletId},${tx.json(
            {
              source: 'dummy-realistic',
              ingredients: ingredients.length,
              recipes: Object.keys(recipes).length,
              note: 'Data dummy untuk demonstrasi. Ganti dengan stock opname dan resep aktual.',
            },
          )})
        on conflict do nothing
      `;
    });

    console.log(
      JSON.stringify({
        ok: true,
        ingredients: ingredients.length,
        recipes: Object.keys(recipes).length,
      }),
    );
  } finally {
    await close();
  }
}

void main();
