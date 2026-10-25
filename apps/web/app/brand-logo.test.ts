import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BrandLogo } from './components';
import { halmitBrand } from '@pos/contracts';

describe('BrandLogo presentation', () => {
  it('preserves the original Halmit image with accessible text and reserved dimensions', () => {
    const html = renderToStaticMarkup(
      createElement(BrandLogo, {
        src: halmitBrand.logoUrl,
        name: 'Halmit',
      }),
    );
    expect(html).toContain('class="halmitLogo"');
    expect(html).toContain('alt="Logo Halmit"');
    expect(html).toContain('width="88" height="88"');
    expect(html).not.toContain('brandLogoFallback');
  });

  it('does not apply screenshot-edge clipping to custom logos', () => {
    const sampleWebp =
      'data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA=';
    const html = renderToStaticMarkup(
      createElement(BrandLogo, {
        src: sampleWebp,
        name: 'Kedai',
      }),
    );
    expect(html).not.toContain('class="halmitLogo"');
    expect(html).toContain('alt="Logo Kedai"');
    expect(html).toContain(sampleWebp);
  });

  it.each([undefined, 'javascript:alert(1)'])(
    'uses initials for a missing or invalid logo',
    (src) => {
      const html = renderToStaticMarkup(
        createElement(BrandLogo, { src, name: 'Halmit' }),
      );
      expect(html).toContain('brandLogoFallback');
      expect(html).not.toContain('<img');
      expect(html).toContain('>H</span>');
    },
  );
});
