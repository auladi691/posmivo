import { requestFailure, validationDetail } from './ui-copy';
export type Row = Record<string, any>;
export const rupiah = (n: unknown) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(n ?? 0));
export const number = (n: unknown) =>
  new Intl.NumberFormat('id-ID', { maximumFractionDigits: 4 }).format(
    Number(n ?? 0),
  );
export const date = (n: unknown) =>
  new Date(String(n)).toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Jakarta',
  });
export const today = () =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
export async function api(
  path: string,
  method = 'GET',
  body?: unknown,
  key?: string,
): Promise<any> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(method !== 'GET'
          ? { 'Idempotency-Key': key ?? crypto.randomUUID() }
          : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
    });
  } catch {
    throw new Error(
      'Tidak dapat terhubung ke sistem. Periksa koneksi internet, lalu coba lagi.',
    );
  }
  let data: any;
  try {
    data = await response.json();
  } catch {
    throw Object.assign(new Error(requestFailure(response.status)), {
      status: response.status,
    });
  }
  if (!response.ok)
    throw Object.assign(
      new Error(
        requestFailure(response.status, data.message) +
          (data.details && response.status < 500
            ? ` ${data.details.map((d: Row) => validationDetail(String(d.path), String(d.message))).join(' ')}`
            : ''),
      ),
      { status: response.status },
    );
  return data;
}
