import { describe, expect, it } from 'vitest';
import {
  buildAutomaticPrintJobs,
  requireStationPrintSchema,
  supportsPaymentReceipts,
} from './modules/printing.js';
import type { Sql } from '@pos/database';

const settings = {
  customerAutoPrint: true,
  staffAutoPrint: true,
  staffTicketTitle: 'TIKET DAPUR / BARISTA',
};

describe('antrean cetak otomatis', () => {
  it('only sends payment-specific receipts to compatible APK versions', () => {
    expect(supportsPaymentReceipts('0.2.4')).toBe(false);
    expect(supportsPaymentReceipts('test')).toBe(false);
    expect(supportsPaymentReceipts('0.2.5')).toBe(true);
    expect(supportsPaymentReceipts('0.3.0')).toBe(true);
    expect(supportsPaymentReceipts('1.0.0')).toBe(true);
  });
  it('rejects activation with an actionable conflict when the station migration is missing', async () => {
    const oldDatabase = (async () => [
      { definition: "CHECK (target IN ('customer', 'staff'))" },
    ]) as unknown as Sql;
    await expect(requireStationPrintSchema(oldDatabase)).rejects.toMatchObject({
      statusCode: 409,
    });
  });
  const stationSettings = {
    ...settings,
    productionPrintMode: 'stations' as const,
    barAutoPrint: true,
    kitchenAutoPrint: true,
    barCategoryIds: ['drinks'],
    kitchenCategoryIds: ['food'],
  };
  it('routes drinks and food to distinct tickets while the customer receives the whole receipt', () => {
    const jobs = buildAutomaticPrintJobs({
      orderId: 'order-1',
      orderNumber: 'M-01',
      settings: stationSettings,
      customer: true,
      staffItemIds: ['drink', 'food', 'unmapped', 'drink'],
      productionItems: [
        { id: 'drink', categoryId: 'drinks' },
        { id: 'food', categoryId: 'food' },
        { id: 'unmapped', categoryId: 'other' },
      ],
    });
    expect(jobs.map((job) => job.target)).toEqual([
      'customer',
      'bar',
      'kitchen',
    ]);
    expect(jobs[1]!.payload.itemIds).toEqual(['drink']);
    expect(jobs[2]!.payload.itemIds).toEqual(['food']);
    expect(jobs[0]!.payload.itemIds).toBeUndefined();
    expect(new Set(jobs.map((job) => job.idempotencyKey)).size).toBe(3);
  });
  it('does not reprint previous rounds or create an empty production ticket', () => {
    const jobs = buildAutomaticPrintJobs({
      orderId: 'order-1',
      orderNumber: 'M-01',
      settings: stationSettings,
      staffItemIds: ['new-drink'],
      productionItems: [
        { id: 'old-food', categoryId: 'food' },
        { id: 'new-drink', categoryId: 'drinks' },
      ],
    });
    expect(jobs).toHaveLength(1);
    expect(jobs[0]!.payload.itemIds).toEqual(['new-drink']);
    expect(jobs[0]!.target).toBe('bar');
  });
  it('never sends every menu to an unconfigured or disabled station', () => {
    expect(
      buildAutomaticPrintJobs({
        orderId: 'order-1',
        orderNumber: 'M-01',
        settings: {
          ...stationSettings,
          barAutoPrint: false,
          kitchenCategoryIds: [],
        },
        staffItemIds: ['drink', 'food'],
        productionItems: [
          { id: 'drink', categoryId: 'drinks' },
          { id: 'food', categoryId: 'food' },
        ],
      }),
    ).toEqual([]);
  });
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
