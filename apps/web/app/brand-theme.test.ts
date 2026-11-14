// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import { brandTheme, applyBrandTheme } from './brand-theme';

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
  it('leaves server markup untouched on import and restores the cached accent when explicitly applied', async () => {
    const root = document.documentElement;
    const previousStyle = root.getAttribute('style');
    const previousAccent = sessionStorage.getItem('pos:brand-accent');
    try {
      root.removeAttribute('style');
      sessionStorage.removeItem('pos:brand-accent');
      localStorage.removeItem('pos:brand-accent');
      localStorage.removeItem('pos:brand-theme-vars');
      document.cookie = 'pos_brand_accent=; path=/; max-age=0';
      sessionStorage.setItem('pos:brand-accent', '#d64005');
      vi.resetModules();
      const theme = await import('./brand-theme');
      expect(root.getAttribute('style')).toBeNull();

      theme.applyBrandTheme();
      expect(root.style.getPropertyValue('--brand-accent')).toBe('#d64005');
      theme.applyBrandTheme('#294b38');
      expect(root.style.getPropertyValue('--brand-accent')).toBe('#294b38');
      expect(sessionStorage.getItem('pos:brand-accent')).toBe('#294b38');
      expect(localStorage.getItem('pos:brand-accent')).toBe('#294b38');
      expect(document.cookie).toContain('pos_brand_accent=%23294b38');

      // Survives a new tab/session where sessionStorage is cleared
      sessionStorage.removeItem('pos:brand-accent');
      expect(theme.getCachedBrandAccent()).toBe('#294b38');
    } finally {
      if (previousStyle === null) root.removeAttribute('style');
      else root.setAttribute('style', previousStyle);
      if (previousAccent === null)
        sessionStorage.removeItem('pos:brand-accent');
      else sessionStorage.setItem('pos:brand-accent', previousAccent);
      localStorage.removeItem('pos:brand-accent');
      localStorage.removeItem('pos:brand-theme-vars');
      document.cookie = 'pos_brand_accent=; path=/; max-age=0';
    }
  });
  it.each([
    '#ffffff',
    '#ffff00',
    '#00ff00',
    '#000000',
    '#ff0000',
    '#1c8370',
    '#2d71f8',
    '#294b38',
  ])('keeps %s as the identity while providing readable controls', (color) => {
    const theme = brandTheme(color);
    const action = luminance(theme['--primary-deep']);
    const soft = luminance(theme['--primary-soft']);
    expect(theme['--brand-accent']).toBe(color);
    expect(1.05 / (action + 0.05)).toBeGreaterThanOrEqual(4.5);
    expect((soft + 0.05) / (action + 0.05)).toBeGreaterThanOrEqual(4.5);
  });
  it('uses the established palette for absent or invalid colors', () => {
    expect(brandTheme()).toEqual(brandTheme('not-a-color'));
    expect(brandTheme()['--primary-deep']).toBe(
      brandTheme('#2c72f7')['--primary-deep'],
    );
  });

  it('applies theme custom properties to document.documentElement', () => {
    applyBrandTheme('#d64005');
    const root = document.documentElement;
    const theme = brandTheme('#d64005');
    expect(root.style.getPropertyValue('--brand-accent')).toBe('#d64005');
    expect(root.style.getPropertyValue('--primary-deep')).toBe(
      theme['--primary-deep'],
    );
    expect(root.style.getPropertyValue('--accent')).toBe(theme['--accent']);
    expect(root.style.getPropertyValue('--primary-soft')).toBe(
      theme['--primary-soft'],
    );
    expect(root.style.getPropertyValue('--brand-wash')).toBe(
      theme['--brand-wash'],
    );
  });
});
