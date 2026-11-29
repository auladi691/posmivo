import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { hardwareKey } from 'expo-pos-printer';
import { Platform } from 'react-native';
import { printerAgentMessage } from './agent-error';
import { APP_VERSION, WEB_URL } from './web-bridge';
import { recoverDelivery, runDelivery } from './print-delivery';
import { printTargets, printerStations } from '@pos/contracts';
import {
  buildEscPosDocument,
  directPrintingAvailable,
  loadPrinterSettings,
  printDirect,
  printerState,
  type PrinterSettings,
  type PrinterTarget,
} from './printer';

export type Row = Record<string, any>;

/**
 * Calls the API through the web app's `/api` proxy. On Android, React Native
 * networking shares the WebView CookieManager, so the HttpOnly session the
 * user created by logging in on the web UI is reused here without exposing
 * or duplicating the token.
 */
export async function webApi(
  path: string,
  method = 'GET',
  body?: unknown,
  requestKey?: string,
  timeout = 20000,
) {
  const response = await fetch(`${WEB_URL}/api${path}`, {
    method,
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(method !== 'GET'
        ? { 'Idempotency-Key': requestKey ?? Crypto.randomUUID() }
        : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(timeout),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok)
    throw Object.assign(new Error(data.message ?? 'Permintaan gagal.'), {
      status: response.status,
      code: data.code,
    });
  return data;
}

export async function currentUser(): Promise<Row | null> {
  try {
    const me = await webApi('/auth/me');
    return me?.user ? me : null;
  } catch (error) {
    if ((error as Row).status === 401) return null;
    throw error;
  }
}

function deviceName() {
  const constants = (Platform.constants ?? {}) as Row;
  const model = [constants.Brand, constants.Model].filter(Boolean).join(' ');
  return `HalmitPOS · ${model || 'Tablet Android'}`.slice(0, 100);
}

export function hashUuid(hex: string) {
  const h = hex.slice(0, 32).split('');
  h[12] = '5';
  h[16] = ((parseInt(h[16], 16) & 3) | 8).toString(16);
  const s = h.join('');
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`;
}

export async function registerDevice(outletId: string) {
  const storageKey = `device-${outletId}`;
  const hardware = hardwareKey();
  let deviceId = hardware
    ? hashUuid(
        await Crypto.digestStringAsync(
          Crypto.CryptoDigestAlgorithm.SHA256,
          `posmivo-device:${hardware}:${outletId}`,
        ),
      )
    : await AsyncStorage.getItem(storageKey);
  if (!deviceId) {
    deviceId = Crypto.randomUUID();
    await AsyncStorage.setItem(storageKey, deviceId);
  }
  await webApi('/devices', 'POST', {
    id: deviceId,
    name: deviceName(),
    platform: 'android',
  });
  return deviceId;
}

export function readyTargets(settings: PrinterSettings) {
  if (!directPrintingAvailable()) return [] as PrinterTarget[];
  return printTargets.filter((target) => {
    const profile = settings[target === 'staff' ? 'kitchen' : target];
    return (
      profile.enabled &&
      profile.connection !== 'system' &&
      printerState(profile).configured
    );
  });
}

/** Builds and sends one document (order receipt, staff ticket or test). */
export async function printDocument(
  settings: PrinterSettings,
  target: PrinterTarget,
  job: Row,
  localReceipt?: Row,
) {
  const profile = settings[target === 'staff' ? 'kitchen' : target];
  let receipt: Row | undefined =
    localReceipt ??
    (job.kind === 'test'
      ? undefined
      : await webApi(
          `/sales/${job.order_id}/receipt${target === 'customer' && job.payload?.paymentId ? `?paymentId=${encodeURIComponent(job.payload.paymentId)}` : ''}`,
        ));
  if (receipt && target !== 'customer') {
    const payload = (job.payload ?? {}) as Row;
    if (!Array.isArray(payload.itemIds) || !payload.itemIds.length) {
      const categories = new Set<string>(
        (receipt.printRouting ?? receipt.order?.receipt_settings)?.[
          `${target}CategoryIds`
        ] ?? [],
      );
      const itemIds = receipt.items
        .filter(
          (item: Row) => target === 'staff' || categories.has(item.category_id),
        )
        .map((item: Row) => item.id);
      if (!itemIds.length)
        throw new Error(
          'Tidak ada menu untuk tujuan cetak ini. Periksa kategori bar/dapur.',
        );
      job = {
        ...job,
        payload: {
          ...payload,
          itemIds,
          title:
            payload.title ??
            (target === 'staff'
              ? (receipt.order?.receipt_settings?.staffTicketTitle ??
                'TIKET STAF')
              : target === 'bar'
                ? 'TIKET BAR'
                : 'TIKET DAPUR'),
        },
      };
    }
    if (target === 'staff' && profile.categoryIds.length) {
      const allowed = new Set(profile.categoryIds);
      receipt = {
        ...receipt,
        items: receipt.items.filter((item: Row) =>
          allowed.has(item.category_id),
        ),
      };
      if (!receipt.items.length)
        throw new Error(
          'Tidak ada menu yang sesuai dengan kategori tiket staf.',
        );
    }
  }
  const bytes = buildEscPosDocument({
    target,
    paperWidth: profile.paperWidth,
    charactersPerLine: profile.charactersPerLine,
    feedLines: profile.feedLines,
    job,
    receipt,
  });
  let completedCopies = 0;
  try {
    for (let copy = 0; copy < profile.copies; copy += 1) {
      await printDirect(profile, bytes);
      completedCopies++;
    }
  } catch (cause) {
    const error =
      cause instanceof Error ? cause : new Error('Pengiriman cetak gagal.');
    if (completedCopies) Object.assign(error, { deliveryState: 'unknown' });
    throw error;
  }
  return true;
}

export type AgentStatus = {
  signedIn: boolean;
  outletId: string;
  canPrint: boolean;
  online: boolean;
  targets: PrinterTarget[];
  message: string;
  lastPrintedAt: string;
};

export const initialAgentStatus: AgentStatus = {
  signedIn: false,
  outletId: '',
  canPrint: false,
  online: false,
  targets: [],
  message: '',
  lastPrintedAt: '',
};

/**
 * Background print agent: heartbeat + claim loop against the API print
 * queue. The web Settings page shows this tablet as "Penghubung printer
 * Android" and its "Tes cetak" button queues a job that is printed here.
 */
export function startPrintAgent(onStatus: (status: AgentStatus) => void) {
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let status = initialAgentStatus;
  let me: Row | null = null;
  let meCheckedAt = 0;
  let deviceId = '';
  let deviceOutlet = '';
  let heartbeatAt = 0;
  let wake: (() => void) | null = null;

  const publish = (patch: Partial<AgentStatus>) => {
    status = { ...status, ...patch };
    onStatus(status);
  };

  const tick = async () => {
    if (Date.now() - meCheckedAt > 30000 || !me) {
      me = await currentUser();
      meCheckedAt = Date.now();
    }
    if (!me) {
      deviceId = '';
      publish({ ...initialAgentStatus });
      return 5000;
    }
    const outletId = String(me.user.outletId);
    const permissions: string[] = me.user.permissions ?? [];
    if (!permissions.includes('sales.create')) {
      publish({
        signedIn: true,
        outletId,
        canPrint: false,
        online: false,
        targets: [],
        message:
          'Peran ini tidak menjalankan layanan cetak. Masuk sebagai kasir, manajer, atau pemilik.',
      });
      return 10000;
    }
    const settings = await loadPrinterSettings(outletId);
    const targets = readyTargets(settings);
    if (!deviceId || deviceOutlet !== outletId) {
      deviceId = await registerDevice(outletId);
      deviceOutlet = outletId;
      heartbeatAt = 0;
    }
    if (Date.now() - heartbeatAt > 15000) {
      const heartbeat = await webApi('/print-agent/heartbeat', 'POST', {
        deviceId,
        appVersion: APP_VERSION,
        status: printerStations.every((target) => targets.includes(target))
          ? 'ready'
          : targets.length
            ? 'degraded'
            : 'offline',
        lastError: status.message.slice(0, 500),
        printers: {
          customer: printerState(settings.customer),
          staff: printerState(settings.kitchen),
          bar: printerState(settings.bar),
          kitchen: printerState(settings.kitchen),
        },
      });
      if (heartbeat.deliveryProtocol !== 2)
        throw new Error(
          'Perbarui layanan cetak server sebelum memakai APK ini.',
        );
      heartbeatAt = Date.now();
    }
    publish({
      signedIn: true,
      outletId,
      canPrint: true,
      online: targets.length > 0,
      targets,
    });
    const recovery = await recoverDelivery(outletId, deviceId, webApi);
    if (recovery) {
      publish({
        message:
          recovery === 'sent'
            ? ''
            : 'Hasil cetak belum pasti. Periksa kertas di printer.',
        ...(recovery === 'sent'
          ? { lastPrintedAt: new Date().toISOString() }
          : {}),
      });
    }
    if (!targets.length) return 5000;
    const claimed = await webApi('/print-jobs/claim', 'POST', {
      deviceId,
      targets,
    });
    const job = claimed.job as Row | null;
    if (!job) return 3000;
    const result = await runDelivery(
      outletId,
      deviceId,
      job.id,
      () => printDocument(settings, job.target, job),
      webApi,
    );
    publish({
      message:
        result === 'sent'
          ? ''
          : result === 'unknown'
            ? 'Pengiriman terputus. Periksa kertas sebelum mencetak ulang.'
            : 'Printer belum menerima data. Periksa koneksinya.',
      ...(result === 'sent' ? { lastPrintedAt: new Date().toISOString() } : {}),
    });
    return 500;
  };

  const loop = async () => {
    if (stopped) return;
    let delay = 5000;
    try {
      delay = await tick();
    } catch (error) {
      const failure = error as Row;
      if (failure.status === 401) me = null;
      if (failure.status === 403) deviceId = '';
      publish({ online: false, message: printerAgentMessage(error) });
      heartbeatAt = 0;
    }
    if (stopped) return;
    await new Promise<void>((resolve) => {
      wake = resolve;
      timer = setTimeout(resolve, delay);
    });
    wake = null;
    void loop();
  };

  void loop();
  return {
    /** Re-check session and printer settings immediately (e.g. after login). */
    refresh() {
      meCheckedAt = 0;
      heartbeatAt = 0;
      if (timer) clearTimeout(timer);
      wake?.();
    },
    stop() {
      stopped = true;
      if (timer) clearTimeout(timer);
      wake?.();
    },
  };
}
