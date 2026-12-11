import { randomUUID } from 'node:crypto';
import { featureKeys, permissions } from '@pos/contracts';
import { defaultRolePermissions } from '@pos/contracts/access';
import type { Sql } from '@pos/database';
import { settingsSchema } from '../../core.js';

export async function provisionOrganization(tx: Sql, businessName: string, outletName: string) {
  const settings = tx.json(settingsSchema.parse({ name: businessName }));
  const [org] = await tx`insert into organizations (name,slug,settings) values (${businessName},${randomUUID()},${settings}) returning id`;
  const [outlet] = await tx`insert into outlets (organization_id,name,code,settings) values (${org!.id},${outletName},'MAIN',${settings}) returning id`;
  for (const p of permissions)
    await tx`insert into permissions (key,description) values (${p},${p}) on conflict do nothing`;
  for (const [key, grants] of Object.entries(defaultRolePermissions)) {
    const [role] = await tx`insert into roles (organization_id,key,name,system) values (${org!.id},${key},${key},true) returning id`;
    for (const p of grants)
      await tx`insert into role_permissions values (${role!.id},${p})`;
  }
  for (const key of featureKeys)
    await tx`insert into feature_flags (organization_id,key,enabled) values (${org!.id},${key},${!['offline_sales', 'payments.qris_dynamic', 'payments.qris_static'].includes(key)})`;
  return { organizationId: org!.id as string, outletId: outlet!.id as string };
}

export async function assignOwner(tx: Sql, organizationId: string, userId: string) {
  await tx`insert into memberships (organization_id,user_id,role_id)
    select organization_id,${userId},id from roles where organization_id=${organizationId} and key='owner'`;
}
