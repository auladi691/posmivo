export default {
  output: 'export',
  trailingSlash: true,
  devIndicators: false,
  images: { unoptimized: true },
  // Sama seperti apps/web: folder build alternatif bila .next/out terkunci izin lokal.
  ...(process.env.NEXT_DIST_DIR ? { distDir: process.env.NEXT_DIST_DIR } : {}),
};
