import type { MetadataRoute } from 'next';
import { siteOrigin } from './access';
import { draftRoutes, routes } from './site';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = siteOrigin;
  if (!origin) return [];
  return routes.filter((r) => !draftRoutes.includes(r)).map((r) => ({ url: new URL(r, origin).href }));
}
