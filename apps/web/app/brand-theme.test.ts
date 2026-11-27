// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import {
  brandTheme,
  applyBrandTheme,
  resolveShellBrandAccent,
} from './brand-theme';

function luminance(hex: string) {
  const linear = [1, 3, 5].map((offset) => {
    const channel = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return linear[0]! * 0.2126 + linear[1]! * 0.7152 + linear[2]! * 0.0722;
}

describe('brand color readability', () => {
  it('ignores saved and incoming accents without overwriting the saved preference while honoring light and dark modes', () => {
    const root = document.documentElement;
    const previousStyle = root.getAttribute('style');
    const previousAccent = sessionStorage.getItem('pos:brand-accent');
    try {
      sessionStorage.setItem('pos:brand-accent', '#d64005');
      applyBrandTheme(undefined, 'dark');
      expect(root.style.getPropertyValue('--brand-accent')).toBe('#b2d444');
      expect(root.style.getPropertyValue('--primary')).toBe('#f3f4f6');
      expect(root.style.getPropertyValue('--primary-foreground')).toBe('#111111');
      expect(root.style.getPropertyValue('--primary-soft')).toBe('#22252c');
      applyBrandTheme('#294b38', 'light');
      expect(root.style.getPropertyValue('--brand-accent')).toBe('#9dbf3a');
      expect(root.style.getPropertyValue('--primary')).toBe('#111111');
      expect(root.style.getPropertyValue('--primary-soft')).toBe('#f5f5f7');
      expect(sessionStorage.getItem('pos:brand-accent')).toBe('#d64005');
    } finally {
      if (previousStyle === null) root.removeAttribute('style');
      else root.setAttribute('style', previousStyle);
      if (previousAccent === null) sessionStorage.removeItem('pos:brand-accent');
      else sessionStorage.setItem('pos:brand-accent', previousAccent);
    }
  });
  it.each([
    '#ffffff',
    '#ffff00',
    '#00ff00',
    '#000000',
    '#ff0000',
    '#007cff',
    '#1c8370',
    '#2d71f8',
    '#294b38',
  ])('keeps %s as the identity while providing readable controls', (color) => {
    const theme = brandTheme(color);
    const action = luminance(theme['--primary-deep']);
    const soft = luminance(theme['--primary-soft']);
    expect(theme['--brand-accent']).toBe(color === '#007cff' ? '#9dbf3a' : color);
    expect(1.05 / (action + 0.05)).toBeGreaterThanOrEqual(4.5);
    expect((soft + 0.05) / (action + 0.05)).toBeGreaterThanOrEqual(4.5);
  });
  it('uses the established palette for absent or invalid colors', () => {
    expect(brandTheme()).toEqual(brandTheme('not-a-color'));
    const theme = brandTheme();
    expect(theme['--brand-accent']).toBe('#9dbf3a');
    expect(1.05 / (luminance(theme['--primary']) + 0.05)).toBeGreaterThanOrEqual(4.5);
  });

  it('uses the fixed shell accent key for default, legacy, and custom colors', () => {
    for (const accent of [undefined, '#191919', '#294B38', '#0072ff', '#1d411c', '#d64005']) {
      expect(resolveShellBrandAccent(accent)).toBe('#007cff');
    }
  });
});
