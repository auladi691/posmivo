'use client';
import { use, useEffect, useState } from 'react';
import { api, date, Row, rupiah } from '../../lib';
import { brandTheme } from '../../brand-theme';
import { badge } from '../../components';
export default function Receipt({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [data, setData] = useState<Row | null>(null),
    [error, setError] = useState(''),
    [ticket, setTicket] = useState(false);
  useEffect(() => {
    api(`/sales/${id}/receipt`)
      .then(setData)
      .catch((e) => setError(e.message));
  }, [id]);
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
  return (
    <main
      className="receiptPage"
      style={brandTheme(s?.accentColor) as React.CSSProperties}
    >
      <div className="printActions">
        <button onClick={() => window.print()}>Cetak / simpan PDF</button>
        <button onClick={() => setTicket(!ticket)}>
          {ticket ? 'Struk pelanggan' : 'Tiket barista'}
        </button>
        <a href="/">Kembali ke kedai</a>
      </div>
      <article className="receipt">
        {s.logoUrl && <img src={s.logoUrl} alt="Logo kedai" />}
        <h1>{s.name}</h1>
        <p>
          {o.outlet_name}
          <br />
          {s.address}
        </p>
        <hr />
        <h2>
          {ticket
            ? 'TIKET BARISTA'
            : o.status === 'paid'
              ? 'STRUK PEMBAYARAN'
              : badge(o.status)}
        </h2>
        <p>
          {o.order_number}
          <br />
          {date(o.created_at)}
          <br />
          Kasir: {o.display_name}
          <br />
          {o.order_type === 'dine_in' ? 'Makan di sini' : 'Bawa pulang'}
          {o.order_type === 'dine_in' && o.table_number && (
            <>
              <br />
              Meja: {o.table_number}
              <br />
              Tamu: {o.guest_count}
            </>
          )}
        </p>
        <hr />
        {items.map((i: Row) => (
          <div className="receiptItem" key={i.id}>
            <div>
              <strong>
                {Number(i.quantity)} × {i.product_name_snapshot}
              </strong>
              <small>{i.modifiers.map((m: Row) => m.name).join(', ')}</small>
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
              {[
                ['Subtotal', o.subtotal],
                ['Diskon', -Number(o.discount_total)],
                ['Layanan', o.service_total],
                ['Pajak', o.tax_total],
                ['TOTAL', o.grand_total],
              ].map(([label, value]) => (
                <div key={label}>
                  <span>{label}</span>
                  <strong>{rupiah(value)}</strong>
                </div>
              ))}
              {payments.map((p: Row) => (
                <div key={p.id}>
                  <span>{p.method === 'cash' ? 'Tunai' : 'QRIS'} diterima</span>
                  <span>{rupiah(p.tendered)}</span>
                </div>
              ))}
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
            </div>
            <hr />
            <p>{s.receiptFooter}</p>
          </>
        )}
      </article>
    </main>
  );
}
