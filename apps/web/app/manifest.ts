import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'HalmitPOS',
    short_name: 'HalmitPOS',
    description:
      'Point of Sale cerdas untuk operasional kafe, restoran, dan bisnis F&B.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    display_override: ['standalone', 'minimal-ui'],
    orientation: 'any',
    lang: 'id',
    dir: 'ltr',
    categories: ['business', 'finance', 'productivity'],
    background_color: '#ececee',
    theme_color: '#ececee',
    icons: [
      {
        src: '/images/brand/posmivo-pwa-192.png?v=h2',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/images/brand/posmivo-pwa-512.png?v=h2',
        sizes: '512x512',
        type: 'image/png',
      },
      {
        src: '/images/brand/posmivo-pwa-maskable-512.png?v=h2',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
