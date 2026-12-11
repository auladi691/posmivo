import { z } from 'zod';

export function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, '');
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

export const phone = z
  .string()
  .trim()
  .min(6)
  .max(20)
  .transform(normalizePhone)
  .refine(
    (value) => /^62\d{8,13}$/.test(value),
    'Nomor HP tidak valid. Contoh: 0812 3456 7890.',
  );
