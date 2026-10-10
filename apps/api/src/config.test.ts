import { describe, expect, it } from 'vitest';
import { loadConfig } from './config.js';

describe('configuration', () => {
  it('rejects weak secrets', () => {
    expect(() =>
      loadConfig({
        DATABASE_URL: 'postgresql://pos:pos@localhost:5432/pos',
        JWT_SECRET: 'short',
      }),
    ).toThrow();
  });
});
