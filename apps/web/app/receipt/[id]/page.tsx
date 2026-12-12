'use client';
import { SelectControl } from '../../select-control';
import { use, useEffect, useRef, useState } from 'react';
import { api, date, Row, rupiah } from '../../lib';
import {
  brandTheme,
  applyBrandTheme,
  resolveShellBrandAccent,
} from '../../brand-theme';
import { useOptionalTheme } from '../../../lib/design-system/theme';
import { ThemeSwitcher, buttonClassName } from '../../../components/design-system';
import { paymentSourceLabel } from '../../payment-options';
import {
  orderTypeLabel,
  printTargetLabels,
  type PrintTarget,
} from '@pos/contracts';
import { useDirectPrint } from '../../direct-print';
import { ArrowLeft, MessageCircle, Printer } from 'lucide-react';
import { receiptWhatsappText, whatsappUrl } from '../../whatsapp-share';
import {
  MobileTopAppBar,
  MobileTopAppBarAction,
} from '../../mobile-primitives';
import {
  receiptItemsForTarget,
  receiptPrintTargets,
} from '../../receipt-items';
import { Button } from '@/components/design-system/button';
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
  const theme = useOptionalTheme();
  const resolvedTheme = theme?.resolvedTheme ?? 'light';
  useEffect(() => {
    applyBrandTheme(
      resolveShellBrandAccent(data?.settings?.accentColor),
      resolvedTheme,
    );
  }, [data?.settings?.accentColor, resolvedTheme]);
  const routing = data?.printRouting ?? data?.order.receipt_settings ?? {};
  const productionTargets = receiptPrintTargets(
    data?.items ?? [],
    routing,
    ticketItemIds,
  ).filter((target) => target !== 'customer')
    .filter((target) => !data?.printTargets || data.printTargets.includes(target));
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
  const shareUrl =
    !isProductionTicket && o.status === 'paid'
      ? whatsappUrl(receiptWhatsappText(o, items, payments, s.name || o.outlet_name))
      : '';
  return (
    <main
      className="receiptPage"
      style={
        brandTheme(
          resolveShellBrandAccent(s?.accentColor),
          resolvedTheme,
        ) as React.CSSProperties
      }
    >
      <MobileTopAppBar
        variant="detail"
        className="mobileReceiptAppBar"
        headingTag="h2"
        title={isProductionTicket ? 'Tiket produksi' : 'Struk pembayaran'}
        subtitle={o.order_number}
        leading={
          <MobileTopAppBarAction
            href="/"
            label="Kembali ke kedai"
            icon={<ArrowLeft size={20} strokeWidth={2.1} />}
          />
        }
        trailing={
          <>
          {shareUrl && (
            <MobileTopAppBarAction
              href={shareUrl}
              label="Kirim struk via WhatsApp"
              icon={<MessageCircle size={19} strokeWidth={2} />}
            />
          )}
          <MobileTopAppBarAction
            label="Cetak langsung"
            disabled={
              directPrint.busy || (isProductionTicket && !visibleItems.length)
            }
            icon={<Printer size={19} strokeWidth={2} />}
            onClick={() =>
              void directPrint.send(
                id,
                printTarget,
                isProductionTicket ? visibleItems.map((item) => item.id) : [],
                !isProductionTicket ? paymentId || undefined : undefined,
              )
            }
          />
          </>
        }
        secondaryContent={
          !paymentId && productionTargets.length > 0 ? (
            <div className="mobileReceiptSubRow">
              <div className="statusFilter mtaSubTabs" role="group" aria-label="Tampilan dokumen">
                <button
                  type="button"
                  className={!isProductionTicket ? 'selected' : ''}
                  aria-pressed={!isProductionTicket}
                  onClick={() => setTicket(false)}
                >
                  Struk pelanggan
                </button>
                <button
                  type="button"
                  className={isProductionTicket ? 'selected' : ''}
                  aria-pressed={isProductionTicket}
                  onClick={() => {
                    if (effectiveProductionTarget)
                      setProductionTarget(effectiveProductionTarget);
                    setTicket(true);
                  }}
                >
                  {productionTargets.length > 1
                    ? 'Tiket bar / dapur'
                    : printTargetLabels[productionTargets[0]!]}
                </button>
              </div>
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
            </div>
          ) : undefined
        }
      />
      <div className="printActions desktopTabletOnlyReceiptBar">
        <Button
          variant="outline"
          type="submit"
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
        </Button>
        {shareUrl && (
          <a className={buttonClassName('outline')} href={shareUrl} target="_blank" rel="noreferrer">
            <MessageCircle size={16} aria-hidden="true" /> Kirim via WhatsApp
          </a>
        )}
        {!paymentId && productionTargets.length > 0 && (
          <Button
            variant="outline"
            type="submit"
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
          </Button>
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
        <ThemeSwitcher compact />
        <a className="button" href="/">
          Kembali ke kedai
        </a>
      </div>
      <article className="receipt" data-print-target={printTarget}>
        {!isProductionTicket && s.receiptShowLogo !== false && s.logoUrl && (
          <img
            src={s.logoUrl}
            alt="Logo kedai"
            width={64}
            height={64}
          />
        )}
        <h1>{s.name}</h1>
        {!isProductionTicket && s.receiptHeader && <p>{s.receiptHeader}</p>}
        {!isProductionTicket &&
          s.receiptShowAddress !== false &&
          (outletName || s.address || s.receiptPhone) && (
            <p>
              {outletName}
              {outletName && (s.address || s.receiptPhone) && <br />}
              {s.address}
              {s.address && s.receiptPhone && <br />}
              {s.receiptPhone}
            </p>
          )}
        <hr />
        <h2>
          {isProductionTicket
            ? printTarget === 'staff'
              ? s.staffTicketTitle || 'TIKET DAPUR / BARISTA'
              : printTarget === 'kitchen'
                ? s.kitchenTicketTitle || printTargetLabels.kitchen.toUpperCase()
                : s.barTicketTitle || printTargetLabels.bar.toUpperCase()
            : o.status === 'paid'
              ? s.receiptPaidTitle || 'STRUK PEMBAYARAN'
              : s.receiptBillTitle || 'TAGIHAN SEMENTARA'}
        </h2>
        <p>
          {o.order_number}
          <br />
          {date(o.created_at)}
          {(isProductionTicket
            ? s.ticketShowCashier !== false
            : s.receiptShowCashier !== false) &&
            o.display_name && (
              <>
                <br />
                Petugas: {o.display_name}
              </>
            )}
          {(isProductionTicket
            ? s.ticketShowCustomer !== false
            : s.receiptShowCustomer !== false) &&
            o.customer_name && (
              <>
                <br />
                Pelanggan: {o.customer_name}
              </>
            )}
          {(isProductionTicket
            ? s.ticketShowTableGuests !== false
            : s.receiptShowOrderType !== false) && (
            <>
              <br />
              {orderTypeLabel(o.order_type)}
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
              {(isProductionTicket || s.receiptShowItemNotes !== false) &&
                i.modifiers.length > 0 && (
                  <small>{i.modifiers.map((m: Row) => m.name).join(', ')}</small>
                )}
              {(isProductionTicket || s.receiptShowItemNotes !== false) &&
                i.note && <small>Catatan: {i.note}</small>}
            </div>
            {!isProductionTicket && <span>{rupiah(i.line_total)}</span>}
          </div>
        ))}
        {(isProductionTicket
          ? s.ticketShowOrderNote !== false
          : s.receiptShowItemNotes !== false) &&
          o.note && (
            <p className="receiptOrderNote">
              <strong>Catatan:</strong> {o.note}
            </p>
          )}
        {isProductionTicket && s.ticketFooter && (
          <>
            <hr />
            <p>{s.ticketFooter}</p>
          </>
        )}
        {!isProductionTicket && (
          <>
            <hr />
            {data.paymentReceipt && (
              <p>
                <strong>{s.splitReceiptTitle || 'Bukti pembayaran'}</strong>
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
                    ...(s.splitShowRemaining !== false
                      ? ([
                          [
                            'Sisa saat pembayaran',
                            data.paymentReceipt.remainingAfter,
                            true,
                          ],
                        ] as [string, unknown, boolean][])
                      : []),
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
              {s.receiptShowPaymentBreakdown !== false &&
                payments.map((p: Row) => (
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
              {s.receiptShowPaymentBreakdown !== false &&
                payments.length > 0 && (
                  <div>
                    <span>Kembalian</span>
                    <span>
                      {rupiah(
                        payments.reduce(
                          (sum: number, p: Row) =>
                            sum +
                            Math.max(
                              0,
                              Number(p.tendered) - Number(p.amount),
                            ),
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
                ? s.receiptFooter || 'Terima kasih. Sampai jumpa kembali.'
                : payments.length > 0
                  ? 'Tagihan ini baru dibayar sebagian.'
                  : s.receiptUnpaidFooter || 'Tagihan ini belum dibayar.'}
            </p>
          </>
        )}
      </article>
    </main>
  );
}
