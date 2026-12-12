type Rgb = [number, number, number];

export const THEME_MODE_ENABLED = false;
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

const VELODROME_DARK_THEME: BrandThemeVars = {
  '--brand-accent': '#b2d444',
  '--brand-vivid': '#c5d94a',
  '--primary': '#1d65f3',
  '--primary-deep': '#154fc4',
  '--primary-foreground': '#ffffff',
  '--primary-soft': '#22252c',
  '--primary-border': '#2d313b',
  '--accent': '#22252c',
  '--accent-foreground': '#f3f4f6',
  '--surface-tint': '#1f2b14',
  '--surface-tint-foreground': '#c9e66b',
  '--color-accent-muted': '#22252c',
  '--color-on-accent': '#ffffff',
  '--tinted-label': '#a78bfa',
  '--ring': '#a78bfa',
  '--sidebar-primary': '#1d65f3',
  '--sidebar-primary-foreground': '#ffffff',
  '--sidebar-accent': '#22252c',
  '--sidebar-accent-foreground': '#f3f4f6',
  '--brand-line': '#2d313b',
  '--brand-wash': '#22252c',
  '--brand-track': '#2d313b',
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

const INK_DARK_THEME: BrandThemeVars = {
  '--brand-accent': '#f6f6f6',
  '--brand-vivid': '#f6f6f6',
  '--primary': '#f6f6f6',
  '--primary-deep': '#f6f6f6',
  '--primary-foreground': '#0b0c0d',
  '--primary-soft': '#24292e',
  '--primary-border': '#333f48',
  '--accent': '#f6f6f6',
  '--accent-foreground': '#0b0c0d',
  '--surface-tint': '#24292e',
  '--surface-tint-foreground': '#f6f6f6',
  '--color-accent-muted': '#24292e',
  '--color-on-accent': '#0b0c0d',
  '--tinted-label': '#f6f6f6',
  '--ring': '#f6f6f6',
  '--sidebar-primary': '#f6f6f6',
  '--sidebar-primary-foreground': '#0b0c0d',
  '--sidebar-accent': '#24292e',
  '--sidebar-accent-foreground': '#f6f6f6',
  '--brand-line': '#333f48',
  '--brand-wash': '#1b1f24',
  '--brand-track': '#2a333c',
};

export function brandTheme(
  accent?: string,
  mode: 'light' | 'dark' = 'light',
): BrandThemeVars {
  if (mode === 'dark') {
    return brandThemeForMode(accent, 'dark');
  }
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

/**
 * Generates mode-aware brand accent variables so outlet branding keeps WCAG AA
 * readability in both Light (#ffffff surface) and Dark (#0b0c0d surface) modes.
 */
export function brandThemeForMode(
  accent?: string,
  mode: 'light' | 'dark' = 'light',
): BrandThemeVars {
  if (mode === 'light') return brandTheme(accent);

  const color = /^#[0-9a-f]{6}$/i.test(accent ?? '')
    ? accent!.toLowerCase()
    : DEFAULT_ACCENT;
  if (color === DEFAULT_ACCENT) {
    return { ...VELODROME_DARK_THEME };
  }
  const rgb = channels(color);
  const darkBase: Rgb = [11, 12, 13];
  const mix = (a: Rgb, b: Rgb, weightA: number): Rgb => [
    a[0] * weightA + b[0] * (1 - weightA),
    a[1] * weightA + b[1] * (1 - weightA),
    a[2] * weightA + b[2] * (1 - weightA),
  ];

  // Monochrome accents: invert into the ink action (white fill, onyx label).
  if (luminance(rgb) < 0.02 || luminance(rgb) > 0.95) {
    return { ...INK_DARK_THEME, '--brand-accent': '#f6f6f6', '--brand-vivid': '#f6f6f6' };
  }

  // Action fill against white text: maintain >= 4.8:1 in dark surfaces
  let actionFill = color;
  for (
    let factor = 1;
    factor > 0.2 && 1.05 / (luminance(channels(actionFill)) + 0.05) < 4.9;
    factor -= 0.03
  ) {
    actionFill = hexColor(rgb.map((v) => v * factor));
  }

  // Soft tinted badge/nav active surface blended into the onyx ground
  const soft = hexColor(mix(rgb, darkBase, 0.24));
  const softLum = luminance(channels(soft));

  // Readable bright accent label against both #0b0c0d and soft surface (>= 5.2:1)
  let brightLabel = color;
  for (
    let whiteWeight = 0;
    whiteWeight <= 0.88 &&
    ((luminance(channels(brightLabel)) + 0.05) / (softLum + 0.05) < 5.2 ||
      (luminance(channels(brightLabel)) + 0.05) / (luminance(darkBase) + 0.05) <
        5.5);
    whiteWeight += 0.04
  ) {
    brightLabel = hexColor(mix([255, 255, 255], rgb, whiteWeight));
  }

  const border = hexColor(mix(channels(brightLabel), darkBase, 0.42));

  return {
    '--brand-accent': brightLabel,
    '--brand-vivid': color,
    '--primary': actionFill,
    '--primary-deep': brightLabel,
    '--primary-foreground': '#ffffff',
    '--primary-soft': soft,
    '--primary-border': border,
    '--accent': actionFill,
    '--accent-foreground': '#ffffff',
    '--surface-tint': soft,
    '--surface-tint-foreground': brightLabel,
    '--color-accent-muted': soft,
    '--color-on-accent': '#ffffff',
    '--tinted-label': brightLabel,
    '--ring': brightLabel,
    '--sidebar-primary': actionFill,
    '--sidebar-primary-foreground': '#ffffff',
    '--sidebar-accent': soft,
    '--sidebar-accent-foreground': brightLabel,
    '--brand-line': hexColor(mix(rgb, darkBase, 0.32)),
    '--brand-wash': hexColor(mix(rgb, darkBase, 0.14)),
    '--brand-track': hexColor(mix(rgb, darkBase, 0.22)),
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

export function applyBrandTheme(
  accent?: string,
  mode?: 'light' | 'dark',
) {
  if (typeof document === 'undefined') return;
  const resolvedAccent = APPEARANCE_CUSTOMIZATION_ENABLED
    ? normalizeBrandAccent(accent) ?? getCachedBrandAccent()
    : DEFAULT_ACCENT;
  const root = document.documentElement;
  const resolvedMode = !THEME_MODE_ENABLED ? 'light' :
    mode ??
    (root.dataset.theme === 'dark' || root.classList.contains('dark')
      ? 'dark'
      : 'light');
  const theme = brandThemeForMode(resolvedAccent, resolvedMode);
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
