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

const barItems = [
  { name: 'Tea Sosro', quantity: 30, unit: 'g' },
  { name: 'Gula Aren', quantity: 3598, unit: 'g' },
  { name: 'Strawberry Jam', quantity: 469, unit: 'g' },
  { name: 'Blueberry Jam', quantity: 849, unit: 'g' },
  { name: 'Syrup Butterscotch', quantity: 459, unit: 'g' },
  { name: 'Syrup Caramel', quantity: 609, unit: 'g' },
  { name: 'Syrup Vanilla', quantity: 601, unit: 'g' },
  { name: 'Syrup Leci', quantity: 504, unit: 'g' },
  { name: 'Blue Citrus', quantity: 882, unit: 'g' },
  { name: 'Orange Juice', quantity: 522, unit: 'ml' },
  { name: 'Mojito Mint', quantity: 63, unit: 'g' },
  { name: 'Syrup Pistachio', quantity: 371, unit: 'g' },
  { name: 'Syrup Strawberry', quantity: 797, unit: 'g' },
  { name: 'Powder Matcha', quantity: 332, unit: 'g' },
  { name: 'Powder Red Velvet', quantity: 1028, unit: 'g' },
  { name: 'Powder Taro', quantity: 1596, unit: 'g' },
  { name: 'Powder Lemongrass Tea', quantity: 901, unit: 'g' },
  { name: 'Powder Lemon Tea', quantity: 1054, unit: 'g' },
  { name: 'Powder Dark Chocolate', quantity: 212, unit: 'g' },
  { name: 'Yakult', quantity: 7, unit: 'pcs' },
  { name: 'Air Soda (Zoda)', quantity: 3250, unit: 'ml' },
  { name: 'Lemon Buah', quantity: 356, unit: 'g' },
  { name: 'Daun Mint', quantity: 93, unit: 'g' },
  { name: 'Creamer', quantity: 1168, unit: 'g' },
  { name: 'Transwhip Cream', quantity: 787, unit: 'ml' },
  { name: 'Omela UHT', quantity: 30700, unit: 'ml' },
  { name: 'Fresh Milk', quantity: 2865, unit: 'ml' },
  { name: 'Leci Kaleng', quantity: 22, unit: 'pcs' },
  { name: 'Apple Juice', quantity: 493, unit: 'ml' },
  { name: 'Roma Kelapa', quantity: 300, unit: 'g' },
  { name: 'Ice Cube', quantity: 5000, unit: 'g' },
  { name: 'Simple Syrup', quantity: 4558, unit: 'ml' },
  { name: 'Biji Selasih', quantity: 20, unit: 'g' },
  { name: 'Sea Salt', quantity: 324, unit: 'g' },
  { name: 'Paper Cups', quantity: 100, unit: 'pcs' },
  { name: 'Plastik Cups', quantity: 30, unit: 'pcs' },
  { name: 'Caramel Sauce', quantity: 36, unit: 'g' },
  { name: 'Galon Cleo', quantity: 20000, unit: 'ml' },
  { name: 'Sedotan', quantity: 500, unit: 'pcs' },
  { name: 'Single Origin (Arabica)', quantity: 100, unit: 'g' },
  { name: 'Kacang Pistachio', quantity: 38, unit: 'g' },
  { name: 'Cleo Botol', quantity: 24, unit: 'pcs' },
  { name: 'Syrup Cheese', quantity: 770, unit: 'g' },
  { name: 'Sunquick', quantity: 858, unit: 'ml' },
  { name: 'Paper Filter', quantity: 29, unit: 'pcs' },
  { name: 'Syrup Grenadine', quantity: 925, unit: 'g' },
  { name: 'Lemon Dried', quantity: 20, unit: 'pcs' },
];

async function main() {
  const { client: sql, close } = createDatabase(databaseUrl);
  console.log('Connecting to database...');

  try {
    const [org] = await sql`select id, name from organizations order by created_at asc limit 1`;
    if (!org) throw new Error('Organisasi tidak ditemukan.');
    console.log(`Organisasi: ${org.name} (${org.id})`);

    const [outlet] = await sql`select id, name from outlets where organization_id=${org.id} order by created_at asc limit 1`;
    if (!outlet) throw new Error('Outlet tidak ditemukan.');
    console.log(`Outlet: ${outlet.name} (${outlet.id})`);

    const [user] = await sql`select id, email, display_name from users where active order by created_at asc limit 1`;
    if (!user) throw new Error('Petugas tidak ditemukan.');
    console.log(`Petugas: ${user.display_name || user.email} (${user.id})`);

    const [clock] = await sql`select timezone, to_char(now() at time zone timezone, 'YYYY-MM-DD') as today from outlets where id=${outlet.id}`;
    const today = String(clock?.today || new Date().toISOString().slice(0, 10));

    console.log(`\nMemulai input ${barItems.length} bahan baku area Bar...`);

    const results = [];

    await sql.begin(async (tx) => {
      for (const item of barItems) {
        // Cek apakah bahan dengan nama sama sudah ada
        const [existing] = await tx`select id, name, sku, base_unit from ingredients where organization_id=${org.id} and lower(name) = lower(${item.name})`;

        let ingredientId;
        let sku;

        if (existing) {
          ingredientId = existing.id;
          sku = existing.sku;
          console.log(`-> Bahan '${item.name}' sudah ada (SKU: ${sku}), menambahkan mutasi stok.`);
          // update preparation_area to bar if needed
          await tx`update ingredients set preparation_area='bar', active=true, updated_at=now() where id=${ingredientId}`;
        } else {
          sku = automaticSku(item.name);
          const [inserted] = await tx`
            insert into ingredients (
              organization_id, name, sku, base_unit, unit_cost, reorder_point, preparation_area, active
            ) values (
              ${org.id}, ${item.name}, ${sku}, ${item.unit}, 0, 0, 'bar', true
            ) returning *
          `;
          ingredientId = inserted.id;
          console.log(`-> Bahan baru '${item.name}' dibuat (SKU: ${sku}, Satuan: ${item.unit})`);
        }

        // Catat stok awal di inventory_movements
        if (item.quantity > 0) {
          await tx`
            insert into inventory_movements (
              organization_id, outlet_id, ingredient_id, type, quantity, reason, actor_user_id, occurred_at, received_on
            ) values (
              ${org.id}, ${outlet.id}, ${ingredientId}, 'receiving', ${item.quantity}, 'Stok awal bahan', ${user.id}, now(), ${today}
            )
          `;
        }

        results.push({
          name: item.name,
          sku,
          quantity: item.quantity,
          unit: item.unit,
        });
      }
    });

    console.log(`\nBerhasil menginput ${results.length} bahan ke area Bar!`);
    console.table(results);
  } finally {
    await close();
  }
}

main().catch((err) => {
  console.error('Gagal menginput persediaan:', err);
  process.exit(1);
});
