export type EscPosRow = Record<string, any>;
import {
  orderTypeLabel,
  printTargetLabels,
  type PrintTarget,
} from '@pos/contracts';
export type EscPosTarget = PrintTarget;
export type PaperWidth = 58 | 76 | 80 | 'custom';

// 76 mm is the common dot-matrix/impact roll (e.g. TM-U220): 40 columns in
// the default font. Custom lets the user enter any 24-64 columns for printers
// that do not match a preset (font B, 112 mm, etc.); it sends no cut command.
export const paperSpecs: Record<
  PaperWidth,
  { max: number; chars: number; feed: number; cut: boolean }
> = {
  58: { max: 32, chars: 30, feed: 7, cut: false },
  76: { max: 42, chars: 40, feed: 5, cut: true },
  80: { max: 48, chars: 42, feed: 3, cut: true },
  custom: { max: 64, chars: 32, feed: 5, cut: false },
};
export const paperSpec = (paperWidth: unknown) =>
  paperSpecs[paperWidth as PaperWidth] ?? paperSpecs[58];

const clean = (value: unknown) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[–—]/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[^\x20-\x7E\n]/g, '?');

function wrap(text: string, width: number) {
  const lines: string[] = [];
  for (const paragraph of clean(text).split('\n')) {
    let current = '';
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      if (!current) current = word;
      else if (`${current} ${word}`.length <= width)
        current = `${current} ${word}`;
      else {
        lines.push(current);
        current = word;
      }
      while (current.length > width) {
        lines.push(current.slice(0, width));
        current = current.slice(width);
      }
    }
    lines.push(current);
  }
  return lines.length ? lines : [''];
}

function pair(left: unknown, right: unknown, width: number) {
  const a = clean(left),
    b = clean(right);
  if (a.length + b.length + 1 <= width)
    return `${a}${' '.repeat(width - a.length - b.length)}${b}`;
  return [
    ...wrap(a, width),
    ...wrap(b, width).map((line) => line.padStart(width)),
  ].join('\n');
}

function money(value: unknown) {
  return `Rp ${Math.round(Number(value ?? 0)).toLocaleString('id-ID')}`;
}

function paymentLabel(payment: EscPosRow) {
  if (payment.method === 'cash') return 'Tunai';
  return payment.provider_name || (payment.method === 'edc' ? 'EDC' : 'QRIS');
}

function textBytes(text: string) {
  return [...clean(text)].map((character) => character.charCodeAt(0));
}

export function buildEscPosDocument(options: {
  target: EscPosTarget;
  paperWidth: PaperWidth;
  charactersPerLine?: number;
  feedLines?: number;
  job: EscPosRow;
  receipt?: EscPosRow;
}) {
  const spec = paperSpec(options.paperWidth);
  const width = Number.isInteger(options.charactersPerLine)
    ? Math.max(24, Math.min(spec.max, options.charactersPerLine!))
    : spec.chars;
  const feedLines = Number.isInteger(options.feedLines)
    ? Math.max(3, Math.min(10, options.feedLines!))
    : spec.feed;
  const bytes: number[] = [27, 64, 27, 97, 0];
  const add = (text = '') => bytes.push(...textBytes(`${text}\n`));
  const align = (value: 0 | 1 | 2) => bytes.push(27, 97, value);
  const bold = (enabled: boolean) => bytes.push(27, 69, enabled ? 1 : 0);
  const large = (enabled: boolean) => bytes.push(29, 33, enabled ? 17 : 0);
  const divider = () => add('-'.repeat(width));
  const payload = (options.job.payload ?? {}) as EscPosRow;

  if (options.job.kind === 'test') {
    align(1);
    bold(true);
    large(true);
    add('POSMIVO');
    large(false);
    add(
      options.target === 'customer'
        ? 'PRINTER PELANGGAN'
        : options.target === 'bar'
          ? 'PRINTER BAR'
          : options.target === 'kitchen'
            ? 'PRINTER DAPUR'
            : 'PRINTER STAF',
    );
    bold(false);
    divider();
    add(payload.message ?? 'Tes printer berhasil');
    align(0);
    if (payload.outletName) wrap(payload.outletName, width).forEach(add);
    if (payload.connection) add(`Koneksi: ${payload.connection}`);
    add(
      `Kertas: ${options.paperWidth === 'custom' ? 'kustom' : `${options.paperWidth} mm`}`,
    );
    add(`${width} karakter/baris`);
    add('1234567890'.repeat(7).slice(0, width));
    add(new Date(payload.createdAt ?? Date.now()).toLocaleString('id-ID'));
    align(1);
    add();
    add('Printer siap digunakan.');
  } else {
    const receipt = options.receipt;
    if (!receipt) throw new Error('Data pesanan untuk cetak tidak tersedia.');
    const order = receipt.order as EscPosRow;
    const settings = (order.receipt_settings ?? {}) as EscPosRow;
    const customer = options.target === 'customer';
    const title = customer
      ? order.status === 'open'
        ? settings.receiptBillTitle || 'TAGIHAN SEMENTARA'
        : settings.receiptPaidTitle || 'STRUK PEMBAYARAN'
      : settings[`${options.target}TicketTitle`] ||
        payload.title ||
        printTargetLabels[options.target].toUpperCase();
    const itemIds = new Set<string>(payload.itemIds ?? []);
    const items = (receipt.items as EscPosRow[]).filter(
      (item) => options.target === 'customer' || itemIds.has(item.id),
    );
    align(1);
    bold(true);
    large(true);
    wrap(customer ? settings.name : title, Math.floor(width / 2)).forEach(add);
    large(false);
    bold(false);
    if (customer) {
      if (settings.receiptHeader)
        wrap(settings.receiptHeader, width).forEach(add);
      if (settings.receiptShowAddress !== false) {
        if (order.outlet_name && order.outlet_name !== settings.name)
          wrap(order.outlet_name, width).forEach(add);
        if (settings.address) wrap(settings.address, width).forEach(add);
        if (settings.receiptPhone)
          wrap(settings.receiptPhone, width).forEach(add);
      }
    }
    divider();
    bold(true);
    add(order.order_number);
    bold(false);
    if (customer) {
      wrap(title, width).forEach(add);
      if (receipt.paymentReceipt)
        wrap(settings.splitReceiptTitle || 'BUKTI PEMBAYARAN', width).forEach(
          add,
        );
    }
    add(
      new Date(
        receipt.paymentReceipt?.paidAt ?? order.created_at,
      ).toLocaleString('id-ID'),
    );
    if (
      (customer ? settings.receiptShowCashier : settings.ticketShowCashier) !==
        false &&
      order.display_name
    )
      wrap(`Petugas: ${order.display_name}`, width).forEach(add);
    if (
      (customer
        ? settings.receiptShowOrderType
        : settings.ticketShowTableGuests) !== false
    ) {
      if (order.order_type === 'dine_in') {
        bold(true);
        add(`MEJA ${order.table_number} / ${order.guest_count} TAMU`);
        bold(false);
      } else add(orderTypeLabel(order.order_type).toUpperCase());
    }
    if (
      (customer
        ? settings.receiptShowCustomer
        : settings.ticketShowCustomer) !== false &&
      order.customer_name
    )
      wrap(`Pelanggan: ${order.customer_name}`, width).forEach(add);
    align(0);
    divider();
    for (const item of items) {
      const label = `${Number(item.quantity)}x ${item.product_name_snapshot}`;
      if (options.target !== 'customer') {
        bold(true);
        wrap(label, width).forEach(add);
        bold(false);
      } else add(pair(label, money(item.line_total), width));
      const modifiers = (item.modifiers ?? [])
        .map((modifier: EscPosRow) => modifier.name)
        .join(', ');
      if ((!customer || settings.receiptShowItemNotes !== false) && modifiers)
        wrap(`  + ${modifiers}`, width).forEach(add);
      if ((!customer || settings.receiptShowItemNotes !== false) && item.note) {
        bold(true);
        wrap(`  CATATAN: ${item.note}`, width).forEach(add);
        bold(false);
      }
    }
    if (!items.length)
      add(
        receipt.paymentReceipt
          ? receipt.paymentReceipt.note || 'Pembayaran sebagian tagihan'
          : 'Tidak ada item untuk tiket ini.',
      );
    if (
      (customer
        ? settings.receiptShowItemNotes
        : settings.ticketShowOrderNote) !== false &&
      order.note
    ) {
      divider();
      bold(true);
      wrap(`CATATAN PESANAN: ${order.note}`, width).forEach(add);
      bold(false);
    }
    if (options.target === 'customer') {
      divider();
      if (receipt.paymentReceipt) {
        const payment = receipt.paymentReceipt;
        add(
          pair(
            'Total tagihan saat bayar',
            money(payment.totalAtPayment),
            width,
          ),
        );
        if (Number(payment.paidBefore))
          add(pair('Dibayar sebelumnya', money(payment.paidBefore), width));
        bold(true);
        add(pair('PEMBAYARAN INI', money(payment.paidAmount), width));
        bold(false);
        if (settings.splitShowRemaining !== false)
          add(
            pair('Sisa saat pembayaran', money(payment.remainingAfter), width),
          );
      } else {
        add(pair('Subtotal', money(order.subtotal), width));
        if (Number(order.discount_total))
          add(
            pair(
              order.discount_label
                ? `Diskon ${order.discount_label}`
                : 'Diskon',
              `-${money(order.discount_total)}`,
              width,
            ),
          );
        if (Number(order.service_total))
          add(pair('Layanan', money(order.service_total), width));
        if (Number(order.tax_total))
          add(pair('Pajak', money(order.tax_total), width));
        bold(true);
        add(pair('TOTAL', money(order.grand_total), width));
        bold(false);
      }
      const payments = (receipt.payments ?? []) as EscPosRow[];
      for (const payment of settings.receiptShowPaymentBreakdown === false
        ? []
        : payments)
        add(
          pair(
            `${paymentLabel(payment)} diterima`,
            money(payment.tendered ?? payment.amount),
            width,
          ),
        );
      if (settings.receiptShowPaymentBreakdown !== false && payments.length)
        add(
          pair(
            'Kembalian',
            money(
              payments.reduce(
                (sum, payment) =>
                  sum +
                  Math.max(
                    0,
                    Number(payment.tendered ?? payment.amount) -
                      Number(payment.amount),
                  ),
                0,
              ),
            ),
            width,
          ),
        );
      divider();
      align(1);
      const footer =
        order.status === 'open'
          ? payments.length
            ? 'Tagihan ini baru dibayar sebagian.'
            : settings.receiptUnpaidFooter || 'Tagihan ini belum dibayar.'
          : settings.receiptFooter || 'Terima kasih. Sampai jumpa kembali.';
      wrap(footer, width).forEach(add);
    } else if (settings.ticketFooter) {
      divider();
      align(1);
      wrap(settings.ticketFooter, width).forEach(add);
    }
  }
  bytes.push(...Array<number>(feedLines).fill(10));
  if (spec.cut) bytes.push(29, 86, 66, 0);
  return bytes;
}
