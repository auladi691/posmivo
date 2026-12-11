import type { ReactNode } from 'react';
import localFont from 'next/font/local';
import { ThemeProvider } from '@/lib/design-system/theme';
import { ThemeSwitcher } from '@/components/design-system/navigation';
import './site.css';

const geist = localFont({
  src: '../node_modules/next/dist/next-devtools/server/font/geist-latin.woff2',
  variable: '--font-geist',
  display: 'swap',
});

export const metadata = {
  title: 'Posmivo | Kasir untuk kedai dan toko',
  description: 'Coba satu shift kasir dengan data contoh, lalu bandingkan paket untuk outletmu.',
  icons: { icon: '/posmivo-light.webp' },
};

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="id" suppressHydrationWarning className={geist.variable}>
    <body><ThemeProvider>
      <a className="skip" href="#utama">Lewati ke isi</a>
      <header className="wrap">
        <a className="brand" href="/" aria-label="Beranda Posmivo">
          <img className="lightMark" src="/posmivo-light.webp" width="40" height="40" alt="" />
          <img className="darkMark" src="/posmivo-dark.webp" width="40" height="40" alt="" />Posmivo
        </a>
        <nav aria-label="Navigasi utama"><a href="/demo/">Demo kasir</a><a href="/#paket">Paket</a></nav>
      </header>
      {children}
      <footer className="wrap"><span>Posmivo · Pratinjau lokal</span><ThemeSwitcher compact /></footer>
    </ThemeProvider></body>
  </html>;
}
