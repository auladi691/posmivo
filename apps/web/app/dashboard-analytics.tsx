'use client';
import { useId, useState } from 'react';
import type { ReactNode } from 'react';
import { Row, rupiah } from './lib';
import { Switch } from './components';
import styles from './dashboard.module.css';

const metrics = [
  { key: 'revenue', label: 'Penerimaan', path: 'M3 17l5-5 4 3 8-10 M15 5h5v5' },
  {
    key: 'orders',
    label: 'Pesanan dibayar',
    path: 'M6 3h12v18l-3-2-3 2-3-2-3 2V3 M9 8h6 M9 12h6',
  },
  {
    key: 'average',
    label: 'Rata-rata nilai pesanan',
    path: 'M4 5h16v14H4z M8 9h8 M8 13h3 M15 13h1',
  },
  {
    key: 'profit',
    label: 'Laba kotor resep',
    path: 'M9 3h6l-1 4c5 3 7 7 5 11-2 4-12 4-14 0-2-4 0-8 5-11L9 3 M9 7h6 M12 11v6 M10 12h3a1 1 0 010 2h-2a1 1 0 000 2h3',
  },
];
const sum = (rows: Row[], key: string) =>
  rows.reduce((total, row) => total + Number(row[key] || 0), 0);
const amount = (rows: Row[], key: string) =>
  key === 'average'
    ? sum(rows, 'orders')
      ? sum(rows, 'revenue') / sum(rows, 'orders')
      : 0
    : sum(rows, key);
const number = (value: number) =>
  value.toLocaleString('id-ID', { maximumFractionDigits: 0 });
const fullValue = (key: string, value: number) =>
  key === 'orders' ? number(value) : rupiah(value);
const shortDate = (day?: string) =>
  day
    ? new Date(`${day}T12:00:00Z`).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
      })
    : '';

export function DashboardAnalytics({
  trend = [],
  products = [],
  days,
  onPeriodChange,
  operations,
  orders,
}: {
  trend?: Row[];
  products?: Row[];
  days: number;
  onPeriodChange: (days: number) => void;
  operations?: ReactNode;
  orders?: ReactNode;
}) {
  const [metric, setMetric] = useState('revenue');
  const [showGraph, setShowGraph] = useState(true);
  const gradientId = useId();
  const current = trend.slice(-days),
    previous = trend.slice(0, days);
  const points = current.map((row) => Number(row[metric] || 0));
  const low = Math.min(0, ...points),
    high =
      metric === 'orders'
        ? Math.max(2, Math.ceil(Math.max(0, ...points) / 2) * 2)
        : Math.max(1, ...points);
  const coords = points.map((v, i): [number, number] => [
    52 + (i * 648) / Math.max(1, points.length - 1),
    220 - ((v - low) / (high - low)) * 170,
  ]);
  const line = coords
    .map(([x, y], i) => {
      if (!i) return `M${x},${y}`;
      const [px, py] = coords[i - 1]!;
      const third = (x - px) / 3;
      return `C${px + third},${py} ${x - third},${y} ${x},${y}`;
    })
    .join(' ');
  return (
    <div className={styles.analytics}>
      <div className={styles.toolbar}>
        <label className={styles.period}>
          Periode{' '}
          <select
            value={days}
            onChange={(e) => onPeriodChange(Number(e.target.value))}
          >
            <option value={1}>Hari ini</option>
            <option value={7}>7 hari terakhir</option>
            <option value={30}>30 hari terakhir</option>
          </select>
        </label>
        <div className={styles.graphToggle}>
          <span>Tampilkan grafik</span>
          <Switch
            label="Tampilkan grafik"
            checked={showGraph}
            onChange={setShowGraph}
          />
        </div>
      </div>
      <p className={styles.comparison}>
        {shortDate(current[0]?.day)} sampai {shortDate(current.at(-1)?.day)}
        {' · Dibanding '}
        {shortDate(previous[0]?.day)} sampai {shortDate(previous.at(-1)?.day)}.{' '}
        Hari ini masih berjalan.
      </p>
      <div className={styles.cards}>
        {metrics.map((card) => {
          const now = amount(current, card.key),
            prior = amount(previous, card.key),
            change = now - prior;
          return (
            <section className={styles.card} key={card.key}>
              <div className={styles.cardTitle}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d={card.path} />
                </svg>
                <h2>{card.label}</h2>
              </div>
              <div className={styles.cardValue}>
                <strong>
                  {card.key !== 'orders' && <small>Rp </small>}
                  {number(now)}
                </strong>
                {card.key === 'orders' && <span>pesanan</span>}
              </div>
              <div className={styles.cardFooter}>
                <span
                  className={
                    change < 0
                      ? styles.negative
                      : change > 0
                        ? styles.positive
                        : styles.neutral
                  }
                >
                  {change > 0 ? '+' : change < 0 ? '−' : ''}
                  {card.key === 'orders'
                    ? `${number(Math.abs(change))} pesanan`
                    : rupiah(Math.abs(change))}
                </span>
                <span
                  title={
                    prior > 0
                      ? 'Perubahan terhadap periode sebelumnya'
                      : 'Persentase tidak tersedia karena nilai pembanding nol atau negatif'
                  }
                  className={
                    prior > 0
                      ? change < 0
                        ? styles.negative
                        : styles.positive
                      : styles.neutral
                  }
                >
                  {prior > 0
                    ? `${change > 0 ? '↑' : change < 0 ? '↓' : ''} ${Math.abs((change / prior) * 100).toFixed(1)}%`
                    : 'Belum terukur'}
                </span>
              </div>
              <p className={styles.previousValue}>
                Sebelumnya: {fullValue(card.key, prior)}
              </p>
            </section>
          );
        })}
      </div>
      <div className={styles.analysisGrid}>
        {showGraph ? (
          <section className={styles.chartPanel}>
            <div className={styles.panelTitle}>
              <h2>Grafik penjualan</h2>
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
            <p className={styles.caption}>
              {shortDate(current[0]?.day)} s.d. {shortDate(current.at(-1)?.day)}{' '}
              ·{' '}
              {metric === 'profit'
                ? 'Sebelum biaya operasional'
                : 'Hanya pesanan dibayar'}
            </p>
            <svg
              className={styles.chart}
              viewBox="0 0 740 270"
              role="img"
              aria-label="Grafik harian. Angka lengkap tersedia pada rincian grafik."
            >
              <defs>
                <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor="var(--primary)"
                    stopOpacity=".14"
                  />
                  <stop
                    offset="100%"
                    stopColor="var(--primary)"
                    stopOpacity=".01"
                  />
                </linearGradient>
              </defs>
              {[0, 1, 2].map((i) => (
                <g key={i}>
                  <line
                    x1="52"
                    x2="700"
                    y1={50 + i * 85}
                    y2={50 + i * 85}
                    className={styles.gridLine}
                  />
                  <text x="52" y={40 + i * 85}>
                    {metric === 'orders'
                      ? (high - ((high - low) * i) / 2).toLocaleString('id-ID')
                      : new Intl.NumberFormat('id-ID', {
                          notation: 'compact',
                          maximumFractionDigits: 1,
                        }).format(high - ((high - low) * i) / 2)}
                  </text>
                </g>
              ))}
              {coords.length > 0 && (
                <>
                  <path
                    d={`${line} L${coords.at(-1)![0]},220 L52,220 Z`}
                    fill={`url(#${gradientId})`}
                  />
                  <path d={line} className={styles.chartLine} />
                  {coords.map(([x, y], i) => (
                    <circle
                      key={i}
                      cx={x}
                      cy={y}
                      r={
                        points[i] !== 0 || i === coords.length - 1 || days === 1
                          ? 3
                          : 0
                      }
                      className={styles.chartPoint}
                    >
                      <title>
                        {current[i]?.day}: {fullValue(metric, points[i] ?? 0)}
                      </title>
                    </circle>
                  ))}
                </>
              )}
              <text x="52" y="255">
                {shortDate(current[0]?.day)}
              </text>
              <text x="700" y="255" textAnchor="end">
                {shortDate(current.at(-1)?.day)}
              </text>
              {current.length > 3 && (
                <text x="376" y="255" textAnchor="middle">
                  {shortDate(
                    current[Math.floor((current.length - 1) / 2)]?.day,
                  )}
                </text>
              )}
            </svg>
            {!sum(current, 'orders') && (
              <p className={styles.caption}>
                Belum ada pesanan dibayar pada periode ini.
              </p>
            )}
            <details className={styles.details}>
              <summary>Rincian grafik per hari</summary>
              <div className={styles.tableScroll}>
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
                        <td>{shortDate(row.day)}</td>
                        <td>{rupiah(row.revenue)}</td>
                        <td>{row.orders}</td>
                        <td>{rupiah(row.profit)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </section>
        ) : (
          <section className={styles.chartPanel}>
            <h2>Grafik disembunyikan</h2>
            <p className={styles.empty}>
              Aktifkan Tampilkan grafik untuk melihat penjualan harian.
              Ringkasan angka tetap tersedia di atas.
            </p>
          </section>
        )}
        {operations}
      </div>
      <div className={styles.detailGrid}>
        <section className={styles.productsPanel}>
          <div className={styles.panelTitle}>
            <h2>Menu terlaris</h2>
          </div>
          <p className={styles.caption}>Jumlah terjual pada periode terpilih</p>
          <div className={styles.productHeader}>
            <span>Menu</span>
            <span>Terjual</span>
          </div>
          {products.length ? (
            products.map((product, i) => (
              <div
                className={styles.productRow}
                key={`${product.product_id}-${i}`}
              >
                <div className={styles.productImage}>
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt=""
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.hidden = true;
                      }}
                    />
                  ) : (
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M5 6h12v9a5 5 0 01-5 5h-2a5 5 0 01-5-5V6z M17 7h2a3 3 0 010 6h-2 M8 2v2 M12 2v2" />
                    </svg>
                  )}
                </div>
                <div className={styles.productName}>
                  <strong>{product.name}</strong>
                  {product.category && <small>{product.category}</small>}
                </div>
                <span>
                  {number(Number(product.quantity))}
                  <small> porsi</small>
                </span>
              </div>
            ))
          ) : (
            <p className={styles.empty}>
              Produk terlaris muncul setelah ada pesanan dibayar pada periode
              ini.
            </p>
          )}
        </section>
        {orders}
      </div>
      <p className={styles.note}>
        Laba kotor belum dikurangi biaya operasional. Pertumbuhan persentase
        belum terukur jika nilai periode sebelumnya nol atau negatif.
      </p>
    </div>
  );
}
