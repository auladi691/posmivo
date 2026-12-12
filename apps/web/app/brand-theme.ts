type Rgb = [number, number, number];

export const APPEARANCE_CUSTOMIZATION_ENABLED = false;

export const accentPresets: Array<{ hex: string; name: string }> = [
  { hex: '#1d65f3', name: 'Blue Ribbon' },
  { hex: '#333f48', name: 'Dark Azure' },
  { hex: '#0b0c0d', name: 'Onyx' },
  { hex: '#5a3a22', name: 'Espresso' },
  { hex: '#8a2f45', name: 'Berry' },
  { hex: '#1c8370', name: 'Emerald' },
  { hex: '#a32b2b', name: 'Merah' },
];

const DEFAULT_ACCENT = '#1d65f3';
const LEGACY_PASSPORT_ACCENT = '#007cff'; // audit:legacy-map
const LEGACY_ORANGE_ACCENT = '#fa5f05';
const LEGACY_STORE_ACCENT = '#294b38'; // audit:legacy-map
const LEGACY_BLUE_ACCENT = '#0072ff';
const LEGACY_V9_FOREST_ACCENT = '#1d411c';
const LEGACY_INK_ACCENT = '#191919';

export function resolveShellBrandAccent(accent?: string | null): string {
  if (!APPEARANCE_CUSTOMIZATION_ENABLED) return DEFAULT_ACCENT;
  const normalized = normalizeBrandAccent(accent);
  if (
    !normalized ||
    normalized === LEGACY_PASSPORT_ACCENT ||
    normalized === LEGACY_ORANGE_ACCENT ||
    normalized === LEGACY_STORE_ACCENT ||
    normalized === LEGACY_BLUE_ACCENT ||
    normalized === LEGACY_V9_FOREST_ACCENT ||
    normalized === LEGACY_INK_ACCENT
  ) {
    return DEFAULT_ACCENT;
  }
  return normalized;
}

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

export interface BrandThemeVars {
  '--brand-accent': string;
  '--brand-vivid': string;
  '--primary': string;
  '--primary-deep': string;
  '--primary-foreground': string;
  '--primary-soft': string;
  '--primary-border': string;
  '--accent': string;
  '--accent-foreground': string;
  '--surface-tint': string;
  '--surface-tint-foreground': string;
  '--color-accent-muted': string;
  '--color-on-accent': string;
  '--tinted-label': string;
  '--ring': string;
  '--sidebar-primary': string;
  '--sidebar-primary-foreground': string;
  '--sidebar-accent': string;
  '--sidebar-accent-foreground': string;
  '--brand-line': string;
  '--brand-wash': string;
  '--brand-track': string;
}

const VELODROME_LIGHT_THEME: BrandThemeVars = {
  '--brand-accent': '#1d65f3',
  '--brand-vivid': '#154fc4',
  '--primary': '#1d65f3',
  '--primary-deep': '#154fc4',
  '--primary-foreground': '#ffffff',
  '--primary-soft': '#e8f1ff',
  '--primary-border': '#dfe8f5',
  '--accent': '#e8f1ff',
  '--accent-foreground': '#112444',
  '--surface-tint': '#e5f5fa',
  '--surface-tint-foreground': '#174e68',
  '--color-accent-muted': '#e8f1ff',
  '--color-on-accent': '#ffffff',
  '--tinted-label': '#1d65f3',
  '--ring': '#1d65f3',
  '--sidebar-primary': '#1d65f3',
  '--sidebar-primary-foreground': '#ffffff',
  '--sidebar-accent': '#e8f1ff',
  '--sidebar-accent-foreground': '#112444',
  '--brand-line': '#dfe8f5',
  '--brand-wash': '#e8f1ff',
  '--brand-track': '#dfe8f5',
};

const INK_LIGHT_THEME: BrandThemeVars = {
  '--brand-accent': '#0b0c0d',
  '--brand-vivid': '#0b0c0d',
  '--primary': '#0b0c0d',
  '--primary-deep': '#0b0c0d',
  '--primary-foreground': '#ffffff',
  '--primary-soft': '#f2f2f2',
  '--primary-border': '#d4d6d8',
  '--accent': '#0b0c0d',
  '--accent-foreground': '#ffffff',
  '--surface-tint': '#f2f2f2',
  '--surface-tint-foreground': '#0b0c0d',
  '--color-accent-muted': '#f2f2f2',
  '--color-on-accent': '#ffffff',
  '--tinted-label': '#0b0c0d',
  '--ring': '#333f48',
  '--sidebar-primary': '#0b0c0d',
  '--sidebar-primary-foreground': '#ffffff',
  '--sidebar-accent': '#f2f2f2',
  '--sidebar-accent-foreground': '#0b0c0d',
  '--brand-line': '#d4d6d8',
  '--brand-wash': '#f6f6f6',
  '--brand-track': '#e6e8ea',
};

export function brandTheme(accent?: string): BrandThemeVars {
  const color = /^#[0-9a-f]{6}$/i.test(accent ?? '')
    ? accent!.toLowerCase()
    : DEFAULT_ACCENT;
  if (color === DEFAULT_ACCENT) {
    return { ...VELODROME_LIGHT_THEME };
  }
  const rgb = channels(color);
  // Monochrome (ink) accents skip the tinted washes entirely: parity with CSS tokens.
  if (luminance(rgb) < 0.02) {
    return { ...INK_LIGHT_THEME, '--brand-accent': color, '--brand-vivid': color };
  }
  const soft = hexColor(rgb.map((value) => 255 * 0.96 + value * 0.04));
  const softLum = luminance(channels(soft));
  let action = color;
  // Keep white labels on primary controls (>= 4.6:1) and accented labels on soft fills (>= 4.6:1).
  for (
    let factor = 1;
    factor > 0 &&
    (1.05 / (luminance(channels(action)) + 0.05) < 4.6 ||
      (softLum + 0.05) / (luminance(channels(action)) + 0.05) < 4.6);
    factor -= 0.02
  ) {
    action = hexColor(rgb.map((value) => value * Math.max(0, factor)));
  }
  const tintedLabel = action;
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
    '--brand-vivid': color,
    '--primary': action,
    '--primary-deep': action,
    '--primary-foreground': '#ffffff',
    '--primary-soft': soft,
    '--primary-border': border,
    '--accent': action,
    '--accent-foreground': '#ffffff',
    '--surface-tint': soft,
    '--surface-tint-foreground': tintedLabel,
    '--color-accent-muted': soft,
    '--color-on-accent': '#ffffff',
    '--tinted-label': tintedLabel,
    '--ring': action,
    '--sidebar-primary': action,
    '--sidebar-primary-foreground': '#ffffff',
    '--sidebar-accent': soft,
    '--sidebar-accent-foreground': tintedLabel,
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
  const resolvedAccent = APPEARANCE_CUSTOMIZATION_ENABLED
    ? normalizeBrandAccent(accent) ?? getCachedBrandAccent()
    : DEFAULT_ACCENT;
  const root = document.documentElement;
  const theme = brandTheme(resolvedAccent);
  for (const [key, value] of Object.entries(theme) as Array<[string, string]>) {
    root.style.setProperty(key, value);
  }
  const normalized = APPEARANCE_CUSTOMIZATION_ENABLED
    ? normalizeBrandAccent(accent)
    : undefined;
  if (normalized) {
    try {
      sessionStorage.setItem(STORAGE_KEY, normalized);
    } catch {
      // Ignore storage errors
    }
    try {
      localStorage.setItem(STORAGE_KEY, normalized);
      localStorage.setItem(BRAND_THEME_VARS_KEY, JSON.stringify(brandTheme(normalized)));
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
      // Ignore cookie errors
    }
  }
}
