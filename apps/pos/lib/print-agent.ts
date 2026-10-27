import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';
import { printerAgentMessage } from './agent-error';
import { APP_VERSION, WEB_URL } from './web-bridge';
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
export async function webApi(path: string, method = 'GET', body?: unknown) {
  const response = await fetch(`${WEB_URL}/api${path}`, {
    method,
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(method !== 'GET' ? { 'Idempotency-Key': Crypto.randomUUID() } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok)
    throw Object.assign(new Error(data.message ?? 'Permintaan gagal.'), {
      status: response.status,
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
  return `Halmit POS · ${model || 'Tablet Android'}`.slice(0, 100);
}

export async function registerDevice(outletId: string) {
  const storageKey = `device-${outletId}`;
  let deviceId = await AsyncStorage.getItem(storageKey);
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
  return (['customer', 'staff'] as const).filter((target) => {
    const profile = settings[target];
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
) {
  const profile = settings[target];
  let receipt: Row | undefined =
    job.kind === 'test'
      ? undefined
      : await webApi(`/sales/${job.order_id}/receipt`);
  if (receipt && target === 'staff') {
    const payload = (job.payload ?? {}) as Row;
    if (!Array.isArray(payload.itemIds) || !payload.itemIds.length)
      job = {
        ...job,
        payload: {
          ...payload,
          itemIds: receipt.items.map((item: Row) => item.id),
          title:
            payload.title ??
            receipt.order?.receipt_settings?.staffTicketTitle ??
            'TIKET STAF',
        },
      };
    if (profile.categoryIds.length) {
      const allowed = new Set(profile.categoryIds);
      receipt = {
        ...receipt,
        items: receipt.items.filter((item: Row) =>
          allowed.has(item.category_id),
        ),
      };
      if (!receipt.items.length) return false;
    }
  }
  const bytes = buildEscPosDocument({
    target,
    paperWidth: profile.paperWidth,
    job,
    receipt,
  });
  for (let copy = 0; copy < profile.copies; copy += 1)
    await printDirect(profile, bytes);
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
      await webApi('/print-agent/heartbeat', 'POST', {
        deviceId,
        appVersion: APP_VERSION,
        status:
          targets.length === 2
            ? 'ready'
            : targets.length
              ? 'degraded'
              : 'offline',
        lastError: status.message.slice(0, 500),
        printers: {
          customer: printerState(settings.customer),
          staff: printerState(settings.staff),
        },
      });
      heartbeatAt = Date.now();
    }
    publish({
      signedIn: true,
      outletId,
      canPrint: true,
      online: targets.length > 0,
      targets,
    });
    if (!targets.length) return 5000;
    const claimed = await webApi('/print-jobs/claim', 'POST', {
      deviceId,
      targets,
    });
    const job = claimed.job as Row | null;
    if (!job) return 3000;
    try {
      await printDocument(settings, job.target, job);
      await webApi(`/print-jobs/${job.id}/complete`, 'POST', { deviceId });
      publish({ message: '', lastPrintedAt: new Date().toISOString() });
    } catch (error) {
      const message = (error as Error).message;
      publish({ message });
      try {
        await webApi(`/print-jobs/${job.id}/fail`, 'POST', {
          deviceId,
          error: message.slice(0, 500),
        });
      } catch {
        // The server reclaims a processing job after the claim timeout.
      }
      heartbeatAt = 0;
    }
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
