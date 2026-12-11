import { describe, expect, it } from 'vitest';
import { paymentSourceLabel } from './payment-options';

describe('paymentSourceLabel', () => {
  it('labels partner payments without treating them as cash or QRIS', () => {
    expect(paymentSourceLabel('gofood')).toBe('GoFood');
    expect(paymentSourceLabel('grabfood')).toBe('GrabFood');
  });
  it('keeps the payment channel visible for short provider names', () => {
    expect(paymentSourceLabel('qris_static', 'BCA')).toBe('QRIS BCA');
    expect(paymentSourceLabel('edc', 'BRI')).toBe('EDC BRI');
  });

  it('does not duplicate an existing channel prefix', () => {
    expect(paymentSourceLabel('qris_static', 'QRIS utama')).toBe('QRIS utama');
    expect(paymentSourceLabel('edc', 'EDC BCA')).toBe('EDC BCA');
    expect(paymentSourceLabel('cash')).toBe('Kas tunai');
  });
});
