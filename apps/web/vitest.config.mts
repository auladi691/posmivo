import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Next preserves JSX for its compiler; component tests need JSX transformed.
  oxc: { jsx: { runtime: 'automatic' } },
  test: { setupFiles: ['./vitest.setup.ts'] },
});
