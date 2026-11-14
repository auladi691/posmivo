import type { Metadata, Viewport } from 'next';
import { cookies } from 'next/headers';
import type { CSSProperties } from 'react';
import {
  BRAND_ACCENT_COOKIE,
  BRAND_THEME_VARS_KEY,
  brandTheme,
  normalizeBrandAccent,
} from './brand-theme';
import { FeedbackProvider } from './feedback';
import { ServiceWorkerRegistration } from './service-worker-registration';
import './styles.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
};

export const metadata: Metadata = {
  title: 'Halmit | Coffee & Resto',
  description:
    'Ruang kerja Halmit untuk pesanan, persediaan, dan operasional coffee & resto.',
  icons: {
    icon: '/images/halmit-logo.png',
    apple: '/images/halmit-logo.png',
  },
};

const PRE_PAINT_THEME_SCRIPT = `try{var s=document.documentElement.style;if(!s.getPropertyValue('--brand-accent')){var raw=null;try{raw=sessionStorage.getItem('${BRAND_THEME_VARS_KEY}')||localStorage.getItem('${BRAND_THEME_VARS_KEY}');}catch(e){}if(raw){var vars=JSON.parse(raw);for(var k in vars){if(Object.prototype.hasOwnProperty.call(vars,k)&&k.indexOf('--')===0)s.setProperty(k,vars[k]);}}}}catch(e){}`;

async function resolveInitialBrandAccent(): Promise<string | undefined> {
  try {
    const cookieStore = await cookies();
    const fromCookie = normalizeBrandAccent(
      cookieStore.get(BRAND_ACCENT_COOKIE)?.value,
    );
    if (fromCookie) return fromCookie;
  } catch {
    // Fallback to setup fetch when cookies are unavailable
  }
  try {
    const response = await fetch(
      `${process.env.API_URL ?? 'http://127.0.0.1:4000'}/v1/auth/setup`,
      { cache: 'no-store', signal: AbortSignal.timeout(1000) },
    );
    if (response.ok) {
      const data = await response.json();
      return normalizeBrandAccent(data?.organization?.accentColor);
    }
  } catch {
    // Fallback cleanly to default palette if API is offline during boot
  }
  return undefined;
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const initialAccent = await resolveInitialBrandAccent();
  const initialStyle = initialAccent
    ? (brandTheme(initialAccent) as CSSProperties)
    : undefined;

  return (
    <html lang="id" style={initialStyle} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: PRE_PAINT_THEME_SCRIPT }}
        />
      </head>
      <body>
        <FeedbackProvider>{children}</FeedbackProvider>
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}
