'use client';
import dynamic from 'next/dynamic';
import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { Row } from './lib';
import { MOTION_EASE } from './motion-presets';
import styles from './dashboard.module.css';

const dayLabel = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
  });

/**
 * Recharts hanya menggambar kanvasnya. Pembacaan nilai, kontrol tanggal, dan
 * ringkasan harian tetap dipegang `DashboardChart` supaya elemen `input` /
 * `output` yang sudah diuji tidak ikut berubah. Grafik dimuat dinamis agar
 * Recharts tidak masuk bundel awal halaman lain.
 */
const DashboardAreaChart = dynamic(() => import('./dashboard-area-chart'), {
  ssr: false,
  loading: () => <div className={styles.chartSkeleton} aria-hidden="true" />,
});

export function DashboardChart({
  rows,
  compareRows,
  metric,
  formatValue,
}: {
  rows: Row[];
  compareRows?: Row[];
  metric: string;
  formatValue: (value: number) => string;
}) {
  // A date remains meaningful across metric changes; an index can point to a
  // different day after the selected period changes.
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const reducedMotion = useReducedMotion();
  const values = rows.map((row) => Number(row[metric] || 0));
  const selected = rows.findIndex((row) => row.day === selectedDay);
  const seriesKey = `${metric}-${rows.length}-${rows[0]?.day ?? ''}`;
  const formatTick = (value: number) =>
    new Intl.NumberFormat('id-ID', {
      notation: metric === 'orders' ? 'standard' : 'compact',
      maximumFractionDigits: 1,
    }).format(value);

  return (
    <div className={styles.chartViewport}>
      {selected >= 0 && (
        <output className={styles.chartTooltip} aria-live="polite">
          <span>{dayLabel(String(rows[selected]!.day))}</span>
          <strong>{formatValue(values[selected]!)}</strong>
        </output>
      )}
      <motion.div
        key={seriesKey}
        className={styles.chartCanvas}
        role="img"
        aria-label="Grafik harian. Sentuh grafik atau gunakan kontrol tanggal untuk melihat nilai. Angka lengkap tersedia pada rincian grafik."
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
          duration: reducedMotion ? 0.14 : 0.52,
          delay: reducedMotion ? 0 : 0.06,
          ease: MOTION_EASE,
        }}
      >
        <DashboardAreaChart
          rows={rows}
          compareRows={compareRows}
          metric={metric}
          selectedDay={selectedDay}
          onSelect={setSelectedDay}
          formatTick={formatTick}
        />
      </motion.div>
      <label className="srOnly">
        Tanggal pada grafik
        <input
          type="range"
          min={0}
          max={Math.max(0, rows.length - 1)}
          step={1}
          value={selected < 0 ? Math.max(0, rows.length - 1) : selected}
          aria-valuetext={
            rows[selected < 0 ? rows.length - 1 : selected]
              ? `${dayLabel(String(rows[selected < 0 ? rows.length - 1 : selected]!.day))}, ${formatValue(values[selected < 0 ? rows.length - 1 : selected]!)}`
              : ''
          }
          onFocus={() => {
            if (selected < 0) setSelectedDay(rows.at(-1)?.day ?? null);
          }}
          onChange={(event) =>
            setSelectedDay(rows[Number(event.target.value)]?.day ?? null)
          }
        />
      </label>
    </div>
  );
}
