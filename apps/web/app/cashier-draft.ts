import type { DiscountType } from './discount-control';
import type { Row } from './lib';

export const cashierDraftKey = (userId: string, outletId: string) =>
  `pos-draft-${userId}-${outletId}`;

export function readCashierDraft(
  storage: Pick<Storage, 'getItem'>,
  key: string,
): (Row & { cart: Row[] }) | null {
  try {
    const draft = JSON.parse(storage.getItem(key) ?? 'null');
    if (!draft || !Array.isArray(draft.cart) || draft.cart.length > 200)
      return null;
    const cart = draft.cart.filter(
      (item: Row) =>
        item &&
        typeof item.key === 'string' &&
        typeof item.product?.id === 'string' &&
        typeof item.product.name === 'string' &&
        Number.isFinite(Number(item.product.price)) &&
        Array.isArray(item.options) &&
        item.options.every(
          (option: Row) =>
            option &&
            typeof option.id === 'string' &&
            Number.isFinite(Number(option.price)),
        ) &&
        Number.isFinite(item.quantity) &&
        item.quantity > 0,
    );
    return cart.length
      ? {
          ...draft,
          cart,
          orderType: ['dine_in', 'takeaway', 'gofood', 'grabfood'].includes(
            draft.orderType,
          )
            ? draft.orderType
            : '',
          guestCount: Math.max(
            1,
            Math.min(99, Math.floor(Number(draft.guestCount) || 1)),
          ),
          tableNumber:
            typeof draft.tableNumber === 'string' ? draft.tableNumber : '',
          customerName:
            typeof draft.customerName === 'string' ? draft.customerName : '',
          note: typeof draft.note === 'string' ? draft.note : '',
        }
      : null;
  } catch {
    return null;
  }
}

export function saveCashierDraft(
  storage: Pick<Storage, 'setItem' | 'removeItem'>,
  key: string,
  draft: Row & { cart: Row[] },
) {
  if (!draft.cart.length) storage.removeItem(key);
  else storage.setItem(key, JSON.stringify({ ...draft, version: 2 }));
}

export function restoreDiscountDraft(draft: Record<string, unknown>): {
  discountType: DiscountType;
  fixedDiscount: number;
  percentInput: string;
} {
  // Drafts saved before percentage discounts only contain a Rupiah amount.
  const fixed = Number(draft.fixedDiscount ?? draft.discount ?? 0);
  return {
    discountType: draft.discountType === 'percent' ? 'percent' : 'fixed',
    fixedDiscount: Number.isFinite(fixed) && fixed >= 0 ? fixed : 0,
    percentInput:
      typeof draft.percentInput === 'string' ? draft.percentInput : '',
  };
}
