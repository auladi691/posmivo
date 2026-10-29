export function paymentGroups<
  T extends { id: string; idempotency_key?: string },
>(payments: T[]): T[][] {
  const groups = new Map<string, T[]>();
  for (const payment of payments) {
    const key = payment.idempotency_key?.replace(/:\d+$/, '') || payment.id;
    groups.set(key, [...(groups.get(key) ?? []), payment]);
  }
  return [...groups.values()];
}
