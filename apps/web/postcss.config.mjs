import { fileURLToPath } from 'node:url';

const unwrapLayers = fileURLToPath(
  new URL('./postcss-unwrap-layers.cjs', import.meta.url),
);

const config = {
  plugins: {
    '@tailwindcss/postcss': {},
    // Dedicated build for terminals whose WebView ignores @layer entirely.
    ...(process.env.POSMIVO_LEGACY_WEBVIEW === '1'
      ? { [unwrapLayers]: {} }
      : {}),
  },
};

export default config;
