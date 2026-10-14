import { describe, expect, it } from 'vitest';
import { halmitBrand, isBrandLogoUrl } from './brand.js';

describe('brand logo sources', () => {
  it('allows the shipped owner asset and HTTPS logos', () => {
    expect(isBrandLogoUrl(halmitBrand.logoUrl)).toBe(true);
    expect(isBrandLogoUrl('https://example.com/logo.png')).toBe(true);
  });
  it.each([
    '',
    'http://example.com/logo.png',
    '//example.com/logo.png',
    '/images/other.png',
    'javascript:alert(1)',
    'data:image/svg+xml,x',
    'https://user:secret@example.com/logo.png',
  ])('rejects unsafe or unsupported source %s', (value) => {
    expect(isBrandLogoUrl(value)).toBe(false);
  });
});
