import { randomUUID } from 'node:crypto';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { Sql } from '@pos/database';

export async function issueSession(
  app: FastifyInstance,
  sql: Sql,
  userId: string,
  organizationId: string,
  outletId: string,
  terminalId: string | null = null,
  passwordVerifiedAt?: string | null,
) {
  const sid = randomUUID();
  const verifiedAt =
    passwordVerifiedAt === undefined
      ? terminalId
        ? null
        : new Date().toISOString()
      : passwordVerifiedAt;
  await sql`insert into sessions (id,user_id,organization_id,token_hash,expires_at,pin_terminal_id,password_verified_at) values (${sid},${userId},${organizationId},'jwt-session',now()+interval '14 hours',${terminalId},${verifiedAt})`;
  return {
    accessToken: app.jwt.sign(
      { sub: userId, sid, organizationId, outletId },
      { expiresIn: '14h' },
    ),
    expiresIn: 50400,
  };
}

export async function requirePassword(
  app: FastifyInstance,
  request: FastifyRequest,
  reply: FastifyReply,
  always = false,
) {
  if (!request.user.pinTerminalId && !always) return;
  const [session] =
    await app.sql`select password_verified_at>now()-interval '5 minutes' as recent from sessions where id=${request.user.sid}`;
  if (!session?.recent)
    return reply.code(403).send({
      code: 'REAUTH_REQUIRED',
      message: 'Konfirmasi kata sandi Anda untuk melanjutkan.',
    });
}
