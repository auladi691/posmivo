// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { rupiah } from './lib';

afterEach(() => vi.restoreAllMocks());

it('keeps Indonesian rupiah amounts together without rounding totals to chart labels', () => {
  vi.spyOn(document.documentElement, 'lang', 'get').mockReturnValue('id');
  expect(rupiah(0)).toBe('Rp0');
  expect(rupiah(-86900)).toBe('-Rp86.900');
  expect(rupiah(1840000)).toBe('Rp1.840.000');
  expect(rupiah(1840000, true)).toMatch(/^Rp1,8\sjt$/);
});

it('keeps English IDR grouping and compact notation', () => {
  vi.spyOn(document.documentElement, 'lang', 'get').mockReturnValue('en');
  expect(rupiah(1840000)).toMatch(/^IDR\s1,840,000$/);
  expect(rupiah(1840000, true)).toMatch(/^IDR\s1\.8M$/);
});
