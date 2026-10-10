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
  const response = await fetch(`/api${path}`, {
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
  const data = await response.json();
  if (!response.ok)
    throw Object.assign(
      new Error(
        data.message +
          (data.details
            ? ` ${data.details.map((d: Row) => `${d.path}: ${d.message}`).join('; ')}`
            : ''),
      ),
      { status: response.status },
    );
  return data;
}
