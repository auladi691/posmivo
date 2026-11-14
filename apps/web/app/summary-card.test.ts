import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SummaryCard } from './summary-card';

describe('SummaryCard', () => {
  it.each(['revenue', 'orders', 'average', 'profit', 'cash', 'net'] as const)(
    'renders a decorative %s icon and preserves zero values',
    (icon) => {
      const html = renderToStaticMarkup(
        createElement(SummaryCard, {
          title: 'Ringkasan',
          icon,
          value: 0,
          detail: 'Periode terpilih',
        }),
      );
      expect(html).toContain('aria-label="Ringkasan"');
      expect(html).toContain('aria-hidden="true"');
      expect(html).toContain('<path d="');
      expect(html).toContain('<strong>0</strong>');
      expect(html).toContain('Periode terpilih');
      expect(html).not.toContain('%');
    },
  );

  it('supports units and supplied comparison content without inventing data', () => {
    const html = renderToStaticMarkup(
      createElement(SummaryCard, {
        title: 'Pesanan',
        icon: 'orders',
        value: 12,
        unit: 'pesanan',
        children: createElement('span', null, '+2 dari periode sebelumnya'),
      }),
    );
    expect(html).toContain('<strong>12</strong>');
    expect(html).toContain('>pesanan</span>');
    expect(html).toContain('+2 dari periode sebelumnya');
  });

  it('renders prefix before value for currency cards', () => {
    const html = renderToStaticMarkup(
      createElement(SummaryCard, {
        title: 'Penjualan lunas',
        icon: 'revenue',
        prefix: 'Rp',
        value: '125.000',
      }),
    );
    expect(html).toMatch(/>Rp<\/span><strong>125\.000<\/strong>/);
  });
});
