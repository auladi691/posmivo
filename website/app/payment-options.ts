export type PaymentAccount = {
  id: string;
  label: string;
  method: 'qris_static' | 'edc';
  imageUrl: string;
};

export const paymentLabels: Record<string, string> = {
  cash: 'Tunai',
  qris_static: 'QRIS',
  edc: 'EDC',
  mixed: 'Gabungan',
  gofood: 'GoFood',
  grabfood: 'GrabFood',
};

export function paymentSourceLabel(method: string, provider = '') {
  if (method === 'cash') return 'Kas tunai';
  if (method === 'qris_static')
    return provider
      ? /^qris\b/i.test(provider)
        ? provider
        : `QRIS ${provider}`
      : 'QRIS';
  if (method === 'edc')
    return provider
      ? /^edc\b/i.test(provider)
        ? provider
        : `EDC ${provider}`
      : 'Mesin EDC';
  return provider || paymentLabels[method] || method;
}
