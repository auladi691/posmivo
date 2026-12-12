import type { PrinterProfile } from './printer';

export function printerConnectionKey(profile: PrinterProfile) {
  return profile.connection === 'bluetooth'
    ? `bluetooth:${profile.bluetoothAddress.trim().toUpperCase()}`
    : profile.connection === 'usb'
      ? `usb:${profile.usbDeviceId?.trim()}`
      : `${profile.connection}:${profile.host.trim().toLowerCase()}:${profile.port}`;
}

// The same device can serve several document types. Complete each document's
// write before opening that physical connection again, including manual prints.
const pending = new Map<string, Promise<unknown>>();
export async function serializePrinterWrite<T>(
  key: string,
  write: () => Promise<T>,
): Promise<T> {
  const previous = pending.get(key) ?? Promise.resolve();
  const next = previous.catch(() => undefined).then(write);
  pending.set(key, next);
  try {
    return await next;
  } finally {
    if (pending.get(key) === next) pending.delete(key);
  }
}
