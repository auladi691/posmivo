import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { KpiSummaryCard } from '../components/design-system/card-kpi';

describe('KpiSummaryCard (summary use)', () => {
  it('labels the region, hides the icon and preserves zero values', () => {
    const html = renderToStaticMarkup(
      createElement(KpiSummaryCard, {
        label: 'Ringkasan',
        icon: createElement('svg'),
        value: 0,
        detail: 'Periode terpilih',
      }),
    );
    expect(html).toContain('aria-label="Ringkasan"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toMatch(/<strong[^>]*>0<\/strong>/);
    expect(html).toContain('Periode terpilih');
  });

  it('supports units and supplied comparison content without inventing data', () => {
    const html = renderToStaticMarkup(
      createElement(KpiSummaryCard, {
        label: 'Pesanan',
        value: 12,
        unit: 'pesanan',
        children: createElement('span', null, '+2 dari periode sebelumnya'),
      }),
    );
    expect(html).toMatch(/<strong[^>]*>12<\/strong>/);
    expect(html).toContain('>pesanan</span>');
    expect(html).toContain('+2 dari periode sebelumnya');
  });

  it('renders prefix before value for currency cards', () => {
    const html = renderToStaticMarkup(
      createElement(KpiSummaryCard, {
        label: 'Penjualan lunas',
        prefix: 'Rp',
        value: '125.000',
      }),
    );
    expect(html).toMatch(/>Rp<\/span><strong[^>]*>125\.000<\/strong>/);
  });
});
