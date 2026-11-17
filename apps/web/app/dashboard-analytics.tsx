'use client';
import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { MOTION_EASE } from './motion-presets';
import { Row, categoryTagBucket, rupiah } from './lib';
import styles from './dashboard.module.css';
import { SummaryCard } from './summary-card';
import { Illustration } from './ui-illustration';
import { DashboardChart } from './dashboard-chart';
import { ProductImage } from './product-image';
import { DateRangePicker } from './date-range-picker';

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
const formatRange = (rows: Row[], withYear = false) => {
  const start = rows[0]?.day;
  const end = rows.at(-1)?.day;
  if (!start) return '';
  if (start !== end && end && start.slice(0, 7) === end.slice(0, 7)) {
    return `${Number(start.slice(8, 10))}–${shortDate(end, withYear)}`;
  }
  return start === end
    ? shortDate(start, withYear)
    : `${shortDate(start, withYear)} – ${shortDate(end, withYear)}`;
};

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
  updatedAt: _updatedAt,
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
  const [metricMenuOpen, setMetricMenuOpen] = useState(false);
  const [showGraph, setShowGraph] = useState(true);
  const [animateGraphPanel, setAnimateGraphPanel] = useState(false);
  const reducedMotion = useReducedMotion();
  const metricMenuRef = useRef<HTMLDivElement>(null);
  const metricTriggerRef = useRef<HTMLButtonElement>(null);
  const metricOptionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const metricListboxId = useId();
  useEffect(() => {
    if (!metricMenuOpen) return;
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (metricMenuOpen && !metricMenuRef.current?.contains(target)) {
        setMetricMenuOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMetricMenuOpen(false);
        metricTriggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [metricMenuOpen]);
  const current = trend.slice(-days),
    previous = trend.slice(0, days);
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  const recentRangeForDays = (count: number) => {
    const end = new Date(`${today}T12:00:00Z`);
    const start = new Date(end);
    start.setUTCDate(start.getUTCDate() - Math.max(0, count - 1));
    return {
      from: start.toISOString().slice(0, 10),
      to: end.toISOString().slice(0, 10),
    };
  };
  const presetOptions = [
    [1, 'Hari ini'],
    [7, '7 hari'],
    [30, '30 hari'],
  ] as const;
  const activeFallbackRange = recentRangeForDays(days);
  const activeRangeFrom =
    customRange?.from ||
    (current[0]?.day ? String(current[0].day) : activeFallbackRange.from);
  const activeRangeTo =
    customRange?.to ||
    (current.at(-1)?.day
      ? String(current.at(-1)!.day)
      : activeFallbackRange.to);
  const showYear = [
    current[0]?.day,
    current.at(-1)?.day,
    previous[0]?.day,
  ].some((day) => day && day.slice(0, 4) !== today.slice(0, 4));
  const metricNow = amount(current, metric);
  const metricPrior = amount(previous, metric);
  const metricChange = metricNow - metricPrior;
  const metricPercent =
    metricPrior > 0 ? (metricChange / metricPrior) * 100 : null;
  const metricOptions = [
    ['revenue', 'Penjualan'],
    ['orders', 'Tagihan'],
    ['profit', 'Laba'],
  ] as const;
  const activeMetricLabel =
    metricOptions.find(([k]) => k === metric)?.[1] ?? 'Penjualan';
  return (
    <div className={styles.analytics}>
      <div className={styles.toolbar}>
        <div className={styles.periodControls}>
          <div className={styles.dateControls}>
            <DateRangePicker
              singleTrigger
              presets={presetOptions.map(([value, label]) => {
                const presetRange = recentRangeForDays(value);
                return {
                  label,
                  selected: customRange
                    ? customRange.from === presetRange.from &&
                      customRange.to === presetRange.to
                    : days === value,
                  onSelect: () => onPeriodChange(value),
                };
              })}
              from={activeRangeFrom}
              to={activeRangeTo}
              maxDate={today}
              maxSpanDays={90}
              label="Rentang tanggal"
              onApply={(range) => onCustomRangeChange(range.from, range.to)}
            />
          </div>
          {current.length > 0 && previous.length > 0 && (
            <div className={styles.periodMeta} aria-live="polite">
              <span className={styles.comparisonChip}>
                <span className={styles.comparisonBadge}>vs</span>
                <span>{formatRange(previous, showYear)}</span>
              </span>
            </div>
          )}
        </div>
        <div className={styles.toolbarActions}>
          <button
            type="button"
            role="switch"
            aria-checked={showGraph}
            className={styles.graphSwitch}
            onClick={() => {
              setAnimateGraphPanel(true);
              setShowGraph((v) => !v);
            }}
          >
            <span>Tampilkan grafik</span>
            <span className={styles.switchTrack} aria-hidden="true">
              <span className={styles.switchThumb} />
            </span>
          </button>
          {action}
        </div>
      </div>
      <div className={styles.cards}>
        {metrics.map((card) => {
          const now = amount(current, card.key),
            prior = amount(previous, card.key),
            change = now - prior;
          const toneClass =
            prior <= 0
              ? styles.neutral
              : change < 0
                ? styles.negative
                : change > 0
                  ? styles.positive
                  : styles.neutral;
          const deltaText =
            prior <= 0
              ? 'Belum terukur'
              : `${change > 0 ? '+ ' : change < 0 ? '− ' : ''}${fullValue(card.key, Math.abs(change))}`;
          const percentText =
            prior > 0
              ? `${Math.abs((change / prior) * 100).toLocaleString('id-ID', { maximumFractionDigits: 1 })}% ${change > 0 ? '↑' : change < 0 ? '↓' : ''}`
              : `dari ${fullValue(card.key, prior)}`;
          return (
            <SummaryCard
              key={card.key}
              className={styles.kpiCard}
              title={card.label}
              icon={card.key}
              prefix={card.key === 'orders' ? undefined : 'Rp'}
              value={number(now)}
            >
              <div className={styles.cardFooter}>
                <span className={toneClass}>{deltaText}</span>
                <span className={prior > 0 ? toneClass : styles.previous}>
                  {percentText}
                </span>
                <span className="srOnly">
                  {prior > 0
                    ? `, dibanding periode lalu: ${fullValue(card.key, prior)}`
                    : ', persentase tidak tersedia karena nilai pembanding nol atau negatif'}
                </span>
              </div>
            </SummaryCard>
          );
        })}
      </div>
      <div
        className={`${styles.contentGrid} ${!showGraph ? styles.noGraph : ''}`}
      >
        <AnimatePresence>
          {showGraph && (
            <motion.div
              key="dashboard-chart-column"
              className={styles.mainColumn}
              initial={
                animateGraphPanel
                  ? reducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: 10 }
                  : false
              }
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: reducedMotion ? 0.12 : 0.24, ease: MOTION_EASE }}
            >
              <section className={styles.chartPanel}>
              <svg
                width="0"
                height="0"
                aria-hidden="true"
                className={styles.chartPatternDefs}
              >
                <defs>
                  <pattern
                    id="chartAreaStripe"
                    width="8"
                    height="8"
                    patternTransform="rotate(38)"
                    patternUnits="userSpaceOnUse"
                  >
                    <rect
                      width="8"
                      height="8"
                      fill="var(--primary)"
                      fillOpacity={0.05}
                    />
                    <line
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="8"
                      stroke="var(--primary)"
                      strokeOpacity={0.18}
                      strokeWidth="3"
                    />
                  </pattern>
                </defs>
              </svg>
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
                <div className={styles.dropdownWrap} ref={metricMenuRef}>
                  <button
                    ref={metricTriggerRef}
                    type="button"
                    className={styles.dropdownTrigger}
                    role="combobox"
                    aria-label="Metrik grafik"
                    aria-expanded={metricMenuOpen}
                    aria-haspopup="listbox"
                    aria-controls={metricMenuOpen ? metricListboxId : undefined}
                    aria-activedescendant={
                      metricMenuOpen ? `${metricListboxId}-${metric}` : undefined
                    }
                    onClick={() => setMetricMenuOpen((open) => !open)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape' && metricMenuOpen) {
                        e.preventDefault();
                        setMetricMenuOpen(false);
                        return;
                      }
                      if (
                        e.key === 'ArrowDown' ||
                        e.key === 'ArrowUp' ||
                        e.key === 'Home' ||
                        e.key === 'End'
                      ) {
                        e.preventDefault();
                        const idx = metricOptions.findIndex(
                          ([k]) => k === metric,
                        );
                        const targetIdx =
                          e.key === 'Home'
                            ? 0
                            : e.key === 'End'
                              ? metricOptions.length - 1
                              : !metricMenuOpen
                                ? Math.max(0, idx)
                                : e.key === 'ArrowDown'
                                  ? (idx + 1) % metricOptions.length
                                  : (idx - 1 + metricOptions.length) %
                                    metricOptions.length;
                        if (!metricMenuOpen) {
                          setMetricMenuOpen(true);
                          requestAnimationFrame(() =>
                            metricOptionRefs.current[targetIdx]?.focus(),
                          );
                          return;
                        }
                        const nextOpt = metricOptions[targetIdx];
                        if (nextOpt) setMetric(nextOpt[0]);
                        metricOptionRefs.current[targetIdx]?.focus();
                      }
                    }}
                  >
                    <span>{activeMetricLabel}</span>
                    <ChevronDown
                      size={16}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </button>
                  {metricMenuOpen && (
                    <div
                      className={styles.dropdownBackdrop}
                      aria-hidden="true"
                      onClick={() => setMetricMenuOpen(false)}
                    />
                  )}
                  {metricMenuOpen && (
                    <div
                      id={metricListboxId}
                      className={styles.dropdownMenu}
                      role="listbox"
                      aria-label="Pilih metrik grafik"
                      onKeyDown={(e) => {
                        if (e.key === 'Tab') {
                          setMetricMenuOpen(false);
                          return;
                        }
                        if (e.key === 'Escape') {
                          e.preventDefault();
                          setMetricMenuOpen(false);
                          metricTriggerRef.current?.focus();
                          return;
                        }
                        const focusedIdx = metricOptionRefs.current.findIndex(
                          (el) => el === document.activeElement,
                        );
                        if (
                          e.key === 'ArrowDown' ||
                          e.key === 'ArrowUp' ||
                          e.key === 'Home' ||
                          e.key === 'End'
                        ) {
                          e.preventDefault();
                          const nextIdx =
                            e.key === 'Home'
                              ? 0
                              : e.key === 'End'
                                ? metricOptions.length - 1
                                : e.key === 'ArrowDown'
                                  ? (Math.max(0, focusedIdx) + 1) %
                                    metricOptions.length
                                  : (Math.max(0, focusedIdx) -
                                      1 +
                                      metricOptions.length) %
                                    metricOptions.length;
                          metricOptionRefs.current[nextIdx]?.focus();
                        }
                      }}
                    >
                      {metricOptions.map(([key, label], optIndex) => (
                        <button
                          ref={(el) => {
                            metricOptionRefs.current[optIndex] = el;
                          }}
                          id={`${metricListboxId}-${key}`}
                          key={key}
                          type="button"
                          role="option"
                          aria-selected={metric === key}
                          className={
                            metric === key ? styles.dropdownSelected : undefined
                          }
                          onClick={() => {
                            setMetric(key);
                            setMetricMenuOpen(false);
                            metricTriggerRef.current?.focus();
                          }}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className={styles.chartStage}>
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
                        Grafik muncul setelah ada tagihan lunas. Silakan pilih
                        periode lain.
                      </p>
                      {days !== 30 && (
                        <button
                          type="button"
                          onClick={() => onPeriodChange(30)}
                        >
                          Lihat 30 hari terakhir
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
              <div className={styles.chartSummaryStrip}>
                <div className={styles.chartStatBox}>
                  <span>
                    {metric === 'profit'
                      ? 'Laba periode'
                      : metric === 'orders'
                        ? 'Tagihan periode'
                        : 'Penjualan periode'}
                  </span>
                  <strong>{fullValue(metric, metricNow)}</strong>
                </div>
                <div className={styles.chartStatBox}>
                  <span>Selisih periode lalu</span>
                  <strong
                    className={
                      metricPrior <= 0
                        ? undefined
                        : metricChange > 0
                          ? styles.upText
                          : metricChange < 0
                            ? styles.downText
                            : undefined
                    }
                  >
                    {metricPrior > 0
                      ? `${metricChange > 0 ? '+' : metricChange < 0 ? '−' : ''}${fullValue(metric, Math.abs(metricChange))}`
                      : 'Belum terukur'}
                  </strong>
                </div>
                <div className={styles.chartStatBox}>
                  <span>Pertumbuhan</span>
                  <strong
                    className={
                      metricPercent === null
                        ? undefined
                        : metricChange > 0
                          ? styles.upText
                          : metricChange < 0
                            ? styles.downText
                            : undefined
                    }
                  >
                    {metricPercent !== null
                      ? `${metricChange > 0 ? '↑' : metricChange < 0 ? '↓' : ''} ${Math.abs(metricPercent).toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`
                      : 'Belum terukur'}
                  </strong>
                </div>
              </div>
              <details className={styles.details}>
                <summary>Rincian grafik per hari</summary>
                <div
                  className={styles.tableScroll}
                  tabIndex={0}
                  role="region"
                  aria-label="Rincian grafik per hari, dapat digeser mendatar"
                >
                  <table>
                    <thead>
                      <tr>
                        <th>
                          <span className="thPill">Tanggal</span>
                        </th>
                        <th className="num">
                          <span className="thPill">Penjualan lunas</span>
                        </th>
                        <th className="num">
                          <span className="thPill">Tagihan lunas</span>
                        </th>
                        <th className="num">
                          <span className="thPill">Laba kotor</span>
                        </th>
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
            </motion.div>
          )}
        </AnimatePresence>
        <div className={styles.operationsSlot}>{operations}</div>
        <div className={styles.ordersSlot}>{orders}</div>
        <section className={styles.productsPanel}>
          <div className={styles.panelTitle}>
            <div className={styles.panelHeading}>
              <h2>Menu terlaris</h2>
              <p className={styles.caption}>Terlaris di periode ini</p>
            </div>
          </div>
          <div className={styles.productHeader} aria-hidden="true">
            <span>Foto</span>
            <span>Menu</span>
            <span>Terjual</span>
          </div>
          {products.length ? (
            <ol className={styles.productList}>
              {products.slice(0, 3).map((product, i) => (
                <li
                  className={styles.productRow}
                  aria-label={`Urutan ${i + 1}`}
                  key={`${product.product_id}-${i}`}
                >
                  <div className={styles.productThumbCell}>
                    <span className={styles.productRank} aria-hidden="true">
                      {i + 1}
                    </span>
                    <div className={styles.productImage}>
                      <ProductImage
                        name={product.name}
                        imageUrl={product.image_url}
                      />
                    </div>
                  </div>
                  <div className={styles.productName}>
                    <strong>{product.name}</strong>
                    {product.category && (
                      <span
                        className={`${styles.productCategoryTag} productTag tag-${categoryTagBucket(String(product.category))}`}
                      >
                        {product.category}
                      </span>
                    )}
                  </div>
                  <span className={styles.productQuantity}>
                    {number(Number(product.quantity))}
                    <small> porsi</small>
                  </span>
                </li>
              ))}
            </ol>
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
