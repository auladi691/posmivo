import { describe, expect, it } from 'vitest';
import {
  orderTypeLabel,
  orderTypeSchema,
  isDeliveryOrder,
} from './order-channels.js';
describe('manual delivery order markers', () => {
  it('accepts only the two agreed platforms alongside existing service types', () => {
    expect(orderTypeSchema.options).toEqual([
      'dine_in',
      'takeaway',
      'gofood',
      'grabfood',
    ]);
    expect(orderTypeSchema.safeParse('shopeefood').success).toBe(false);
    expect(isDeliveryOrder('dine_in')).toBe(false);
    expect(isDeliveryOrder('gofood')).toBe(true);
    expect(orderTypeLabel('grabfood')).toBe('GrabFood');
  });
});
