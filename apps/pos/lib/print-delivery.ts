import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';

type State = 'sending' | 'sent' | 'not_sent' | 'unknown';
type Pending = { jobId: string; state: State; error: string; key: string };
type Api = (
  path: string,
  method?: string,
  body?: unknown,
  key?: string,
) => Promise<any>;
const storageKey = (outlet: string, device: string) =>
  `print-delivery-${outlet}-${device}`;

// Persist before writing. If Android closes mid-write, recovery never sends the
// receipt again: the operator must inspect the paper first.
export async function recoverDelivery(
  outlet: string,
  device: string,
  api: Api,
): Promise<Exclude<State, 'sending'> | null> {
  const key = storageKey(outlet, device);
  const raw = await AsyncStorage.getItem(key);
  if (!raw) return null;
  const pending: Pending = JSON.parse(raw);
  if (
    !pending.jobId ||
    !pending.key ||
    !['sending', 'sent', 'not_sent', 'unknown'].includes(pending.state)
  )
    throw new Error(
      'Catatan pengiriman printer perlu diperiksa. Hubungi pengelola sebelum mencetak lagi.',
    );
  if (pending.state === 'sending') {
    pending.state = 'unknown';
    pending.error =
      'Aplikasi terputus saat mengirim. Periksa hasil kertas sebelum mencetak ulang.';
    await AsyncStorage.setItem(key, JSON.stringify(pending));
  }
  try {
    if (pending.state === 'sent')
      await api(
        `/print-jobs/${pending.jobId}/complete`,
        'POST',
        { deviceId: device },
        pending.key,
      );
    else
      await api(
        `/print-jobs/${pending.jobId}/fail`,
        'POST',
        {
          deviceId: device,
          deliveryState: pending.state,
          error: pending.error,
        },
        pending.key,
      );
  } catch (cause) {
    if ((cause as { status?: number }).status !== 409) throw cause;
    const job = await api(`/print-jobs/${pending.jobId}`);
    // A lost response may already have completed the mutation. A manual retry
    // may also have queued it; either way this tablet must not write it here.
    if (!['printed', 'failed', 'queued'].includes(job.status)) throw cause;
  }
  await AsyncStorage.removeItem(key);
  return pending.state;
}

export async function runDelivery(
  outlet: string,
  device: string,
  jobId: string,
  print: () => Promise<unknown>,
  api: Api,
) {
  const key = storageKey(outlet, device);
  if (await AsyncStorage.getItem(key))
    throw new Error('Menunggu konfirmasi pengiriman cetak sebelumnya.');
  const pending: Pending = {
    jobId,
    state: 'sending',
    error: '',
    key: Crypto.randomUUID(),
  };
  await AsyncStorage.setItem(key, JSON.stringify(pending));
  try {
    await print();
    pending.state = 'sent';
  } catch (cause) {
    pending.state =
      (cause as { deliveryState?: string }).deliveryState === 'unknown'
        ? 'unknown'
        : 'not_sent';
    pending.error = (
      cause instanceof Error ? cause.message : 'Pengiriman printer gagal.'
    ).slice(0, 500);
  }
  await AsyncStorage.setItem(key, JSON.stringify(pending));
  return (await recoverDelivery(outlet, device, api))!;
}
