import { createDatabase } from '../packages/database/dist/index.js';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL is required');

const { client: sql, close } = createDatabase(databaseUrl);

async function inspect() {
  console.log('--- CATEGORIES ---');
  const cats = await sql`select id, name, sort_order from categories order by sort_order, name`;
  console.table(cats);

  console.log('\n--- ALL PRODUCTS ---');
  const prods = await sql`
    select p.id, p.name, c.name as category, p.price, p.sku
    from products p
    left join categories c on p.category_id = c.id
    order by c.name, p.name
  `;
  console.table(prods);

  console.log('\n--- INGREDIENTS (BAR) ---');
  const ings = await sql`
    select id, name, sku, base_unit, preparation_area
    from ingredients
    order by name
  `;
  console.log(`Total ingredients: ${ings.length}`);
  console.table(ings.slice(0, 50));
  if (ings.length > 50) {
    console.table(ings.slice(50));
  }
}

inspect()
  .catch((err) => console.error(err))
  .finally(async () => {
    await close();
    process.exit(0);
  });
