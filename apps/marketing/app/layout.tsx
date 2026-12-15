import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import localFont from 'next/font/local';
import { access, siteOrigin } from './access';
import { SiteHeader } from './site-header';
import { EventLinks } from './event-links';
import { whatsapp, footerLinks, serveLinks, manageLinks, solutionLinks, helpLinks } from './site';
import './site.css';

const publicSans = localFont({
  src: '../../web/app/fonts/PublicSans.ttf',
  weight: '100 900',
  variable: '--font-public-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: { default: 'Posmivo | Aplikasi kasir untuk kedai dan restoran', template: '%s | Posmivo' },
  description: 'Catat pesanan, terima pembayaran, dan cek hasil jualan di satu aplikasi kasir untuk kedai dan restoran. Mulai gratis untuk satu outlet.',
  icons: { icon: '/brand/icon.svg' },
  other: { 'text-scale': 'scale' },
  ...(siteOrigin ? { metadataBase: new URL(siteOrigin) } : {}),
};

export const viewport: Viewport = { colorScheme: 'only light' };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" data-theme="light" className={`light ${publicSans.variable}`}>
      <body>
        <a className="skip" href="#utama">Lewati ke isi</a>
        <SiteHeader free={access.free} login={access.login} />
        <noscript><nav className="noScriptNav"><a href="/fitur/">Produk</a><a href="/solusi/">Solusi usaha</a><a href="/harga/">Harga</a><a href="/bantuan/">Bantuan</a><a href={access.login}>Masuk</a></nav></noscript>
        {children}
        <footer className="siteFooter">
          <div className="wrap footerGrid">
            <div className="footerBrand">
              <img src="/brand/logo-white.svg" width="150" height="33" alt="Posmivo" />
              <p>Aplikasi kasir untuk kedai, restoran, dan gerai cepat saji.</p>
              <a href={whatsapp}>Chat WhatsApp Posmivo</a>
            </div>
            <FooterCol title="Layani pelanggan" links={serveLinks} />
            <FooterCol title="Kelola usaha" links={manageLinks} />
            <FooterCol title="Solusi usaha" links={solutionLinks} />
            <FooterCol title="Bantuan" links={helpLinks} />
          </div>
          <nav className="wrap footerBase" aria-label="Tautan footer">
            {footerLinks.map((link) => <a key={link.href} href={link.href}>{link.label}</a>)}
          </nav>
        </footer>
        <EventLinks />
      </body>
    </html>
  );
}

function FooterCol({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return <div><p className="footerTitle">{title}</p>
    <ul>{links.map((link) => <li key={link.href}><a href={link.href}>{link.label}</a></li>)}</ul>
  </div>;
}
