import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'HalmitPOS',
    short_name: 'HalmitPOS',
    start_url: '/',
    display: 'standalone',
    background_color: '#ececee',
    theme_color: '#111111',
    icons: [
      {
        src: '/images/brand/posmivo-pwa-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/images/brand/posmivo-pwa-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
      {
        src: '/images/brand/posmivo-pwa-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
