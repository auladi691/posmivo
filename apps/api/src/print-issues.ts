import type { Sql } from '@pos/database';

// These jobs remain available as history. A reviewed result never means the
// printer produced paper; delivery_state and payment/order data stay untouched.
export function historicalPrintIssue(sql: Sql) {
  return sql`(
    j.payload ? 'reviewedAt'
    or j.last_error like 'Antrean sebelum pembaruan ditahan.%'
    or (j.target='staff' and exists (
      select 1 from organizations org where org.id=j.organization_id
      and org.settings->>'productionPrintMode'='stations'
    ))
  )`;
}
