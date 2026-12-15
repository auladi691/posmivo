import type { Metadata } from 'next';

function origin(value: string, local = false) {
  const url = new URL(value);
  const host = url.hostname.replace(/\.$/, '');
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(host);
  const permanent = /^[a-z0-9.-]+\.[a-z]{2,}$/.test(host) &&
    !/(^|\.)(localhost|local|instabox\.tech|prized\.dev|ngrok\.io|trycloudflare\.com)$/.test(host);
  const preview = local && loopback && ['http:', 'https:'].includes(url.protocol);
  if (url.username || url.password || url.pathname !== '/' || url.search || url.hash ||
      (!preview && (!permanent || url.protocol !== 'https:'))) {
    throw new Error('Gunakan origin HTTPS resmi tanpa path atau kredensial. Loopback hanya untuk pratinjau lokal.');
  }
  return url.origin;
}

export const siteOrigin = process.env.POSMIVO_SITE_ORIGIN ? origin(process.env.POSMIVO_SITE_ORIGIN) : null;
const cashier = origin(process.env.POSMIVO_CASHIER_ORIGIN ?? 'http://localhost:3192', !siteOrigin);
export const access = {
  free: new URL('/?daftar=free', cashier).href,
  pro: new URL('/?daftar=pro', cashier).href,
  login: new URL('/', cashier).href,
};

export function pageMetadata(path: string, content: Metadata): Metadata {
  if (!siteOrigin || content.robots) return content;
  const url = new URL(path, siteOrigin).href;
  return { ...content, alternates: { canonical: url }, openGraph: {
    type: 'website', siteName: 'Posmivo', locale: 'id_ID', url,
    title: String(content.title), description: content.description ?? undefined,
    images: [new URL('/art/hero-pagi.webp', siteOrigin).href],
  } };
}
