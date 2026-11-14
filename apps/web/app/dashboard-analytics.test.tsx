import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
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
  it('memberi nama sesuai dasar tagihan, bukan mengubahnya menjadi perhitungan pembayaran', () => {
    const html = render(100, 150);
    expect(html).toContain('Penjualan lunas');
    expect(html).toContain('Tagihan lunas');
    expect(html).toContain('berdasarkan tanggal pesanan');
    expect(html).not.toContain('Penerimaan');
    expect(html).toContain('termasuk pajak dan layanan');
  });
  it('tidak menampilkan keterangan hari belum lengkap pada zona waktu mana pun', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-21T18:00:00Z'));
    try {
      const trend = [
        { day: '2026-10-21', orders: 1, revenue: 10 },
        { day: '2026-10-22', orders: 1, revenue: 10 },
      ];
      const renderFor = (timezone: string) =>
        renderToStaticMarkup(
          <DashboardAnalytics
            days={1}
            timezone={timezone}
            trend={trend}
            onPeriodChange={() => {}}
          />,
        );
      expect(renderFor('Asia/Jakarta')).not.toContain('Hari ini belum lengkap.');
      expect(renderFor('UTC')).not.toContain('Hari ini belum lengkap.');
      expect(render(100, 150)).not.toContain('Hari ini masih berjalan.');
    } finally {
      vi.useRealTimers();
    }
  });
  it('menyebut tahun untuk perbandingan lintas tahun', () => {
    const html = renderToStaticMarkup(
      <DashboardAnalytics
        days={1}
        trend={[
          { day: '2025-12-31', orders: 1, revenue: 10 },
          { day: '2026-01-01', orders: 1, revenue: 20 },
        ]}
        onPeriodChange={() => {}}
      />,
    );
    expect(html).toContain('31 Des 2025');
    expect(html).toContain('1 Jan 2026');
  });

  it('menampilkan kontrol tanggal khusus yang sudah dipilih', () => {
    const html = renderToStaticMarkup(
      <DashboardAnalytics
        days={7}
        onPeriodChange={() => {}}
        customRange={{ from: '2026-10-01', to: '2026-10-14' }}
        onCustomRangeChange={() => {}}
        trend={[]}
      />,
    );

    expect(html).toContain('Hari ini');
    expect(html).toContain('7 hari');
    expect(html).toContain('30 hari');
    expect(html).toContain('1 Okt – 14 Okt 2026');
    expect(html).toContain('Rentang tanggal: 1 Okt – 14 Okt 2026');
  });

  it('menampilkan input pencarian menu terlaris langsung terbuka tanpa klik ikon', () => {
    const html = render(100, 150);
    expect(html).toContain('type="search"');
    expect(html).toContain('aria-label="Filter menu terlaris"');
    expect(html).not.toContain('aria-label="Cari menu terlaris"');
  });
});
