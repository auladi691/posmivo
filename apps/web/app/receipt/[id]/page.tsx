'use client';
import { SelectControl } from '../../select-control';
import { use, useEffect, useRef, useState } from 'react';
import { api, date, Row, rupiah } from '../../lib';
import { brandTheme } from '../../brand-theme';
import { paymentSourceLabel } from '../../payment-options';
import { printTargetLabels, type PrintTarget } from '@pos/contracts';
import { useDirectPrint } from '../../direct-print';
import {
  receiptItemsForTarget,
  receiptPrintTargets,
} from '../../receipt-items';
export default function Receipt({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [data, setData] = useState<Row | null>(null),
    [error, setError] = useState(''),
    [ticket, setTicket] = useState(false),
    [autoPrint, setAutoPrint] = useState(false),
    [queryReady, setQueryReady] = useState(false),
    [ticketItemIds, setTicketItemIds] = useState<string[]>([]),
    [paymentId, setPaymentId] = useState('');
  const printStarted = useRef(false);
  const directPrint = useDirectPrint();
  const [productionTarget, setProductionTarget] = useState<
    'staff' | 'bar' | 'kitchen'
  >('staff');
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const target = query.get('view');
    setTicket(['staff', 'bar', 'kitchen'].includes(target ?? ''));
    if (target === 'bar' || target === 'kitchen') setProductionTarget(target);
    setAutoPrint(query.get('autoprint') === '1');
    setPaymentId(query.get('paymentId') ?? '');
    setTicketItemIds((query.get('items') ?? '').split(',').filter(Boolean));
    setQueryReady(true);
  }, []);
  useEffect(() => {
    if (!queryReady) return;
    api(
      `/sales/${id}/receipt${paymentId ? `?paymentId=${encodeURIComponent(paymentId)}` : ''}`,
    )
      .then(setData)
      .catch((e) => setError(e.message));
  }, [id, queryReady, paymentId]);
  const routing = data?.printRouting ?? data?.order.receipt_settings ?? {};
  const productionTargets = receiptPrintTargets(
    data?.items ?? [],
    routing,
    ticketItemIds,
  ).filter((target) => target !== 'customer');
  const effectiveProductionTarget = productionTargets.includes(productionTarget)
    ? productionTarget
    : productionTargets[0];
  const printTarget: PrintTarget =
    ticket && effectiveProductionTarget
      ? effectiveProductionTarget
      : 'customer';
  useEffect(() => {
    if (!data || !queryReady || !autoPrint || printStarted.current) return;
    printStarted.current = true;
    const target = printTarget;
    if (ticket && target === 'customer') return;
    if (ticket && productionTarget !== 'staff' && target !== productionTarget)
      return;
    const scopedItems = receiptItemsForTarget(
      data.items,
      target,
      routing,
      ticketItemIds,
    );
    if (target !== 'customer' && !scopedItems.length) return;
    void directPrint.send(
      id,
      target,
      target === 'customer' ? [] : scopedItems.map((item) => item.id),
      target === 'customer' ? paymentId || undefined : undefined,
    );
  }, [
    autoPrint,
    data,
    queryReady,
    ticket,
    productionTarget,
    printTarget,
    routing,
    ticketItemIds,
    id,
    directPrint.send,
    paymentId,
  ]);
  if (error)
    return (
      <main className="receiptPage">
        <p role="alert">{error}</p>
        <a href="/">Kembali ke kedai</a>
      </main>
    );
  if (!data) return <p role="status">Memuat struk…</p>;
  const { order: o, items, payments } = data;
  const s = o.receipt_settings;
  const outletName = o.outlet_name !== s.name ? o.outlet_name : '';
  const isProductionTicket = printTarget !== 'customer';
  const visibleItems = receiptItemsForTarget(
    items,
    printTarget,
    routing,
    ticketItemIds,
  );
  return (
    <main
      className="receiptPage"
      style={brandTheme(s?.accentColor) as React.CSSProperties}
    >
      <div className="printActions">
        <button
          disabled={
            directPrint.busy || (isProductionTicket && !visibleItems.length)
          }
          onClick={() =>
            void directPrint.send(
              id,
              printTarget,
              isProductionTicket ? visibleItems.map((item) => item.id) : [],
              !isProductionTicket ? paymentId || undefined : undefined,
            )
          }
        >
          {directPrint.busy ? 'Mengirim…' : 'Cetak langsung'}
        </button>
        {!paymentId && productionTargets.length > 0 && (
          <button
            onClick={() => {
              if (!ticket && effectiveProductionTarget)
                setProductionTarget(effectiveProductionTarget);
              setTicket(!ticket);
            }}
          >
            {isProductionTicket
              ? 'Struk pelanggan'
              : productionTargets.length > 1
                ? 'Tiket bar / dapur'
                : printTargetLabels[productionTargets[0]!]}
          </button>
        )}
        {isProductionTicket && routing.productionPrintMode === 'stations' && (
          <SelectControl
            aria-label="Tujuan tiket produksi"
            value={effectiveProductionTarget}
            onChange={(event) =>
              setProductionTarget(event.target.value as 'bar' | 'kitchen')
            }
          >
            {productionTargets.map((target) => (
              <option key={target} value={target}>
                {printTargetLabels[target]}
              </option>
            ))}
          </SelectControl>
        )}
        <a href="/">Kembali ke kedai</a>
      </div>
      <article className="receipt" data-print-target={printTarget}>
        {!isProductionTicket && s.logoUrl && (
          <img src={s.logoUrl} alt="Logo kedai" />
        )}
        <h1>{s.name}</h1>
        {!isProductionTicket && (outletName || s.address) && (
          <p>
            {outletName}
            {outletName && s.address && <br />}
            {s.address}
          </p>
        )}
        <hr />
        <h2>
          {isProductionTicket
            ? printTarget === 'staff'
              ? s.staffTicketTitle || 'TIKET DAPUR / BARISTA'
              : printTargetLabels[printTarget].toUpperCase()
            : o.status === 'paid'
              ? 'STRUK PEMBAYARAN'
              : 'TAGIHAN SEMENTARA'}
        </h2>
        <p>
          {o.order_number}
          <br />
          {date(o.created_at)}
          {isProductionTicket && (
            <>
              <br />
              Petugas: {o.display_name}
            </>
          )}
          {o.customer_name && (
            <>
              <br />
              Pelanggan: {o.customer_name}
            </>
          )}
          <br />
          {o.order_type === 'dine_in' ? 'Makan di sini' : 'Bawa pulang'}
          {o.order_type === 'dine_in' && o.table_number && (
            <>
              <br />
              Meja: {o.table_number}
              {isProductionTicket && (
                <>
                  <br />
                  Tamu: {o.guest_count}
                </>
              )}
            </>
          )}
        </p>
        <hr />
        {isProductionTicket && !visibleItems.length && (
          <p role="status">Tidak ada menu untuk tiket ini.</p>
        )}
        {visibleItems.map((i: Row) => (
          <div className="receiptItem" key={i.id}>
            <div>
              <strong>
                {Number(i.quantity)} × {i.product_name_snapshot}
              </strong>
              {i.modifiers.length > 0 && (
                <small>{i.modifiers.map((m: Row) => m.name).join(', ')}</small>
              )}
              {i.note && <small>Catatan: {i.note}</small>}
            </div>
            {!isProductionTicket && <span>{rupiah(i.line_total)}</span>}
          </div>
        ))}
        {o.note && (
          <p className="receiptOrderNote">
            <strong>Catatan:</strong> {o.note}
          </p>
        )}
        {!isProductionTicket && (
          <>
            <hr />
            {data.paymentReceipt && (
              <p>
                <strong>Bukti pembayaran</strong>
                <br />
                {date(data.paymentReceipt.paidAt)}
                <br />
                {data.paymentReceipt.note || 'Pembayaran tagihan'}
              </p>
            )}
            <div className="receiptTotals">
              {(data.paymentReceipt
                ? [
                    [
                      'Total tagihan saat bayar',
                      data.paymentReceipt.totalAtPayment,
                      true,
                    ],
                    [
                      'Dibayar sebelumnya',
                      data.paymentReceipt.paidBefore,
                      false,
                    ],
                    ['PEMBAYARAN INI', data.paymentReceipt.paidAmount, true],
                    [
                      'Sisa saat pembayaran',
                      data.paymentReceipt.remainingAfter,
                      true,
                    ],
                  ]
                : ([
                    ['Subtotal', o.subtotal, true],
                    [
                      o.discount_label
                        ? `Diskon · ${o.discount_label}`
                        : 'Diskon',
                      -Number(o.discount_total),
                      false,
                    ],
                    ['Layanan', o.service_total, false],
                    ['Pajak', o.tax_total, false],
                    ['TOTAL', o.grand_total, true],
                  ] as [string, unknown, boolean][])
              )
                .filter(([, value, always]) => always || Number(value) !== 0)
                .map(([label, value]) => (
                  <div key={label}>
                    <span>{label}</span>
                    <strong>{rupiah(value)}</strong>
                  </div>
                ))}
              {payments.map((p: Row) => (
                <div key={p.id}>
                  <span>
                    {paymentSourceLabel(p.method, p.provider_name)}
                    {p.split_note ? ` (${p.split_note})` : ' diterima'}
                  </span>
                  <span>{rupiah(p.tendered)}</span>
                </div>
              ))}
              {!data.paymentReceipt &&
                o.status === 'open' &&
                payments.length > 0 && (
                  <>
                    <div>
                      <span>Sudah dibayar</span>
                      <strong>
                        {rupiah(
                          payments
                            .filter((p: Row) => p.status === 'paid')
                            .reduce(
                              (sum: number, p: Row) => sum + Number(p.amount),
                              0,
                            ),
                        )}
                      </strong>
                    </div>
                    <div>
                      <span>Sisa tagihan</span>
                      <strong>
                        {rupiah(
                          Math.max(
                            0,
                            Number(o.grand_total) -
                              payments
                                .filter((p: Row) => p.status === 'paid')
                                .reduce(
                                  (sum: number, p: Row) =>
                                    sum + Number(p.amount),
                                  0,
                                ),
                          ),
                        )}
                      </strong>
                    </div>
                  </>
                )}
              {payments.length > 0 && (
                <div>
                  <span>Kembalian</span>
                  <span>
                    {rupiah(
                      payments.reduce(
                        (sum: number, p: Row) =>
                          sum +
                          Math.max(0, Number(p.tendered) - Number(p.amount)),
                        0,
                      ),
                    )}
                  </span>
                </div>
              )}
            </div>
            <hr />
            <p>
              {o.status === 'paid'
                ? s.receiptFooter
                : payments.length > 0
                  ? 'Tagihan ini baru dibayar sebagian.'
                  : 'Tagihan ini belum dibayar.'}
            </p>
          </>
        )}
      </article>
    </main>
  );
}
