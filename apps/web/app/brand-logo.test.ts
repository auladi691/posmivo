import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BrandLogo } from './components';
import { posmivoBrand } from '@pos/contracts';

describe('BrandLogo presentation', () => {
  it('preserves the Posmivo default image with accessible text and reserved dimensions', () => {
    const html = renderToStaticMarkup(
      createElement(BrandLogo, {
        src: posmivoBrand.logoUrl,
        name: 'Posmivo',
      }),
    );
    expect(html).toContain('class="posmivoLogo"');
    expect(html).toContain('alt="Logo Posmivo"');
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
    expect(html).not.toContain('class="posmivoLogo"');
    expect(html).toContain('alt="Logo Kedai"');
    expect(html).toContain(sampleWebp);
  });

  it.each([undefined, 'javascript:alert(1)'])(
    'uses initials for a missing or invalid logo',
    (src) => {
      const html = renderToStaticMarkup(
        createElement(BrandLogo, { src, name: 'Posmivo' }),
      );
      expect(html).toContain('brandLogoFallback');
      expect(html).not.toContain('<img');
      expect(html).toContain('>P</span>');
    },
  );
});
