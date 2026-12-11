import { z } from 'zod';

export function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, '');
  if (digits.startsWith('0062')) return `62${digits.slice(4).replace(/^0+/, '')}`;
  if (digits.startsWith('620')) return `62${digits.slice(3).replace(/^0+/, '')}`;
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

export const phone = z
  .string()
  .trim()
  .min(6, 'Nomor HP tidak valid. Contoh: 0812 3456 7890.')
  .max(24, 'Nomor HP terlalu panjang. Contoh: 0812 3456 7890.')
  .transform(normalizePhone)
  .refine(
    (value) => /^62[1-9]\d{7,12}$/.test(value),
    'Nomor HP tidak valid. Contoh: 0812 3456 7890.',
  );

export const optionalPhone = z
  .preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? null : value),
    phone.nullable(),
  )
  .optional();
