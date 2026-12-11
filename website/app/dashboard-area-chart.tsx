'use client';
import {
  Area,
  ComposedChart,
  CartesianGrid,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts';
import type { Row } from './lib';

const dayLabel = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
  });

/**
 * Recharts hanya menggambar kanvasnya. Pembacaan nilai, kontrol tanggal, dan
 * ringkasan harian tetap dipegang `DashboardChart` supaya elemen `input` /
 * `output` yang sudah diuji tidak ikut berubah.
 */
export default function DashboardAreaChart({
  rows,
  compareRows = [],
  metric,
  selectedDay,
  onSelect,
  formatTick,
}: {
  rows: Row[];
  compareRows?: Row[];
  metric: string;
  selectedDay: string | null;
  onSelect: (day: string | null) => void;
  formatTick: (value: number) => string;
}) {
  const data = rows.map((row, index) => ({
    day: String(row.day),
    label: dayLabel(String(row.day)),
    value: Number(row[metric] || 0),
    prev: compareRows[index] ? Number(compareRows[index]![metric] || 0) : null,
  }));
  const active = data.find((point) => point.day === selectedDay);

  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart
        data={data}
        margin={{ top: 18, right: 14, bottom: 2, left: 0 }}
        onClick={(state) => {
          const raw = state?.activeTooltipIndex;
          const index = typeof raw === 'number' ? raw : Number(raw);
          const point = Number.isInteger(index) ? data[index] : undefined;
          if (point?.day) onSelect(String(point.day));
        }}
      >
        <defs>
          <linearGradient id="pkAreaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--chart-1, #7a5cd6)" stopOpacity={0.2} />
            <stop offset="100%" stopColor="var(--chart-1, #7a5cd6)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--chart-grid, #ececef)" />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          interval="preserveStartEnd"
          minTickGap={28}
          tick={{ fontSize: 11, fill: 'var(--chart-axis, #60636a)' }}
          dy={6}
        />
        <YAxis
          width={52}
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 11, fill: 'var(--chart-axis, #60636a)' }}
          tickFormatter={formatTick}
        />
        {active && (
          <ReferenceLine
            x={active.label}
            stroke="var(--chart-axis, #60636a)"
            strokeOpacity={0.5}
            strokeDasharray="3 4"
          />
        )}
        <Line
          type="linear"
          dataKey="prev"
          stroke="var(--chart-2, #9ca0aa)"
          strokeWidth={2}
          dot={false}
          activeDot={false}
          isAnimationActive={false}
        />
        <Area
          type="linear"
          dataKey="value"
          stroke="var(--chart-1, #7a5cd6)"
          strokeWidth={2.5}
          fill="url(#pkAreaFill)"
          dot={false}
          activeDot={false}
          isAnimationActive={false}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
