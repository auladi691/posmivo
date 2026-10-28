import { beforeEach, describe, expect, it, vi } from 'vitest';
const storage = vi.hoisted(() => ({ getItem: vi.fn(), setItem: vi.fn() }));
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: storage,
}));
vi.mock('react-native', () => ({
  Platform: { OS: 'android' },
  PermissionsAndroid: {},
}));
vi.mock('expo-pos-printer', () => ({
  getBondedDevices: vi.fn(),
  isDirectPrinterAvailable: () => true,
  printBluetooth: vi.fn(),
  printLan: vi.fn(),
}));
import {
  defaultPrinterSettings,
  loadPrinterSettings,
  savePrinterSettings,
  validatePrinterSettings,
  printDirect,
} from './printer';
import { printBluetooth, printLan } from 'expo-pos-printer';
describe('three printer profiles', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(printBluetooth).mockReset().mockResolvedValue(true);
    vi.mocked(printLan).mockReset().mockResolvedValue(true);
  });
  const sharedSettings = () => ({
    ...defaultPrinterSettings,
    customer: {
      ...defaultPrinterSettings.customer,
      bluetoothAddress: 'AA:BB:CC:DD:EE:01',
    },
    bar: {
      ...defaultPrinterSettings.bar,
      bluetoothAddress: 'aa:bb:cc:dd:ee:01',
    },
    kitchen: { ...defaultPrinterSettings.kitchen, host: '192.168.1.60' },
  });
  it('allows customer and bar to share one Bluetooth device without merging their profiles', async () => {
    const value = sharedSettings();
    expect(() => validatePrinterSettings(value)).not.toThrow();
    const saved = await savePrinterSettings('outlet-shared', value);
    expect(saved.customer.bluetoothAddress.toUpperCase()).toBe(
      saved.bar.bluetoothAddress.toUpperCase(),
    );
    expect(saved.customer.name).not.toBe(saved.bar.name);
  });
  it('requires the same physical paper width on a shared device', () => {
    const value = sharedSettings();
    value.bar.paperWidth = 80;
    expect(() => validatePrinterSettings(value)).toThrow(
      'lebar kertas yang sama',
    );
  });
  it('serializes shared Bluetooth writes while the LAN printer can continue independently', async () => {
    let finish!: () => void, started!: () => void;
    const gate = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const entered = new Promise<void>((resolve) => {
      started = resolve;
    });
    vi.mocked(printBluetooth).mockImplementationOnce(async () => {
      started();
      await gate;
      return true;
    });
    const value = sharedSettings();
    const customer = printDirect(value.customer, [1]);
    await entered;
    const bar = printDirect(value.bar, [2]);
    await expect(printDirect(value.kitchen, [3])).resolves.toBe(true);
    expect(printBluetooth).toHaveBeenCalledTimes(1);
    finish();
    await Promise.all([customer, bar]);
    expect(vi.mocked(printBluetooth).mock.calls).toEqual([
      ['AA:BB:CC:DD:EE:01', [1]],
      ['AA:BB:CC:DD:EE:01', [2]],
    ]);
  });
  it('does not leave the shared connection blocked after one document fails', async () => {
    let finish!: () => void, started!: () => void;
    const gate = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const entered = new Promise<void>((resolve) => {
      started = resolve;
    });
    vi.mocked(printBluetooth).mockImplementationOnce(async () => {
      started();
      await gate;
      throw new Error('Disconnected');
    });
    const value = sharedSettings();
    const customer = printDirect(value.customer, [1]);
    const rejected = expect(customer).rejects.toThrow('Disconnected');
    await entered;
    const bar = printDirect(value.bar, [2]);
    expect(printBluetooth).toHaveBeenCalledTimes(1);
    finish();
    await rejected;
    await expect(bar).resolves.toBe(true);
  });
  it('restores the old staff LAN printer as kitchen without copying it into the Bluetooth bar', async () => {
    storage.getItem.mockResolvedValue(
      JSON.stringify({
        staff: {
          ...defaultPrinterSettings.staff,
          host: '192.168.1.60',
          paperWidth: 80,
        },
      }),
    );
    const value = await loadPrinterSettings('outlet-a');
    expect(value.kitchen.host).toBe('192.168.1.60');
    expect(value.kitchen.paperWidth).toBe(58);
    expect(value.bar.connection).toBe('bluetooth');
    expect(value.bar.bluetoothAddress).toBe('');
    expect(storage.getItem).toHaveBeenCalledWith('printer-settings-outlet-a');
  });
  it('keeps an explicit 80mm choice after the one-time 58mm defaults migration', async () => {
    storage.getItem.mockResolvedValue(
      JSON.stringify({
        paperDefaultsVersion: 2,
        kitchen: { host: '192.168.1.60', paperWidth: 80, copies: 1.5 },
      }),
    );
    const value = await loadPrinterSettings('calibration');
    expect(value.kitchen.paperWidth).toBe(80);
    expect(value.kitchen.charactersPerLine).toBe(42);
    expect(value.kitchen.feedLines).toBe(3);
    expect(value.kitchen.copies).toBe(1);
    const saved = await savePrinterSettings('calibration', {
      ...value,
      customer: { ...value.customer, charactersPerLine: 100, feedLines: 100 },
    });
    expect(saved.customer.charactersPerLine).toBe(32);
    expect(saved.customer.feedLines).toBe(10);
  });
  it('defaults every destination to 58mm and migrates paper only while keeping device addresses', async () => {
    for (const profile of Object.values(defaultPrinterSettings))
      expect(profile.paperWidth).toBe(58);
    const old = sharedSettings();
    old.kitchen.paperWidth = 80;
    storage.getItem.mockResolvedValue(JSON.stringify(old));
    const value = await loadPrinterSettings('migration');
    expect(
      Object.values(value).every(
        (profile) =>
          profile.paperWidth === 58 &&
          profile.charactersPerLine === 30 &&
          profile.feedLines === 7,
      ),
    ).toBe(true);
    expect(value.customer.bluetoothAddress).toBe(old.customer.bluetoothAddress);
    expect(value.kitchen.host).toBe(old.kitchen.host);
    const encoded = storage.setItem.mock.calls[0]![1];
    expect(JSON.parse(encoded).paperDefaultsVersion).toBe(2);
    storage.getItem.mockResolvedValue(encoded);
    storage.setItem.mockClear();
    await loadPrinterSettings('migration');
    expect(storage.setItem).not.toHaveBeenCalled();
  });
  it('allows one destination to be saved while the others are not yet selected', () => {
    const value = {
      ...defaultPrinterSettings,
      customer: {
        ...defaultPrinterSettings.customer,
        bluetoothAddress: 'AA:BB:CC:DD:EE:01',
      },
    };
    expect(() => validatePrinterSettings(value)).not.toThrow();
  });
  it('uses the address rather than the editable label to connect', async () => {
    const profile = { ...sharedSettings().customer, name: 'Kasir depan' };
    await printDirect(profile, [1, 2]);
    expect(printBluetooth).toHaveBeenCalledWith(
      profile.bluetoothAddress,
      [1, 2],
    );
  });
  it('persists the two Bluetooth endpoints and independent LAN endpoint per outlet', async () => {
    const value = {
      ...defaultPrinterSettings,
      customer: {
        ...defaultPrinterSettings.customer,
        bluetoothAddress: 'AA:BB:CC:DD:EE:01',
      },
      bar: {
        ...defaultPrinterSettings.bar,
        bluetoothAddress: 'AA:BB:CC:DD:EE:02',
      },
      kitchen: { ...defaultPrinterSettings.kitchen, host: '192.168.1.60' },
    };
    const saved = await savePrinterSettings('outlet-a', value);
    expect(saved.customer.bluetoothAddress).not.toBe(
      saved.bar.bluetoothAddress,
    );
    expect(saved.kitchen.host).toBe('192.168.1.60');
    expect(storage.setItem).toHaveBeenCalledWith(
      'printer-settings-outlet-a',
      expect.any(String),
    );
  });
});
