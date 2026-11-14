import type { ReactNode } from 'react';
import {
  Banknote,
  Calculator,
  FileText,
  ReceiptText,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import styles from './summary-card.module.css';

const icons = {
  revenue: TrendingUp,
  orders: ReceiptText,
  average: Calculator,
  profit: Wallet,
  cash: Banknote,
  net: FileText,
} as const;

export function SummaryCard({
  title,
  icon,
  value,
  prefix,
  unit,
  detail,
  children,
  className = '',
}: {
  title: string;
  icon: keyof typeof icons;
  value: ReactNode;
  prefix?: string;
  unit?: string;
  detail?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  const Icon = icons[icon];
  const resolvedPrefix = prefix ?? (unit === 'Rp' ? 'Rp' : undefined);
  const resolvedUnit = !prefix && unit === 'Rp' ? undefined : unit;
  return (
    <section
      className={`${styles.card} ${className}`}
      aria-label={title}
    >
      <div className={styles.title}>
        <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
        <h2>{title}</h2>
      </div>
      <div className={styles.value}>
        <div className={styles.valueMain}>
          {resolvedPrefix && (
            <span className={styles.prefix}>{resolvedPrefix}</span>
          )}
          <strong>{value}</strong>
        </div>
        {resolvedUnit && <span className={styles.unit}>{resolvedUnit}</span>}
      </div>
      {children && <div className={styles.footer}>{children}</div>}
      {detail && <p className={styles.detail}>{detail}</p>}
    </section>
  );
}
