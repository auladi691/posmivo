import { requireOptionalNativeModule } from 'expo-modules-core';

export type BondedPrinter = {
  name: string;
  address: string;
  type: 'classic' | 'dual' | 'low_energy' | 'unknown';
};

type NativePrinterModule = {
  getBondedDevices(): Promise<BondedPrinter[]>;
  printLan(host: string, port: number, bytes: number[]): Promise<boolean>;
  printBluetooth(address: string, bytes: number[]): Promise<boolean>;
};

const native = requireOptionalNativeModule<NativePrinterModule>('ExpoPosPrinter');

export const isDirectPrinterAvailable = () => Boolean(native);

export async function getBondedDevices() {
  if (!native)
    throw new Error('Gunakan build Android Halmit untuk menghubungkan printer.');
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
