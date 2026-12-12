import { describe, expect, it } from 'vitest';
import { buildEscPosDocument } from './escpos';

function templateReceipt(settings: Record<string, unknown> = {}) {
  return {
    order: {
      status: 'paid',
      order_number: 'TEMPLATE-01',
      created_at: '2026-11-10T00:00:00Z',
      order_type: 'dine_in',
      table_number: '07',
      guest_count: 4,
      display_name: 'Petugas Uji',
      customer_name: 'Pelanggan Uji',
      outlet_name: 'Cabang Uji',
      note: 'Catatan pesanan uji',
      subtotal: 20000,
      grand_total: 20000,
      receipt_settings: {
        name: 'KEDAI UJI',
        address: 'Alamat uji',
        receiptPhone: 'Telepon uji',
        ...settings,
      } as Record<string, unknown>,
    },
    items: [
      {
        id: 'item',
        quantity: 1,
        product_name_snapshot: 'Menu uji',
        line_total: 20000,
        modifiers: [{ name: 'Tambahan uji' }],
        note: 'Catatan item uji',
      },
    ],
    payments: [{ method: 'cash', amount: 20000, tendered: 25000 }],
  };
}

function templateText(
  receipt: Record<string, any>,
  target: 'customer' | 'staff' | 'bar' | 'kitchen' = 'customer',
) {
  return String.fromCharCode(
    ...buildEscPosDocument({
      target,
      paperWidth: 80,
      job: {
        kind: 'receipt',
        payload: { itemIds: ['item'], title: 'Judul job lama' },
      },
      receipt,
    }),
  );
}

describe('template cetak thermal', () => {
  it('uses the saved header, contact, paid title and footer', () => {
    const text = templateText(
      templateReceipt({
        receiptHeader: 'Header kustom',
        receiptPaidTitle: 'LUNAS KUSTOM',
        receiptFooter: 'Footer kustom',
      }),
    );
    for (const value of [
      'Header kustom',
      'Telepon uji',
      'LUNAS KUSTOM',
      'Footer kustom',
      'Petugas Uji',
    ])
      expect(text).toContain(value);
  });

  it.each([
    ['receiptShowAddress', ['Alamat uji', 'Cabang Uji', 'Telepon uji']],
    ['receiptShowCashier', ['Petugas Uji']],
    ['receiptShowCustomer', ['Pelanggan Uji']],
    ['receiptShowOrderType', ['MEJA 07', '4 TAMU']],
    [
      'receiptShowItemNotes',
      ['Tambahan uji', 'Catatan item uji', 'Catatan pesanan uji'],
    ],
    [
      'receiptShowPaymentBreakdown',
      ['Tunai diterima', 'Kembalian', 'Rp 25.000', 'Rp 5.000'],
    ],
  ] as const)(
    'honors %s without hiding the total or purchased items',
    (key, hidden) => {
      const text = templateText(templateReceipt({ [key]: false }));
      for (const value of hidden) expect(text).not.toContain(value);
      expect(text).toContain('Menu uji');
      expect(text).toContain('TOTAL');
      expect(text).toContain('Rp 20.000');
    },
  );

  it('uses the unpaid template and distinguishes partial payments', () => {
    const receipt = templateReceipt({
      receiptBillTitle: 'TAGIHAN KUSTOM',
      receiptUnpaidFooter: 'Bayar di kasir',
      receiptFooter: 'Footer lunas',
    });
    receipt.order.status = 'open';
    receipt.payments = [];
    const unpaid = templateText(receipt);
    expect(unpaid).toContain('TAGIHAN KUSTOM');
    expect(unpaid).toContain('Bayar di kasir');
    expect(unpaid).not.toContain('Footer lunas');
    receipt.payments = [{ method: 'cash', amount: 10000, tendered: 10000 }];
    expect(templateText(receipt)).toContain(
      'Tagihan ini baru dibayar sebagian.',
    );
  });

  it('customizes partial-payment titles and hides remaining balance only when requested', () => {
    const receipt = {
      ...templateReceipt({
        splitReceiptTitle: 'CICILAN KUSTOM',
        splitShowRemaining: false,
      }),
      paymentReceipt: {
        paidAt: '2026-11-10T00:00:00Z',
        paidAmount: 10000,
        totalAtPayment: 20000,
        remainingAfter: 10000,
      },
    };
    const text = templateText(receipt);
    expect(text).toContain('CICILAN KUSTOM');
    expect(text).toContain('PEMBAYARAN INI');
    expect(text).not.toContain('Sisa saat pembayaran');
    receipt.order.receipt_settings.splitShowRemaining = true;
    expect(templateText(receipt)).toContain('Sisa saat pembayaran');
  });

  it.each(['staff', 'bar', 'kitchen'] as const)(
    'uses snapshot titles and production settings for %s tickets',
    (target) => {
      const receipt = templateReceipt({
        [`${target}TicketTitle`]: 'PRODUKSI KUSTOM',
        ticketFooter: 'Footer produksi',
        ticketShowCashier: false,
        ticketShowCustomer: false,
        ticketShowTableGuests: false,
        ticketShowOrderNote: false,
        receiptShowItemNotes: false,
      });
      const text = templateText(receipt, target);
      expect(text).toContain('PRODUKSI KUSTOM');
      expect(text).toContain('Footer produksi');
      expect(text).toContain('Tambahan uji');
      expect(text).toContain('Catatan item uji');
      for (const value of [
        'Judul job lama',
        'Petugas Uji',
        'Pelanggan Uji',
        'MEJA 07',
        'Catatan pesanan uji',
        'TOTAL',
        'Rp',
      ])
        expect(text).not.toContain(value);
      const defaults = templateText(templateReceipt(), target);
      expect(defaults).toContain('Petugas Uji');
      expect(defaults).toContain('Pelanggan Uji');
      expect(defaults).toContain('MEJA 07');
      expect(defaults).toContain('Catatan pesanan uji');
    },
  );
});

describe('dokumen ESC/POS', () => {
  it.each(['gofood', 'grabfood'])(
    'marks customer, bar and kitchen tickets as %s',
    (channel) => {
      for (const target of ['customer', 'bar', 'kitchen'] as const) {
        const bytes = buildEscPosDocument({
          target,
          paperWidth: 58,
          job: { kind: 'receipt' },
          receipt: {
            order: {
              order_type: channel,
              order_number: 'K-ONLINE',
              created_at: '2026-11-02T12:00:00Z',
              grand_total: 10000,
              receipt_settings: { name: 'POSMIVO' },
            },
            items: [
              {
                quantity: 1,
                product_name_snapshot: 'Test menu',
                line_total: 10000,
              },
            ],
            payments: [
              {
                method: channel,
                provider_name: channel === 'gofood' ? 'GoFood' : 'GrabFood',
                amount: 10000,
                tendered: 10000,
              },
            ],
          },
        });
        const text = String.fromCharCode(...bytes);
        expect(text).toContain(channel.toUpperCase());
        expect(text).not.toContain('BAWA PULANG');
      }
    },
  );
  it('prints a partial payment with its own amount and remaining balance', () => {
    const bytes = buildEscPosDocument({
      target: 'customer',
      paperWidth: 58,
      job: { kind: 'receipt' },
      receipt: {
        order: {
          order_number: 'M-01',
          created_at: '2026-10-29T00:00:00Z',
          grand_total: 50000,
          receipt_settings: { name: 'POSMIVO' },
        },
        items: [],
        payments: [{ method: 'cash', amount: 20000, tendered: 20000 }],
        paymentReceipt: {
          paidAt: '2026-10-29T00:00:00Z',
          paidAmount: 20000,
          paidBefore: 0,
          totalAtPayment: 50000,
          remainingAfter: 30000,
          note: 'Bagi nominal',
        },
      },
    });
    const text = String.fromCharCode(...bytes);
    expect(text).toContain('BUKTI PEMBAYARAN');
    expect(text).toContain('PEMBAYARAN INI');
    expect(text).toContain('Rp 20.000');
    expect(text).toContain('Rp 30.000');
    expect(bytes).not.toContain(12);
  });
  it('preserves long menu names and full amounts instead of truncating the left or right column', () => {
    const bytes = buildEscPosDocument({
      target: 'customer',
      paperWidth: 58,
      charactersPerLine: 24,
      feedLines: 10,
      job: { kind: 'receipt' },
      receipt: {
        order: {
          order_number: 'K-01',
          created_at: '2026-10-28T00:00:00Z',
          receipt_settings: { name: 'POSMIVO' },
          subtotal: 1234567890,
          grand_total: 1234567890,
        },
        items: [
          {
            quantity: 1,
            product_name_snapshot:
              'Signature Caramel Coffee Extra Large With Oat Milk',
            line_total: 1234567890,
          },
        ],
        payments: [],
      },
    });
    const text = String.fromCharCode(...bytes);
    expect(text.replace(/\s+/g, ' ')).toContain(
      '1x Signature Caramel Coffee Extra Large With Oat Milk',
    );
    expect(text).toContain('Rp 1.234.567.890');
    expect(bytes.slice(-10)).toEqual(Array(10).fill(10));
    expect(bytes).not.toContain(12);
  });
  it.each([58, 80] as const)(
    'keeps a long customer receipt continuous on %s mm paper',
    (paperWidth) => {
      const bytes = buildEscPosDocument({
        target: 'customer',
        paperWidth,
        job: { kind: 'receipt', payload: {} },
        receipt: {
          order: {
            order_number: 'LONG-01',
            created_at: '2026-10-28T00:00:00Z',
            order_type: 'takeaway',
            subtotal: 500000,
            grand_total: 500000,
            receipt_settings: { name: 'POSMIVO', receiptFooter: 'AKHIR STRUK' },
          },
          items: Array.from({ length: 50 }, (_, index) => ({
            id: `item-${index}`,
            quantity: 1,
            product_name_snapshot: `Menu ${index + 1}`,
            line_total: 10000,
          })),
          payments: [{ method: 'cash', amount: 500000, tendered: 500000 }],
        },
      });
      const positions = (command: number[]) =>
        bytes.flatMap((_, index) =>
          command.every((byte, offset) => bytes[index + offset] === byte)
            ? [index]
            : [],
        );
      expect(positions([27, 64])).toEqual([0]);
      expect(positions([29, 86])).toEqual(
        paperWidth === 80 ? [bytes.length - 4] : [],
      );
      expect(bytes).not.toContain(12);
      const text = String.fromCharCode(...bytes);
      for (let index = 1; index <= 50; index++)
        expect(text).toContain(`1x Menu ${index}`);
      expect(text).toContain('AKHIR STRUK');
    },
  );
  it.each(['bar', 'kitchen'] as const)(
    'prints only assigned %s items without payment amounts',
    (target) => {
      const output = buildEscPosDocument({
        target,
        paperWidth: target === 'bar' ? 58 : 80,
        job: { kind: 'ticket', payload: { itemIds: ['assigned'] } },
        receipt: {
          order: {
            order_number: 'M-01',
            created_at: '2026-10-28T00:00:00Z',
            order_type: 'dine_in',
            table_number: '5',
            guest_count: 2,
            customer_name: 'UAT',
            grand_total: 60000,
            receipt_settings: {},
          },
          items: [
            {
              id: 'assigned',
              product_name_snapshot: 'Assigned menu',
              quantity: 1,
              note: 'No sugar',
              line_total: 30000,
            },
            {
              id: 'other',
              product_name_snapshot: 'Other station',
              quantity: 1,
              line_total: 30000,
            },
          ],
        },
      });
      const text = String.fromCharCode(...output);
      expect(text).toContain(target === 'bar' ? 'TIKET BAR' : 'TIKET DAPUR');
      expect(text).toContain('Assigned menu');
      expect(text).toContain('No sugar');
      expect(text).toContain('MEJA 5');
      expect(text).not.toContain('Other station');
      expect(text).not.toContain('Rp');
      expect(text).not.toContain('TOTAL');
    },
  );
  it('membuat tiket staf hanya untuk item yang ditugaskan', () => {
    const bytes = buildEscPosDocument({
      target: 'staff',
      paperWidth: 80,
      job: {
        kind: 'ticket',
        payload: { itemIds: ['item-2'], title: 'TIKET BARISTA' },
      },
      receipt: {
        order: {
          order_number: 'K-001',
          created_at: '2026-10-25T00:00:00.000Z',
          order_type: 'takeaway',
          note: '',
          receipt_settings: {},
        },
        items: [
          { id: 'item-1', quantity: 1, product_name_snapshot: 'Americano' },
          {
            id: 'item-2',
            quantity: 2,
            product_name_snapshot: 'Blue Lemonade',
            note: 'Es sedikit',
            modifiers: [],
          },
        ],
      },
    });
    const text = String.fromCharCode(...bytes);
    expect(text).toContain('Blue Lemonade');
    expect(text).toContain('CATATAN: Es sedikit');
    expect(text).not.toContain('Americano');
  });

  it('mencetak seluruh tender pembayaran campuran pada struk pelanggan', () => {
    const bytes = buildEscPosDocument({
      target: 'customer',
      paperWidth: 58,
      job: { kind: 'receipt', payload: {} },
      receipt: {
        order: {
          order_number: 'K-002',
          created_at: '2026-10-25T00:00:00.000Z',
          order_type: 'takeaway',
          subtotal: 100_000,
          discount_total: 0,
          service_total: 0,
          tax_total: 0,
          grand_total: 100_000,
          receipt_settings: { name: 'POSMIVO', receiptFooter: 'Terima kasih.' },
          outlet_name: 'Posmivo Coffee & Resto',
        },
        items: [
          {
            id: 'item-1',
            quantity: 1,
            product_name_snapshot: 'Paket kopi',
            line_total: 100_000,
            modifiers: [],
          },
        ],
        payments: [
          { method: 'cash', amount: 40_000, tendered: 50_000 },
          {
            method: 'qris_static',
            provider_name: 'QRIS GoPay',
            amount: 60_000,
            tendered: 60_000,
          },
        ],
      },
    });
    const text = String.fromCharCode(...bytes);
    expect(text).toContain('Tunai diterima');
    expect(text).toContain('QRIS GoPay diterima');
    expect(text).toContain('Kembalian');
    expect(text).toContain('Rp 10.000');
  });

  it('membuat dokumen tes printer lengkap dengan header dan status siap', () => {
    const bytes = buildEscPosDocument({
      target: 'customer',
      paperWidth: 58,
      job: {
        kind: 'test',
        payload: {
          message: 'Tes koneksi printer struk',
          createdAt: '2026-10-26T14:00:00.000Z',
        },
      },
    });
    const text = String.fromCharCode(...bytes);
    expect(text).toContain('POSMIVO');
    expect(text).toContain('PRINTER PELANGGAN');
    expect(text).toContain('Tes koneksi printer struk');
    expect(text).toContain('Printer siap digunakan.');
  });

  it('menambahkan pemotong kertas (paper cut) pada kertas 80 mm', () => {
    const bytes80 = buildEscPosDocument({
      target: 'staff',
      paperWidth: 80,
      job: { kind: 'test', payload: {} },
    });
    // GS V 66 0 (29, 86, 66, 0) is the partial cut command
    expect(bytes80.slice(-4)).toEqual([29, 86, 66, 0]);

    const bytes58 = buildEscPosDocument({
      target: 'customer',
      paperWidth: 58,
      job: { kind: 'test', payload: {} },
    });
    // 58 mm does not have auto-cutter command
    expect(bytes58.slice(-4)).not.toEqual([29, 86, 66, 0]);
  });

  it('mencetak informasi meja dan tamu untuk pesanan dine-in', () => {
    const bytes = buildEscPosDocument({
      target: 'customer',
      paperWidth: 58,
      job: { kind: 'receipt', payload: {} },
      receipt: {
        order: {
          order_number: 'D-014',
          created_at: '2026-10-26T14:30:00.000Z',
          order_type: 'dine_in',
          table_number: '07',
          guest_count: 4,
          subtotal: 50_000,
          grand_total: 50_000,
          receipt_settings: { name: 'POSMIVO' },
        },
        items: [
          {
            id: 'item-1',
            quantity: 2,
            product_name_snapshot: 'Kopi Susu Posmivo',
            line_total: 50_000,
            modifiers: [],
          },
        ],
        payments: [{ method: 'cash', amount: 50_000, tendered: 50_000 }],
      },
    });
    const text = String.fromCharCode(...bytes);
    expect(text).toContain('MEJA 07 / 4 TAMU');
  });
  it('membungkus baris sesuai lebar 76 mm dan karakter kustom', () => {
    const longest = (paperWidth: 76 | 'custom', charactersPerLine?: number) =>
      Math.max(
        ...String.fromCharCode(
          ...buildEscPosDocument({
            target: 'customer',
            paperWidth,
            charactersPerLine,
            job: { kind: 'test', payload: {} },
          }),
        )
          .replace(/[\x00-\x09\x0b-\x1f]/g, '')
          .split('\n')
          .map((line) => line.replace(/^[@a!EV]+/, '').length),
      );
    expect(longest(76)).toBe(40);
    expect(longest('custom', 56)).toBe(56);
    expect(longest('custom', 100)).toBe(64);
  });

  it('mencetak halaman tes berisi outlet, koneksi, kertas, penggaris, dan tanggal', () => {
    const text = String.fromCharCode(
      ...buildEscPosDocument({
        target: 'kitchen',
        paperWidth: 'custom',
        charactersPerLine: 36,
        job: {
          kind: 'test',
          payload: {
            outletName: 'Kedai Uji',
            connection: 'USB',
            createdAt: '2026-12-11T03:00:00.000Z',
          },
        },
      }),
    );
    expect(text).toContain('Kedai Uji');
    expect(text).toContain('Koneksi: USB');
    expect(text).toContain('Kertas: kustom');
    expect(text).toContain('36 karakter/baris');
    expect(text).toContain('1234567890'.repeat(4).slice(0, 36) + '\n');
    expect(text).toContain('2026');
  });
});
