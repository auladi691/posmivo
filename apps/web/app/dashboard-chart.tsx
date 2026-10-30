'use client';
import { useEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import type { Row } from './lib';
import styles from './dashboard.module.css';

const dayLabel = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
  });

export function DashboardChart({
  rows,
  metric,
  formatValue,
}: {
  rows: Row[];
  metric: string;
  formatValue: (value: number) => string;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(740);
  // A date remains meaningful across metric changes; an index can point to a
  // different day after the selected period changes.
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  useEffect(() => {
    if (!container.current) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.max(200, Math.round(entry.contentRect.width)));
    });
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);
  const start = 16,
    end = width - 16,
    top = 80,
    bottom = 238,
    height = 280;
  const values = rows.map((row) => Number(row[metric] || 0));
  const low = Math.min(0, ...values);
  const high =
    metric === 'orders'
      ? Math.max(2, Math.ceil(Math.max(0, ...values) / 2) * 2)
      : Math.max(1, ...values);
  const coordinates = values.map((value, i): [number, number] => [
    rows.length === 1
      ? width / 2
      : start + (i * (end - start)) / Math.max(1, rows.length - 1),
    bottom - ((value - low) / (high - low)) * (bottom - top),
  ]);
  const line = coordinates
    .map(([x, y], i) => {
      if (!i) return `M${x},${y}`;
      const [px, py] = coordinates[i - 1]!;
      const third = (x - px) / 3;
      return `C${px + third},${py} ${x - third},${y} ${x},${y}`;
    })
    .join(' ');
  const selected = rows.findIndex((row) => row.day === selectedDay);
  const point = coordinates[selected];
  function selectFromPointer(event: PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * width;
    const index = Math.max(
      0,
      Math.min(
        rows.length - 1,
        Math.round(((x - start) / (end - start)) * (rows.length - 1)),
      ),
    );
    setSelectedDay(rows[index]?.day ?? null);
  }
  return (
    <div ref={container} className={styles.chartViewport}>
      {point && (
        <output
          className={styles.chartTooltip}
          style={{
            left: Math.max(64, Math.min(width - 64, point[0])),
            top: Math.max(0, point[1] - 76),
          }}
          aria-live="polite"
        >
          <span>{dayLabel(String(rows[selected]!.day))}</span>
          <strong>{formatValue(values[selected]!)}</strong>
        </output>
      )}
      <svg
        className={styles.chart}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Grafik harian. Sentuh grafik atau gunakan kontrol tanggal untuk melihat nilai. Angka lengkap tersedia pada rincian grafik."
        onPointerDown={selectFromPointer}
        onPointerMove={(event) => {
          if (event.pointerType === 'mouse' || event.buttons === 1)
            selectFromPointer(event);
        }}
      >
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <line
              x1={start}
              x2={end}
              y1={top + (i * (bottom - top)) / 2}
              y2={top + (i * (bottom - top)) / 2}
              className={styles.gridLine}
            />
            <text x={start} y={top - 10 + (i * (bottom - top)) / 2}>
              {new Intl.NumberFormat('id-ID', {
                notation: metric === 'orders' ? 'standard' : 'compact',
                maximumFractionDigits: 1,
              }).format(high - ((high - low) * i) / 2)}
            </text>
          </g>
        ))}
        {coordinates.length > 1 && (
          <path
            d={`${line} L${coordinates.at(-1)![0]},${bottom} L${start},${bottom} Z`}
            fill="var(--dashboard-chart-color)"
            fillOpacity=".08"
          />
        )}
        <path d={line} className={styles.chartLine} />
        {point && (
          <line
            x1={point[0]}
            x2={point[0]}
            y1={point[1]}
            y2={bottom}
            className={styles.chartGuide}
          />
        )}
        {coordinates.map(([x, y], i) => (
          <circle
            key={rows[i]!.day}
            cx={x}
            cy={y}
            r={selected === i ? 5 : rows.length === 1 ? 4 : 0}
            className={styles.chartPoint}
          />
        ))}
        {rows.length === 1 ? (
          <text x={width / 2} y="268" textAnchor="middle">
            {dayLabel(String(rows[0]!.day))}
          </text>
        ) : (
          rows.length > 1 && (
            <>
              <text x={start} y="268">
                {dayLabel(String(rows[0]!.day))}
              </text>
              <text x={end} y="268" textAnchor="end">
                {dayLabel(String(rows.at(-1)!.day))}
              </text>
              {rows.length > 3 && (
                <text x={width / 2} y="268" textAnchor="middle">
                  {dayLabel(
                    String(rows[Math.floor((rows.length - 1) / 2)]!.day),
                  )}
                </text>
              )}
            </>
          )
        )}
      </svg>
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
