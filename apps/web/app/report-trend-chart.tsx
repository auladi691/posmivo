'use client';
import dynamic from 'next/dynamic';
import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { formatLocalDayKey, number, Row, rupiah } from './lib';
import { MOTION_EASE } from './motion-presets';
import type { ReportTrendPoint } from './report-area-chart';

const ReportAreaChart = dynamic(() => import('./report-area-chart'), {
  ssr: false,
  loading: () => <div className="reportChartSkeleton" aria-hidden="true" />,
});

const dayLabel = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
  });

/** Mengagregasi data transaksi lunas aktual per hari di zona waktu outlet tanpa data fiktif. */
export function buildReportDailySeries(
  rows: Row[],
  from: string,
  to: string,
  timezone = 'Asia/Jakarta',
): ReportTrendPoint[] {
  const paidRows = rows.filter((row) => row.status === 'paid');
  if (!paidRows.length) return [];

  const buckets = new Map<string, { revenue: number; orders: number }>();
  for (const row of paidRows) {
    const key = formatLocalDayKey(row.created_at, timezone);
    if (!key) continue;
    const prev = buckets.get(key) ?? { revenue: 0, orders: 0 };
    buckets.set(key, {
      revenue: prev.revenue + Number(row.grand_total ?? 0),
      orders: prev.orders + 1,
    });
  }

  const startMs = Date.parse(`${from}T00:00:00Z`);
  const endMs = Date.parse(`${to}T00:00:00Z`);
  const spanDays =
    Number.isFinite(startMs) && Number.isFinite(endMs)
      ? Math.round((endMs - startMs) / 86_400_000) + 1
      : 0;

  if (spanDays >= 1 && spanDays <= 90) {
    const series: ReportTrendPoint[] = [];
    const cursor = new Date(startMs);
    for (let i = 0; i < spanDays; i += 1) {
      const day = cursor.toISOString().slice(0, 10);
      const entry = buckets.get(day);
      series.push({
        day,
        revenue: entry?.revenue ?? 0,
        orders: entry?.orders ?? 0,
      });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    return series;
  }

  return [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, entry]) => ({
      day,
      revenue: entry.revenue,
      orders: entry.orders,
    }));
}

/**
 * Menampilkan grafik tren penjualan harian Laporan dengan kontrol sentuh dan keyboard yang setara.
 */
export function ReportTrendSection({
  rows,
  from,
  to,
  timezone = 'Asia/Jakarta',
}: {
  rows: Row[];
  from: string;
  to: string;
  timezone?: string;
}) {
  const series = buildReportDailySeries(rows, from, to, timezone);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const reducedMotion = useReducedMotion();
  const selected = series.findIndex((point) => point.day === selectedDay);
  const current = selected >= 0 ? series[selected] : undefined;

  if (!series.length) {
    return (
      <section className="reportSection reportChartSection">
        <div className="sectionTitle">
          <div>
            <h2>Tren penjualan harian</h2>
            <p className="muted">
              Belum ada tagihan lunas pada periode terpilih untuk ditampilkan
              sebagai grafik.
            </p>
          </div>
        </div>
      </section>
    );
  }

  const formatTick = (value: number) =>
    new Intl.NumberFormat('id-ID', {
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(value);
  const totalSeriesRevenue = series.reduce((sum, pt) => sum + pt.revenue, 0);
  const totalSeriesOrders = series.reduce((sum, pt) => sum + pt.orders, 0);
  const avgDailyRevenue = series.length ? totalSeriesRevenue / series.length : 0;

  return (
    <section className="reportSection reportChartSection">
      <div className="sectionTitle">
        <div>
          <h2>Grafik laporan</h2>
          <p className="muted">
            Berdasarkan tagihan lunas dalam periode terpilih.
          </p>
        </div>
        {current && (
          <output className="reportChartReadout" aria-live="polite">
            <span>{dayLabel(current.day)}</span>
            <strong>{rupiah(current.revenue)}</strong>
            <small>{number(current.orders)} pesanan</small>
          </output>
        )}
      </div>
      <motion.div
        key={`${from}-${to}`}
        className="reportChartCanvas"
        role="img"
        aria-label="Grafik tren penjualan harian. Ketuk grafik atau gunakan kontrol tanggal untuk membaca nilai per hari."
        initial={
          reducedMotion
            ? { opacity: 0 }
            : { opacity: 0, clipPath: 'inset(0 100% 0 0)' }
        }
        animate={
          reducedMotion
            ? { opacity: 1 }
            : { opacity: 1, clipPath: 'inset(0 0% 0 0)' }
        }
        transition={{
          duration: reducedMotion ? 0 : 0.52,
          delay: reducedMotion ? 0 : 0.06,
          ease: MOTION_EASE,
        }}
      >
        <ReportAreaChart
          points={series}
          selectedDay={selectedDay}
          onSelect={setSelectedDay}
          formatTick={formatTick}
        />
      </motion.div>
      <div className="reportChartSummaryStrip">
        <div className="reportChartStatBox">
          <span>Total Penjualan</span>
          <div className="reportChartStatRow">
            <strong>{number(totalSeriesRevenue)}</strong>
            <small>IDR</small>
          </div>
        </div>
        <div className="reportChartStatBox">
          <span>Total Pesanan</span>
          <div className="reportChartStatRow">
            <strong>{number(totalSeriesOrders)}</strong>
            <small>Transaksi</small>
          </div>
        </div>
        <div className="reportChartStatBox">
          <span>Rata-rata / Hari</span>
          <div className="reportChartStatRow">
            <strong>{number(Math.round(avgDailyRevenue))}</strong>
            <small>IDR</small>
          </div>
        </div>
      </div>
      <label className="srOnly">
        Tanggal pada grafik laporan
        <input
          type="range"
          min={0}
          max={Math.max(0, series.length - 1)}
          step={1}
          value={selected < 0 ? Math.max(0, series.length - 1) : selected}
          aria-valuetext={
            series[selected < 0 ? series.length - 1 : selected]
              ? `${dayLabel(series[selected < 0 ? series.length - 1 : selected]!.day)}, ${rupiah(series[selected < 0 ? series.length - 1 : selected]!.revenue)}`
              : ''
          }
          onFocus={() => {
            if (selected < 0) setSelectedDay(series.at(-1)?.day ?? null);
          }}
          onChange={(event) =>
            setSelectedDay(series[Number(event.target.value)]?.day ?? null)
          }
        />
      </label>
    </section>
  );
}
