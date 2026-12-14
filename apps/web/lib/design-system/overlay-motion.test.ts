import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { dsTransitions, dsVariants, resolveTransition } from './motion';

it.each(['dialog', 'popover', 'sideSheet'] as const)('%s fades without changing position', (overlay) => {
  expect(dsVariants[overlay]).toEqual({
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
  });
});

it('makes reduced-motion entrances instant and preserves vertical sheet travel otherwise', () => {
  for (const overlay of ['dialog', 'popover', 'sheet'] as const) {
    expect(resolveTransition(dsTransitions[overlay], true)).toEqual({ duration: 0 });
  }
  expect(dsVariants.sheet.initial).toMatchObject({ y: expect.any(Number) });
  expect(dsVariants.sheet.initial).not.toHaveProperty('x');
  expect(dsVariants.sheet.animate).toMatchObject({ y: 0 });
});

it('uses opacity-only CSS on centered topbar popups without replacing their centering transform', () => {
  const styles = readFileSync(new URL('../../app/styles.css', import.meta.url), 'utf8');
  const velodrome = readFileSync(new URL('../../app/velodrome.css', import.meta.url), 'utf8');
  const keyframes = styles.match(/@keyframes panel-enter\s*\{((?:[^{}]|\{[^{}]*\})*)\}/)?.[1];
  expect(keyframes).toMatch(/^\s*from\s*\{\s*opacity:\s*[\d.]+;\s*\}\s*$/);
  expect(styles).toMatch(/\.topbarPopover\s*\{\s*animation:\s*panel-enter\b/);
  const centered = velodrome.match(/\.vdShell \.topbarPopover:not\(\.notificationPopover\)\s*\{([^{}]+)\}/g);
  expect(centered?.join('\n')).toContain('transform: translate(-50%, -50%);');
  expect(centered?.join('\n')).not.toContain('animation:');
});
