import { randomUUID } from 'node:crypto';
import type { FastifyRequest } from 'fastify';
import type { Sql } from '@pos/database';
import { z } from 'zod';
import { fail, feature, money, settingsSchema } from './core.js';
import { hasBasicSales, isDeliveryOrder, orderTypeLabel } from '@pos/contracts';

const paymentPart = z.object({
  method: z.enum(['cash', 'qris_static', 'edc', 'gofood', 'grabfood']),
  amount: money,
  tendered: money,
  accountId: z.string().uuid().optional(),
  confirmed: z.boolean().default(false),
  reference: z.string().trim().max(120).default(''),
});

// Legacy clients still submit one method; new clients send the allocation too.
export const paymentFields = {
  method: z.enum(['cash', 'qris_static', 'edc', 'mixed', 'gofood', 'grabfood']),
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
  orderType?: string,
) {
  const plan = req.user.subscription?.package;
  if (hasBasicSales(plan) && (input.method === 'mixed' || isDeliveryOrder(input.method)))
    fail(403, 'Pembayaran campuran dan pembayaran mitra tidak termasuk paket saat ini.');
  if (plan === 'free' && input.method === 'edc')
    fail(403, 'Pembayaran EDC tersedia mulai dari Paket Pro.');
  if (input.method === 'mixed' && !input.payments)
    fail(400, 'Isi pembagian pembayaran.');
  const parts = input.payments ?? [
    {
      ...input,
      method: input.method as
        'cash' | 'qris_static' | 'edc' | 'gofood' | 'grabfood',
      amount: total,
      tendered: input.method === 'cash' ? input.tendered : total,
    },
  ];
  const mixed = parts.length === 2;
  if (isDeliveryOrder(orderType)) {
    if (
      parts.length !== 1 ||
      input.method !== orderType ||
      parts[0]?.method !== orderType
    )
      fail(400, 'Pesanan online harus dicatat melalui mitra yang sesuai.');
  } else if (parts.some((part) => isDeliveryOrder(part.method))) {
    fail(400, 'Pembayaran mitra hanya untuk pesanan GrabFood atau GoFood.');
  }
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
    if (isDeliveryOrder(part.method)) {
      if (!part.confirmed || part.tendered !== part.amount || part.accountId)
        fail(400, 'Konfirmasi pesanan dan nominal pembayaran mitra.');
      return { ...part, providerName: orderTypeLabel(part.method) };
    }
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

export type PaymentSplitMeta = {
  splitMode?: 'full' | 'item' | 'equal' | 'amount';
  splitNote?: string;
  splitItems?: Array<{
    orderItemId: string;
    name: string;
    quantity: number;
    amount: number;
  }>;
};

let splitBillSchemaEnsured = false;

export async function ensureSplitBillColumns(sql: Sql) {
  if (splitBillSchemaEnsured) return;
  splitBillSchemaEnsured = true;
  try {
    const [cols] = await sql`
      select
        exists (
          select 1
          from information_schema.columns
          where table_schema = current_schema()
            and table_name = 'payments'
            and column_name = 'split_mode'
        ) as has_split_mode,
        exists (
          select 1
          from information_schema.columns
          where table_schema = current_schema()
            and table_name = 'order_items'
            and column_name = 'paid_quantity'
        ) as has_paid_qty,
        exists (
          select 1
          from information_schema.columns
          where table_schema = current_schema()
            and table_name = 'order_items'
            and column_name = 'note'
        ) as has_note
    `;
    if (!cols?.has_note) {
      await sql`alter table order_items add column if not exists note text default '' not null`;
    }
    if (!cols?.has_paid_qty) {
      await sql`alter table order_items add column if not exists paid_quantity numeric(12, 3) default '0' not null`;
    }
    if (!cols?.has_split_mode) {
      await sql`alter table payments add column if not exists split_mode text default 'full' not null`;
      await sql`alter table payments add column if not exists split_note text default '' not null`;
      await sql`alter table payments add column if not exists split_items jsonb default '[]'::jsonb not null`;
    }
  } catch {
    // Fallback to information_schema checks inside transactions if DDL is restricted.
  }
}

async function paymentSplitColumnsAvailable(sql: Sql) {
  const [column] = await sql`
    select exists (
      select 1
      from information_schema.columns
      where table_schema = current_schema()
        and table_name = 'payments'
        and column_name = 'split_mode'
    ) as available
  `;
  return Boolean(column?.available);
}

export async function savePayments(
  tx: Sql,
  req: FastifyRequest,
  orderId: string,
  parts: ReturnType<typeof preparePayments>,
  splitMeta?: PaymentSplitMeta,
) {
  const hasSplitColumns = await paymentSplitColumnsAvailable(tx);
  const splitMode = splitMeta?.splitMode ?? 'full';
  const splitNote = splitMeta?.splitNote ?? '';
  const splitItems = splitMeta?.splitItems ?? [];
  const [order] =
    await tx`select subtotal,discount_total,discount_label,tax_total,service_total,grand_total from orders where id=${orderId}`;
  const items =
    await tx`select id,product_name_snapshot,quantity,line_total,unit_price,modifiers,note from order_items where order_id=${orderId} order by id`;
  const [previous] =
    await tx`select coalesce(sum(amount),0) as total from payments where order_id=${orderId} and status='paid'`;
  const paidAmount = parts.reduce((sum, part) => sum + part.amount, 0);
  const snapshot = {
    groupId: randomUUID(),
    order,
    items: [...items],
    totalAtPayment: Number(order!.grand_total),
    paidBefore: Number(previous!.total),
    remainingAfter: Math.max(
      0,
      Number(order!.grand_total) - Number(previous!.total) - paidAmount,
    ),
  };
  for (const [index, part] of parts.entries()) {
    const key = `${String(req.headers['idempotency-key'])}:${index}`;
    if (hasSplitColumns) {
      await tx`insert into payments (id,order_id,method,status,amount,tendered,external_reference,provider_name,split_mode,split_note,split_items,receipt_snapshot,idempotency_key,paid_at) values (${randomUUID()},${orderId},${part.method},'paid',${part.amount},${part.tendered},${part.reference},${part.providerName},${splitMode},${splitNote},${tx.json(splitItems as never)},${tx.json(snapshot)},${key},now())`;
    } else {
      await tx`insert into payments (id,order_id,method,status,amount,tendered,external_reference,provider_name,idempotency_key,paid_at) values (${randomUUID()},${orderId},${part.method},'paid',${part.amount},${part.tendered},${part.reference},${part.providerName},${key},now())`;
    }
  }
  return parts.reduce(
    (sum, part) =>
      sum + (part.method === 'cash' ? part.tendered - part.amount : 0),
    0,
  );
}
