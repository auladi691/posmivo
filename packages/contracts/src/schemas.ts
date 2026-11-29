// Zod schemas live apart from index.ts so web imports of labels/constants don't pull zod
// (eager zod.object chains are not tree-shakeable; package.json marks the package side-effect free).
import { z } from 'zod';
import { orderTypes } from './order-channels.js';

export const orderTypeSchema = z.enum(orderTypes);

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  deviceId: z.string().uuid().optional(),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const syncStatusSchema = z.enum([
  'pending',
  'synced',
  'failed',
  'conflict',
]);
export type SyncStatus = z.infer<typeof syncStatusSchema>;

export const transactionEnvelopeSchema = z.object({
  transactionId: z.string().uuid(),
  deviceId: z.string().uuid(),
  outletId: z.string().uuid(),
  createdAt: z.string().datetime(),
  idempotencyKey: z.string().min(16).max(128),
  syncStatus: syncStatusSchema.default('pending'),
});
export type TransactionEnvelope = z.infer<typeof transactionEnvelopeSchema>;
