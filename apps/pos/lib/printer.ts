import AsyncStorage from '@react-native-async-storage/async-storage';
import { PermissionsAndroid, Platform } from 'react-native';
import {
  getBondedDevices,
  isDirectPrinterAvailable,
  printBluetooth,
  printLan,
  type BondedPrinter,
} from 'expo-pos-printer';
export { buildEscPosDocument } from './escpos';

export type PrinterTarget = 'customer' | 'staff';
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
};
export type PrinterSettings = Record<PrinterTarget, PrinterProfile>;

export const defaultPrinterSettings: PrinterSettings = {
  customer: {
    enabled: true,
    name: 'RPP02N · Struk pelanggan',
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
    name: 'TM-T82X · Tiket staf',
    connection: 'lan',
    paperWidth: 80,
    bluetoothAddress: '',
    host: '10.0.2.2',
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
  return {
    enabled:
      typeof profile.enabled === 'boolean' ? profile.enabled : fallback.enabled,
    name: String(profile.name || fallback.name).slice(0, 100),
    connection: ['bluetooth', 'lan', 'system'].includes(
      String(profile.connection),
    )
      ? (profile.connection as PrinterConnection)
      : fallback.connection,
    paperWidth: profile.paperWidth === 80 ? 80 : 58,
    bluetoothAddress: String(profile.bluetoothAddress ?? ''),
    host: String(profile.host ?? ''),
    port:
      Number.isInteger(Number(profile.port)) && Number(profile.port) > 0
        ? Math.min(65535, Number(profile.port))
        : fallback.port,
    copies: Math.max(1, Math.min(3, Number(profile.copies) || 1)),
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
  try {
    const value = JSON.parse(stored) as Partial<PrinterSettings>;
    return {
      customer: validProfile(value.customer, defaultPrinterSettings.customer),
      staff: validProfile(value.staff, defaultPrinterSettings.staff),
    };
  } catch {
    return defaultPrinterSettings;
  }
}

export async function savePrinterSettings(
  outletId: string,
  settings: PrinterSettings,
) {
  const normalized: PrinterSettings = {
    customer: validProfile(settings.customer, defaultPrinterSettings.customer),
    staff: validProfile(settings.staff, defaultPrinterSettings.staff),
  };
  await AsyncStorage.setItem(storageKey(outletId), JSON.stringify(normalized));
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
          'Halmit memerlukan akses perangkat sekitar untuk memakai printer Bluetooth yang sudah dipasangkan.',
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
    return printLan(profile.host.trim(), profile.port, bytes);
  }
  if (profile.connection === 'bluetooth') {
    if (!profile.bluetoothAddress)
      throw new Error('Pilih printer Bluetooth yang sudah dipasangkan.');
    return printBluetooth(profile.bluetoothAddress, bytes);
  }
  throw new Error('Gunakan dialog cetak sistem untuk profil ini.');
}
