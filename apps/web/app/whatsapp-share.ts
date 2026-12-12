import { rupiah, type Row } from './lib';
import { paymentSourceLabel } from './payment-options';

/* Tautan wa.me biasa: gratis, tanpa WhatsApp API. WhatsApp meminta pengguna memilih kontak. */
export function whatsappUrl(text: string) {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function receiptWhatsappText(order: Row, items: Row[], payments: Row[], storeName: string) {
  return [
    `Struk ${storeName}`,
    `${order.order_number}`,
    '',
    ...items.map((item) => `${Number(item.quantity)} × ${item.product_name_snapshot}  ${rupiah(Number(item.line_total ?? Number(item.unit_price) * Number(item.quantity)))}`),
    '',
    ...(Number(order.discount_total) > 0 ? [`Diskon  -${rupiah(Number(order.discount_total))}`] : []),
    ...(Number(order.service_total) > 0 ? [`Layanan  ${rupiah(Number(order.service_total))}`] : []),
    ...(Number(order.tax_total) > 0 ? [`Pajak  ${rupiah(Number(order.tax_total))}`] : []),
    `Total  ${rupiah(Number(order.grand_total))}`,
    ...payments.map((p) => `${paymentSourceLabel(p.method, p.provider_name)}  ${rupiah(Number(p.amount))}`),
    '',
    'Terima kasih sudah berbelanja.',
  ].join('\n');
}

export function shiftWhatsappText(detail: { shift: Row; summary: Row; payments?: Row[] }) {
  const { shift, summary, payments = [] } = detail;
  const time = (value: string) => new Date(value).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'medium', timeStyle: 'short' });
  const lines = [
    `Ringkasan shift ${shift.outlet_name ?? ''}`.trim(),
    `Kasir: ${shift.display_name ?? '-'}`,
    `Dibuka: ${time(shift.opened_at)}`,
    ...(shift.closed_at ? [`Ditutup: ${time(shift.closed_at)}`] : ['Shift masih berjalan']),
    '',
    `Penjualan lunas: ${rupiah(Number(summary.paidTotal ?? 0))} (${Number(summary.paidOrders ?? 0)} transaksi)`,
    ...(Number(summary.refundedOrders ?? 0) > 0 ? [`Refund: ${rupiah(Number(summary.refundedTotal ?? 0))} (${Number(summary.refundedOrders)} transaksi)`] : []),
    ...payments.filter((p) => Number(p.total) > 0).map((p) => `- ${paymentSourceLabel(p.method, p.provider_name)}: ${rupiah(Number(p.total))}`),
    '',
    `Kas awal: ${rupiah(Number(shift.opening_cash ?? 0))}`,
    `Kas seharusnya: ${rupiah(Number(summary.expectedCash ?? 0))}`,
  ];
  if (summary.actualCash != null) {
    const diff = Number(summary.actualCash) - Number(summary.expectedCash ?? 0);
    lines.push(`Kas aktual: ${rupiah(Number(summary.actualCash))}`, `Selisih: ${diff === 0 ? rupiah(0) : `${diff > 0 ? '+' : '-'}${rupiah(Math.abs(diff))}`}`);
  }
  return lines.join('\n');
}
