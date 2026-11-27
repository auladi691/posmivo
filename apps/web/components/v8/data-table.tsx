'use client';

import {
  Children,
  isValidElement,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ActionMenu } from '@/app/action-menu';
import { V8Button } from './button';
import { V8Pagination } from './navigation-extras';
import { Illustration, type IllustrationKind } from '@/app/ui-illustration';

export interface V8TableColumn<T = any> {
  key?: string;
  label: string;
  align?: 'left' | 'right' | 'center';
  isActions?: boolean;
  tabular?: boolean;
  /** Makes the header a sort toggle. */
  sortValue?: (row: T) => string | number;
  render: (row: T) => ReactNode;
}

type Control = ReactElement<{ className?: string; children?: ReactNode }>;

function flatten(nodes: ReactNode, acc: Control[]): Control[] {
  Children.forEach(nodes, (node) => {
    if (!isValidElement<{ className?: string; children?: ReactNode }>(node))
      return;
    if (node.type === 'button' || node.type === 'a' || node.type === V8Button)
      acc.push(node);
    else flatten(node.props.children, acc);
  });
  return acc;
}

/* 1-2 actions stay visible; more collapse into one visible action (the
   "primary" one, else the first) plus an icon-only kebab menu. */
function TableActions({
  children,
  context,
}: {
  children: ReactNode;
  context: string;
}) {
  const controls = flatten(children, []);
  if (controls.length <= 2)
    return <div className="vdRowActions">{children}</div>;
  const primary =
    controls.find(
      (n) =>
        (n.props as { variant?: string }).variant === 'primary' ||
        (typeof n.props.className === 'string' &&
          n.props.className.includes('primary')),
    ) ?? controls[0];
  return (
    <div className="rowActions tableRowActions vdRowActions">
      {primary}
      <ActionMenu label="Lainnya" context={context} iconOnly>
        {controls.filter((n) => n !== primary)}
      </ActionMenu>
    </div>
  );
}

export function V8EmptyBlock({
  title,
  children,
  illustration = 'empty-data',
  action,
}: {
  title: string;
  children?: ReactNode;
  illustration?: IllustrationKind;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      {illustration && <Illustration kind={illustration} />}
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action && <div className="emptyAction">{action}</div>}
    </div>
  );
}

const isActionColumn = (c: V8TableColumn, ci: number, total: number) =>
  c.isActions === true ||
  (c.isActions !== false && c.label === 'Tindakan' && ci === total - 1);

const alignOf = (c: V8TableColumn, ci: number, total: number) =>
  c.align ?? (isActionColumn(c, ci, total) ? 'right' : undefined);

const alignClass = (align?: V8TableColumn['align']) =>
  align === 'right'
    ? 'tableColRight'
    : align === 'center'
      ? 'tableColCenter'
      : undefined;

export function V8DataTable<T = any>({
  columns,
  rows,
  rowKey,
  regionLabel = 'Tabel data, dapat digeser mendatar dan vertikal',
  empty = 'Belum ada data',
  emptyDescription,
  emptyState,
  illustration,
  loading = false,
  error,
  onRetry,
  mobileLayout = 'scroll',
  title,
  toolbar,
  selectedKey,
  pageSize,
  className,
}: {
  columns: V8TableColumn<T>[];
  rows: T[];
  rowKey?: (row: T, index: number) => string;
  regionLabel?: string;
  empty?: string;
  emptyDescription?: string;
  /** Custom empty node; overrides empty/emptyDescription/illustration. */
  emptyState?: ReactNode;
  illustration?: IllustrationKind;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  /** Phones: stack rows as cards, or keep a scrollable table. */
  mobileLayout?: 'cards' | 'scroll';
  /** Toolbar: title left, controls (search pill, filter, export) right. */
  title?: ReactNode;
  toolbar?: ReactNode;
  /** Marks one row with aria-selected (lime dot). */
  selectedKey?: string;
  /** Client-side pages with segmented pagination. */
  pageSize?: number;
  className?: string;
}) {
  const [sort, setSort] = useState<{ col: number; dir: 1 | -1 } | null>(null);
  const [page, setPage] = useState(1);
  const keyOf = (r: T, i: number) =>
    rowKey ? rowKey(r, i) : String((r as any).id ?? i);

  const head = (title || toolbar) && (
    <div className="vdTableToolbar">
      {title && <h3 className="vdTableTitle">{title}</h3>}
      {toolbar && <div className="vdTableControls">{toolbar}</div>}
    </div>
  );

  let body: ReactNode;
  if (loading) {
    body = (
      <div className="vdTableSkeleton" role="status" aria-label="Memuat data">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="vdSkeletonRow" aria-hidden="true">
            <span className="vdSkeletonThumb" />
            <span className="vdSkeletonLine" />
            <span className="vdSkeletonLine short" />
          </div>
        ))}
      </div>
    );
  } else if (error) {
    body = (
      <V8EmptyBlock
        title="Data gagal dimuat"
        illustration="error"
        action={
          onRetry && (
            <V8Button variant="secondary" onClick={onRetry}>
              Coba lagi
            </V8Button>
          )
        }
      >
        {error}
      </V8EmptyBlock>
    );
  } else if (!rows.length) {
    body = emptyState ?? (
      <V8EmptyBlock title={empty} illustration={illustration}>
        {emptyDescription}
      </V8EmptyBlock>
    );
  } else {
    const sortFn = sort && columns[sort.col]?.sortValue;
    const sorted = sortFn
      ? rows
          .map((r, i) => [r, i] as const)
          .sort(([a], [b]) => {
            const x = sortFn(a),
              y = sortFn(b);
            return (
              (typeof x === 'number' && typeof y === 'number'
                ? x - y
                : String(x).localeCompare(String(y), 'id')) * sort.dir
            );
          })
      : rows.map((r, i) => [r, i] as const);
    const totalPages = pageSize ? Math.ceil(sorted.length / pageSize) : 1;
    const current = Math.min(page, totalPages);
    const visible = pageSize
      ? sorted.slice((current - 1) * pageSize, current * pageSize)
      : sorted;

    body = (
      <>
        <div
          className="tableWrap"
          data-mobile-layout={mobileLayout}
          tabIndex={0}
          role="region"
          aria-label={regionLabel}
        >
          <table>
            <thead>
              <tr>
                {columns.map((c, ci) => {
                  const dir = sort?.col === ci ? sort.dir : 0;
                  return (
                    <th
                      key={c.key ?? c.label}
                      scope="col"
                      className={alignClass(alignOf(c, ci, columns.length))}
                      aria-sort={
                        c.sortValue
                          ? dir === 1
                            ? 'ascending'
                            : dir === -1
                              ? 'descending'
                              : 'none'
                          : undefined
                      }
                    >
                      {c.sortValue ? (
                        <button
                          type="button"
                          className="thPill thSort"
                          onClick={() =>
                            setSort(
                              dir === 1
                                ? { col: ci, dir: -1 }
                                : dir === -1
                                  ? null
                                  : { col: ci, dir: 1 },
                            )
                          }
                        >
                          {c.label}
                          {dir === 1 ? (
                            <ArrowUp size={13} aria-hidden="true" />
                          ) : dir === -1 ? (
                            <ArrowDown size={13} aria-hidden="true" />
                          ) : (
                            <ArrowUpDown size={13} aria-hidden="true" />
                          )}
                        </button>
                      ) : (
                        <span className="thPill">{c.label}</span>
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {visible.map(([r, i]) => {
                const row = r as any;
                const key = keyOf(r, i);
                return (
                  <tr
                    key={key}
                    aria-selected={
                      selectedKey !== undefined ? selectedKey === key : undefined
                    }
                  >
                    {columns.map((c, ci) => (
                      <td
                        key={c.key ?? c.label}
                        data-label={c.label}
                        className={cn(
                          alignClass(alignOf(c, ci, columns.length)),
                          c.tabular && 'v8-tabular',
                        )}
                      >
                        {isActionColumn(c, ci, columns.length) ? (
                          <TableActions
                            context={
                              row.name ||
                              row.display_name ||
                              row.order_number ||
                              ''
                            }
                          >
                            {c.render(r)}
                          </TableActions>
                        ) : (
                          c.render(r)
                        )}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <V8Pagination
            className="vdTablePagination"
            page={current}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        )}
      </>
    );
  }

  if (!head) return <div className={cn('vdTable', className)}>{body}</div>;
  return (
    <section className={cn('vdTable vdTableCard', className)}>
      {head}
      {body}
    </section>
  );
}
