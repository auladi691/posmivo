'use client';

import { orderTypeLabel } from './ui-copy';
import { Button } from '@/components/design-system';
import { badge } from './components';
import { date, type Row } from './lib';
import { needsFulfillment } from './order-queue';
import { useData } from './store-workspace';

export function DashboardQueue({ onViewOrders }: { onViewOrders: () => void }) {
  const { data, error, reload } = useData('/sales', 30_000);
  const queue: Row[] = (data?.orders ?? []).filter(needsFulfillment).reverse();
  return (
    <section aria-label="Pesanan aktif" className="mt-4 min-w-0 rounded-[var(--radius-card)] bg-[var(--vd-surface)] p-[var(--v8-card-pad)]">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 className="v8-type-card-title">Pesanan aktif</h2>
        <Button variant="link" onClick={onViewOrders}>Lihat semua pesanan</Button>
      </header>
      {error && <p role="alert">{error} <Button variant="link" onClick={() => void reload()}>Coba lagi</Button></p>}
      {!data && !error && <p role="status">Memuat pesanan…</p>}
      {data && (queue.length ? <>
        <p className="mb-2 text-sm text-[var(--vd-ink-2)]">{queue.length > 5 ? `5 dari ${queue.length} pesanan` : `${queue.length} pesanan`}, paling lama dahulu.</p>
        <ol className="m-0 list-none divide-y divide-[var(--color-border-subtle)] p-0">
          {queue.slice(0, 5).map(order => <li key={order.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
            <div className="min-w-0 break-words"><strong>{order.table_number ? `Meja ${order.table_number}` : order.customer_name || orderTypeLabel(order.order_type)}</strong>
              <p className="text-sm text-[var(--vd-ink-2)]">{order.order_number} · {date(order.created_at)}</p></div>
            {badge(order.fulfillment)}
          </li>)}
        </ol>
      </> : !error && <p className="text-sm text-[var(--vd-ink-2)]">Tidak ada pesanan yang perlu diproses.</p>)}
    </section>
  );
}
