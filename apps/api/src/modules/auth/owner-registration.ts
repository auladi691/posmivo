import { randomUUID } from 'node:crypto';
import argon2 from 'argon2';
import type { Sql } from '@pos/database';
import { audit } from '../../core.js';
import { assignOwner, provisionOrganization } from './provision.js';

export async function registerOwnerAccount(
  tx: Sql,
  input: {
    displayName: string;
    password: string;
    email?: string | null;
    phone?: string | null;
  },
) {
  const { organizationId, outletId } = await provisionOrganization(
    tx,
    input.displayName,
    'Outlet pertama',
  );
  const hash = await argon2.hash(input.password);
  const [owner] = await tx`insert into users(email,phone,display_name,password_hash)
    values(${input.email ?? null},${input.phone ?? null},${input.displayName},${hash}) returning id`;
  await assignOwner(tx, organizationId, owner!.id);
  await tx`insert into owner_invitations(organization_id,outlet_id,request_id,request_fingerprint,email,free_plan,self_registered,setup_step,accepted_at)
    values(${organizationId},${outletId},${randomUUID()},'self-register',${input.email ?? null},true,true,0,clock_timestamp())`;
  await tx`update feature_flags set enabled=true where organization_id=${organizationId} and key='payments.qris_static'`;
  await tx`insert into audit_logs(organization_id,outlet_id,actor_user_id,action,entity_type,entity_id)
    values(${organizationId},${outletId},${owner!.id},'auth.self_registered','organization',${organizationId})`;
  return {
    organizationId,
    outletId,
    userId: owner!.id as string,
  };
}
