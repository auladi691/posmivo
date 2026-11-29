import type { Metadata, Viewport } from 'next';
import { cookies } from 'next/headers';
import type { CSSProperties } from 'react';
import {
  APPEARANCE_CUSTOMIZATION_ENABLED,
  BRAND_ACCENT_COOKIE,
  THEME_MODE_ENABLED,
  brandThemeForMode,
  normalizeBrandAccent,
  resolveShellBrandAccent,
} from './brand-theme';
import { ServiceWorkerRegistration } from './service-worker-registration';
import { BrandSplash } from './splash';
import './globals.css';
import { Geist } from 'next/font/google';
import { cn } from '@/lib/utils';
import { DesignSystemProviders } from '@/components/design-system/providers';
import {
  DEFAULT_THEME_MODE,
  THEME_COOKIE_NAME,
  THEME_STORAGE_KEY,
  normalizeThemeMode,
  type ThemeMode,
} from '@/lib/design-system/theme-mode';
import {
  LOCALE_COOKIE_NAME,
  normalizeLocale,
} from '@/lib/design-system/i18n/locale';
import type { Locale } from '@/lib/design-system/i18n/types';

const geist = Geist({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-geist',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ececee' },
    { media: '(prefers-color-scheme: dark)', color: '#111215' },
  ],
};

export const metadata: Metadata = {
  applicationName: 'HalmitPOS',
  title: 'HalmitPOS | Smart POS for Every Business',
  description:
    'HalmitPOS: Smart POS for Every Business. Modern, Innovative, Versatile, Optimized untuk operasional kasir, pesanan, stok, dan laporan.',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: 'HalmitPOS',
    statusBarStyle: 'default',
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: '/icon.svg?v=h2',
    apple: '/images/brand/posmivo-apple-touch-180.png?v=h2',
  },
};

const PRE_PAINT_THEME_SCRIPT = `try{var d=document.documentElement,m=null;try{m=localStorage.getItem('${THEME_STORAGE_KEY}');}catch(e){}if(m!=='light'&&m!=='dark'&&m!=='system'){m=d.dataset.themeMode;}if(m!=='light'&&m!=='dark'&&m!=='system'){m='${DEFAULT_THEME_MODE}';}var sysDark=typeof window.matchMedia==='function'&&window.matchMedia('(prefers-color-scheme: dark)').matches;var resolved=m==='system'?(sysDark?'dark':'light'):m;d.dataset.themeMode=m;d.dataset.theme=resolved;d.classList.toggle('dark',resolved==='dark');d.classList.toggle('light',resolved==='light');var meta=document.querySelector('meta[name="color-scheme"]');if(meta)meta.content=m==='system'?'light dark':resolved;var tMetas=document.querySelectorAll('meta[name="theme-color"]');for(var i=0;i<tMetas.length;i++){var tm=tMetas[i],med=tm.getAttribute('media')||'';tm.content=m==='system'?(med.indexOf('dark')>=0?'#111215':'#ececee'):(resolved==='dark'?'#111215':'#ececee');}}catch(e){}`;

async function resolveInitialBootPrefs(): Promise<{
  accent?: string;
  themeMode: ThemeMode;
  locale: Locale;
}> {
  let themeMode: ThemeMode = DEFAULT_THEME_MODE;
  let locale: Locale = 'id';
  let accent: string | undefined;

  try {
    const cookieStore = await cookies();
    locale = normalizeLocale(cookieStore.get(LOCALE_COOKIE_NAME)?.value) ?? 'id';
    if (THEME_MODE_ENABLED) {
      themeMode =
        normalizeThemeMode(cookieStore.get(THEME_COOKIE_NAME)?.value) ??
        DEFAULT_THEME_MODE;
    }
    if (!APPEARANCE_CUSTOMIZATION_ENABLED) return { themeMode, locale };
    const fromCookie = normalizeBrandAccent(
      cookieStore.get(BRAND_ACCENT_COOKIE)?.value,
    );
    if (fromCookie) accent = resolveShellBrandAccent(fromCookie);
  } catch {
    // Fallback cleanly when cookies are unavailable
  }

  if (APPEARANCE_CUSTOMIZATION_ENABLED && !accent) {
    try {
      const response = await fetch(
        `${process.env.API_URL ?? 'http://127.0.0.1:4000'}/v1/auth/setup`,
        { cache: 'no-store', signal: AbortSignal.timeout(1000) },
      );
      if (response.ok) {
        const data = await response.json();
        accent = resolveShellBrandAccent(data?.organization?.accentColor);
      }
    } catch {
      // Fallback cleanly to default palette if API is offline during boot
    }
  }

  return { accent, themeMode, locale };
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const {
    accent: initialAccent,
    themeMode: initialThemeMode,
    locale: initialLocale,
  } = await resolveInitialBootPrefs();
  const initialStyle =
    initialAccent && initialThemeMode !== 'system'
      ? (brandThemeForMode(
          initialAccent,
          initialThemeMode === 'dark' ? 'dark' : 'light',
        ) as CSSProperties)
      : undefined;
  const metaColorScheme =
    initialThemeMode === 'system' ? 'light dark' : initialThemeMode;
  const htmlThemeClass =
    initialThemeMode === 'dark'
      ? 'dark'
      : initialThemeMode === 'light'
        ? 'light'
        : undefined;

  return (
    <html
      lang={initialLocale}
      data-theme-mode={initialThemeMode}
      data-theme={initialThemeMode === 'system' ? undefined : initialThemeMode}
      style={initialStyle}
      suppressHydrationWarning
      className={cn(
        'font-sans antialiased',
        htmlThemeClass,
        geist.variable,
      )}
    >
      <head>
        <meta name="color-scheme" content={metaColorScheme} />
        <meta name="text-scale" content="scale" />
        {THEME_MODE_ENABLED && (
          <script dangerouslySetInnerHTML={{ __html: PRE_PAINT_THEME_SCRIPT }} />
        )}
      </head>
      <body>
        <BrandSplash />
        <DesignSystemProviders
          initialThemeMode={initialThemeMode}
          initialLocale={initialLocale}
        >
          {children}
        </DesignSystemProviders>
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}
