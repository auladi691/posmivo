import { selectPaymentReceipt } from '@pos/contracts';
import { fail } from './core.js';

export function scopePaymentReceipt(
  data: Parameters<typeof selectPaymentReceipt>[0],
  paymentId: string,
) {
  return (
    selectPaymentReceipt(data, paymentId) ??
    fail(404, 'Pembayaran tidak ditemukan pada pesanan ini.')
  );
}
