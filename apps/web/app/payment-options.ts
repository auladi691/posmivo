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
};
