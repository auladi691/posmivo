import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Posmivo',
    short_name: 'Posmivo',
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
    background_color: '#f3f7fc',
    theme_color: '#f3f7fc',
    icons: [
      {
        src: '/images/brand/posmivo-pwa-192.png?v=kafe1',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/images/brand/posmivo-pwa-512.png?v=kafe1',
        sizes: '512x512',
        type: 'image/png',
      },
      {
        src: '/images/brand/posmivo-pwa-maskable-512.png?v=kafe1',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
