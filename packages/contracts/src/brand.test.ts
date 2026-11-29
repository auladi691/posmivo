import { describe, expect, it } from 'vitest';
import {
  posmivoBrand,
  isBrandLogoUrl,
  isProductImageUrl,
  isQrisImageUrl,
} from './brand.js';

const samplePngDataUrl =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
const sampleWebpDataUrl =
  'data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA=';

describe('brand logo sources', () => {
  it('allows the shipped owner asset, uploaded image data URLs, and HTTPS logos', () => {
    expect(isBrandLogoUrl(posmivoBrand.logoUrl)).toBe(true);
    expect(isBrandLogoUrl(samplePngDataUrl)).toBe(true);
    expect(isBrandLogoUrl(sampleWebpDataUrl)).toBe(true);
    expect(isBrandLogoUrl('https://example.com/logo.png')).toBe(true);
  });
  it.each([
    '',
    'http://example.com/logo.png',
    '//example.com/logo.png',
    '/images/other.png',
    'javascript:alert(1)',
    'data:image/svg+xml,x',
    'data:image/svg+xml;base64,PHN2Zz4=',
    'https://user:secret@example.com/logo.png',
  ])('rejects unsafe or unsupported source %s', (value) => {
    expect(isBrandLogoUrl(value)).toBe(false);
  });
});

describe('product image sources', () => {
  it('allows empty, uploaded image data URLs, and HTTPS product images', () => {
    expect(isProductImageUrl('')).toBe(true);
    expect(isProductImageUrl(samplePngDataUrl)).toBe(true);
    expect(isProductImageUrl(sampleWebpDataUrl)).toBe(true);
    expect(isProductImageUrl('https://example.com/menu.webp')).toBe(true);
    expect(isProductImageUrl('/images/menu-book/halmit-8d640.webp')).toBe(true);
    expect(isProductImageUrl('/images/products/latte.webp')).toBe(true);
  });
  it.each([
    '/images/menu-book/../secret.webp',
    '/images/other/menu.webp',
    'http://example.com/menu.png',
    'javascript:alert(1)',
    'data:image/svg+xml;base64,PHN2Zz4=',
    'data:text/html;base64,PHNjcmlwdD4=',
    'https://user:secret@example.com/menu.png',
  ])('rejects unsafe or unsupported product image %s', (value) => {
    expect(isProductImageUrl(value)).toBe(false);
  });
});

describe('qris image sources', () => {
  it('allows empty, static asset, HTTPS, and safe data URL image uploads', () => {
    expect(isQrisImageUrl('')).toBe(true);
    expect(isQrisImageUrl('/images/qris.png')).toBe(true);
    expect(isQrisImageUrl('https://example.com/qris.png')).toBe(true);
    expect(isQrisImageUrl(samplePngDataUrl)).toBe(true);
    expect(isQrisImageUrl(sampleWebpDataUrl)).toBe(true);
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
