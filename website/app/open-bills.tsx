'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Clock3, Tag, Trash2 } from 'lucide-react';
import { IconButton } from '@/components/design-system/button';
import { date, number, rupiah, type Row } from './lib';
import { Illustration } from './ui-illustration';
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

export function OpenBills({
  orders,
  loading,
  error,
  renderActions,
  renderDetailActions,
  onRemoveItem,
  editingDisabled,
  onBrowse,
}: {
  orders: Row[];
  loading: boolean;
  error?: string;
  renderActions: (order: Row, onOpenDetail: () => void) => ReactNode;
  renderDetailActions?: (order: Row, onClose: () => void) => ReactNode;
  onRemoveItem?: (order: Row, item: Row, onClose: () => void) => void;
  editingDisabled?: boolean;
  onBrowse: () => void;
}) {
  const now = useOpenBillClock();
  const [detailOrder, setDetailOrder] = useState<Row | null>(null);
  const [typeFilter, setTypeFilter] = useState<'all' | 'dine_in' | 'takeaway'>('all');
  const dineInCount = orders.filter((o) => o.order_type === 'dine_in').length;
  const takeawayCount = orders.length - dineInCount;
  const visibleOrders =
    typeFilter === 'all'
      ? orders
      : orders.filter((o) =>
          typeFilter === 'dine_in' ? o.order_type === 'dine_in' : o.order_type !== 'dine_in',
        );
  const heading = useRef<HTMLHeadingElement>(null);

  const activeDetailOrder = detailOrder
    ? orders.find((o) => o.id === detailOrder.id)
    : null;

  useEffect(() => {
    heading.current?.focus();
  }, []);

  const totalRemaining = orders.reduce(
    (sum, o) => sum + Math.max(0, Number(o.grand_total ?? 0) - Number(o.paid_total ?? 0)),
    0,
  );

  return (
    <section className={styles.billsPane} aria-label="Tagihan aktif">
      <header className={styles.heading}>
        <div className={styles.headingTitleRow}>
          <h2 ref={heading} tabIndex={-1}>
            Tagihan aktif
          </h2>
          {orders.length > 0 && (
            <span className={styles.headingCount}>
              {number(orders.length)} tagihan
            </span>
          )}
        </div>
        {orders.length > 0 && (
          <p className={styles.headingSummary}>
            Sisa belum dibayar <strong>{rupiah(totalRemaining)}</strong>
          </p>
        )}
        {orders.length > 0 && (
          <div className={styles.typeFilter} role="group" aria-label="Filter jenis tagihan">
            {(
              [
                ['all', 'Semua', orders.length],
                ['dine_in', 'Makan di sini', dineInCount],
                ['takeaway', 'Bawa pulang', takeawayCount],
              ] as const
            ).map(([value, label, count]) => (
              <button
                key={value}
                type="button"
                aria-pressed={typeFilter === value}
                data-type={value}
                onClick={() => setTypeFilter(value)}
              >
                {value !== 'all' && <span className={styles.typeDot} aria-hidden="true" />}
                {label}
                <span className={styles.typeCount}>{number(count)}</span>
              </button>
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
        <div className={styles.empty}>
          <Illustration kind="orders" compact />
          <strong>Belum ada tagihan aktif</strong>
          <p>Pesanan yang belum lunas akan tampil di sini.</p>
          <button type="button" onClick={onBrowse}>
            Kembali ke daftar menu
          </button>
        </div>
      ) : (
        <div className={styles.billGrid}>
          {!visibleOrders.length && (
            <p className={styles.filterEmpty} role="status">
              Tidak ada tagihan {typeFilter === 'dine_in' ? 'makan di sini' : 'bawa pulang'} saat ini.
            </p>
          )}
          {visibleOrders.map((order) => {
            const paid = Number(order.paid_total ?? 0);
            const remaining = Math.max(0, Number(order.grand_total) - paid);
            const items = (Array.isArray(order.items)
              ? order.items
              : []) as Row[];
            return (
              <article
                key={order.id}
                className={styles.billCard}
                data-type={order.order_type === 'dine_in' ? 'dine_in' : 'takeaway'}
                aria-label={
                  order.order_type === 'dine_in'
                    ? `Tagihan Meja ${order.table_number}`
                    : 'Tagihan bawa pulang'
                }
              >
                <span className={styles.typeTag}>
                  {order.order_type === 'dine_in' ? 'Makan di sini' : 'Bawa pulang'}
                </span>
                <div className={styles.billHeading}>
                  <h3>
                    {order.order_type === 'dine_in' && order.table_number
                      ? `Meja ${order.table_number}`
                      : 'Bawa pulang'}
                  </h3>
                  <span
                    className={styles.duration}
                    title={`Dibuka ${date(order.created_at)}`}
                  >
                    <Clock3 size={16} strokeWidth={1.75} aria-hidden="true" />
                    <span>
                      <span className="srOnly">Lama tagihan terbuka: </span>
                      {openBillDuration(order.created_at, now)}
                    </span>
                  </span>
                </div>
                <p className={styles.customer}>
                  {order.customer_name || 'Tanpa nama'}
                </p>
                <p className={styles.metadata}>
                  {order.order_type === 'dine_in'
                    ? `${order.guest_count} tamu · `
                    : ''}
                  {number(order.item_count)} item
                </p>

                {/* List menu ringkas yang dipesan */}
                <button
                  type="button"
                  className={styles.itemList}
                  aria-label={`Lihat detail pesanan ${
                    order.table_number
                      ? `Meja ${order.table_number}`
                      : 'tagihan'
                  }`}
                  onClick={() => setDetailOrder(order)}
                >
                  {items.slice(0, 3).map((item, idx) => (
                    <span key={item.id ?? idx} className={styles.itemRow}>
                      <span className={styles.itemQty}>
                        {Number(item.quantity)}×
                      </span>
                      <span
                        className={styles.itemName}
                        title={item.product_name_snapshot ?? item.name}
                      >
                        {item.product_name_snapshot ?? item.name}
                      </span>
                    </span>
                  ))}
                  {items.length > 3 && (
                    <span className={styles.moreItems}>
                      +{items.length - 3} menu lainnya
                    </span>
                  )}
                  {items.length === 0 && (
                    <span className={styles.emptyItems}>Belum ada menu</span>
                  )}
                </button>

                <div className={styles.amount}>
                  <span>{paid > 0 ? 'Sisa tagihan' : 'Total tagihan'}</span>
                  <strong>{rupiah(remaining)}</strong>
                </div>
                {Number(order.discount_total) > 0 && (
                  <div className={styles.discountBadge}>
                    <Tag size={13} strokeWidth={1.75} aria-hidden="true" />
                    <span>
                      Diskon {rupiah(order.discount_total)}
                      {order.discount_label ? ` · ${order.discount_label}` : ''}
                    </span>
                  </div>
                )}
                <p className={styles.paymentState}>
                  {paid > 0
                    ? `Sudah dibayar ${rupiah(paid)} dari ${rupiah(order.grand_total)}`
                    : 'Belum dibayar'}
                </p>
                <div className={styles.actions}>
                  {renderActions(order, () => setDetailOrder(order))}
                </div>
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
