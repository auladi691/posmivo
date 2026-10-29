import { fail } from './core.js';
type Row = Record<string, any>;

export function scopePaymentReceipt(data: Row, paymentId: string): Row {
  const selected = data.payments.find(
    (payment: Row) => payment.id === paymentId,
  );
  if (!selected) fail(404, 'Pembayaran tidak ditemukan pada pesanan ini.');
  const snapshot = selected.receipt_snapshot ?? {};
  const groupKey = (payment: Row) =>
    payment.receipt_snapshot?.groupId ||
    String(payment.idempotency_key || payment.id).replace(/:\d+$/, '');
  const payments = data.payments.filter(
    (payment: Row) => groupKey(payment) === groupKey(selected),
  );
  const paidAmount = payments.reduce(
    (sum: number, payment: Row) => sum + Number(payment.amount),
    0,
  );
  const firstIndex = data.payments.findIndex(
    (payment: Row) => groupKey(payment) === groupKey(selected),
  );
  const paidBefore = Number(
    snapshot.paidBefore ??
      data.payments
        .slice(0, firstIndex)
        .filter((payment: Row) => payment.status === 'paid')
        .reduce((sum: number, payment: Row) => sum + Number(payment.amount), 0),
  );
  const total = Number(snapshot.totalAtPayment ?? data.order.grand_total);
  const sourceItems = snapshot.items ?? data.items;
  const selectedItems = selected.split_items ?? [];
  const items =
    selected.split_mode === 'item'
      ? selectedItems.map((line: Row) => {
          const item = sourceItems.find(
            (row: Row) => row.id === line.orderItemId,
          );
          return {
            ...(item ?? {}),
            id: line.orderItemId,
            product_name_snapshot: line.name,
            quantity: line.quantity,
            line_total: item
              ? (Number(item.line_total) * Number(line.quantity)) /
                Number(item.quantity)
              : line.amount,
            modifiers: item?.modifiers ?? [],
          };
        })
      : selected.split_mode === 'full' && paidBefore === 0
        ? sourceItems
        : [];
  return {
    ...data,
    order: { ...data.order, ...(snapshot.order ?? {}) },
    items,
    payments,
    paymentReceipt: {
      paymentId: selected.id,
      paidAt: selected.paid_at,
      splitMode: selected.split_mode,
      note: selected.split_note,
      paidAmount,
      paidBefore,
      totalAtPayment: total,
      remainingAfter: Number(
        snapshot.remainingAfter ?? Math.max(0, total - paidBefore - paidAmount),
      ),
    },
  };
}
