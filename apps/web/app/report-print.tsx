import { orderTypeLabel } from '@pos/contracts';
import { date, number, type Row, rupiah } from './lib';

// Print-only report: every section and every row (screen tables paginate and show one tab).
// Plain semantic tables so it stays legible as black ink on paper in Light or Dark mode.
export function ReportPrint({
  data,
  outlet,
  period,
  method,
  paymentLabel,
}: {
  data: Row;
  outlet: string;
  period: string;
  method: string;
  paymentLabel: (row: Row) => string;
}) {
  const t = data.totals;
  const products: Row[] = data.products ?? [];
  const unsold: Row[] = data.unsold ?? [];
  const portions = products.reduce((n, p) => n + Number(p.quantity ?? 0), 0);
  return (
    <section className="reportPrint" aria-hidden="true">
      <header>
        <h1>Laporan penjualan · {outlet}</h1>
        <p>
          Periode {period}
          {method ? ` · ${method}` : ''} · Dicetak{' '}
          {date(new Date().toISOString())} · Zona waktu {data.timezone}
        </p>
      </header>

      <h2>Ringkasan</h2>
      <table>
        <tbody>
          <tr><th>Penjualan kotor (harga menu)</th><td>{rupiah(t.gross)}</td></tr>
          <tr><th>Diskon</th><td>− {rupiah(t.discount)}</td></tr>
          <tr><th>Penjualan bersih</th><td>{rupiah(t.net)}</td></tr>
          <tr><th>Layanan</th><td>+ {rupiah(t.service)}</td></tr>
          <tr><th>Pajak</th><td>+ {rupiah(t.tax)}</td></tr>
          <tr className="total"><th>Total tagihan lunas ({number(t.orders)} pesanan)</th><td>{rupiah(t.revenue)}</td></tr>
          {t.cogs !== undefined && <>
            <tr><th>Biaya bahan</th><td>{rupiah(t.cogs)}</td></tr>
            <tr className="total"><th>Laba kotor (penjualan bersih − biaya bahan)</th><td>{rupiah(t.grossProfit)}</td></tr>
          </>}
          <tr><th>Batal / refund (tidak dihitung)</th><td>{rupiah(t.reversed)}</td></tr>
        </tbody>
      </table>

      <h2>Sumber pembayaran</h2>
      <table>
        <thead><tr><th>Sumber dana</th><th>Pembayaran</th><th>Diterima</th><th>Refund</th></tr></thead>
        <tbody>
          {(data.payments ?? []).map((r: Row) => (
            <tr key={`${r.method}-${r.providerName ?? ''}`}>
              <td>{paymentLabel(r)}</td><td>{r.count}</td><td>{rupiah(r.total)}</td><td>{rupiah(r.refundedTotal)}</td>
            </tr>
          ))}
          {!(data.payments ?? []).length && <tr><td colSpan={4}>Tidak ada pembayaran.</td></tr>}
        </tbody>
      </table>

      <h2>Menu terjual · {number(products.length)} menu, {number(portions)} porsi</h2>
      <table>
        <thead><tr><th>#</th><th>Menu</th><th>Porsi</th><th>Penjualan sebelum diskon</th></tr></thead>
        <tbody>
          {products.map((r, i) => (
            <tr key={r.name}><td>{i + 1}</td><td>{r.name}</td><td>{number(Number(r.quantity))}</td><td>{rupiah(r.total)}</td></tr>
          ))}
          {!products.length && <tr><td colSpan={4}>Tidak ada menu terjual.</td></tr>}
        </tbody>
      </table>

      <h2>Menu tidak terjual · {number(unsold.length)} menu</h2>
      <table>
        <thead><tr><th>Menu</th><th>Kategori</th><th>Harga</th></tr></thead>
        <tbody>
          {unsold.map((r) => (
            <tr key={r.id}><td>{r.name}</td><td>{r.category || 'Tanpa kategori'}</td><td>{rupiah(r.price)}</td></tr>
          ))}
          {!unsold.length && <tr><td colSpan={3}>Semua menu aktif terjual di periode ini.</td></tr>}
        </tbody>
      </table>

      {data.materialAccess && (
        <>
          <h2>Bahan terpakai</h2>
          <table>
            <thead><tr><th>Bahan</th><th>Jumlah</th></tr></thead>
            <tbody>
              {(data.usage ?? []).map((r: Row) => (
                <tr key={r.ingredient_id}><td>{r.name}</td><td>{number(r.quantity)} {r.base_unit}</td></tr>
              ))}
              {!(data.usage ?? []).length && <tr><td colSpan={2}>Tidak ada pemakaian bahan.</td></tr>}
            </tbody>
          </table>
        </>
      )}

      <h2>Transaksi · {number((data.rows ?? []).length)}</h2>
      <table className="dense">
        <thead><tr><th>Nomor</th><th>Waktu</th><th>Jenis</th><th>Kasir</th><th>Status</th><th>Sumber dana</th><th>Total</th></tr></thead>
        <tbody>
          {(data.rows ?? []).map((r: Row) => (
            <tr key={r.id}>
              <td>{r.order_number}</td><td>{date(r.created_at)}</td><td>{orderTypeLabel(r.order_type)}</td>
              <td>{r.display_name}</td>
              <td>{({ paid: 'Lunas', refunded: 'Dikembalikan', voided: 'Dibatalkan' } as Record<string, string>)[r.status] ?? r.status}</td>
              <td>{r.payment_sources || '-'}</td><td>{rupiah(r.grand_total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="note">Biaya bahan memakai biaya satuan saat transaksi, belum termasuk gaji dan biaya operasional.</p>
    </section>
  );
}
