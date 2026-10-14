import { halmitBrand } from '@pos/contracts';
const DEFAULT_ACCENT = halmitBrand.accentColor;

function channels(hex: string) {
  return [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16));
}

function hexColor(rgb: number[]) {
  return `#${rgb.map((value) => Math.round(value).toString(16).padStart(2, '0')).join('')}`;
}

function luminance(rgb: number[]) {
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
  return {
    '--brand-accent': color,
    '--primary': action,
    '--primary-deep': action,
    '--primary-soft':
      color === DEFAULT_ACCENT
        ? '#eef3ed'
        : hexColor(rgb.map((value) => 255 * 0.96 + value * 0.04)),
    '--primary-border':
      color === DEFAULT_ACCENT
        ? '#a7b9a9'
        : hexColor(rgb.map((value) => 255 * 0.65 + value * 0.35)),
  };
}
