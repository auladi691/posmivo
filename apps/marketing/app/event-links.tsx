'use client';

import { useEffect } from 'react';
import { eventForHref, track } from './events';

/** Satu pendengar klik untuk tautan Daftar Free, Pilih Pro, dan WhatsApp di seluruh situs. */
export function EventLinks() {
  useEffect(() => {
    try { localStorage.removeItem('pos:theme'); } catch { /* Penyimpanan dinonaktifkan. */ }
    if (document.cookie.includes('pos_theme=')) document.cookie = 'pos_theme=; Max-Age=0; Path=/';
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.('a[href]');
      if (!link) return;
      const name = eventForHref(link.getAttribute('href')!, link.hasAttribute('data-custom-contact'));
      if (name) track(name, link.closest('[data-event-category]')?.getAttribute('data-event-category') ?? undefined);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);
  return null;
}
