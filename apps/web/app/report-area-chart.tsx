'use client';
import { useReducedMotion } from 'motion/react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts';

export type ReportTrendPoint = {
  day: string;
  revenue: number;
  orders: number;
};

const dayLabel = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
  });

/**
 * Kanvas grafik Recharts untuk halaman Laporan (dimuat dinamis agar tidak membebani bundel awal).
 */
export default function ReportAreaChart({
  points,
  selectedDay,
  onSelect,
  formatTick,
}: {
  points: ReportTrendPoint[];
  selectedDay: string | null;
  onSelect: (day: string | null) => void;
  formatTick: (value: number) => string;
}) {
  const reducedMotion = useReducedMotion();
  const data = points.map((point) => ({
    ...point,
    label: dayLabel(point.day),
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
          if (point?.day) onSelect(point.day);
        }}
      >
        <defs>
          <linearGradient id="reportAreaVelodrome" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--violet-500, #7a5cd6)" stopOpacity={0.22} />
            <stop offset="100%" stopColor="var(--violet-500, #7a5cd6)" stopOpacity={0.01} />
          </linearGradient>
        </defs>
        <CartesianGrid
          vertical={false}
          stroke="var(--vd-track, #e6e7ea)"
          strokeDasharray="3 5"
        />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          interval="preserveStartEnd"
          minTickGap={28}
          tick={{ fontSize: 12, fill: 'var(--vd-ink-3, #6b6e75)' }}
          dy={6}
        />
        <YAxis
          width={56}
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 12, fill: 'var(--vd-ink-3, #6b6e75)' }}
          tickFormatter={formatTick}
        />
        {active && (
          <ReferenceLine
            x={active.label}
            stroke="var(--violet-500, #7a5cd6)"
            strokeOpacity={0.4}
            strokeDasharray="3 5"
          />
        )}
        <Area
          type="monotone"
          dataKey="revenue"
          stroke="var(--violet-500, #7a5cd6)"
          strokeWidth={2.25}
          fill="url(#reportAreaVelodrome)"
          dot={false}
          activeDot={false}
          isAnimationActive={!reducedMotion}
          animationDuration={420}
          animationEasing="ease-out"
        />
        {active && (
          <ReferenceDot
            x={active.label}
            y={active.revenue}
            r={5}
            fill="var(--violet-500, #7a5cd6)"
            stroke="var(--vd-surface, #ffffff)"
            strokeWidth={2}
          />
        )}
      </AreaChart>
    </ResponsiveContainer>
  );
}
