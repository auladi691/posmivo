import type { Permission, Role } from '@pos/contracts';
import type { Database } from '@pos/database';
import type { FastifyReply, FastifyRequest } from 'fastify';
declare module 'fastify' {
  interface FastifyRequest {
    platformAdmin?: { id: string; email: string };
  }
  interface FastifyInstance {
    db: Database;
    authenticate: (
      request: FastifyRequest,
      reply: FastifyReply,
    ) => Promise<void>;
    requirePermission: (
      permission: Permission,
    ) => (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
    requireFeature: (
      feature: string,
    ) => (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}
declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: {
      sub: string;
      sid: string;
      organizationId: string;
      outletId: string;
    };
    user: {
      sub: string;
      sid: string;
      organizationId: string;
      outletId: string;
      role: Role;
      permissions: Permission[];
      features: string[];
      displayName: string;
      email: string | null;
      phone: string | null;
      avatarUrl: string;
      pinTerminalId?: string | null;
      subscription?: { package: 'lifetime' | 'pending'; activeUntil?: never } | { package: 'free'; outletLimit: 1; activeUntil?: never } | { package: 'starter' | 'bisnis' | 'pro' | 'custom'; outletLimit: number; activeUntil: string };
    };
  }
}
