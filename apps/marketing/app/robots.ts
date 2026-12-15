import type { MetadataRoute } from 'next';
import { siteOrigin } from './access';

export const dynamic = 'force-static';

// Halaman kebijakan belum sah tetap noindex lewat metadata; sitemap hanya ditulis bila domain publik resmi diset.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/' },
    ...(siteOrigin ? { sitemap: new URL('/sitemap.xml', siteOrigin).href } : {}),
  };
}
