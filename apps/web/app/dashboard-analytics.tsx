'use client';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Row, rupiah } from './lib';
import styles from './dashboard.module.css';
import { SummaryCard } from './summary-card';
import { Illustration } from './ui-illustration';
import { DashboardChart } from './dashboard-chart';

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
  useEffect(() => {
    if (!customRange) {
      setShowCustomRange(false);
      return;
    }
    setCustomFrom(customRange.from);
    setCustomTo(customRange.to);
    setShowCustomRange(true);
  }, [customRange]);
  const current = trend.slice(-days),
    previous = trend.slice(0, days);
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  const showYear = [
    current[0]?.day,
    current.at(-1)?.day,
    previous[0]?.day,
  ].some((day) => day && day.slice(0, 4) !== today.slice(0, 4));
  return (
    <div className={styles.analytics}>
      <div className={styles.toolbar}>
        <div className={styles.periodGroup}>
          <h1 className={styles.pageTitle}>Ringkasan kedai</h1>
          <div className={styles.periodMeta}>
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
        </div>
        <div className={styles.toolbarActions}>
          <div className={styles.segmented} role="group" aria-label="Periode">
            {[
              [1, 'Hari ini'],
              [7, '7 hari'],
              [30, '30 hari'],
              ['custom', 'Pilih tanggal'],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={
                  value === 'custom'
                    ? showCustomRange
                    : !showCustomRange && days === value
                }
                onClick={() => {
                  setRangeError('');
                  if (value === 'custom') setShowCustomRange(true);
                  else {
                    setShowCustomRange(false);
                    onPeriodChange(Number(value));
                  }
                }}
              >
                {label}
              </button>
            ))}
          </div>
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
              className={`${styles.kpiCard} ${styles[card.key]}`}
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
              <div className={styles.panelHeading}>
                <h2>
                  {metric === 'profit'
                    ? 'Tren laba kotor'
                    : metric === 'orders'
                      ? 'Tren tagihan lunas'
                      : 'Tren penjualan'}
                </h2>
                <p className={styles.caption}>
                  {metric === 'profit'
                    ? 'Setelah diskon dan biaya bahan; sebelum biaya operasional.'
                    : 'Tagihan lunas berdasarkan tanggal pesanan.'}
                </p>
              </div>
              <div
                className={`${styles.segmented} ${styles.metricControl}`}
                role="group"
                aria-label="Metrik grafik"
              >
                {(
                  [
                    ['revenue', 'Penjualan'],
                    ['orders', 'Tagihan'],
                    ['profit', 'Laba'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={metric === key}
                    onClick={() => setMetric(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              {sum(current, 'orders') > 0 ? (
                <DashboardChart
                  rows={current}
                  metric={metric}
                  formatValue={(value) => fullValue(metric, value)}
                />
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
            <div className={styles.panelHeading}>
              <h2>Menu terlaris</h2>
              <p className={styles.caption}>
                Jumlah terjual pada periode terpilih
              </p>
            </div>
          </div>
          <div className={styles.productHeader}>
            <span>Menu</span>
            <span>Terjual</span>
          </div>
          {products.length ? (
            products.slice(0, 3).map((product, i) => (
              <div
                className={styles.productRow}
                key={`${product.product_id}-${i}`}
              >
                <span
                  className={styles.productRank}
                  aria-label={`Urutan ${i + 1}`}
                >
                  {i + 1}
                </span>
                <div className={styles.productImage}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M5 6h12v9a5 5 0 01-5 5h-2a5 5 0 01-5-5V6z M17 7h2a3 3 0 010 6h-2 M8 2v2 M12 2v2" />
                  </svg>
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt=""
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.hidden = true;
                      }}
                    />
                  ) : null}
                </div>
                <div className={styles.productName}>
                  <strong>{product.name}</strong>
                  {product.category && <small>{product.category}</small>}
                </div>
                <span className={styles.productQuantity}>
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
