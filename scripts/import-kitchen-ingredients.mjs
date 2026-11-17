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

const kitchenItems = [
  { name: 'Kecap', quantity: 1407, unit: 'g' },
  { name: 'Masako', quantity: 456, unit: 'g' },
  { name: 'Saos Cabe', quantity: 900, unit: 'ml' },
  { name: 'Ketumbar', quantity: 13, unit: 'pcs' },
  { name: 'Kaldu Jamur', quantity: 8, unit: 'pcs' },
  { name: 'Ladaku', quantity: 7, unit: 'pcs' },
  { name: 'Gula Pasir', quantity: 968, unit: 'g' },
  { name: 'Milo', quantity: 9, unit: 'pcs' },
  { name: 'Micin', quantity: 487, unit: 'g' },
  { name: 'Keju', quantity: 443, unit: 'g' },
  { name: 'Udang', quantity: 700, unit: 'g' },
  { name: 'Ayam Fillet', quantity: 250, unit: 'g' },
  { name: 'Cumi', quantity: 730, unit: 'g' },
  { name: 'Ayam Geprek', quantity: 1000, unit: 'g' },
  { name: 'Daging Beef', quantity: 1500, unit: 'g' },
  { name: 'Sereh', quantity: 173, unit: 'g' },
  { name: 'Cabe Rawit', quantity: 132, unit: 'g' },
  { name: 'Tempe', quantity: 3, unit: 'pcs' },
  { name: 'Cabe Merah', quantity: 197, unit: 'g' },
  { name: 'Lengkuas (Laja)', quantity: 284, unit: 'g' },
  { name: 'Kentang', quantity: 4, unit: 'pcs' },
  { name: 'Flater Mix', quantity: 12, unit: 'pcs' },
  { name: 'Dimsum', quantity: 1, unit: 'pcs' },
  { name: 'Cabe Merah Besar', quantity: 132, unit: 'g' },
  { name: 'Cabe Ijo Besar', quantity: 167, unit: 'g' },
  { name: 'Cabe Ijo Keriting', quantity: 112, unit: 'g' },
  { name: 'Sambal Merah', quantity: 423, unit: 'g' },
  { name: 'Cabe Ayam Bakar', quantity: 721, unit: 'g' },
  { name: 'Bumbu Nasi Goreng', quantity: 454, unit: 'g' },
  { name: 'Sajiku', quantity: 6, unit: 'pcs' },
  { name: 'Telor', quantity: 18, unit: 'pcs' },
  { name: 'Kwetiau', quantity: 9, unit: 'pcs' },
  { name: 'Saos Tomat', quantity: 560, unit: 'g' },
  { name: 'Slada', quantity: 283, unit: 'g' },
  { name: 'Timun', quantity: 322, unit: 'g' },
  { name: 'Serundeng', quantity: 125, unit: 'g' },
  { name: 'Minyak Wijen', quantity: 775, unit: 'ml' },
  { name: 'Minyak Ikan', quantity: 620, unit: 'ml' },
  { name: 'Saos Teriyaki', quantity: 1143, unit: 'ml' },
  { name: 'Melted Cheese', quantity: 246, unit: 'ml' },
  { name: 'Kerupuk', quantity: 411, unit: 'g' },
  { name: 'Kol', quantity: 377, unit: 'g' },
  { name: 'Bawang Merah', quantity: 438, unit: 'g' },
  { name: 'Bawang Putih', quantity: 162, unit: 'g' },
  { name: 'Roti', quantity: 1, unit: 'pcs' },
  { name: 'Baso', quantity: 1, unit: 'pcs' },
  { name: 'Pisang', quantity: 5, unit: 'pcs' },
  { name: 'Ayam Besar', quantity: 4, unit: 'pcs' },
  { name: 'Ayam Kecil', quantity: 1, unit: 'pcs' },
  { name: 'Tahu', quantity: 31, unit: 'pcs' },
  { name: 'Lumpia', quantity: 5, unit: 'pcs' },
  { name: 'Secim', quantity: 138, unit: 'g' },
  { name: 'Daun Jeruk', quantity: 55, unit: 'g' },
  { name: 'Wijen', quantity: 268, unit: 'g' },
  { name: 'Bawang Daun', quantity: 70, unit: 'g' },
  { name: 'Mie Burung Dara', quantity: 10, unit: 'pcs' },
  { name: 'Garam Halus', quantity: 248, unit: 'g' },
  { name: 'Saos Tiram', quantity: 354, unit: 'g' },
  { name: 'Kemiri (Muncang)', quantity: 110, unit: 'g' },
  { name: 'Gyoza', quantity: 0, unit: 'pcs' },
  { name: 'Mentega', quantity: 0, unit: 'g' },
  { name: 'Bumbu Kuning', quantity: 0, unit: 'g' },
  { name: 'Parsley', quantity: 0, unit: 'g' },
  { name: 'Jeruk Limo', quantity: 0, unit: 'pcs' },
  { name: 'Seafood', quantity: 0, unit: 'pcs' },
  { name: 'Bawang Bombay', quantity: 0, unit: 'g' },
  { name: 'Bumbu Mie Godog', quantity: 0, unit: 'g' },
  { name: 'Dori', quantity: 0, unit: 'pcs' },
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

    console.log(`\nMemulai input ${kitchenItems.length} bahan baku area Dapur (Kitchen)...`);

    const results = [];

    await sql.begin(async (tx) => {
      for (const item of kitchenItems) {
        // Cek apakah bahan dengan nama sama sudah ada
        const [existing] = await tx`select id, name, sku, base_unit from ingredients where organization_id=${org.id} and lower(name) = lower(${item.name})`;

        let ingredientId;
        let sku;

        if (existing) {
          ingredientId = existing.id;
          sku = existing.sku;
          console.log(`-> Bahan '${item.name}' sudah ada (SKU: ${sku}), update area ke dapur.`);
          await tx`update ingredients set preparation_area='kitchen', active=true, updated_at=now() where id=${ingredientId}`;
        } else {
          sku = automaticSku(item.name);
          const [inserted] = await tx`
            insert into ingredients (
              organization_id, name, sku, base_unit, unit_cost, reorder_point, preparation_area, active
            ) values (
              ${org.id}, ${item.name}, ${sku}, ${item.unit}, 0, 0, 'kitchen', true
            ) returning *
          `;
          ingredientId = inserted.id;
          console.log(`-> Bahan baru '${item.name}' dibuat (SKU: ${sku}, Satuan: ${item.unit})`);
        }

        // Catat stok awal di inventory_movements jika kuantitas > 0
        if (item.quantity > 0) {
          await tx`
            insert into inventory_movements (
              organization_id, outlet_id, ingredient_id, type, quantity, reason, actor_user_id, occurred_at, received_on
            ) values (
              ${org.id}, ${outlet.id}, ${ingredientId}, 'receiving', ${item.quantity}, 'Stok awal bahan dapur', ${user.id}, now(), ${today}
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

    console.log(`\nBerhasil menginput ${results.length} bahan ke area Dapur (Kitchen)!`);
    console.table(results);
  } finally {
    await close();
  }
}

main().catch((err) => {
  console.error('Gagal menginput persediaan dapur:', err);
  process.exit(1);
});
