'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  formatCurrencyIDR,
  formatDate,
  formatDateTime,
  formatNumber,
  formatRelativeTime,
  resolveIntlLocale,
} from './formatters';
import { enDictionary } from './locales/en';
import { idDictionary } from './locales/id';
import type { I18nDictionary, IntlLocale, Locale } from './types';

export const LOCALE_STORAGE_KEY = 'pos:locale';
export const LOCALE_COOKIE_NAME = 'pos_locale';

const dictionaries: Record<Locale, I18nDictionary> = {
  id: idDictionary,
  en: enDictionary,
};

export function normalizeLocale(raw?: string | null): Locale | undefined {
  if (raw === 'id' || raw === 'id-ID') return 'id';
  if (raw === 'en' || raw === 'en-US') return 'en';
  return undefined;
}

function readPath(obj: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, key) => {
    if (acc && typeof acc === 'object' && key in acc) {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}

function interpolate(
  template: string,
  params?: Record<string, string | number>,
): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, token: string) => {
    const val = params[token];
    return val === undefined ? match : String(val);
  });
}

export interface I18nContextValue {
  locale: Locale;
  intlLocale: IntlLocale;
  dictionary: I18nDictionary;
  setLocale: (next: Locale) => void;
  t: (
    key: string,
    params?: Record<string, string | number>,
  ) => string;
  formatCurrency: (amount: number) => string;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
  formatDate: (
    value: Date | string | number,
    options?: Intl.DateTimeFormatOptions,
  ) => string;
  formatDateTime: (value: Date | string | number) => string;
  formatRelativeTime: (value: Date | string | number, now?: Date) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function readStoredLocale(): Locale | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    const stored = normalizeLocale(localStorage.getItem(LOCALE_STORAGE_KEY));
    if (stored) return stored;
  } catch {
    // Ignore restricted storage contexts
  }
  if (typeof document !== 'undefined') {
    const prefix = `${LOCALE_COOKIE_NAME}=`;
    for (const part of document.cookie.split(';')) {
      const trimmed = part.trim();
      if (trimmed.startsWith(prefix)) {
        const parsed = normalizeLocale(
          decodeURIComponent(trimmed.slice(prefix.length)),
        );
        if (parsed) return parsed;
      }
    }
  }
  return undefined;
}

export function translateKey(
  locale: Locale,
  key: string,
  params?: Record<string, string | number>,
): string {
  const dict = dictionaries[locale] ?? idDictionary;
  let value = readPath(dict, key) ?? readPath(idDictionary, key);

  if (
    value &&
    typeof value === 'object' &&
    'one' in value &&
    'other' in value
  ) {
    const count = Number(params?.count ?? 0);
    const rule = new Intl.PluralRules(resolveIntlLocale(locale)).select(count);
    const plural = value as { one: string; other: string };
    value = rule === 'one' ? plural.one : plural.other;
  }

  return typeof value === 'string' ? interpolate(value, params) : key;
}

export function I18nProvider({
  children,
  initialLocale = 'id',
}: {
  children: ReactNode;
  initialLocale?: Locale;
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  const commitLocale = useCallback((next: Locale, persist: boolean) => {
    setLocaleState(next);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = next;
    }
    if (!persist || typeof window === 'undefined') return;
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // Ignore restricted storage
    }
    try {
      const secureFlag =
        typeof location !== 'undefined' && location.protocol === 'https:'
          ? '; secure'
          : '';
      document.cookie = `${LOCALE_COOKIE_NAME}=${encodeURIComponent(next)}; path=/; max-age=31536000; samesite=lax${secureFlag}`;
    } catch {
      // Ignore cookie errors
    }
  }, []);

  useEffect(() => {
    const stored = readStoredLocale();
    if (stored) {
      commitLocale(stored, false);
    }
  }, [commitLocale]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onStorage = (event: StorageEvent) => {
      if (event.key !== LOCALE_STORAGE_KEY) return;
      const incoming = normalizeLocale(event.newValue);
      if (incoming) commitLocale(incoming, false);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [commitLocale]);

  const setLocale = useCallback(
    (next: Locale) => commitLocale(next, true),
    [commitLocale],
  );

  const value = useMemo<I18nContextValue>(() => {
    const dictionary = dictionaries[locale] ?? idDictionary;
    return {
      locale,
      intlLocale: resolveIntlLocale(locale),
      dictionary,
      setLocale,
      t: (key, params) => translateKey(locale, key, params),
      formatCurrency: (amount) => formatCurrencyIDR(amount, locale),
      formatNumber: (num, options) => formatNumber(num, locale, options),
      formatDate: (val, options) => formatDate(val, locale, options),
      formatDateTime: (val) => formatDateTime(val, locale),
      formatRelativeTime: (val, now) => formatRelativeTime(val, locale, now),
    };
  }, [locale, setLocale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useOptionalI18n() {
  return useContext(I18nContext);
}

export function useI18n() {
  const ctx = useOptionalI18n();
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
