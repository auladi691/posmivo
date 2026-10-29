import type { Sql } from '@pos/database';

// Shared by Inventory and Summary so expired batches never look sellable in
// one view but unavailable in another. Dates follow the outlet, not server UTC.
export function ingredientStock(
  sql: Sql,
  organizationId: string,
  outletId: string,
) {
  return sql`with clock as (
    select timezone,(now() at time zone timezone)::date as today from outlets
    where id=${outletId} and organization_id=${organizationId}
  ), ledger as (
    select ingredient_id,sum(quantity) as balance,
      max(coalesce(received_on,(occurred_at at time zone clock.timezone)::date)) filter(where type='receiving') as last_received_on
    from inventory_movements cross join clock
    where outlet_id=${outletId} and organization_id=${organizationId} group by ingredient_id
  ), batches as (
    select ingredient_id,sum(remaining_quantity) filter(where expires_at>=clock.today) as usable,
      sum(remaining_quantity) filter(where expires_at<clock.today) as expired,
      min(expires_at) filter(where remaining_quantity>0 and expires_at>=clock.today) as next_expiry_at
    from inventory_batches cross join clock
    where outlet_id=${outletId} and organization_id=${organizationId} group by ingredient_id
  )
  select i.*,coalesce(m.balance,0) as balance,
    case when i.requires_expiry then coalesce(b.usable,0) else coalesce(m.balance,0) end as usable_balance,
    coalesce(b.expired,0) as expired_balance,b.next_expiry_at,m.last_received_on
  from ingredients i left join ledger m on m.ingredient_id=i.id left join batches b on b.ingredient_id=i.id
  where i.organization_id=${organizationId} order by i.name`;
}
