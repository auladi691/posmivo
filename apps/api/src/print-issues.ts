import type { Sql } from '@pos/database';

// These jobs remain available as history. A reviewed result never means the
// printer produced paper; delivery_state and payment/order data stay untouched.
export function historicalPrintIssue(sql: Sql) {
  return sql`(
    j.payload ? 'reviewedAt'
    or coalesce(j.payload->>'historicalHold','')='printer-release-20261029'
    or (j.target='staff' and exists (
      select 1 from outlets ot join organizations org on org.id=ot.organization_id
      where ot.id=j.outlet_id
      and coalesce(nullif(ot.settings,'{}'::jsonb),org.settings)->>'productionPrintMode'='stations'
    ))
  )`;
}
