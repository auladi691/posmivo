import { z } from 'zod';
import type { Sql } from '@pos/database';

export const inventoryFilters = z
  .object({
    view: z.enum(['stock', 'history', 'all']).default('all'),
    page: z.coerce.number().int().min(1).max(100000).default(1),
    pageSize: z.coerce.number().int().min(1).max(200).default(200),
    from: z.string().date().optional(),
    to: z.string().date().optional(),
    area: z.enum(['all', 'unassigned', 'bar', 'kitchen']).default('all'),
    type: z
      .enum([
        'all',
        'receiving',
        'sale',
        'waste',
        'adjustment',
        'count',
        'transfer_in',
        'transfer_out',
      ])
      .default('all'),
    search: z.string().trim().max(160).default(''),
  })
  .refine(
    (f) => !f.from || !f.to || f.from <= f.to,
    'Rentang tanggal tidak valid.',
  );

export async function inventoryHistory(
  sql: Sql,
  organizationId: string,
  outletId: string,
  f: z.infer<typeof inventoryFilters>,
) {
  const term = '%' + f.search.replace(/[\\%_]/g, '\\$&') + '%';
  // Calculate ledger balances before date/search filters and pagination.
  const source = sql`with ledger as (
    select m.*,(sum(m.quantity) over movement_order)-m.quantity as balance_before,
      sum(m.quantity) over movement_order as balance_after
    from inventory_movements m where m.organization_id=${organizationId} and m.outlet_id=${outletId}
    window movement_order as (partition by m.ingredient_id order by m.occurred_at,m.created_at,m.id)
  ), filtered as (
    select m.*,i.name,i.base_unit,i.preparation_area,u.display_name,b.lot_code,b.expires_at,
      o.order_number,o.status as order_status,coalesce(items.menu_names,'') as menu_names,
      coalesce(m.received_on,(m.occurred_at at time zone ot.timezone)::date) as entry_date
    from ledger m join ingredients i on i.id=m.ingredient_id join outlets ot on ot.id=m.outlet_id
    left join users u on u.id=m.actor_user_id left join inventory_batches b on b.id=m.batch_id
    left join orders o on m.reference_type='order' and m.reference_id=o.id
    left join lateral (select string_agg(distinct oi.product_name_snapshot,', ' order by oi.product_name_snapshot) as menu_names from order_items oi where oi.order_id=o.id) items on true
    where (${f.from ?? null}::date is null or m.occurred_at >= ${f.from ?? null}::date::timestamp at time zone ot.timezone)
      and (${f.to ?? null}::date is null or m.occurred_at < (${f.to ?? null}::date+1)::timestamp at time zone ot.timezone)
      and (${f.area}='all' or i.preparation_area=${f.area} or (${f.area}='unassigned' and i.preparation_area not in ('bar','kitchen')))
      and (${f.type}='all' or m.type::text=${f.type})
      and (${f.search}='' or concat_ws(' ',i.name,i.sku,u.display_name,m.reason,o.order_number,items.menu_names) ilike ${term})
  )`;
  const [movements, [count]] = await Promise.all([
    sql`${source} select * from filtered order by occurred_at desc,created_at desc,id desc limit ${f.pageSize} offset ${(f.page - 1) * f.pageSize}`,
    sql`${source} select count(*)::int as total from filtered`,
  ]);
  const total = Number(count!.total);
  return {
    movements,
    pagination: {
      page: f.page,
      pageSize: f.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / f.pageSize)),
    },
  };
}
