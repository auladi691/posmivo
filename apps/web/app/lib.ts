import type {} from './native-offline';
import { requestFailure, validationDetail } from './ui-copy';
import { beginServerRequest, finishServerRequest } from './server-connection';
export type Row = Record<string, any>;
let reauthenticate: (() => Promise<void>) | undefined;
let reauthentication: Promise<void> | undefined;
export function setReauthenticationHandler(handler?: () => Promise<void>) {
  reauthenticate = handler;
}
export function announceAuthChange() {
  try {
    localStorage.setItem('pos-auth-event', crypto.randomUUID());
  } catch {}
}
type PosLocale = 'id' | 'en';

/** Reads the active locale from the document, which the server sets from the cookie. */
function currentLocale(): PosLocale {
  if (typeof document !== 'undefined') {
    const lang = document.documentElement.lang;
    if (lang === 'en' || lang === 'en-US') return 'en';
  }
  return 'id';
}

const formatterCache = new Map<
  PosLocale,
  {
    rupiah: Intl.NumberFormat;
    compactRupiah: Intl.NumberFormat;
    number: Intl.NumberFormat;
    date: Intl.DateTimeFormat;
  }
>();

function formattersFor(locale: PosLocale) {
  let cached = formatterCache.get(locale);
  if (!cached) {
    const intl = locale === 'en' ? 'en-US' : 'id-ID';
    cached = {
      rupiah: new Intl.NumberFormat(intl, {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
      }),
      compactRupiah: new Intl.NumberFormat(intl, {
        style: 'currency', currency: 'IDR', notation: 'compact',
        minimumFractionDigits: 0, maximumFractionDigits: 1,
      }),
      number: new Intl.NumberFormat(intl, {
        maximumFractionDigits: 4,
      }),
      date: new Intl.DateTimeFormat(intl, {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'Asia/Jakarta',
      }),
    };
    formatterCache.set(locale, cached);
  }
  return cached;
}

const todayFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function rupiah(n: unknown, compact = false) {
  const locale = currentLocale();
  const formatter = formattersFor(locale)[compact ? 'compactRupiah' : 'rupiah'];
  const formatted = formatter.format(Number(n ?? 0));
  return locale === 'id' ? formatted.replace(/Rp\s+/, 'Rp') : formatted;
}
export const number = (n: unknown) =>
  formattersFor(currentLocale()).number.format(Number(n ?? 0));
export function date(value: unknown) {
  const parsed = value instanceof Date ? value : new Date(String(value ?? ''));
  return Number.isNaN(parsed.getTime())
    ? '–'
    : formattersFor(currentLocale()).date.format(parsed);
}
export const today = () => todayFormatter.format(new Date());

const dayKeyFormatters = new Map<string, Intl.DateTimeFormat>();

/** Converts an ISO timestamp to `YYYY-MM-DD` in the specified outlet timezone. */
export function formatLocalDayKey(
  iso: string | Date | unknown,
  timeZone = 'Asia/Jakarta',
): string {
  const parsed = iso instanceof Date ? iso : new Date(String(iso ?? ''));
  if (Number.isNaN(parsed.getTime())) return '';
  let fmt = dayKeyFormatters.get(timeZone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    dayKeyFormatters.set(timeZone, fmt);
  }
  return fmt.format(parsed);
}

/** Deterministic pastel color slot (1-5) matching category badges across Ringkasan and Menu. */
export function categoryTagBucket(category: string): number {
  let hash = 0;
  for (let i = 0; i < category.length; i += 1) {
    hash = (hash * 31 + category.charCodeAt(i)) % 5;
  }
  return hash + 1;
}
export async function api(
  path: string,
  method = 'GET',
  body?: unknown,
  key?: string,
  retried = false,
): Promise<any> {
  const connectionRequest = beginServerRequest();
  const requestKey =
    key ?? (method === 'GET' ? undefined : crypto.randomUUID());
  let response: Response;
  let localResponse = false;
  let nativeResponse = false;
  try {
    if (
      typeof window !== 'undefined' &&
      window.__posmivoNative?.offline &&
      window.__posmivoOfflineApi
    ) {
      nativeResponse = true;
      const native = await window.__posmivoOfflineApi(
        path,
        method,
        body,
        requestKey,
      );
      localResponse = Boolean(native.offline);
      response = new Response(JSON.stringify(native.data), {
        status: native.status,
        headers: { 'Content-Type': 'application/json' },
      });
    } else
      response = await fetch(`/api${path}`, {
        method,
        headers: {
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
          ...(method !== 'GET' ? { 'Idempotency-Key': requestKey! } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        cache: 'no-store',
      });
  } catch {
    finishServerRequest(connectionRequest, false);
    throw new Error(
      'Tidak dapat terhubung ke sistem. Periksa koneksi internet, lalu coba lagi.',
    );
  }
  let data: any;
  try {
    data = await response.json();
  } catch {
    finishServerRequest(connectionRequest, false);
    throw Object.assign(new Error(requestFailure(response.status)), {
      status: response.status,
    });
  }
  // A successful offline response does not prove the server is unreachable.
  if (!localResponse)
    finishServerRequest(connectionRequest, response.status < 500);
  if (data.code === 'REAUTH_REQUIRED' && reauthenticate && !retried) {
    if (!reauthentication)
      reauthentication = reauthenticate().finally(() => {
        reauthentication = undefined;
      });
    await reauthentication;
    return api(path, method, body, requestKey, true);
  }
  if (!response.ok)
    throw Object.assign(
      new Error(
        (nativeResponse && response.status === 507
          ? data.message
          : requestFailure(response.status, data.message)) +
          (typeof data.referenceCode === 'string' ? ` Kode referensi: ${data.referenceCode}.` : '') +
          (data.details && response.status < 500
            ? ` ${data.details.map((d: Row) => validationDetail(String(d.path), String(d.message))).join(' ')}`
            : ''),
      ),
      {
        status: response.status,
        code: data.code,
        retryAfter: data.retryAfter,
        fieldErrors: serverFieldErrors(response.status, data.details),
      },
    );
  return data;
}

/** Zod `details` from a 4xx response, keyed by form field name for inline errors. */
export function serverFieldErrors(status: number, details: unknown) {
  if (status >= 500 || !Array.isArray(details)) return undefined;
  const errors: Record<string, string> = {};
  for (const d of details as Row[]) {
    const path = String(d.path ?? '');
    if (!path || errors[path]) continue;
    const text = validationDetail(path, String(d.message)).replace(/^[^:]+:\s*/, '');
    errors[path] = text.charAt(0).toUpperCase() + text.slice(1);
  }
  return Object.keys(errors).length ? errors : undefined;
}

export const DEFAULT_PRODUCT_IMAGE = '/images/menu-placeholder.svg';

export function resolveProductImage(
  name?: string,
  imageUrl?: string | null,
): string {
  if (!imageUrl?.trim()) return DEFAULT_PRODUCT_IMAGE;
  if (imageUrl.startsWith('/images/') || imageUrl.startsWith('data:')) {
    return imageUrl;
  }
  if (name) {
    const slug = name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/[\s_]+/g, '-');
    return `/images/products/${slug}.webp`;
  }
  return imageUrl;
}
