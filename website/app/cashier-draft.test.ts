import { describe, expect, it } from 'vitest';
import {
  cashierDraftKey,
  readCashierDraft,
  restoreDiscountDraft,
  saveCashierDraft,
} from './cashier-draft';
import { calculateDiscount, validateDiscount } from './discount-control';

describe('cashier discount drafts across PIN sessions', () => {
  it('recovers the cart and its context after the page session is lost without exposing another user or outlet', () => {
    const disk = new Map<string, string>();
    const storage = {
      getItem: (key: string) => disk.get(key) ?? null,
      setItem: (key: string, value: string) => {
        disk.set(key, value);
      },
      removeItem: (key: string) => {
        disk.delete(key);
      },
    };
    const key = cashierDraftKey('cashier-a', 'outlet-a');
    const draft = {
      cart: [
        {
          key: 'coffee',
          product: { id: 'coffee', name: 'Kopi', price: '20000' },
          options: [],
          quantity: 2,
          note: 'Tanpa gula',
        },
      ],
      orderType: 'dine_in',
      tableNumber: '25',
      guestCount: 2,
      customerName: 'UAT',
      note: 'Sajikan bersama',
      discountType: 'percent',
      percentInput: '10',
      manualDiscountOverride: true,
    };
    saveCashierDraft(storage, key, draft);
    expect(readCashierDraft(storage, key)).toMatchObject(draft);
    expect(
      readCashierDraft(storage, cashierDraftKey('cashier-b', 'outlet-a')),
    ).toBeNull();
    expect(
      readCashierDraft(storage, cashierDraftKey('cashier-a', 'outlet-b')),
    ).toBeNull();
    saveCashierDraft(storage, key, { cart: [] });
    expect(readCashierDraft(storage, key)).toBeNull();
  });

  it('rejects broken draft data and surfaces storage failures to the caller', () => {
    expect(readCashierDraft({ getItem: () => '{bad' }, 'draft')).toBeNull();
    expect(
      readCashierDraft(
        { getItem: () => JSON.stringify({ cart: [null, { quantity: 1 }] }) },
        'draft',
      ),
    ).toBeNull();
    const unavailable = {
      setItem: () => {
        throw new Error('Quota exceeded');
      },
      removeItem: () => {},
    };
    expect(() =>
      saveCashierDraft(unavailable, 'draft', { cart: [{ quantity: 1 }] }),
    ).toThrow('Quota exceeded');
  });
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
