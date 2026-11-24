import type { Metadata, Viewport } from 'next';
import { cookies } from 'next/headers';
import type { CSSProperties } from 'react';
import {
  APPEARANCE_CUSTOMIZATION_ENABLED,
  BRAND_ACCENT_COOKIE,
  BRAND_THEME_VARS_KEY,
  brandThemeForMode,
  normalizeBrandAccent,
  resolveShellBrandAccent,
} from './brand-theme';
import { ServiceWorkerRegistration } from './service-worker-registration';
import { BrandSplash } from './splash';
import './globals.css';
import { Inter, Instrument_Serif, Plus_Jakarta_Sans } from 'next/font/google';
import { cn } from '@/lib/utils';
import { V8RootProviders } from '@/components/v8/providers';
import {
  THEME_COOKIE_NAME,
  THEME_STORAGE_KEY,
  normalizeThemeMode,
  type ThemeMode,
} from '@/lib/v8/theme';
import {
  LOCALE_COOKIE_NAME,
  normalizeLocale,
  type Locale,
} from '@/lib/v8/i18n';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-jakarta',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: 'italic',
  variable: '--font-instrument-serif',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
};

export const metadata: Metadata = {
  title: 'posmivo | Smart POS for Every Business',
  description:
    'posmivo: Smart POS for Every Business. Modern, Innovative, Versatile, Optimized untuk operasional kasir, pesanan, stok, dan laporan.',
  icons: {
    icon: '/icon.svg',
    apple: '/icon.svg',
  },
};

const PRE_PAINT_THEME_SCRIPT = `try{var d=document.documentElement,s=d.style,m=null;try{m=localStorage.getItem('${THEME_STORAGE_KEY}');}catch(e){}if(m!=='light'&&m!=='dark'&&m!=='system'){m=d.dataset.themeMode||'light';}var sysDark=typeof window.matchMedia==='function'&&window.matchMedia('(prefers-color-scheme: dark)').matches;var resolved=m==='system'?(sysDark?'dark':'light'):m;d.dataset.themeMode=m;d.dataset.theme=resolved;d.classList.toggle('dark',resolved==='dark');d.classList.toggle('light',resolved==='light');var meta=document.querySelector('meta[name="color-scheme"]');if(meta)meta.content=m==='system'?'light dark':resolved;if(resolved==='light'&&!s.getPropertyValue('--brand-accent')){var raw=null;try{raw=sessionStorage.getItem('${BRAND_THEME_VARS_KEY}')||localStorage.getItem('${BRAND_THEME_VARS_KEY}');}catch(e){}if(raw){var vars=JSON.parse(raw);var saved=String(vars['--brand-accent']||'').toLowerCase();if(saved&&saved!=='#294b38'&&saved!=='#191919'&&saved!=='#0072ff'&&saved!=='#1d411c'){for(var k in vars){if(Object.prototype.hasOwnProperty.call(vars,k)&&k.indexOf('--')===0)s.setProperty(k,vars[k]);}}}}}catch(e){}`;

async function resolveInitialBootPrefs(): Promise<{
  accent?: string;
  themeMode: ThemeMode;
  locale: Locale;
}> {
  let themeMode: ThemeMode = 'light';
  let locale: Locale = 'id';
  let accent: string | undefined;

  try {
    const cookieStore = await cookies();
    locale = normalizeLocale(cookieStore.get(LOCALE_COOKIE_NAME)?.value) ?? 'id';
    if (!APPEARANCE_CUSTOMIZATION_ENABLED) return { themeMode, locale };
    themeMode =
      normalizeThemeMode(cookieStore.get(THEME_COOKIE_NAME)?.value) ?? 'light';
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
  const { accent: initialAccent, themeMode: initialThemeMode, locale: initialLocale } =
    await resolveInitialBootPrefs();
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
        inter.variable,
        jakarta.variable,
        instrumentSerif.variable,
      )}
    >
      <head>
        <meta name="color-scheme" content={metaColorScheme} />
        {/* Dynamic Type / OS text scaling (Apple HIG): seluruh tipografi
            berbasis rem sehingga aman diskalakan mengikuti preferensi OS. */}
        <meta name="text-scale" content="scale" />
        {/* Polyfill sementara khusus audit di host preview non-HTTPS; dikembalikan setelah audit. */}
        <script
          dangerouslySetInnerHTML={{
            __html: "if(!crypto.randomUUID)crypto.randomUUID=function(){var b=crypto.getRandomValues(new Uint16Array(8));b[3]=(b[3]&4095)|16384;b[4]=(b[4]&16383)|32768;var h=Array.from(b,function(v){return v.toString(16).padStart(4,'0')}).join('');return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20)};",
          }}
        />
        {APPEARANCE_CUSTOMIZATION_ENABLED && (
          <script dangerouslySetInnerHTML={{ __html: PRE_PAINT_THEME_SCRIPT }} />
        )}
      </head>
      <body>
        <BrandSplash />
        <V8RootProviders
          initialThemeMode={initialThemeMode}
          initialLocale={initialLocale}
        >
          {children}
        </V8RootProviders>
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}
