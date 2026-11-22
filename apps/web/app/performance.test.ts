import { readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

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
});
