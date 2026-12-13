import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const css = readFileSync(new URL('./cashier-product-card.module.css', import.meta.url), 'utf8');

it('fits two desktop/tablet cards in a 414px product pane', () => {
  const track = css.match(/div\.grid:global\(\.productGrid\)\s*\{\s*grid-template-columns: repeat\(auto-fill, minmax\(min\(100%, (\d+)rem\), 1fr\)\)/);
  expect(track).not.toBeNull();
  const gap = 12;
  expect(Math.floor((414 + gap) / (Number(track?.[1]) * 16 + gap))).toBe(2);
});
