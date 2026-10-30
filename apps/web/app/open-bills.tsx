'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { date, number, rupiah, type Row } from './lib';
import { Illustration } from './ui-illustration';
import { openBillDuration } from './open-bill-duration';
import { Modal } from './components';
import styles from './open-bills.module.css';

export function OpenBills({
  orders,
  loading,
  error,
  renderActions,
  renderDetailActions,
  onBrowse,
}: {
  orders: Row[];
  loading: boolean;
  error?: string;
  renderActions: (order: Row, onOpenDetail: () => void) => ReactNode;
  renderDetailActions?: (order: Row, onClose: () => void) => ReactNode;
  onBrowse: () => void;
}) {
  const [now, setNow] = useState(Date.now);
  const [detailOrder, setDetailOrder] = useState<Row | null>(null);

  // Sinkronkan detailOrder dengan pembaruan polling orders
  const activeDetailOrder = detailOrder
    ? orders.find((o) => o.id === detailOrder.id) ?? detailOrder
    : null;

  useEffect(() => {
    const update = () => setNow(Date.now());
    const timer = setInterval(update, 60_000);
    const resume = () => {
      if (document.visibilityState === 'visible') update();
    };
    document.addEventListener('visibilitychange', resume);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', resume);
    };
  }, []);

  return (
    <section className={styles.billsPane} aria-label="Tagihan aktif">
      <header className={styles.heading}>
        <h2>Tagihan aktif</h2>
        <p>Urutan dari yang paling lama dibuka.</p>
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
          {orders.map((order) => {
            const paid = Number(order.paid_total ?? 0);
            const remaining = Math.max(0, Number(order.grand_total) - paid);
            const items = (Array.isArray(order.items)
              ? order.items
              : []) as Row[];
            return (
              <article
                key={order.id}
                className={styles.billCard}
                aria-label={
                  order.order_type === 'dine_in'
                    ? `Tagihan Meja ${order.table_number}`
                    : 'Tagihan bawa pulang'
                }
              >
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
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M12 8v4l3 2 M21 12a9 9 0 11-18 0 9 9 0 0118 0" />
                    </svg>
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
                <div
                  className={styles.itemList}
                  role="button"
                  tabIndex={0}
                  aria-label={`Lihat detail pesanan ${
                    order.table_number
                      ? `Meja ${order.table_number}`
                      : 'tagihan'
                  }`}
                  onClick={() => setDetailOrder(order)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setDetailOrder(order);
                    }
                  }}
                >
                  {items.slice(0, 3).map((item, idx) => (
                    <div key={item.id ?? idx} className={styles.itemRow}>
                      <span className={styles.itemQty}>
                        {Number(item.quantity)}×
                      </span>
                      <span
                        className={styles.itemName}
                        title={item.product_name_snapshot ?? item.name}
                      >
                        {item.product_name_snapshot ?? item.name}
                      </span>
                    </div>
                  ))}
                  {items.length > 3 && (
                    <span className={styles.moreItems}>
                      +{items.length - 3} menu lainnya
                    </span>
                  )}
                  {items.length === 0 && (
                    <span className={styles.emptyItems}>Belum ada menu</span>
                  )}
                </div>

                <div className={styles.amount}>
                  <span>{paid > 0 ? 'Sisa tagihan' : 'Total tagihan'}</span>
                  <strong>{rupiah(remaining)}</strong>
                </div>
                {Number(order.discount_total) > 0 && (
                  <div className={styles.discountBadge}>
                    <svg viewBox="0 0 24 24" aria-hidden="true" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                      <circle cx="7" cy="7" r="1" fill="currentColor" />
                    </svg>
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
              : 'Detail Tagihan'
          }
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
