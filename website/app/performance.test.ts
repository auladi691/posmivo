import { readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import manifest from './manifest';

describe('application shell performance', () => {
  it('caches static assets without caching operational API responses', () => {
    const worker = readFileSync(
      new URL('../public/sw.js', import.meta.url),
      'utf8',
    );

    expect(worker).toContain("url.pathname.startsWith('/api/')");
    expect(worker).toContain("url.pathname.startsWith('/_next/static/')");
    expect(worker).toContain("url.pathname.startsWith('/images/')");
  });

  it('keeps first-screen brand assets lightweight', () => {
    const loginPhoto = statSync(
      new URL('../public/images/login-coffee.webp', import.meta.url),
    ).size;
    const logo = statSync(
      new URL('../public/images/posmivo-logo.png', import.meta.url),
    ).size;

    expect(loginPhoto).toBeLessThan(120_000);
    expect(logo).toBeLessThan(120_000);
  });

  it('ships launch icons at the dimensions declared in the manifest', () => {
    const { icons } = manifest();
    expect(icons).toHaveLength(3);
    for (const { src, sizes } of icons ?? []) {
      const bytes = readFileSync(new URL(`../public${src}`, import.meta.url));

      expect(bytes.subarray(12, 16).toString()).toBe('IHDR');
      expect(`${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`).toBe(sizes);
    }
  });

  // Zod (~90 KB gzip incl. locales) reached every client route through the contracts barrel.
  // Schemas now live in contracts/src/schemas.ts; the barrel's other modules must stay zod-free.
  it('keeps zod out of the contracts modules the web client imports', () => {
    for (const file of ['index', 'order-channels', 'printing', 'brand', 'order-workflow']) {
      const source = readFileSync(
        new URL(`../../../packages/contracts/src/${file}.ts`, import.meta.url),
        'utf8',
      );
      expect(source, file).not.toMatch(/from 'zod'/);
    }
  });
});
