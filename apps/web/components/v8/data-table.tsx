'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface V8TableColumn<T> {
  key: string;
  label: string;
  align?: 'left' | 'right' | 'center';
  isActions?: boolean;
  tabular?: boolean;
  render: (row: T) => ReactNode;
}

export function V8DataTable<T>({
  columns,
  rows,
  rowKey,
  regionLabel = 'Tabel data',
  responsiveCards = true,
  emptyState,
  className,
}: {
  columns: V8TableColumn<T>[];
  rows: T[];
  rowKey: (row: T, index: number) => string;
  regionLabel?: string;
  responsiveCards?: boolean;
  emptyState?: ReactNode;
  className?: string;
}) {
  if (!rows.length && emptyState) {
    return <>{emptyState}</>;
  }

  return (
    <div
      role="region"
      tabIndex={0}
      aria-label={regionLabel}
      className={cn('v8-table-region', className)}
    >
      <table
        className="v8-table"
        data-responsive-cards={responsiveCards ? 'true' : 'false'}
      >
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className={
                  col.align === 'right'
                    ? 'tableColRight'
                    : col.align === 'center'
                      ? 'tableColCenter'
                      : undefined
                }
                style={{ textAlign: col.align ?? 'left' }}
              >
                <span className="thPill">{col.label}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={rowKey(row, index)}>
              {columns.map((col) => {
                const align = col.align ?? 'left';
                const isActionCol =
                  col.isActions || col.label.toLowerCase() === 'tindakan';
                return (
                  <td
                    key={col.key}
                    data-label={isActionCol ? undefined : col.label}
                    className={cn(col.tabular && 'v8-tabular')}
                    style={{ textAlign: align }}
                  >
                    {col.render(row)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
