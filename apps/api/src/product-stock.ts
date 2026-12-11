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
