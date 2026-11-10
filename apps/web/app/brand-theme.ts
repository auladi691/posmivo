import { halmitBrand } from '@pos/contracts';

type Rgb = [number, number, number];

export const accentPresets: Array<{ hex: string; name: string }> = [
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
      ? '#eef3ed'
      : hexColor(rgb.map((value) => 255 * 0.96 + value * 0.04));
  const border =
    color === DEFAULT_ACCENT
      ? '#a7b9a9'
      : hexColor(rgb.map((value) => 255 * 0.65 + value * 0.35));

  return {
    '--brand-accent': color,
    '--primary': action,
    '--primary-deep': action,
    '--primary-soft': soft,
    '--primary-border': border,
    '--accent': action,
    '--accent-foreground': '#ffffff',
    '--tinted-label': action,
    '--ring': action,
    '--brand-line': hexColor(rgb.map((v) => 255 * 0.8 + v * 0.2)),
    '--brand-wash': hexColor(rgb.map((v) => 255 * 0.97 + v * 0.03)),
    '--brand-track': hexColor(rgb.map((v) => 255 * 0.9 + v * 0.1)),
  };
}

const STORAGE_KEY = 'pos:brand-accent';

export function getCachedBrandAccent(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    const cached = sessionStorage.getItem(STORAGE_KEY);
    if (cached && /^#[0-9a-f]{6}$/i.test(cached)) return cached;
  } catch {
    // Ignore storage errors in restricted contexts
  }
  return undefined;
}

export function applyBrandTheme(accent?: string) {
  if (typeof document === 'undefined') return;
  const theme = brandTheme(accent ?? getCachedBrandAccent());
  const root = document.documentElement;
  for (const [key, value] of Object.entries(theme)) {
    root.style.setProperty(key, value);
  }
  if (accent && /^#[0-9a-f]{6}$/i.test(accent)) {
    try {
      sessionStorage.setItem(STORAGE_KEY, accent);
    } catch {
      // Ignore storage errors
    }
  }
}
