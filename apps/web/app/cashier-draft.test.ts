import { describe, expect, it } from 'vitest';
import { restoreDiscountDraft } from './cashier-draft';
import { calculateDiscount, validateDiscount } from './discount-control';

describe('cashier discount drafts across PIN sessions', () => {
  it('restores legacy Rupiah drafts', () => {
    expect(restoreDiscountDraft({ discount: 15000 })).toEqual({
      discountType: 'fixed',
      fixedDiscount: 15000,
      percentInput: '',
    });
  });

  it('preserves percentage intent and recalculates when the cart changes', () => {
    const saved = {
      discountType: 'percent',
      fixedDiscount: 0,
      percentInput: '15',
    };
    const draft = restoreDiscountDraft(JSON.parse(JSON.stringify(saved)));
    expect(draft).toEqual(saved);
    expect(
      calculateDiscount(
        draft.discountType,
        draft.fixedDiscount,
        draft.percentInput,
        100000,
      ),
    ).toBe(15000);
    expect(
      calculateDiscount(
        draft.discountType,
        draft.fixedDiscount,
        draft.percentInput,
        200000,
      ),
    ).toBe(30000);
  });

  it('restores the current fixed amount ahead of the legacy amount', () => {
    expect(
      restoreDiscountDraft({ fixedDiscount: 25000, discount: 15000 })
        .fixedDiscount,
    ).toBe(25000);
  });

  it('keeps invalid percentage input visible to validation', () => {
    const draft = restoreDiscountDraft({
      discountType: 'percent',
      percentInput: '101',
    });
    expect(
      validateDiscount(
        draft.discountType,
        draft.fixedDiscount,
        draft.percentInput,
        100000,
      ),
    ).not.toBe('');
  });

  it('defaults missing or corrupt values safely', () => {
    expect(
      restoreDiscountDraft({
        discountType: 'invalid',
        fixedDiscount: 'bad',
        percentInput: null,
      }),
    ).toEqual({
      discountType: 'fixed',
      fixedDiscount: 0,
      percentInput: '',
    });
    expect(restoreDiscountDraft({})).toEqual({
      discountType: 'fixed',
      fixedDiscount: 0,
      percentInput: '',
    });
  });
});
