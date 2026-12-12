import { requireOptionalNativeModule } from 'expo-modules-core';

export type BondedPrinter = {
  name: string;
  address: string;
  type: 'classic' | 'dual' | 'low_energy' | 'unknown';
};

type NativePrinterModule = {
  hardwareKey?(): string;
  readOfflineDocument?(key: string): Promise<OfflineDocument | null>;
  writeOfflineDocument?(
    key: string,
    revision: number,
    value: string,
  ): Promise<number>;
  installOfflineShell?(origin: string): Promise<boolean>;
  prepareOfflineShell?(
    origin: string,
    images: string[],
  ): Promise<{
    generation: string;
    bytes: number;
    ready: boolean;
    changed?: boolean;
  }>;
  discoverLanPrinters?(): Promise<LanPrinter[]>;
  getBondedDevices(): Promise<BondedPrinter[]>;
  printLan(host: string, port: number, bytes: number[]): Promise<boolean>;
  printBluetooth(address: string, bytes: number[]): Promise<boolean>;
  getUsbPrinters?(): Promise<UsbPrinter[]>;
  printUsb?(id: string, bytes: number[]): Promise<boolean>;
};

/** `id` is `vendorId:productId`, stable across replugging. */
export type UsbPrinter = { id: string; name: string };

export type LanPrinter = {
  name: string;
  host: string;
  port: number;
  source: 'mdns' | 'scan';
};
export async function discoverLanPrinters() {
  if (!native?.discoverLanPrinters)
    throw new Error('Pasang APK Posmivo terbaru untuk mencari printer LAN.');
  return native.discoverLanPrinters();
}

const native =
  requireOptionalNativeModule<NativePrinterModule>('ExpoPosPrinter');

export const isDirectPrinterAvailable = () => Boolean(native);

export async function getBondedDevices() {
  if (!native)
    throw new Error(
      'Gunakan aplikasi Posmivo di Android untuk menghubungkan printer.',
    );
  return native.getBondedDevices();
}

export async function printLan(host: string, port: number, bytes: number[]) {
  if (!native)
    throw new Error('Driver printer LAN tidak tersedia pada build ini.');
  return native.printLan(host, port, bytes);
}

export async function printBluetooth(address: string, bytes: number[]) {
  if (!native)
    throw new Error('Driver printer Bluetooth tidak tersedia pada build ini.');
  return native.printBluetooth(address, bytes);
}

export async function getUsbPrinters() {
  if (!native?.getUsbPrinters)
    throw new Error('Pasang APK Posmivo terbaru untuk memakai printer USB.');
  return native.getUsbPrinters();
}

export async function printUsb(id: string, bytes: number[]) {
  if (!native?.printUsb)
    throw new Error('Driver printer USB tidak tersedia pada build ini.');
  return native.printUsb(id, bytes);
}

export type OfflineDocument = { revision: number; value: string };
export function readOfflineDocument(
  key: string,
): Promise<OfflineDocument | null> {
  if (!native?.readOfflineDocument)
    throw new Error('Penyimpanan offline memerlukan APK terbaru.');
  return native.readOfflineDocument(key);
}
export function writeOfflineDocument(
  key: string,
  revision: number,
  value: string,
): Promise<number> {
  if (!native?.writeOfflineDocument)
    throw new Error('Penyimpanan offline memerlukan APK terbaru.');
  return native.writeOfflineDocument(key, revision, value);
}
export function installOfflineShell(origin: string) {
  return native?.installOfflineShell?.(origin) ?? Promise.resolve(false);
}
export function prepareOfflineShell(origin: string, images: string[]) {
  if (!native?.prepareOfflineShell)
    throw new Error('Shell offline memerlukan APK terbaru.');
  return native.prepareOfflineShell(origin, images);
}
// Stable per tablet and app signing key; survives reinstall and cleared storage.
export function hardwareKey() {
  return native?.hardwareKey?.() ?? '';
}
