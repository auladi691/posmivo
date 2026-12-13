'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { Trash2 } from 'lucide-react';
import { Button, IconButton } from '@/components/design-system/button';
import { SearchField } from '@/components/design-system/form-controls';
import { date, number, rupiah, type Row } from './lib';
import { FilterChip, StatusBadge } from '@/components/design-system/badge-chip';
import { SurfaceCard } from '@/components/design-system/card-kpi';
import { EmptyState } from '@/components/design-system/states-feedback';
import { openBillDuration } from './open-bill-duration';
import { Modal } from './components';
import styles from './open-bills.module.css';

export function useOpenBillClock(enabled = true) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!enabled) return;
    const update = () => setNow(Date.now());
    update();
    const timer = setInterval(update, 60_000);
    const resume = () => {
      if (document.visibilityState === 'visible') update();
    };
    document.addEventListener('visibilitychange', resume);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', resume);
    };
  }, [enabled]);
  return now;
}

function billTitle(order: Row) {
  const table = order.order_type === 'dine_in' && order.table_number ? `Meja ${order.table_number}` : '';
  return [table, order.customer_name?.trim()].filter(Boolean).join(' · ') || order.order_number || `#${String(order.id).slice(0, 8)}`;
}

export function BillIdentity({ order, now }: { order: Row; now: number }) {
  const dineIn = order.order_type === 'dine_in';
  const count = order.item_count ?? order.items?.length;
  return (
    <div className={styles.identity}>
      <h3>{billTitle(order)}</h3>
      <p className={styles.metadata}>{[
        dineIn ? 'Makan di sini' : 'Take away',
        dineIn && order.guest_count ? `${number(order.guest_count)} tamu` : '',
        count != null ? `${number(count)} item` : '',
        order.created_at && openBillDuration(order.created_at, now),
      ].filter(Boolean).join(' · ')}</p>
    </div>
  );
}

export function OpenBills({
  selectedId,
  orders,
  loading,
  error,
  renderActions,
  renderDetailActions,
  onRemoveItem,
  editingDisabled,
  onBrowse,
}: {
  selectedId?: string;
  orders: Row[];
  loading: boolean;
  error?: string;
  renderActions: (order: Row, onOpenDetail: () => void) => ReactNode;
  renderDetailActions?: (order: Row, onClose: () => void) => ReactNode;
  onRemoveItem?: (order: Row, item: Row, onClose: () => void) => void;
  editingDisabled?: boolean;
  onBrowse: () => void;
}) {
  const now = useOpenBillClock(orders.length > 0);
  const [detailOrder, setDetailOrder] = useState<Row | null>(null);
  const [typeFilter, setTypeFilter] = useState<'all' | 'dine_in' | 'takeaway'>('all');
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const matchingOrders = orders.filter((order) => !query || [
    order.order_number,
    order.customer_name,
    order.table_number ? `Meja ${order.table_number}` : '',
    ...(Array.isArray(order.items) ? order.items.map((item: Row) => item.product_name_snapshot ?? item.name) : []),
  ].filter(Boolean).join(' ').toLowerCase().includes(query));
  const visibleOrders = matchingOrders.filter((order) =>
    typeFilter === 'all' || (typeFilter === 'dine_in') === (order.order_type === 'dine_in'),
  );

  const activeDetailOrder = detailOrder
    ? orders.find((o) => o.id === detailOrder.id)
    : null;

  return (
    <section className={styles.billsPane} aria-label="Tagihan aktif">
      <header className={styles.heading}>
        {orders.length > 0 && !loading && !error && (
          <SearchField
            appearance="catalog"
            className={styles.search}
            ariaLabel="Cari tagihan aktif"
            placeholder="Cari pelanggan, meja, atau nomor"
            value={search}
            onChange={setSearch}
          />
        )}
        {orders.length > 0 && (
          <div className={styles.typeFilter} role="group" aria-label="Filter jenis tagihan">
            {(
              [
                ['all', 'Semua'],
                ['dine_in', 'Makan di sini'],
                ['takeaway', 'Take away'],
              ] as const
            ).map(([value, label]) => (
              <FilterChip key={value} selected={typeFilter === value} onClick={() => setTypeFilter(value)}>
                {label}
              </FilterChip>
            ))}
          </div>
        )}
      </header>
      {error ? (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      ) : loading ? (
        <p role="status">Memuat tagihan aktif…</p>
      ) : !orders.length ? (
        <EmptyState title="Belum ada tagihan aktif" description="Pesanan yang belum lunas akan tampil di sini."
          illustration="no-orders" action={<Button variant="secondary" onClick={onBrowse}>Kembali ke daftar menu</Button>} />
      ) : (
        <div className={styles.billGrid}>
          {!visibleOrders.length && (
            <p className={styles.filterEmpty} role="status">
              {query
                ? 'Tidak ada tagihan yang cocok dengan pencarian.'
                : `Tidak ada tagihan ${typeFilter === 'dine_in' ? 'makan di sini' : 'take away'} saat ini.`}
            </p>
          )}
          {visibleOrders.map((order) => {
            const items: Row[] = Array.isArray(order.items) ? order.items : [];
            const paid = Number(order.paid_total ?? 0);
            const remaining = Math.max(0, Number(order.grand_total) - paid);
            return (
              <article
                key={order.id}
                className={styles.billCard}
                data-type={order.order_type === 'dine_in' ? 'dine_in' : 'takeaway'}
                aria-label={`Tagihan ${billTitle(order)}`}
              >
                <SurfaceCard material="transaction" className={styles.billSurface}
                  footer={<div className={styles.actions}>{renderActions(order, () => setDetailOrder(order))}</div>}>
                  <BillIdentity order={order} now={now} />
                  {selectedId && order.id === selectedId && <StatusBadge>Sedang dipilih</StatusBadge>}
                  {items.length > 0 && (
                    <ul className={styles.preview} aria-label="Menu yang dipesan">
                      {items.slice(0, 2).map((item, index) => {
                        const options = item.modifiers?.map((option: Row) => option.name).join(', ');
                        const label = [item.product_name_snapshot ?? item.name, options].filter(Boolean).join(' · ');
                        return (
                          <li key={item.id ?? index}>
                            <span title={label}>{number(item.quantity)}× {label}</span>
                            {index === 1 && items.length > 2 && <small>+{items.length - 2} lainnya</small>}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  <div className={styles.balance}>
                    <span>Sisa tagihan</span>
                    <strong>{rupiah(remaining)}</strong>
                    {paid > 0 && <span>Sudah dibayar {rupiah(paid)}</span>}
                  </div>
                </SurfaceCard>
              </article>
            );
          })}
        </div>
      )}

      {/* Popup / Modal Rincian Tagihan */}
      {activeDetailOrder && (
        <Modal
          title={
            activeDetailOrder.order_type === 'dine_in' &&
            activeDetailOrder.table_number
              ? `Detail Meja ${activeDetailOrder.table_number}`
              : 'Detail tagihan'
          }
          mobileMode="fullscreen"
          className={styles.detailModal}
          onClose={() => setDetailOrder(null)}
        >
          <div className={styles.detailContent}>
            <div className={styles.detailMetaGrid}>
              <div>
                <span className={styles.metaLabel}>Waktu buka</span>
                <strong>{date(activeDetailOrder.created_at)}</strong>
                <small className={styles.metaDuration}>
                  {openBillDuration(activeDetailOrder.created_at, now)}
                </small>
              </div>
              <div>
                <span className={styles.metaLabel}>Pelanggan</span>
                <strong>
                  {activeDetailOrder.customer_name || 'Tanpa nama'}
                </strong>
                {activeDetailOrder.order_type === 'dine_in' && (
                  <small className={styles.metaGuests}>
                    {activeDetailOrder.guest_count} tamu
                  </small>
                )}
              </div>
              <div>
                <span className={styles.metaLabel}>Tipe / No. Order</span>
                <strong>
                  {activeDetailOrder.order_type === 'dine_in'
                    ? `Meja ${activeDetailOrder.table_number}`
                    : 'Bawa pulang'}
                </strong>
                <small className={styles.metaOrderNum}>
                  {activeDetailOrder.order_number ||
                    activeDetailOrder.id.slice(0, 8)}
                </small>
              </div>
            </div>

            {activeDetailOrder.note && (
              <p className={styles.orderNote}>
                <strong>Catatan pesanan:</strong> {activeDetailOrder.note}
              </p>
            )}

            <h3 className={styles.sectionHeading}>Menu yang dipesan</h3>
            <div className={styles.detailList}>
              {(((activeDetailOrder.items as Row[]) || [])).map(
                (item, idx) => (
                  <div key={item.id ?? idx} className={styles.detailItemRow}>
                    <div className={styles.detailItemMain}>
                      <span className={styles.detailItemName}>
                        <strong>{Number(item.quantity)}×</strong>{' '}
                        {item.product_name_snapshot ?? item.name}
                      </span>
                      {!!item.modifiers?.length && (
                        <small className={styles.detailModifiers}>
                          {item.modifiers.map((m: Row) => m.name).join(', ')}
                        </small>
                      )}
                      {item.note && (
                        <small className={styles.detailItemNote}>
                          Catatan: {item.note}
                        </small>
                      )}
                    </div>
                    <strong className={styles.detailItemTotal}>
                      {rupiah(
                        Number(
                          item.line_total ?? item.price * item.quantity,
                        ),
                      )}
                    </strong>
                    {onRemoveItem && item.id && !Number(item.paid_quantity ?? 0) && (
                      <IconButton
                        aria-label={`Hapus ${item.product_name_snapshot ?? item.name}`}
                        variant="tertiary"
                        disabled={editingDisabled}
                        onClick={() =>
                          onRemoveItem(activeDetailOrder, item, () =>
                            setDetailOrder(null),
                          )
                        }
                      >
                        <Trash2 size={18} aria-hidden="true" />
                      </IconButton>
                    )}
                  </div>
                ),
              )}
              {(!activeDetailOrder.items ||
                activeDetailOrder.items.length === 0) && (
                <p className={styles.emptyDetailText}>
                  Belum ada menu yang dipesan.
                </p>
              )}
            </div>

            <div className={styles.billSummary}>
              <div className={styles.summaryRow}>
                <span>Subtotal</span>
                <span>{rupiah(activeDetailOrder.subtotal)}</span>
              </div>
              <div className={styles.summaryRow}>
                <span>
                  Diskon
                  {activeDetailOrder.discount_label
                    ? ` (${activeDetailOrder.discount_label})`
                    : ''}
                </span>
                <span
                  className={
                    Number(activeDetailOrder.discount_total) > 0
                      ? styles.discountAmt
                      : styles.zeroDiscount
                  }
                >
                  {Number(activeDetailOrder.discount_total) > 0
                    ? `− ${rupiah(activeDetailOrder.discount_total)}`
                    : 'Rp 0'}
                </span>
              </div>
              {Number(activeDetailOrder.service_total) > 0 && (
                <div className={styles.summaryRow}>
                  <span>Biaya layanan</span>
                  <span>{rupiah(activeDetailOrder.service_total)}</span>
                </div>
              )}
              {Number(activeDetailOrder.tax_total) > 0 && (
                <div className={styles.summaryRow}>
                  <span>Pajak</span>
                  <span>{rupiah(activeDetailOrder.tax_total)}</span>
                </div>
              )}
              <div
                className={`${styles.summaryRow} ${styles.summaryGrandTotal}`}
              >
                <strong>Total tagihan</strong>
                <strong>{rupiah(activeDetailOrder.grand_total)}</strong>
              </div>
              {Number(activeDetailOrder.paid_total) > 0 && (
                <>
                  <div className={styles.summaryRow}>
                    <span>Sudah dibayar</span>
                    <span className={styles.paidAmt}>
                      {rupiah(activeDetailOrder.paid_total)}
                    </span>
                  </div>
                  <div
                    className={`${styles.summaryRow} ${styles.summaryRemaining}`}
                  >
                    <strong>Sisa tagihan</strong>
                    <strong>
                      {rupiah(
                        Math.max(
                          0,
                          Number(activeDetailOrder.grand_total) -
                            Number(activeDetailOrder.paid_total),
                        ),
                      )}
                    </strong>
                  </div>
                </>
              )}
            </div>

            {renderDetailActions && (
              <div className={styles.detailActions}>
                {renderDetailActions(activeDetailOrder, () =>
                  setDetailOrder(null),
                )}
              </div>
            )}
          </div>
        </Modal>
      )}
    </section>
  );
}
