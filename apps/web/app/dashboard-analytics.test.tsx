import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DashboardAnalytics } from './dashboard-analytics';
const render = (previous: number, current: number, orders = 1) =>
  renderToStaticMarkup(
    <DashboardAnalytics
      days={1}
      onPeriodChange={() => {}}
      trend={[
        {
          day: '2026-10-20',
          revenue: previous,
          orders: previous > 0 ? 1 : 0,
          profit: previous,
        },
        { day: '2026-10-21', revenue: current, orders, profit: current },
      ]}
    />,
  );
describe('ringkasan periode', () => {
  it('tidak menggambar grafik fiktif ketika tidak ada penjualan', () => {
    const html = render(0, 0, 0);
    expect(html).toContain('Belum ada penjualan pada periode ini');
    expect(html).toContain('Lihat 30 hari terakhir');
    expect(html).not.toContain('aria-label="Grafik harian.');
    expect(html).not.toContain('NaN');
    expect(html).not.toContain('Infinity');
  });
  it('menampilkan pertumbuhan nyata dan grafik saat ada penjualan', () => {
    const html = render(100, 150);
    expect(html).toContain('↑ 50%');
    expect(html).toContain('aria-label="Grafik harian.');
  });
  it('tidak membuat persentase untuk pembanding nol atau negatif', () => {
    for (const prior of [0, -100]) {
      const html = render(prior, 100);
      expect(html).toContain('Belum terukur');
      expect(html).not.toContain('Infinity');
    }
  });
  it('menandai penurunan dengan arah yang benar', () => {
    expect(render(100, 50)).toContain('↓ 50%');
  });
});
