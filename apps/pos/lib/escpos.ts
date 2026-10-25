export type EscPosRow = Record<string, any>;
export type EscPosTarget = 'customer' | 'staff';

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
  return `${a.slice(0, width)}\n${b.padStart(width).slice(-width)}`;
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
  job: EscPosRow;
  receipt?: EscPosRow;
}) {
  const width = options.paperWidth === 80 ? 42 : 32;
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
    add(options.target === 'customer' ? 'PRINTER PELANGGAN' : 'PRINTER STAF');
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
    add(
      options.target === 'staff'
        ? (payload.title ?? 'TIKET STAF')
        : settings.name,
    );
    large(false);
    bold(false);
    if (options.target === 'customer') {
      add(order.outlet_name);
      if (settings.address) wrap(settings.address, width).forEach(add);
    }
    divider();
    bold(true);
    add(order.order_number);
    bold(false);
    add(new Date(order.created_at).toLocaleString('id-ID'));
    if (order.order_type === 'dine_in') {
      bold(true);
      add(`MEJA ${order.table_number} / ${order.guest_count} TAMU`);
      bold(false);
    } else add('BAWA PULANG');
    if (order.customer_name) add(`Pelanggan: ${order.customer_name}`);
    align(0);
    divider();
    for (const item of items) {
      const label = `${Number(item.quantity)}x ${item.product_name_snapshot}`;
      if (options.target === 'staff') {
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
    if (!items.length) add('Tidak ada item untuk tiket ini.');
    if (order.note) {
      divider();
      bold(true);
      wrap(`CATATAN PESANAN: ${order.note}`, width).forEach(add);
      bold(false);
    }
    if (options.target === 'customer') {
      divider();
      add(pair('Subtotal', money(order.subtotal), width));
      if (Number(order.discount_total))
        add(
          pair(
            order.discount_label ? `Diskon ${order.discount_label}` : 'Diskon',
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
  bytes.push(10, 10, 10);
  if (options.paperWidth === 80) bytes.push(29, 86, 66, 0);
  return bytes;
}
