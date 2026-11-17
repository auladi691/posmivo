import { halmitBrand } from '@pos/contracts';

type Rgb = [number, number, number];

export const accentPresets: Array<{ hex: string; name: string }> = [
  { hex: '#2c72f7', name: 'Biru' },
  { hex: '#294b38', name: 'Forest' },
  { hex: '#1e3a8a', name: 'Navy' },
  { hex: '#0f766e', name: 'Teal' },
  { hex: '#7c2d12', name: 'Espresso' },
  { hex: '#831843', name: 'Berry' },
  { hex: '#1c1917', name: 'Carbon' },
  { hex: '#d64005', name: 'Oranye' },
  { hex: '#b91c1c', name: 'Merah' },
];

const DEFAULT_ACCENT = halmitBrand.accentColor;

function channels(hex: string): Rgb {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
}

function hexColor(rgb: Rgb | number[]) {
  return `#${rgb.map((value) => Math.round(value).toString(16).padStart(2, '0')).join('')}`;
}

function luminance(rgb: Rgb | number[]) {
  const linear = rgb.map((value) => {
    const channel = value / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return linear[0]! * 0.2126 + linear[1]! * 0.7152 + linear[2]! * 0.0722;
}

export function brandTheme(accent?: string) {
  const color = /^#[0-9a-f]{6}$/i.test(accent ?? '')
    ? accent!.toLowerCase()
    : DEFAULT_ACCENT;
  const rgb = channels(color);
  let action = color;
  // Keep white button labels and action text readable even for pale brand colors.
  for (
    let factor = 1;
    1.05 / (luminance(channels(action)) + 0.05) < 5;
    factor -= 0.02
  ) {
    action = hexColor(rgb.map((value) => value * Math.max(0, factor)));
  }
  const soft =
    color === DEFAULT_ACCENT
      ? '#f0f5ff'
      : hexColor(rgb.map((value) => 255 * 0.96 + value * 0.04));
  const softLum = luminance(channels(soft));
  const actionRgb = channels(action);
  // Keep accented interactive borders at >= 3.1:1 against soft and surface tones (WCAG 1.4.11).
  let border = hexColor(actionRgb);
  for (let whiteWeight = 0.65; whiteWeight >= 0; whiteWeight -= 0.03) {
    const candidate = hexColor(
      actionRgb.map(
        (value) => 255 * whiteWeight + value * (1 - whiteWeight),
      ),
    );
    const borderLum = luminance(channels(candidate));
    const ratioVsSoft = (softLum + 0.05) / (borderLum + 0.05);
    if (ratioVsSoft >= 3.2) {
      border = candidate;
      break;
    }
  }

  return {
    '--brand-accent': color,
    '--primary': action,
    '--primary-deep': action,
    '--primary-soft': soft,
    '--primary-border': border,
    '--accent': action,
    '--accent-foreground': '#ffffff',
    '--color-accent-muted': soft,
    '--color-on-accent': '#ffffff',
    '--tinted-label': action,
    '--ring': action,
    '--brand-line': hexColor(rgb.map((v) => 255 * 0.8 + v * 0.2)),
    '--brand-wash': hexColor(rgb.map((v) => 255 * 0.97 + v * 0.03)),
    '--brand-track': hexColor(rgb.map((v) => 255 * 0.9 + v * 0.1)),
  };
}

export const BRAND_ACCENT_COOKIE = 'pos_brand_accent';
export const BRAND_THEME_VARS_KEY = 'pos:brand-theme-vars';

const STORAGE_KEY = 'pos:brand-accent';

export function isValidBrandAccent(accent?: string | null): accent is string {
  return typeof accent === 'string' && /^#[0-9a-f]{6}$/i.test(accent.trim());
}

export function normalizeBrandAccent(accent?: string | null): string | undefined {
  return isValidBrandAccent(accent) ? accent.trim().toLowerCase() : undefined;
}

function readCookieAccent(): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const prefix = `${BRAND_ACCENT_COOKIE}=`;
  for (const part of document.cookie.split(';')) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      try {
        const value = decodeURIComponent(trimmed.slice(prefix.length));
        const normalized = normalizeBrandAccent(value);
        if (normalized) return normalized;
      } catch {
        // Ignore malformed cookie value
      }
    }
  }
  return undefined;
}

export function getCachedBrandAccent(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    const cached = normalizeBrandAccent(sessionStorage.getItem(STORAGE_KEY));
    if (cached) return cached;
  } catch {
    // Ignore storage errors in restricted contexts
  }
  try {
    const persistent = normalizeBrandAccent(localStorage.getItem(STORAGE_KEY));
    if (persistent) return persistent;
  } catch {
    // Ignore storage errors in restricted contexts
  }
  const cookieAccent = readCookieAccent();
  if (cookieAccent) return cookieAccent;
  if (typeof document !== 'undefined') {
    const inlineAccent = normalizeBrandAccent(
      document.documentElement.style.getPropertyValue('--brand-accent'),
    );
    if (inlineAccent) return inlineAccent;
  }
  return undefined;
}

export function applyBrandTheme(accent?: string) {
  if (typeof document === 'undefined') return;
  const resolvedAccent = normalizeBrandAccent(accent) ?? getCachedBrandAccent();
  const theme = brandTheme(resolvedAccent);
  const root = document.documentElement;
  for (const [key, value] of Object.entries(theme)) {
    root.style.setProperty(key, value);
  }
  const normalized = normalizeBrandAccent(accent);
  if (normalized) {
    try {
      sessionStorage.setItem(STORAGE_KEY, normalized);
    } catch {
      // Ignore storage errors
    }
    try {
      localStorage.setItem(STORAGE_KEY, normalized);
      localStorage.setItem(BRAND_THEME_VARS_KEY, JSON.stringify(theme));
    } catch {
      // Ignore storage errors
    }
    try {
      const secureFlag =
        typeof location !== 'undefined' && location.protocol === 'https:'
          ? '; secure'
          : '';
      document.cookie = `${BRAND_ACCENT_COOKIE}=${encodeURIComponent(normalized)}; path=/; max-age=31536000; samesite=lax${secureFlag}`;
    } catch {
      // Ignore cookie errors in restricted contexts
    }
  }
}
