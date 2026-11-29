import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const driver = vi.hoisted(() => ({
  build: vi.fn(() => [27, 64]),
  send: vi.fn(),
}));
vi.mock('@react-native-async-storage/async-storage', () => ({ default: {} }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'test-request' }));
vi.mock('expo-pos-printer', () => ({ hardwareKey: () => '' }));
vi.mock('react-native', () => ({ Platform: { OS: 'android', constants: {} } }));
vi.mock('./printer', () => ({
  buildEscPosDocument: driver.build,
  printDirect: driver.send,
  directPrintingAvailable: () => true,
  loadPrinterSettings: vi.fn(),
  printerState: vi.fn(),
}));
import { hashUuid, printDocument } from './print-agent';
import type { PrinterSettings } from './printer';
const profile = {
  enabled: true,
  connection: 'bluetooth' as const,
  paperWidth: 58 as const,
  bluetoothAddress: 'AA:BB:CC:DD:EE:01',
  host: '',
  port: 9100,
  copies: 1,
  categoryIds: [],
};
const settings: PrinterSettings = {
  customer: { ...profile, name: 'Customer' },
  staff: { ...profile, name: 'Legacy' },
  bar: { ...profile, name: 'Bar', bluetoothAddress: 'AA:BB:CC:DD:EE:02' },
  kitchen: {
    ...profile,
    name: 'Kitchen',
    connection: 'lan',
    paperWidth: 80,
    host: '192.168.1.60',
  },
};
const receipt = {
  order: {
    receipt_settings: {
      barCategoryIds: ['drinks'],
      kitchenCategoryIds: ['food'],
    },
  },
  items: [
    { id: 'drink', category_id: 'drinks' },
    { id: 'meal', category_id: 'food' },
  ],
};
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(JSON.stringify(receipt))),
  );
});
afterEach(() => vi.unstubAllGlobals());
describe('station print dispatch', () => {
  it('keeps the customer receipt and drink-only ticket separate on one Bluetooth device', async () => {
    const shared = {
      ...settings,
      bar: {
        ...settings.bar,
        bluetoothAddress: settings.customer.bluetoothAddress,
      },
    };
    await printDocument(shared, 'customer', {
      kind: 'receipt',
      order_id: 'order',
      payload: {},
    });
    await printDocument(shared, 'bar', {
      kind: 'ticket',
      order_id: 'order',
      payload: { itemIds: ['drink'] },
    });
    expect(
      driver.send.mock.calls.map(
        ([destination]) => destination.bluetoothAddress,
      ),
    ).toEqual([
      settings.customer.bluetoothAddress,
      settings.customer.bluetoothAddress,
    ]);
    expect(driver.build).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        target: 'customer',
        receipt: expect.objectContaining({ items: receipt.items }),
      }),
    );
    expect(driver.build).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        target: 'bar',
        job: expect.objectContaining({
          payload: expect.objectContaining({ itemIds: ['drink'] }),
        }),
      }),
    );
  });
  it('sends the bar job to its own Bluetooth endpoint with the server item selection', async () => {
    await printDocument(settings, 'bar', {
      kind: 'ticket',
      order_id: 'order',
      payload: { itemIds: ['drink'], title: 'TIKET BAR' },
    });
    expect(driver.send).toHaveBeenCalledWith(settings.bar, [27, 64]);
    expect(driver.build).toHaveBeenCalledWith(
      expect.objectContaining({
        target: 'bar',
        job: expect.objectContaining({
          payload: expect.objectContaining({ itemIds: ['drink'] }),
        }),
      }),
    );
  });
  it('limits a manual kitchen reprint to food categories and uses the LAN endpoint', async () => {
    await printDocument(settings, 'kitchen', {
      kind: 'ticket',
      order_id: 'order',
      payload: {},
    });
    expect(driver.send).toHaveBeenCalledWith(settings.kitchen, [27, 64]);
    expect(driver.build).toHaveBeenCalledWith(
      expect.objectContaining({
        job: expect.objectContaining({
          payload: expect.objectContaining({
            itemIds: ['meal'],
            title: 'TIKET DAPUR',
          }),
        }),
      }),
    );
  });
  it('treats a later copy failure as uncertain when the first copy already left the tablet', async () => {
    driver.send
      .mockResolvedValueOnce(true)
      .mockRejectedValueOnce(
        Object.assign(new Error('unreachable'), { deliveryState: 'not_sent' }),
      );
    await expect(
      printDocument(
        { ...settings, customer: { ...settings.customer, copies: 2 } },
        'customer',
        { kind: 'receipt', order_id: 'order' },
      ),
    ).rejects.toMatchObject({ deliveryState: 'unknown' });
    expect(driver.send).toHaveBeenCalledTimes(2);
  });
  it('does not print all menu items when station categories are missing', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({ ...receipt, order: { receipt_settings: {} } }),
          ),
      ),
    );
    await expect(
      printDocument(settings, 'bar', { kind: 'ticket', order_id: 'order' }),
    ).rejects.toThrow('Tidak ada menu');
    expect(driver.send).not.toHaveBeenCalled();
  });
  it('can reprint an older receipt using current category routing without altering its financial snapshot', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              ...receipt,
              order: { receipt_settings: { name: 'Original receipt' } },
              printRouting: { kitchenCategoryIds: ['food'] },
            }),
          ),
      ),
    );
    await printDocument(settings, 'kitchen', {
      kind: 'ticket',
      order_id: 'old-order',
    });
    expect(driver.build).toHaveBeenCalledWith(
      expect.objectContaining({
        job: expect.objectContaining({
          payload: expect.objectContaining({ itemIds: ['meal'] }),
        }),
      }),
    );
    expect(driver.send).toHaveBeenCalledWith(settings.kitchen, [27, 64]);
  });
});

describe('hashUuid', () => {
  it('turns one hardware digest into the same valid UUID every time', () => {
    const digest = 'a'.repeat(64);
    expect(hashUuid(digest)).toBe(hashUuid(digest));
    expect(hashUuid(digest)).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });
});
