import { describe, expect, it } from 'vitest';
import { brandTheme } from './brand-theme';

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
    expect(brandTheme()['--primary-deep']).toBe('#294b38');
  });
});
