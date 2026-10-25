import { describe, expect, it } from 'vitest';
import { buildAutomaticPrintJobs } from './modules/printing.js';

const settings = {
  customerAutoPrint: true,
  staffAutoPrint: true,
  staffTicketTitle: 'TIKET DAPUR / BARISTA',
};

describe('antrean cetak otomatis', () => {
  it('membuat struk pelanggan dan tiket staf dengan kunci stabil', () => {
    expect(
      buildAutomaticPrintJobs({
        orderId: 'order-1',
        orderNumber: 'K-001',
        settings,
        customer: true,
        staffItemIds: ['item-2', 'item-1', 'item-1'],
      }),
    ).toEqual([
      {
        target: 'customer',
        kind: 'receipt',
        idempotencyKey: 'customer:order-1:paid',
        payload: { orderId: 'order-1', orderNumber: 'K-001' },
      },
      {
        target: 'staff',
        kind: 'ticket',
        idempotencyKey: 'staff:order-1:item-1,item-2',
        payload: {
          orderId: 'order-1',
          orderNumber: 'K-001',
          itemIds: ['item-1', 'item-2'],
          title: 'TIKET DAPUR / BARISTA',
        },
      },
    ]);
  });

  it('tidak membuat tugas untuk tujuan yang nonaktif', () => {
    expect(
      buildAutomaticPrintJobs({
        orderId: 'order-1',
        orderNumber: 'K-001',
        settings: { ...settings, customerAutoPrint: false },
        customer: true,
      }),
    ).toEqual([]);
  });
});
