import type { ReactNode } from 'react';
import styles from './summary-card.module.css';

const icons = {
  revenue: 'M3 17l5-5 4 3 8-10 M15 5h5v5',
  orders: 'M6 3h12v18l-3-2-3 2-3-2-3 2V3 M9 8h6 M9 12h6',
  average: 'M4 5h16v14H4z M8 9h8 M8 13h3 M15 13h1',
  profit:
    'M9 3h6l-1 4c5 3 7 7 5 11-2 4-12 4-14 0-2-4 0-8 5-11L9 3 M9 7h6 M12 11v6 M10 12h3a1 1 0 010 2h-2a1 1 0 000 2h3',
  cash: 'M3 6h18v12H3z M7 10v4 M17 10v4 M12 9a3 3 0 100 6 3 3 0 000-6',
  net: 'M5 3h14v18H5z M8 7h8 M8 11h8 M8 15h3 M14 15h2',
} as const;

export function SummaryCard({
  title,
  icon,
  value,
  unit,
  detail,
  children,
  className = '',
}: {
  title: string;
  icon: keyof typeof icons;
  value: ReactNode;
  unit?: string;
  detail?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`${styles.card} ${styles[icon]} ${className}`}
      aria-label={title}
    >
      <div className={styles.title}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={icons[icon]} />
        </svg>
        <h2>{title}</h2>
      </div>
      <div className={styles.value}>
        <strong>{value}</strong>
        {unit && <span>{unit}</span>}
      </div>
      {children && <div className={styles.footer}>{children}</div>}
      {detail && <p className={styles.detail}>{detail}</p>}
    </section>
  );
}
