'use client';
import { useState } from 'react';
import { Row, rupiah } from './lib';

export function DashboardAnalytics({
  trend,
  days,
}: {
  trend: Row[];
  days: number;
}) {
  const [metric, setMetric] = useState('revenue');
  const current = trend.slice(-days);
  const previous = trend.slice(0, days);
  const sum = (rows: Row[], key: string) =>
    rows.reduce((total, row) => total + Number(row[key] || 0), 0);
  const value = (key: string, amount: number) =>
    key === 'orders' ? amount.toLocaleString('id-ID') : rupiah(amount);
  const cards = [
    {
      key: 'revenue',
      label: 'Penerimaan',
      path: 'M3 17l5-5 4 3 8-10 M15 5h5v5',
    },
    {
      key: 'orders',
      label: 'Pesanan dibayar',
      path: 'M6 3h12v18l-3-2-3 2-3-2-3 2V3 M9 8h6 M9 12h6',
    },
    {
      key: 'profit',
      label: 'Laba kotor resep',
      path: 'M9 3h6l-1 4c5 3 7 7 5 11-2 4-12 4-14 0-2-4 0-8 5-11L9 3 M9 7h6 M12 11v6 M10 12h3a1 1 0 010 2h-2a1 1 0 000 2h3',
    },
    {
      key: 'average',
      label: 'Rata-rata pesanan',
      path: 'M4 5h16v14H4z M8 9h8 M8 13h3 M15 13h1',
    },
  ];
  const amount = (rows: Row[], key: string) =>
    key === 'average'
      ? sum(rows, 'orders')
        ? sum(rows, 'revenue') / sum(rows, 'orders')
        : 0
      : sum(rows, key);
  const points = current.map((row) => Number(row[metric] || 0));
  const low = Math.min(0, ...points),
    high = Math.max(1, ...points);
  const coords = points.map((v, i) => [
    48 + (i * 680) / Math.max(1, points.length - 1),
    210 - ((v - low) / (high - low)) * 170,
  ]);
  const line = coords.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ');
  return (
    <>
      <div className="metrics dashboardMetrics analyticsMetrics">
        {cards.map((card) => {
          const now = amount(current, card.key),
            before = amount(previous, card.key),
            delta = now - before;
          return (
            <div key={card.key}>
              <span className="metricLabel">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d={card.path} />
                </svg>
                {card.label}
              </span>
              <strong>{value(card.key, now)}</strong>
              <div
                className={`metricGrowth ${delta < 0 ? 'negative' : delta > 0 ? 'positive' : ''}`}
              >
                <span>
                  {delta > 0 ? '+' : delta < 0 ? '−' : ''}
                  {value(card.key, Math.abs(delta))}
                </span>
                <span>
                  {before > 0
                    ? `${delta > 0 ? '↑' : delta < 0 ? '↓' : ''} ${Math.abs((delta / before) * 100).toFixed(1)}%`
                    : 'Belum ada pembanding'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      <section className="analyticsChart">
        <div className="sectionTitle">
          <h2>
            Tren{' '}
            {metric === 'orders'
              ? 'pesanan dibayar'
              : metric === 'profit'
                ? 'laba kotor resep'
                : 'penerimaan'}
          </h2>
          <select
            aria-label="Metrik grafik"
            value={metric}
            onChange={(e) => setMetric(e.target.value)}
          >
            <option value="revenue">Penerimaan</option>
            <option value="orders">Pesanan dibayar</option>
            <option value="profit">Laba kotor resep</option>
          </select>
        </div>
        <p className="muted">
          {current[0]?.day} sampai {current.at(-1)?.day}. Hari ini masih
          berjalan. Laba sebelum biaya operasional.
        </p>
        <svg
          className="salesChart"
          viewBox="0 0 760 250"
          role="img"
          aria-label="Grafik transaksi per hari. Angka lengkap tersedia pada rincian grafik."
        >
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <line
                x1="48"
                x2="728"
                y1={40 + i * 85}
                y2={40 + i * 85}
                className="chartGrid"
              />
              <text x="48" y={30 + i * 85}>
                {value(metric, high - ((high - low) * i) / 2)}
              </text>
            </g>
          ))}
          <path
            d={`${line} L${coords.at(-1)?.[0]},210 L48,210 Z`}
            className="chartArea"
          />
          <path d={line} className="chartLine" />
          {coords.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="4" className="chartPoint">
              <title>
                {current[i]?.day}: {value(metric, points[i] ?? 0)}
              </title>
            </circle>
          ))}
          <text x="48" y="242">
            {current[0]?.day}
          </text>
          <text x="728" y="242" textAnchor="end">
            {current.at(-1)?.day}
          </text>
        </svg>
        {!sum(current, 'orders') && (
          <p className="muted">
            Belum ada pesanan dibayar pada periode ini. Pilih periode lain untuk
            melihat transaksi sebelumnya.
          </p>
        )}
        <details>
          <summary>Rincian grafik per hari</summary>
          <table>
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Penerimaan</th>
                <th>Pesanan</th>
                <th>Laba kotor</th>
              </tr>
            </thead>
            <tbody>
              {current.map((row) => (
                <tr key={row.day}>
                  <td>{row.day}</td>
                  <td>{rupiah(row.revenue)}</td>
                  <td>{row.orders}</td>
                  <td>{rupiah(row.profit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </section>
    </>
  );
}
