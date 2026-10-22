import { describe, expect, it } from 'vitest';
import { halmitBrand, isBrandLogoUrl, isQrisImageUrl } from './brand.js';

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

describe('qris image sources', () => {
  it('allows empty, static asset, HTTPS, and safe data URL image uploads', () => {
    expect(isQrisImageUrl('')).toBe(true);
    expect(isQrisImageUrl('/images/qris.png')).toBe(true);
    expect(isQrisImageUrl('https://example.com/qris.png')).toBe(true);
    expect(
      isQrisImageUrl(
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      ),
    ).toBe(true);
    expect(
      isQrisImageUrl(
        'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=',
      ),
    ).toBe(true);
  });
  it.each([
    'http://example.com/qris.png',
    '//example.com/qris.png',
    'javascript:alert(1)',
    'data:image/svg+xml;base64,PHN2Zz4=',
    'data:text/html;base64,PHNjcmlwdD4=',
    'https://user:secret@example.com/qris.png',
  ])('rejects unsafe or unsupported source %s', (value) => {
    expect(isQrisImageUrl(value)).toBe(false);
  });
});
