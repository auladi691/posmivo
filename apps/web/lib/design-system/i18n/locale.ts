import type { Locale } from './types';

export const LOCALE_STORAGE_KEY = 'pos:locale';
export const LOCALE_COOKIE_NAME = 'pos_locale';

export function normalizeLocale(raw?: string | null): Locale | undefined {
  if (raw === 'id' || raw === 'id-ID') return 'id';
  if (raw === 'en' || raw === 'en-US') return 'en';
  return undefined;
}
