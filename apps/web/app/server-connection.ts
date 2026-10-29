export type ServerConnection = {
  state: 'checking' | 'connected' | 'unavailable';
  lastSuccess: number;
  lastAttempt: number;
  sequence: number;
};
const initial: ServerConnection = {
  state: 'checking',
  lastSuccess: 0,
  lastAttempt: 0,
  sequence: 0,
};
let snapshot = initial;
let sequence = 0;
const listeners = new Set<() => void>();
export const serverSnapshot = () => snapshot;
export const initialServerSnapshot = () => initial;
export function subscribeServer(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export function beginServerRequest() {
  return ++sequence;
}
export function markServerChecking(request: number) {
  snapshot = { ...snapshot, state: 'checking', sequence: request };
  listeners.forEach((listener) => listener());
}
export function finishServerRequest(request: number, reachable: boolean) {
  // A slow, older failed request must not overwrite a newer successful one.
  if (request < snapshot.sequence) return;
  snapshot = {
    state: reachable ? 'connected' : 'unavailable',
    lastSuccess: reachable ? Date.now() : snapshot.lastSuccess,
    lastAttempt: Date.now(),
    sequence: request,
  };
  listeners.forEach((listener) => listener());
}
export function connectionPresentation(
  online: boolean,
  server: ServerConnection,
  queue: { pending: number; failed: number; conflict: number; total: number },
) {
  if (!online)
    return {
      text: 'Offline',
      className: 'offline',
      detail: 'Internet tidak tersambung. Pembayaran ditahan.',
    };
  if (server.state === 'unavailable')
    return {
      text: 'Server terputus',
      className: 'offline',
      detail: 'Server belum dapat dihubungi. Periksa koneksi, lalu coba lagi.',
    };
  if (server.state === 'checking')
    return {
      text: 'Memeriksa',
      className: 'pending',
      detail: 'Sedang memeriksa koneksi server.',
    };
  if (queue.conflict || queue.failed)
    return {
      text: 'Perlu tinjau',
      className: 'attention',
      detail: `${queue.failed + queue.conflict} pesanan perlu ditinjau sebelum dikirim.`,
    };
  if (queue.pending)
    return {
      text: `${queue.pending} menunggu`,
      className: 'pending',
      detail: `${queue.pending} pesanan menunggu sinkronisasi.`,
    };
  return { text: 'Terhubung', className: '', detail: 'Server terhubung.' };
}
