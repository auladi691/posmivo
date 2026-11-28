import AsyncStorage from '@react-native-async-storage/async-storage';
import { PermissionsAndroid, Platform } from 'react-native';
import {
  printerStations,
  printTargetLabels,
  type PrintTarget,
} from '@pos/contracts';
import { printerConnectionKey, serializePrinterWrite } from './printer-queue';
import {
  getBondedDevices,
  isDirectPrinterAvailable,
  printBluetooth,
  printLan,
  type BondedPrinter,
} from 'expo-pos-printer';
export { buildEscPosDocument } from './escpos';

export type PrinterTarget = PrintTarget;
export type PrinterConnection = 'bluetooth' | 'lan' | 'system';
export type PrinterProfile = {
  enabled: boolean;
  name: string;
  connection: PrinterConnection;
  paperWidth: 58 | 80;
  bluetoothAddress: string;
  host: string;
  port: number;
  copies: number;
  categoryIds: string[];
  charactersPerLine?: number;
  feedLines?: number;
};
export type PrinterSettings = Record<PrinterTarget, PrinterProfile>;

export function validatePrinterSettings(settings: PrinterSettings) {
  const paperWidths = new Map<string, number>();
  for (const target of printerStations) {
    const profile = settings[target];
    if (!profile.enabled) continue;
    const label = printTargetLabels[target];
    if (
      (profile.connection === 'bluetooth' &&
        !profile.bluetoothAddress.trim()) ||
      (profile.connection === 'lan' && !profile.host.trim())
    )
      continue;
    if (
      profile.connection === 'lan' &&
      (!Number.isInteger(profile.port) ||
        profile.port < 1 ||
        profile.port > 65535)
    )
      throw new Error(`Port printer ${label} harus 1 sampai 65535.`);
    const connection = printerConnectionKey(profile);
    if (
      paperWidths.has(connection) &&
      paperWidths.get(connection) !== profile.paperWidth
    )
      throw new Error(
        'Tujuan yang memakai printer yang sama harus menggunakan lebar kertas yang sama.',
      );
    paperWidths.set(connection, profile.paperWidth);
  }
}

export const defaultPrinterSettings: PrinterSettings = {
  customer: {
    enabled: true,
    name: 'Printer pelanggan',
    connection: 'bluetooth',
    paperWidth: 58,
    bluetoothAddress: '',
    host: '',
    port: 9100,
    copies: 1,
    categoryIds: [],
  },
  staff: {
    enabled: true,
    name: 'Printer staf',
    connection: 'lan',
    paperWidth: 58,
    bluetoothAddress: '',
    host: '',
    port: 9100,
    copies: 1,
    categoryIds: [],
  },
  bar: {
    enabled: true,
    name: 'Printer bar',
    connection: 'bluetooth',
    paperWidth: 58,
    bluetoothAddress: '',
    host: '',
    port: 9100,
    copies: 1,
    categoryIds: [],
  },
  kitchen: {
    enabled: true,
    name: 'Printer dapur',
    connection: 'lan',
    paperWidth: 58,
    bluetoothAddress: '',
    host: '',
    port: 9100,
    copies: 1,
    categoryIds: [],
  },
};

const storageKey = (outletId: string) => `printer-settings-${outletId}`;

function validProfile(
  value: unknown,
  fallback: PrinterProfile,
): PrinterProfile {
  const profile = (value ?? {}) as Partial<PrinterProfile>;
  const paperWidth =
    profile.paperWidth === 80
      ? 80
      : profile.paperWidth === 58
        ? 58
        : fallback.paperWidth;
  return {
    enabled:
      typeof profile.enabled === 'boolean' ? profile.enabled : fallback.enabled,
    name: String(profile.name || fallback.name).slice(0, 100),
    connection: ['bluetooth', 'lan', 'system'].includes(
      String(profile.connection),
    )
      ? (profile.connection as PrinterConnection)
      : fallback.connection,
    paperWidth,
    bluetoothAddress: String(profile.bluetoothAddress ?? ''),
    host: String(profile.host ?? ''),
    port:
      Number.isInteger(Number(profile.port)) && Number(profile.port) > 0
        ? Math.min(65535, Number(profile.port))
        : fallback.port,
    copies: Math.max(1, Math.min(3, Math.floor(Number(profile.copies) || 1))),
    charactersPerLine: Math.max(
      24,
      Math.min(
        paperWidth === 80 ? 48 : 32,
        Math.floor(
          Number(profile.charactersPerLine) || (paperWidth === 80 ? 42 : 30),
        ),
      ),
    ),
    feedLines: Math.max(
      3,
      Math.min(
        10,
        Math.floor(Number(profile.feedLines) || (paperWidth === 80 ? 3 : 7)),
      ),
    ),
    categoryIds: Array.isArray(profile.categoryIds)
      ? profile.categoryIds.filter(
          (entry): entry is string => typeof entry === 'string',
        )
      : fallback.categoryIds,
  };
}

export async function loadPrinterSettings(outletId: string) {
  const stored = await AsyncStorage.getItem(storageKey(outletId));
  if (!stored) return defaultPrinterSettings;
  let value: Partial<PrinterSettings> & { paperDefaultsVersion?: number };
  try {
    value = JSON.parse(stored);
  } catch {
    return defaultPrinterSettings;
  }
  if (!value || typeof value !== 'object') return defaultPrinterSettings;
  const profiles: PrinterSettings = {
    customer: validProfile(value.customer, defaultPrinterSettings.customer),
    staff: validProfile(value.staff, defaultPrinterSettings.staff),
    bar: validProfile(value.bar, defaultPrinterSettings.bar),
    kitchen: validProfile(
      value.kitchen ?? value.staff,
      defaultPrinterSettings.kitchen,
    ),
  };
  // The owner requested 58mm on all destinations. Apply once, preserving the
  // saved device addresses; later explicit choices (including 80mm) stay intact.
  if (value.paperDefaultsVersion !== 2) {
    for (const target of ['customer', 'bar', 'kitchen', 'staff'] as const)
      profiles[target] = {
        ...profiles[target],
        paperWidth: 58,
        charactersPerLine: 30,
        feedLines: 7,
      };
    await AsyncStorage.setItem(
      storageKey(outletId),
      JSON.stringify({ ...profiles, paperDefaultsVersion: 2 }),
    );
  }
  return profiles;
}

export async function savePrinterSettings(
  outletId: string,
  settings: PrinterSettings,
) {
  const normalized: PrinterSettings = {
    customer: validProfile(settings.customer, defaultPrinterSettings.customer),
    staff: validProfile(settings.kitchen, defaultPrinterSettings.staff),
    bar: validProfile(settings.bar, defaultPrinterSettings.bar),
    kitchen: validProfile(settings.kitchen, defaultPrinterSettings.kitchen),
  };
  await AsyncStorage.setItem(
    storageKey(outletId),
    JSON.stringify({ ...normalized, paperDefaultsVersion: 2 }),
  );
  return normalized;
}

export function printerState(profile: PrinterProfile) {
  if (!profile.enabled)
    return {
      configured: false,
      name: profile.name,
      connection: 'none' as const,
      status: 'unconfigured' as const,
      paperWidth: String(profile.paperWidth) as '58' | '80',
    };
  const configured =
    profile.connection === 'system' ||
    (profile.connection === 'lan' && Boolean(profile.host.trim())) ||
    (profile.connection === 'bluetooth' && Boolean(profile.bluetoothAddress));
  return {
    configured,
    name: profile.name,
    connection: configured ? profile.connection : ('none' as const),
    status: configured ? ('ready' as const) : ('unconfigured' as const),
    paperWidth: String(profile.paperWidth) as '58' | '80',
  };
}

export async function pairedBluetoothPrinters(): Promise<BondedPrinter[]> {
  if (Platform.OS === 'android' && Platform.Version >= 31) {
    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
      {
        title: 'Izinkan koneksi printer',
        message:
          'HalmitPOS memerlukan akses perangkat sekitar untuk memakai printer Bluetooth yang sudah dipasangkan.',
        buttonPositive: 'Izinkan',
        buttonNegative: 'Nanti',
      },
    );
    if (result !== PermissionsAndroid.RESULTS.GRANTED)
      throw new Error('Izin perangkat sekitar belum diberikan.');
  }
  return getBondedDevices();
}

export function directPrintingAvailable() {
  return Platform.OS === 'android' && isDirectPrinterAvailable();
}

export async function printDirect(profile: PrinterProfile, bytes: number[]) {
  if (!profile.enabled) throw new Error(`${profile.name} belum diaktifkan.`);
  if (profile.connection === 'lan') {
    if (!profile.host.trim())
      throw new Error('Alamat IP printer LAN belum diisi.');
    return sendSafely(() =>
      serializePrinterWrite(printerConnectionKey(profile), () =>
        printLan(profile.host.trim(), profile.port, bytes),
      ),
    );
  }
  if (profile.connection === 'bluetooth') {
    if (!profile.bluetoothAddress.trim())
      throw new Error('Pilih printer Bluetooth yang sudah dipasangkan.');
    return sendSafely(() =>
      serializePrinterWrite(printerConnectionKey(profile), () =>
        printBluetooth(profile.bluetoothAddress.trim().toUpperCase(), bytes),
      ),
    );
  }
  throw new Error('Gunakan dialog cetak sistem untuk profil ini.');
}

async function sendSafely(send: () => Promise<boolean>) {
  try {
    return await send();
  } catch (cause) {
    const error =
      cause instanceof Error
        ? cause
        : new Error('Pengiriman printer terputus.');
    throw Object.assign(error, {
      deliveryState:
        (cause as { code?: string })?.code === 'ERR_PRINT_NOT_SENT'
          ? 'not_sent'
          : 'unknown',
    });
  }
}
