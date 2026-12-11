'use client';
import { useEffect, useState } from 'react';
import { Clock3, ShoppingBag, UtensilsCrossed } from 'lucide-react';
import { orderTypeLabel } from '@pos/contracts';
import { api, date, number, rupiah, type Row } from './lib';
import { Modal } from './components';
import { paymentSourceLabel } from './payment-options';
import styles from './dashboard.module.css';
import { Button } from '@/components/design-system/button';

export function DashboardActivity({
  rows,
  onViewOrders,
  onCreateOrder,
}: {
  rows: Row[];
  onViewOrders?: () => void;
  onCreateOrder?: () => void;
}) {
  const [selected, setSelected] = useState<Row | null>(null);
  return (
    <section className={styles.activityPanel} aria-label="Aktivitas terbaru">
      <header className={styles.pkCardHead}>
        <span className={styles.pkChip} aria-hidden="true">
          <Clock3 size={15} strokeWidth={2} />
        </span>
        <div className={styles.panelHeading}>
          <h2 className={styles.pkLabel}>Aktivitas terbaru</h2>
          <p className={styles.caption}>
            Pesanan terbaru di luar filter periode.
          </p>
        </div>
        {onViewOrders && (
          <button
            type="button"
            className={styles.pkInkPill}
            onClick={onViewOrders}
          >
            Lihat pesanan
          </button>
        )}
      </header>
      {rows.length ? (
        <div className={styles.activityTableWrap}>
          <div className={styles.activityTableHeader} aria-hidden="true">
            <span>Pesanan</span>
            <span>Pelanggan</span>
            <span>Status</span>
            <span>Bayar</span>
            <span className={styles.activityCashierHead}>Kasir</span>
            <span>Waktu</span>
            <span className={styles.activityAmountHead}>Total</span>
          </div>
          <ul className={styles.activityList}>
            {rows.slice(0, 5).map((row) => {
              const dineIn = row.order_type === 'dine_in';
              const hasTable = dineIn && Boolean(row.table_number);
              const label = hasTable
                ? `Meja ${row.table_number}`
                : dineIn
                  ? 'Makan di sini'
                  : orderTypeLabel(row.order_type);
              const status =
                (
                  {
                    paid: 'Sudah dibayar',
                    open: 'Belum lunas',
                    voided: 'Dibatalkan',
                    refunded: 'Dikembalikan',
                    draft: 'Draft',
                  } as Record<string, string>
                )[row.status] ?? row.status;
              const paymentText = row.method
                ? row.method === 'mixed'
                  ? 'Campuran'
                  : paymentSourceLabel(
                      String(row.method),
                      String(row.provider_name ?? row.provider ?? ''),
                    )
                : '–';
              return (
                <li key={row.id}>
                  <button
                    type="button"
                    className={styles.activityRow}
                    aria-haspopup="dialog"
                    onClick={() => setSelected(row)}
                  >
                    <span className={styles.activityPrimaryCell}>
                      <span className={styles.activityIcon} aria-hidden="true">
                        {dineIn ? (
                          <UtensilsCrossed strokeWidth={1.75} />
                        ) : (
                          <ShoppingBag strokeWidth={1.75} />
                        )}
                      </span>
                      <span className={styles.activityIdentity}>
                        <strong>{label}</strong>
                        {hasTable && (
                          <em className={styles.activityChannelSub}>
                            Makan di sini
                          </em>
                        )}
                        <small aria-hidden="true">
                          {row.customer_name || 'Tanpa nama'} ·{' '}
                          {date(row.created_at)}
                        </small>
                      </span>
                    </span>
                    <span className={styles.activityCustomer}>
                      <span className="srOnly">, </span>
                      <span>{row.customer_name || 'Tanpa nama'}</span>
                      {row.cashier_name && (
                        <small className={styles.activityCustomerCashier}>
                          {row.cashier_name}
                        </small>
                      )}
                    </span>
                    <span className={styles.activityStatusCell}>
                      <span className="srOnly">, </span>
                      <span
                        className={`${styles.activityStatus} ${
                          {
                            paid: styles.statusPaid,
                            open: styles.statusOpen,
                            voided: styles.statusVoid,
                            refunded: styles.statusVoid,
                          }[row.status as string] ?? ''
                        }`}
                      >
                        {status}
                      </span>
                    </span>
                    <span className={styles.activityMethodCell}>
                      <span className="srOnly">, </span>
                      {paymentText}
                    </span>
                    <span className={styles.activityCashierCell}>
                      <span className="srOnly">, </span>
                      {row.cashier_name || '–'}
                    </span>
                    <span className={styles.activityTimeCell}>
                      <span className="srOnly">, </span>
                      <time dateTime={row.created_at}>{date(row.created_at)}</time>
                    </span>
                    <span className={styles.activityAmount}>
                      <span className="srOnly">, </span>
                      <strong>{rupiah(row.grand_total)}</strong>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <div className={styles.empty}>
          <p>
            Belum ada pesanan yang tercatat. Pesanan baru dari kasir atau meja
            akan tampil di sini.
          </p>
          {onCreateOrder && (
            <Button type="submit" onClick={onCreateOrder}>
              Buka kasir
            </Button>
          )}
        </div>
      )}
      {selected && (
        <ActivityDetail
          key={selected.id}
          orderId={selected.id}
          onClose={() => setSelected(null)}
        />
      )}
    </section>
  );
}

export function ActivityDetail({
  orderId,
  onClose,
}: {
  orderId: string;
  onClose: () => void;
}) {
  const [data, setData] = useState<Row | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setError('');
    api(`/sales/${orderId}`).then(
      (result) => {
        if (active) setData(result);
      },
      (reason) => {
        if (active)
          setError(
            reason instanceof Error
              ? reason.message
              : 'Detail pesanan belum dapat dimuat.',
          );
      },
    );
    return () => {
      active = false;
    };
  }, [orderId, attempt]);
  const order = data?.order;
  return (
    <Modal
      title="Detail pesanan"
      mobileMode="fullscreen"
      onClose={onClose}
      className={styles.activityDialog}
    >
      {error ? (
        <div role="alert">
          <p>{error}</p>
          <button type="button" onClick={() => setAttempt(attempt + 1)}>
            Coba lagi
          </button>
        </div>
      ) : !order ? (
        <p role="status">Memuat detail pesanan…</p>
      ) : (
        <>
          <div className={styles.detailContext}>
            <strong>
              {order.order_type === 'dine_in'
                ? order.table_number
                  ? `Meja ${order.table_number}`
                  : 'Makan di sini'
                : orderTypeLabel(order.order_type)}
            </strong>
            <span>
              {order.customer_name || 'Tanpa nama'} · {date(order.created_at)}
            </span>
            {order.guest_count > 0 && order.order_type === 'dine_in' && (
              <span>{order.guest_count} tamu</span>
            )}
            {order.note && <p>Catatan pesanan: {order.note}</p>}
          </div>
          <h3>Menu yang dipesan</h3>
          <ul className={styles.detailItems}>
            {(data.items ?? []).map((item: Row) => (
              <li key={item.id}>
                <div>
                  <strong>
                    {number(item.quantity)} × {item.product_name_snapshot}
                  </strong>
                  {item.modifiers?.length > 0 && (
                    <small>
                      {item.modifiers
                        .map((modifier: Row) => modifier.name)
                        .join(', ')}
                    </small>
                  )}
                  {item.note && <small>Catatan: {item.note}</small>}
                </div>
                <span>{rupiah(item.line_total)}</span>
              </li>
            ))}
          </ul>
          <dl className={styles.detailTotals}>
            <div>
              <dt>Subtotal</dt>
              <dd>{rupiah(order.subtotal)}</dd>
            </div>
            {Number(order.discount_total) > 0 && (
              <div>
                <dt>
                  Diskon
                  {order.discount_label ? ` · ${order.discount_label}` : ''}
                </dt>
                <dd>−{rupiah(order.discount_total)}</dd>
              </div>
            )}
            {Number(order.tax_total) > 0 && (
              <div>
                <dt>Pajak</dt>
                <dd>{rupiah(order.tax_total)}</dd>
              </div>
            )}
            {Number(order.service_total) > 0 && (
              <div>
                <dt>Layanan</dt>
                <dd>{rupiah(order.service_total)}</dd>
              </div>
            )}
            <div>
              <dt>Total tagihan</dt>
              <dd>
                <strong>{rupiah(order.grand_total)}</strong>
              </dd>
            </div>
          </dl>
          <h3>Pembayaran</h3>
          <p>
            {(
              {
                paid: 'Sudah dibayar',
                open: 'Belum lunas',
                voided: 'Dibatalkan',
                refunded: 'Dikembalikan',
                draft: 'Draft',
              } as Record<string, string>
            )[order.status] ?? order.status}
          </p>
          {data.payments?.length > 0 && (
            <ul className={styles.detailItems}>
              {data.payments.map((payment: Row, index: number) => (
                <li key={payment.id || index}>
                  <div>
                    <strong>
                      {paymentSourceLabel(
                        payment.method,
                        payment.provider_name,
                      )}
                    </strong>
                    {payment.split_note && <small>{payment.split_note}</small>}
                  </div>
                  <span>{rupiah(payment.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Modal>
  );
}
