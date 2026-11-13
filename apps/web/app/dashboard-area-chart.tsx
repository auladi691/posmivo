'use client';
import {
  Area,
  AreaChart,
  CartesianGrid,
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
  metric,
  selectedDay,
  onSelect,
  formatTick,
}: {
  rows: Row[];
  metric: string;
  selectedDay: string | null;
  onSelect: (day: string | null) => void;
  formatTick: (value: number) => string;
}) {
  const data = rows.map((row) => ({
    day: String(row.day),
    label: dayLabel(String(row.day)),
    value: Number(row[metric] || 0),
  }));
  const active = data.find((point) => point.day === selectedDay);

  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart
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
          <linearGradient id="dashboardAreaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.16} />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid
          vertical={false}
          stroke="var(--color-border-subtle)"
          strokeDasharray="3 5"
        />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          interval="preserveStartEnd"
          minTickGap={28}
          tick={{ fontSize: 12, fill: 'var(--muted)' }}
          dy={6}
        />
        <YAxis
          width={52}
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 12, fill: 'var(--muted)' }}
          tickFormatter={formatTick}
        />
        {active && (
          <ReferenceLine
            x={active.label}
            stroke="var(--primary)"
            strokeOpacity={0.25}
            strokeDasharray="3 5"
          />
        )}
        <Area
          type="monotone"
          dataKey="value"
          stroke="var(--primary)"
          strokeWidth={2}
          fill="url(#dashboardAreaFill)"
          dot={false}
          activeDot={false}
          isAnimationActive={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
