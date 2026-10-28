'use client';
import { use, useEffect, useRef, useState } from 'react';
import { api, date, Row, rupiah } from '../../lib';
import { brandTheme } from '../../brand-theme';
import { paymentSourceLabel } from '../../payment-options';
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
    [ticketItemIds, setTicketItemIds] = useState<string[]>([]);
  const printStarted = useRef(false);
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    setTicket(query.get('view') === 'staff');
    setAutoPrint(query.get('autoprint') === '1');
    setTicketItemIds((query.get('items') ?? '').split(',').filter(Boolean));
    setQueryReady(true);
  }, []);
  useEffect(() => {
    api(`/sales/${id}/receipt`)
      .then(setData)
      .catch((e) => setError(e.message));
  }, [id]);
  useEffect(() => {
    if (!data || !queryReady || !autoPrint || printStarted.current) return;
    printStarted.current = true;
    const printWhenReady = async () => {
      await document.fonts?.ready;
      await Promise.all(
        Array.from(document.images).map(
          (image) =>
            image.complete ||
            new Promise<void>((resolve) => {
              image.addEventListener('load', () => resolve(), { once: true });
              image.addEventListener('error', () => resolve(), { once: true });
            }),
        ),
      );
      window.addEventListener('afterprint', () => window.close(), {
        once: true,
      });
      requestAnimationFrame(() => requestAnimationFrame(() => window.print()));
    };
    void printWhenReady();
  }, [autoPrint, data, queryReady]);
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
  const visibleItems =
    ticket && ticketItemIds.length
      ? items.filter((item: Row) => ticketItemIds.includes(item.id))
      : items;
  return (
    <main
      className="receiptPage"
      style={brandTheme(s?.accentColor) as React.CSSProperties}
    >
      <div className="printActions">
        <button onClick={() => window.print()}>Cetak / simpan PDF</button>
        <button onClick={() => setTicket(!ticket)}>
          {ticket ? 'Struk pelanggan' : 'Tiket staf'}
        </button>
        <a href="/">Kembali ke kedai</a>
      </div>
      <article className="receipt">
        {!ticket && s.logoUrl && <img src={s.logoUrl} alt="Logo kedai" />}
        <h1>{s.name}</h1>
        {!ticket && (outletName || s.address) && (
          <p>
            {outletName}
            {outletName && s.address && <br />}
            {s.address}
          </p>
        )}
        <hr />
        <h2>
          {ticket
            ? s.staffTicketTitle || 'TIKET DAPUR / BARISTA'
            : o.status === 'paid'
              ? 'STRUK PEMBAYARAN'
              : 'TAGIHAN SEMENTARA'}
        </h2>
        <p>
          {o.order_number}
          <br />
          {date(o.created_at)}
          {ticket && (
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
              {ticket && (
                <>
                  <br />
                  Tamu: {o.guest_count}
                </>
              )}
            </>
          )}
        </p>
        <hr />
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
            {!ticket && <span>{rupiah(i.line_total)}</span>}
          </div>
        ))}
        {o.note && (
          <p>
            <strong>Catatan:</strong> {o.note}
          </p>
        )}
        {!ticket && (
          <>
            <hr />
            <div className="receiptTotals">
              {(
                [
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
                ] as [string, unknown, boolean][]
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
              {o.status === 'open' && payments.length > 0 && (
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
                                (sum: number, p: Row) => sum + Number(p.amount),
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
