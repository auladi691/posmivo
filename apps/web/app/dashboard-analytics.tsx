'use client';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Row, rupiah } from './lib';
import styles from './dashboard.module.css';
import { SummaryCard } from './summary-card';
import { Illustration } from './ui-illustration';

const metrics = [
  { key: 'revenue', label: 'Penjualan lunas' },
  {
    key: 'orders',
    label: 'Tagihan lunas',
  },
  {
    key: 'average',
    label: 'Rata-rata tagihan',
  },
  {
    key: 'profit',
    label: 'Laba kotor',
  },
] as const;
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
const shortDate = (day?: string, withYear = false) =>
  day
    ? new Date(`${day}T12:00:00Z`).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        ...(withYear ? { year: 'numeric' as const } : {}),
      })
    : '';

export function DashboardAnalytics({
  trend = [],
  products = [],
  days,
  onPeriodChange,
  customRange,
  onCustomRangeChange = () => undefined,
  operations,
  orders,
  action,
  updatedAt,
  timezone = 'Asia/Jakarta',
}: {
  trend?: Row[];
  products?: Row[];
  days: number;
  onPeriodChange: (days: number) => void;
  customRange?: { from: string; to: string } | null;
  onCustomRangeChange?: (from: string, to: string) => void;
  operations?: ReactNode;
  orders?: ReactNode;
  action?: ReactNode;
  updatedAt?: string;
  timezone?: string;
}) {
  const [metric, setMetric] = useState('revenue');
  const [showCustomRange, setShowCustomRange] = useState(Boolean(customRange));
  const [customFrom, setCustomFrom] = useState(customRange?.from ?? '');
  const [customTo, setCustomTo] = useState(customRange?.to ?? '');
  const [rangeError, setRangeError] = useState('');
  const chartRef = useRef<HTMLDivElement>(null);
  const [chartWidth, setChartWidth] = useState(740);
  useEffect(() => {
    const element = chartRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry)
        setChartWidth(Math.max(200, Math.round(entry.contentRect.width)));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!customRange) {
      setShowCustomRange(false);
      return;
    }
    setCustomFrom(customRange.from);
    setCustomTo(customRange.to);
    setShowCustomRange(true);
  }, [customRange]);
  const plotStart = 16;
  const plotEnd = chartWidth - 16;
  const current = trend.slice(-days),
    previous = trend.slice(0, days);
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  const includesToday = current.some((row) => row.day === today);
  const showYear = [
    current[0]?.day,
    current.at(-1)?.day,
    previous[0]?.day,
  ].some((day) => day && day.slice(0, 4) !== today.slice(0, 4));
  const chartHeight = 230,
    plotTop = 40,
    plotBottom = 190;
  const points = current.map((row) => Number(row[metric] || 0));
  const low = Math.min(0, ...points),
    high =
      metric === 'orders'
        ? Math.max(2, Math.ceil(Math.max(0, ...points) / 2) * 2)
        : Math.max(1, ...points);
  const coords = points.map((v, i): [number, number] => [
    plotStart + (i * (plotEnd - plotStart)) / Math.max(1, points.length - 1),
    plotBottom - ((v - low) / (high - low)) * (plotBottom - plotTop),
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
        <div className={styles.periodGroup}>
          <h1 className={styles.pageTitle}>Ringkasan kedai</h1>
          <p className={styles.dateRange}>
            {shortDate(current[0]?.day, showYear)} sampai{' '}
            {shortDate(current.at(-1)?.day, showYear)}
          </p>
          <p className={styles.comparison}>
            Dibanding {shortDate(previous[0]?.day, showYear)} sampai{' '}
            {shortDate(previous.at(-1)?.day, showYear)}
            {updatedAt && (
              <span className={styles.updated}>
                {' '}
                · Diperbarui{' '}
                <time dateTime={updatedAt}>
                  {new Date(updatedAt).toLocaleTimeString('id-ID', {
                    hour: '2-digit',
                    minute: '2-digit',
                    timeZone: timezone,
                  })}
                </time>
              </span>
            )}
          </p>
        </div>
        <div className={styles.toolbarActions}>
          <label className={styles.period}>
            <span className="srOnly">Periode</span>
            <select
              aria-label="Periode"
              value={showCustomRange ? 'custom' : String(days)}
              onChange={(e) => {
                if (e.target.value === 'custom') {
                  setShowCustomRange(true);
                  return;
                }
                setShowCustomRange(false);
                setRangeError('');
                onPeriodChange(Number(e.target.value));
              }}
            >
              <option value={1}>Hari ini</option>
              <option value={7}>7 hari terakhir</option>
              <option value={30}>30 hari terakhir</option>
              <option value="custom">Pilih tanggal</option>
            </select>
          </label>
          {action}
        </div>
      </div>
      {showCustomRange && (
        <form
          className={styles.customRange}
          onSubmit={(event) => {
            event.preventDefault();
            if (!customFrom || !customTo) {
              setRangeError('Pilih tanggal awal dan akhir.');
              return;
            }
            if (customFrom > customTo) {
              setRangeError('Tanggal awal tidak boleh melewati tanggal akhir.');
              return;
            }
            const span =
              Math.round(
                (Date.parse(`${customTo}T00:00:00Z`) -
                  Date.parse(`${customFrom}T00:00:00Z`)) /
                  86_400_000,
              ) + 1;
            if (span > 90) {
              setRangeError('Rentang ringkasan maksimal 90 hari.');
              return;
            }
            setRangeError('');
            onCustomRangeChange(customFrom, customTo);
          }}
        >
          <label>
            <span>Dari</span>
            <input
              type="date"
              value={customFrom}
              onChange={(event) => setCustomFrom(event.target.value)}
            />
          </label>
          <label>
            <span>Sampai</span>
            <input
              type="date"
              value={customTo}
              onChange={(event) => setCustomTo(event.target.value)}
            />
          </label>
          <button className="primary" type="submit">
            Terapkan
          </button>
          {rangeError && <small role="alert">{rangeError}</small>}
        </form>
      )}
      <div className={styles.cards}>
        {metrics.map((card) => {
          const now = amount(current, card.key),
            prior = amount(previous, card.key),
            change = now - prior;
          return (
            <SummaryCard
              key={card.key}
              title={card.label}
              icon={card.key}
              value={
                <>
                  {card.key !== 'orders' && <small>Rp </small>}
                  {number(now)}
                </>
              }
              unit={card.key === 'orders' ? 'tagihan' : undefined}
            >
              <div className={styles.cardFooter}>
                <span
                  className={
                    prior <= 0
                      ? styles.neutral
                      : change < 0
                        ? styles.negative
                        : change > 0
                          ? styles.positive
                          : styles.neutral
                  }
                  title={
                    prior > 0
                      ? 'Perubahan terhadap periode sebelumnya'
                      : 'Persentase tidak tersedia karena nilai pembanding nol atau negatif'
                  }
                >
                  {prior > 0
                    ? `${change > 0 ? '↑' : change < 0 ? '↓' : ''} ${Math.abs((change / prior) * 100).toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`
                    : 'Belum terukur'}
                </span>
                <span className={styles.previous}>
                  dari {fullValue(card.key, prior)}
                </span>
              </div>
            </SummaryCard>
          );
        })}
      </div>
      <div className={styles.contentGrid}>
        <div className={styles.mainColumn}>
          <section className={styles.chartPanel}>
            <div className={styles.panelTitle}>
              <h2>
                {metric === 'profit'
                  ? 'Tren laba kotor'
                  : metric === 'orders'
                    ? 'Tren tagihan lunas'
                    : 'Tren penjualan'}
              </h2>
              <select
                aria-label="Metrik grafik"
                value={metric}
                onChange={(e) => setMetric(e.target.value)}
              >
                <option value="revenue">Penjualan lunas</option>
                <option value="orders">Tagihan lunas</option>
                <option value="profit">Laba kotor</option>
              </select>
            </div>
            <p className={styles.caption}>
              {metric === 'profit'
                ? 'Setelah diskon dan biaya bahan; sebelum biaya operasional.'
                : 'Tagihan lunas berdasarkan tanggal pesanan.'}
              {includesToday && (
                <span className={styles.partialDay}>
                  Hari ini belum lengkap.
                </span>
              )}
            </p>
            <div ref={chartRef} className={styles.chartViewport}>
              {sum(current, 'orders') > 0 ? (
                <svg
                  className={styles.chart}
                  viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                  role="img"
                  aria-label="Grafik harian. Angka lengkap tersedia pada rincian grafik."
                >
                  {[0, 1, 2].map((i) => (
                    <g key={i}>
                      <line
                        x1={plotStart}
                        x2={plotEnd}
                        y1={plotTop + (i * (plotBottom - plotTop)) / 2}
                        y2={plotTop + (i * (plotBottom - plotTop)) / 2}
                        className={styles.gridLine}
                      />
                      <text
                        x={plotStart}
                        y={plotTop - 10 + (i * (plotBottom - plotTop)) / 2}
                      >
                        {metric === 'orders'
                          ? (high - ((high - low) * i) / 2).toLocaleString(
                              'id-ID',
                            )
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
                        d={`${line} L${coords.at(-1)![0]},${plotBottom} L${plotStart},${plotBottom} Z`}
                        fill="var(--primary)"
                        fillOpacity=".08"
                      />
                      <path d={line} className={styles.chartLine} />
                      {coords.map(([x, y], i) => (
                        <circle
                          key={i}
                          cx={x}
                          cy={y}
                          r={
                            points[i] !== 0 ||
                            i === coords.length - 1 ||
                            days === 1
                              ? 3
                              : 0
                          }
                          className={styles.chartPoint}
                        >
                          <title>{`${current[i]?.day}: ${fullValue(
                            metric,
                            points[i] ?? 0,
                          )}`}</title>
                        </circle>
                      ))}
                    </>
                  )}
                  <text x={plotStart} y="218">
                    {shortDate(current[0]?.day)}
                  </text>
                  <text x={plotEnd} y="218" textAnchor="end">
                    {shortDate(current.at(-1)?.day)}
                  </text>
                  {current.length > 3 && (
                    <text x={chartWidth / 2} y="218" textAnchor="middle">
                      {shortDate(
                        current[Math.floor((current.length - 1) / 2)]?.day,
                      )}
                    </text>
                  )}
                </svg>
              ) : (
                <div className={styles.chartEmpty}>
                  <Illustration kind="sales" compact />
                  <div>
                    <strong>Belum ada penjualan pada periode ini</strong>
                    <p>
                      Grafik muncul setelah ada tagihan lunas. Pilih periode
                      lain untuk melihat penjualan sebelumnya.
                    </p>
                    {days !== 30 && (
                      <button type="button" onClick={() => onPeriodChange(30)}>
                        Lihat 30 hari terakhir
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
            <details className={styles.details}>
              <summary>Rincian grafik per hari</summary>
              <div className={styles.tableScroll}>
                <table>
                  <thead>
                    <tr>
                      <th>Tanggal</th>
                      <th>Penjualan lunas</th>
                      <th>Tagihan lunas</th>
                      <th>Laba kotor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {current.map((row) => (
                      <tr key={row.day}>
                        <td>{shortDate(row.day, showYear)}</td>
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
        </div>
        <div className={styles.operationsSlot}>{operations}</div>
        <div className={styles.ordersSlot}>{orders}</div>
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
              Menu terlaris muncul setelah ada tagihan lunas pada periode ini.
            </p>
          )}
        </section>
      </div>
      <p className={styles.note}>
        Penjualan lunas termasuk pajak dan layanan. Laba kotor belum dikurangi
        biaya operasional.
      </p>
    </div>
  );
}
