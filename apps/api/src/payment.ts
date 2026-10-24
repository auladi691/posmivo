import { randomUUID } from 'node:crypto';
import type { FastifyRequest } from 'fastify';
import type { Sql } from '@pos/database';
import { z } from 'zod';
import { fail, feature, money, settingsSchema } from './core.js';

const paymentPart = z.object({
  method: z.enum(['cash', 'qris_static', 'edc']),
  amount: money,
  tendered: money,
  accountId: z.string().uuid().optional(),
  confirmed: z.boolean().default(false),
  reference: z.string().trim().max(120).default(''),
});

// Legacy clients still submit one method; new clients send the allocation too.
export const paymentFields = {
  method: z.enum(['cash', 'qris_static', 'edc', 'mixed']),
  tendered: money,
  accountId: z.string().uuid().optional(),
  confirmed: z.boolean().default(false),
  reference: z.string().trim().max(120).default(''),
  payments: z.array(paymentPart).min(1).max(2).optional(),
};
const paymentInput = z.object(paymentFields);

export function preparePayments(
  req: FastifyRequest,
  input: z.infer<typeof paymentInput>,
  total: number,
  settings: z.infer<typeof settingsSchema>,
) {
  if (input.method === 'mixed' && !input.payments)
    fail(400, 'Isi pembagian pembayaran.');
  const parts = input.payments ?? [
    {
      ...input,
      method: input.method as 'cash' | 'qris_static' | 'edc',
      amount: total,
      tendered: input.method === 'cash' ? input.tendered : total,
    },
  ];
  const mixed = parts.length === 2;
  if (
    (mixed &&
      (input.method !== 'mixed' ||
        parts.filter((p) => p.method === 'cash').length !== 1 ||
        parts.some((p) => p.amount <= 0))) ||
    (!mixed && input.method !== parts[0]!.method)
  )
    fail(400, 'Gabungan harus terdiri dari tunai dan satu metode nontunai.');
  if (parts.reduce((sum, p) => sum + p.amount, 0) !== total)
    fail(400, 'Jumlah pembayaran harus sama dengan total tagihan.');
  return parts.map((part) => {
    if (part.method !== 'edc') feature(req, `payments.${part.method}`);
    let providerName = '';
    if (part.method === 'cash') {
      if (part.tendered < part.amount) fail(400, 'Uang diterima belum cukup.');
    } else {
      if (!part.confirmed)
        fail(400, 'Konfirmasi pembayaran nontunai sebelum mencatat transaksi.');
      const account = settings.paymentAccounts.find(
        (a) => a.id === part.accountId && a.method === part.method,
      );
      if (part.accountId && !account)
        fail(409, 'Pilihan pembayaran berubah. Muat ulang kasir.');
      if (part.method === 'edc' && !account)
        fail(409, 'Pilih mesin EDC yang sudah diatur.');
      if (
        part.method === 'qris_static' &&
        !(account?.imageUrl || (!part.accountId && settings.qrisImageUrl))
      )
        fail(409, 'Gambar QRIS belum dikonfigurasi.');
      if (part.tendered !== part.amount)
        fail(400, 'Nominal nontunai harus sesuai porsi tagihan.');
      providerName = account?.label ?? settings.qrisLabel;
    }
    return { ...part, providerName };
  });
}

export async function savePayments(
  tx: Sql,
  req: FastifyRequest,
  orderId: string,
  parts: ReturnType<typeof preparePayments>,
) {
  for (const [index, part] of parts.entries()) {
    const key = `${String(req.headers['idempotency-key'])}:${index}`;
    await tx`insert into payments (id,order_id,method,status,amount,tendered,external_reference,provider_name,idempotency_key,paid_at) values (${randomUUID()},${orderId},${part.method},'paid',${part.amount},${part.tendered},${part.reference},${part.providerName},${key},now())`;
  }
  return parts.reduce(
    (sum, part) =>
      sum + (part.method === 'cash' ? part.tendered - part.amount : 0),
    0,
  );
}
