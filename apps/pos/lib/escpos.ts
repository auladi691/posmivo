export type EscPosRow = Record<string, any>;
import {
  orderTypeLabel,
  printTargetLabels,
  type PrintTarget,
} from '@pos/contracts';
export type EscPosTarget = PrintTarget;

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
  paperWidth: 58 | 80;
  charactersPerLine?: number;
  feedLines?: number;
  job: EscPosRow;
  receipt?: EscPosRow;
}) {
  const maximum = options.paperWidth === 80 ? 48 : 32;
  const width = Number.isInteger(options.charactersPerLine)
    ? Math.max(24, Math.min(maximum, options.charactersPerLine!))
    : options.paperWidth === 80
      ? 42
      : 30;
  const feedLines = Number.isInteger(options.feedLines)
    ? Math.max(3, Math.min(10, options.feedLines!))
    : options.paperWidth === 80
      ? 3
      : 7;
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
    add('HALMIT POS');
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
    add(new Date(payload.createdAt ?? Date.now()).toLocaleString('id-ID'));
    add();
    add('Printer siap digunakan.');
  } else {
    const receipt = options.receipt;
    if (!receipt) throw new Error('Data pesanan untuk cetak tidak tersedia.');
    const order = receipt.order as EscPosRow;
    const settings = (order.receipt_settings ?? {}) as EscPosRow;
    const itemIds = new Set<string>(payload.itemIds ?? []);
    const items = (receipt.items as EscPosRow[]).filter(
      (item) => options.target === 'customer' || itemIds.has(item.id),
    );
    align(1);
    bold(true);
    large(true);
    wrap(
      options.target !== 'customer'
        ? (payload.title ?? printTargetLabels[options.target].toUpperCase())
        : settings.name,
      Math.floor(width / 2),
    ).forEach(add);
    large(false);
    bold(false);
    if (options.target === 'customer') {
      if (order.outlet_name && order.outlet_name !== settings.name)
        wrap(order.outlet_name, width).forEach(add);
      if (settings.address) wrap(settings.address, width).forEach(add);
    }
    divider();
    bold(true);
    add(order.order_number);
    bold(false);
    if (options.target === 'customer' && receipt.paymentReceipt)
      add('BUKTI PEMBAYARAN');
    add(
      new Date(
        receipt.paymentReceipt?.paidAt ?? order.created_at,
      ).toLocaleString('id-ID'),
    );
    if (order.order_type === 'dine_in') {
      bold(true);
      add(`MEJA ${order.table_number} / ${order.guest_count} TAMU`);
      bold(false);
    } else add(orderTypeLabel(order.order_type).toUpperCase());
    if (order.customer_name)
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
      if (modifiers) wrap(`  + ${modifiers}`, width).forEach(add);
      if (item.note) {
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
    if (order.note) {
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
        add(pair('Sisa saat pembayaran', money(payment.remainingAfter), width));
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
      for (const payment of payments)
        add(
          pair(
            `${paymentLabel(payment)} diterima`,
            money(payment.tendered ?? payment.amount),
            width,
          ),
        );
      if (payments.length)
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
      wrap(settings.receiptFooter ?? 'Terima kasih.', width).forEach(add);
    }
  }
  bytes.push(...Array<number>(feedLines).fill(10));
  if (options.paperWidth === 80) bytes.push(29, 86, 66, 0);
  return bytes;
}
