'use client';

import { useEffect, useRef, useState } from 'react';
import { serveLinks, manageLinks, solutionLinks, helpLinks } from './site';

type Panel = 'produk' | 'solusi' | null;

export function SiteHeader({ free, login }: { free: string; login: string }) {
  const [open, setOpen] = useState<Panel>(null);
  const [preview, setPreview] = useState(0);
  const [compact, setCompact] = useState(false);
  const [menu, setMenu] = useState(false);
  const header = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const menuPanel = useRef<HTMLDivElement>(null);
  const trigger = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const onScroll = () => setCompact(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Escape menutup panel dan mengembalikan fokus ke pemicu; klik di luar menutup panel.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      trigger.current[open]?.focus();
      setOpen(null);
    };
    const onPointer = (e: Event) => {
      if (!header.current?.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('focusin', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('focusin', onPointer);
    };
  }, [open]);

  // Menu layar penuh HP: kunci scroll, fokus di dalam panel, Escape menutup, posisi baca dipulihkan.
  useEffect(() => {
    if (!menu) return;
    const y = window.scrollY;
    const panel = menuPanel.current;
    const behind = document.querySelectorAll<HTMLElement>('body > main, body > footer, .navPill, .skip');
    behind.forEach(el => { el.inert = true; });
    document.body.style.overflow = 'hidden';
    panel?.querySelector<HTMLElement>('a, button')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return setMenu(false);
      if (e.key !== 'Tab' || !panel) return;
      const items = [...panel.querySelectorAll<HTMLElement>('a, button, summary')].filter((el) => el.offsetParent);
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      behind.forEach(el => { el.inert = false; });
      document.body.style.overflow = '';
      window.scrollTo({ top: y });
      menuButton.current?.focus();
    };
  }, [menu]);

  useEffect(() => {
    const desktop = matchMedia('(min-width: 64rem)');
    const close = () => { setOpen(null); setMenu(false); };
    desktop.addEventListener('change', close);
    window.addEventListener('pagehide', close);
    return () => { desktop.removeEventListener('change', close); window.removeEventListener('pagehide', close); };
  }, []);

  const showPanel = (panel: Exclude<Panel, null>) => {
    setOpen(panel);
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`#menu-${panel} a`)?.focus());
  };
  const toggle = (panel: Exclude<Panel, null>) => setOpen((now) => (now === panel ? null : panel));

  return (
    <header ref={header} className="siteHeader" data-compact={compact || undefined}>
      <nav className="navPill" aria-label="Navigasi utama">
        <a className="brand" href="/" aria-label="Posmivo, ke beranda">
          <img src="/brand/logo.svg" width="136" height="30" alt="" />
        </a>
        <ul className="navMain">
          <li>
            <button ref={(el) => { trigger.current.produk = el; }} type="button" aria-expanded={open === 'produk'} aria-controls="menu-produk" onClick={() => toggle('produk')} onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); showPanel('produk'); } }}>
              Produk<Chevron />
            </button>
          </li>
          <li>
            <button ref={(el) => { trigger.current.solusi = el; }} type="button" aria-expanded={open === 'solusi'} aria-controls="menu-solusi" onClick={() => toggle('solusi')} onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); showPanel('solusi'); } }}>
              Solusi usaha<Chevron />
            </button>
          </li>
          <li><a href="/harga/">Harga</a></li>
          <li><a href="/bantuan/">Bantuan</a></li>
        </ul>
        <div className="navActions">
          <a className="navLogin" href={login}>Masuk</a>
          <a className="cta small" href={free}>Daftar Free</a>
          <button ref={menuButton} type="button" className="menuButton" aria-expanded={menu} aria-controls="menu-ponsel" onClick={() => setMenu(true)}>
            Menu
          </button>
        </div>

        <div id="menu-produk" className="megaPanel" hidden={open !== 'produk'}>
          <div className="megaCol">
            <p className="megaTitle">Layani pelanggan</p>
            <NavList links={serveLinks} />
          </div>
          <div className="megaCol">
            <p className="megaTitle">Kelola usaha</p>
            <NavList links={manageLinks} />
          </div>
          <div className="megaSpot">
            <img src="/art/sorotan-kopi.webp" width="320" height="200" alt="" loading="lazy" />
            <p>Punya waktu sebentar?</p>
            <a href="/cara-kerja/">Cara kerja Posmivo</a>
            <a href="/demo/">Coba satu shift</a>
            <a href="/fitur/">Lihat semua fitur</a>
          </div>
        </div>

        <div id="menu-solusi" className="megaPanel solusi" hidden={open !== 'solusi'}>
          <ul className="megaList">
            {solutionLinks.map((link, index) => (
              <li key={link.href}>
                <a href={link.href} onPointerEnter={() => setPreview(index)} onFocus={() => setPreview(index)}>
                  <strong>{link.label}</strong>
                  <span>{link.note}</span>
                </a>
              </li>
            ))}
            <li><a className="megaAll" href="/solusi/">Lihat semua solusi</a></li>
          </ul>
          <img className="megaScene" src={solutionLinks[preview]!.art} width="480" height="300" alt="" loading="lazy" />
        </div>
      </nav>

      {menu && (
        <div id="menu-ponsel" ref={menuPanel} className="mobileMenu" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="mobileMenuTop">
            <a className="brand" href="/" aria-label="Posmivo, ke beranda"><img src="/brand/logo.svg" width="122" height="27" alt="" /></a>
            <button type="button" className="menuButton" onClick={() => setMenu(false)}>Tutup</button>
          </div>
          <a className="mobileLogin" href={login}>Masuk</a>
          <details open>
            <summary>Produk</summary>
            <p className="megaTitle">Layani pelanggan</p>
            <NavList links={serveLinks} />
            <p className="megaTitle">Kelola usaha</p>
            <NavList links={manageLinks} />
            <NavList links={[{ href: '/cara-kerja/', label: 'Cara kerja Posmivo' }, { href: '/fitur/', label: 'Lihat semua fitur' }]} />
          </details>
          <details>
            <summary>Solusi usaha</summary>
            <NavList links={[...solutionLinks, { href: '/solusi/', label: 'Lihat semua solusi' }]} />
          </details>
          <a className="mobileTop" href="/harga/">Harga</a>
          <details>
            <summary>Bantuan</summary>
            <NavList links={helpLinks} />
          </details>
          <div className="mobileMenuActions">
            <a className="cta" href={free}>Daftar Free</a>
            <a className="cta alt" href="/demo/">Coba satu shift</a>
          </div>
        </div>
      )}
    </header>
  );
}

function NavList({ links }: { links: { href: string; label: string; note?: string }[] }) {
  return (
    <ul className="megaList">
      {links.map((link) => (
        <li key={link.href}>
          <a href={link.href}>
            <strong>{link.label}</strong>
            {link.note && <span>{link.note}</span>}
          </a>
        </li>
      ))}
    </ul>
  );
}

function Chevron() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
