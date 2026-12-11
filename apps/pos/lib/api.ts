import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
export type Row = Record<string, any>;
export const uuid = () => Crypto.randomUUID();
export const rupiah = (n: unknown) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(n ?? 0));
export async function request(
  base: string,
  token: string,
  path: string,
  method = 'GET',
  body?: unknown,
  key?: string,
  terminalToken = '',
) {
  const response = await fetch(`${base.replace(/\/$/, '')}/v1${path}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(terminalToken ? { 'X-Pos-Terminal': terminalToken } : {}),
      ...(method !== 'GET' ? { 'Idempotency-Key': key ?? uuid() } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });
  const data = await response.json();
  if (!response.ok)
    throw Object.assign(new Error(data.message ?? 'Permintaan gagal.'), {
      status: response.status,
      code: data.code,
      referenceCode: data.referenceCode,
    });
  return data;
}
export const saveToken = (token: string) =>
  SecureStore.setItemAsync('pos-token', token);
export const clearToken = () => SecureStore.deleteItemAsync('pos-token');
export const saveTerminal = (token: string) =>
  SecureStore.setItemAsync('pos-terminal', token);
export async function loadSession() {
  return {
    token: (await SecureStore.getItemAsync('pos-token')) ?? '',
    terminalToken: (await SecureStore.getItemAsync('pos-terminal')) ?? '',
    base:
      process.env.EXPO_PUBLIC_API_URL ??
      (await SecureStore.getItemAsync('pos-api')) ??
      'http://10.0.2.2:4000',
  };
}
export const escape = (value: unknown) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (s) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        s
      ]!,
  );
export function receiptHtml(data: Row, ticket = false) {
  const o = data.order,
    s = o.receipt_settings;
  const table =
    o.order_type === 'dine_in' && o.table_number
      ? `<br>Meja: ${escape(o.table_number)}<br>Tamu: ${escape(o.guest_count)}`
      : '';
  return `<!doctype html><html><meta charset="utf-8"><style>body{font:12px monospace;width:72mm;margin:10mm auto}h1{text-align:center;font-size:20px}p{text-align:center}section{display:flex;justify-content:space-between;margin:12px 0}hr{border:0;border-top:1px dashed #aaa}</style><h1>${escape(s.name)}</h1><p>${escape(o.outlet_name)}<br>${escape(s.address)}</p><hr><p>${ticket ? 'TIKET BARISTA' : escape(o.status.toUpperCase())}<br>${escape(o.order_number)}<br>${escape(new Date(o.created_at).toLocaleString('id-ID'))}${table}</p><hr>${data.items.map((i: Row) => `<section><span>${escape(i.quantity)} × ${escape(i.product_name_snapshot)}<br><small>${escape(i.modifiers.map((m: Row) => m.name).join(', '))}</small></span>${ticket ? '' : `<b>${escape(rupiah(i.line_total))}</b>`}</section>`).join('')}<p>${escape(o.note)}</p>${ticket ? '' : `<hr><section><span>Subtotal</span><span>${escape(rupiah(o.subtotal))}</span></section><section><span>Diskon</span><span>${escape(rupiah(o.discount_total))}</span></section><section><b>Total</b><b>${escape(rupiah(o.grand_total))}</b></section><p>${escape(data.payments[0]?.method)}</p><hr><p>${escape(s.receiptFooter)}</p>`}</html>`;
}
