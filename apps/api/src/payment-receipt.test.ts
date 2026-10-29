import { describe, expect, it } from 'vitest';
import { scopePaymentReceipt } from './payment-receipt.js';
describe('payment receipts', () => {
  it('groups mixed allocations once and preserves the total at the time of payment', () => {
    const data = {
      order: { grand_total: 999999 },
      items: [],
      payments: [
        {
          id: 'a',
          amount: 3000,
          method: 'cash',
          idempotency_key: 'attempt:0',
          split_mode: 'amount',
          receipt_snapshot: {
            groupId: 'group',
            totalAtPayment: 20000,
            paidBefore: 0,
            remainingAfter: 10000,
          },
        },
        {
          id: 'b',
          amount: 7000,
          method: 'edc',
          idempotency_key: 'attempt:1',
          receipt_snapshot: { groupId: 'group' },
        },
        { id: 'c', amount: 10000, method: 'cash', idempotency_key: 'later:0' },
      ],
    };
    const result = scopePaymentReceipt(data, 'a');
    expect(result.payments).toHaveLength(2);
    expect(result.paymentReceipt).toMatchObject({
      paidAmount: 10000,
      totalAtPayment: 20000,
      remainingAfter: 10000,
    });
  });
  it('prints only selected quantities for an item split', () => {
    const result = scopePaymentReceipt(
      {
        order: { grand_total: 40000 },
        items: [
          { id: 'coffee', quantity: 2, line_total: 40000, modifiers: [] },
        ],
        payments: [
          {
            id: 'p',
            amount: 20000,
            split_mode: 'item',
            split_items: [
              {
                orderItemId: 'coffee',
                name: 'Kopi',
                quantity: 1,
                amount: 20000,
              },
            ],
          },
        ],
      },
      'p',
    );
    expect(result.items).toMatchObject([
      { id: 'coffee', quantity: 1, line_total: 20000 },
    ]);
  });
});
