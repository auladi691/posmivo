import { describe, expect, it } from 'vitest';
import { shiftOpenedOnEarlierDay } from './shift-status';

describe('pengingat shift mengikuti hari outlet Jakarta', () => {
  it('detects a prior outlet day across the UTC midnight boundary', () => {
    const now = Date.parse('2026-10-27T17:10:00Z');
    expect(shiftOpenedOnEarlierDay('2026-10-27T16:50:00Z', now)).toBe(true);
    expect(shiftOpenedOnEarlierDay('2026-10-27T17:05:00Z', now)).toBe(false);
  });
  it('does not flag invalid or future dates as overdue', () => {
    const now = Date.parse('2026-10-27T17:10:00Z');
    expect(shiftOpenedOnEarlierDay('bad', now)).toBe(false);
    expect(shiftOpenedOnEarlierDay('2026-10-28T17:10:00Z', now)).toBe(false);
  });
});
