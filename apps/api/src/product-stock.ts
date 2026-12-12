import type { Sql } from '@pos/database';
import { fail } from './core.js';

export async function consumeProductStock(
  sql: Sql,
  outletId: string,
  orderId: string,
  items: { productId: string; quantity: number; name: string }[],
  allowNegative: boolean,
) {
  // Online checkout and offline replay both hold the organization mutation lock.
  for (const item of items) {
    const [stock] = await sql`select sum(quantity) as balance from product_stock_movements
      where outlet_id=${outletId} and product_id=${item.productId}`;
    if (stock?.balance == null) continue;
    if (!allowNegative && Number(stock.balance) < item.quantity)
      fail(409, `Stok produk jadi ${item.name} tidak cukup.`);
    await sql`insert into product_stock_movements (outlet_id,product_id,order_id,quantity)
      values (${outletId},${item.productId},${orderId},${-item.quantity})`;
  }
}

export type MenuAvailability = { soldOut: boolean; soldOutTemperatures: ('hot' | 'ice')[] };

/**
 * Ketersediaan 1 porsi per menu, dengan aturan yang sama seperti saat transaksi:
 * stok barang jadi (consumeProductStock) dan bahan resep aktif/varian Hot-Ice (quote + consumeStock).
 * Bahan khusus bawa pulang diabaikan (aturan makan di sini).
 */
export async function menuAvailability(sql: Sql, organizationId: string, outletId: string, starter: boolean) {
  const [finished, recipes] = await Promise.all([
    sql`select product_id, sum(quantity)::float as balance from product_stock_movements where outlet_id=${outletId} group by product_id`,
    starter ? [] : sql`
      with balances as (
        select i.id, i.active, case when i.requires_expiry
          then coalesce((select sum(b.remaining_quantity) from inventory_batches b where b.outlet_id=${outletId} and b.ingredient_id=i.id and b.remaining_quantity>0 and b.expires_at>=current_date),0)
          else coalesce((select sum(m.quantity) from inventory_movements m where m.outlet_id=${outletId} and m.ingredient_id=i.id),0) end as balance
        from ingredients i where i.organization_id=${organizationId}
      ), product_recipes as (
        select p.id as product_id, null::text as temperature, r.id as recipe_id, r.yield_quantity
          from products p join recipes r on r.product_id=p.id and r.active
          where p.organization_id=${organizationId} and p.temperature_variants is null
        union all
        select p.id, v.key, r.id, r.yield_quantity
          from products p cross join lateral jsonb_each(p.temperature_variants) v
          join recipes r on r.id=(v.value->>'recipeId')::uuid and r.product_id=p.id
          where p.organization_id=${organizationId}
      )
      select pr.product_id, pr.temperature,
        coalesce(bool_and(b.active and pr.yield_quantity > 0 and b.balance + 0.00001 >= ri.quantity / pr.yield_quantity), false) as available
      from product_recipes pr
      join recipe_items ri on ri.recipe_id=pr.recipe_id and not coalesce(ri.takeaway_only, false)
      join balances b on b.id=ri.ingredient_id
      group by pr.product_id, pr.temperature`,
  ]);
  const result = new Map<string, MenuAvailability>();
  const entry = (id: string) => result.get(id) ?? (result.set(id, { soldOut: false, soldOutTemperatures: [] }), result.get(id)!);
  for (const row of finished) if (Number(row.balance) < 1) entry(String(row.product_id)).soldOut = true;
  const variantTotals = new Map<string, number>();
  for (const row of recipes) {
    const id = String(row.product_id);
    if (row.temperature) {
      variantTotals.set(id, (variantTotals.get(id) ?? 0) + 1);
      if (!row.available) entry(id).soldOutTemperatures.push(row.temperature as 'hot' | 'ice');
    } else if (!row.available) entry(id).soldOut = true;
  }
  for (const [id, total] of variantTotals) if (entry(id).soldOutTemperatures.length >= total) entry(id).soldOut = true;
  return result;
}
