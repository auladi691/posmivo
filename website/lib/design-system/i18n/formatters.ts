import type { IntlLocale, Locale } from './types';

export function resolveIntlLocale(locale: Locale): IntlLocale {
  return locale === 'en' ? 'en-US' : 'id-ID';
}

export function formatCurrencyIDR(amount: number, locale: Locale = 'id'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const intl = resolveIntlLocale(locale);
  const formattedNumber = new Intl.NumberFormat(intl, {
    maximumFractionDigits: 0,
  }).format(Math.abs(Math.round(safe)));
  return safe < 0 ? `-Rp${formattedNumber}` : `Rp${formattedNumber}`;
}

export function formatNumber(
  value: number,
  locale: Locale = 'id',
  options?: Intl.NumberFormatOptions,
): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat(resolveIntlLocale(locale), options).format(safe);
}

export function formatDate(
  value: Date | string | number,
  locale: Locale = 'id',
  options: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  },
): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(resolveIntlLocale(locale), options).format(
    date,
  );
}

export function formatDateTime(
  value: Date | string | number,
  locale: Locale = 'id',
): string {
  return formatDate(value, locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatRelativeTime(
  value: Date | string | number,
  locale: Locale = 'id',
  now: Date = new Date(),
): string {
  const target = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(target.getTime())) return '';
  const diffSeconds = Math.round((target.getTime() - now.getTime()) / 1000);
  const abs = Math.abs(diffSeconds);
  const rtf = new Intl.RelativeTimeFormat(resolveIntlLocale(locale), {
    numeric: 'auto',
  });

  if (abs < 60) return rtf.format(diffSeconds, 'second');
  const diffMinutes = Math.round(diffSeconds / 60);
  if (Math.abs(diffMinutes) < 60) return rtf.format(diffMinutes, 'minute');
  const diffHours = Math.round(diffMinutes / 60);
  if (Math.abs(diffHours) < 24) return rtf.format(diffHours, 'hour');
  const diffDays = Math.round(diffHours / 24);
  return rtf.format(diffDays, 'day');
}
