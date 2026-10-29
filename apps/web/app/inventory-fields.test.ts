import { describe, expect, it } from 'vitest';
import { matchesPreparationArea, stockDate } from './inventory-fields';
import { paymentGroups } from './payment-receipts';
describe('inventory area and payment display', () => {
  it('shows shared ingredients in either area without guessing unassigned materials', () => {
    expect(matchesPreparationArea('both', 'bar')).toBe(true);
    expect(matchesPreparationArea('both', 'kitchen')).toBe(true);
    expect(matchesPreparationArea('bar', 'kitchen')).toBe(false);
    expect(matchesPreparationArea(undefined, 'bar')).toBe(false);
    expect(matchesPreparationArea(undefined, 'unassigned')).toBe(true);
    expect(stockDate('2026-10-29')).toContain('29');
  });
  it('groups cash and QRIS allocations into one receipt per payment attempt', () => {
    expect(
      paymentGroups([
        { id: 'a', idempotency_key: 'key:0' },
        { id: 'b', idempotency_key: 'key:1' },
        { id: 'c', idempotency_key: 'next:0' },
      ]).map((g) => g.length),
    ).toEqual([2, 1]);
  });
});
