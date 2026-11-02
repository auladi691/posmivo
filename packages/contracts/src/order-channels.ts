import { z } from 'zod';

export const orderTypeSchema = z.enum([
  'dine_in',
  'takeaway',
  'gofood',
  'grabfood',
]);
export const orderTypeLabels: Record<string, string> = {
  dine_in: 'Makan di sini',
  takeaway: 'Bawa pulang',
  gofood: 'GoFood',
  grabfood: 'GrabFood',
};
export function isDeliveryOrder(type: unknown): type is 'gofood' | 'grabfood' {
  return type === 'gofood' || type === 'grabfood';
}
export function orderTypeLabel(type: unknown) {
  return orderTypeLabels[String(type)] ?? 'Bawa pulang';
}
