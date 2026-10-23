import type { DiscountType } from './discount-control';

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
