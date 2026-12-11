import {
  availablePrintTargets,
  type PrintTarget,
  type PrintRoutingSettings,
} from '@pos/contracts';

type ReceiptItem = { id: string; category_id?: string | null };
export function receiptPrintTargets(
  items: ReceiptItem[],
  routing: PrintRoutingSettings,
  itemIds: string[] = [],
) {
  const selected = new Set(itemIds);
  return availablePrintTargets(
    items
      .filter((item) => !selected.size || selected.has(item.id))
      .map((item) => item.category_id),
    routing,
  );
}

export function receiptItemsForTarget<T extends ReceiptItem>(
  items: T[],
  target: PrintTarget,
  routing: PrintRoutingSettings,
  itemIds: string[] = [],
): T[] {
  if (target === 'customer') return items;
  const selected = new Set(itemIds);
  const categories = new Set(
    target === 'staff' ? [] : (routing[`${target}CategoryIds`] ?? []),
  );
  return items.filter(
    (item) =>
      (!selected.size || selected.has(item.id)) &&
      (target === 'staff' || categories.has(item.category_id ?? '')),
  );
}
