'use client';

import { useEffect } from 'react';
import type { Faq } from './faq';

/** Jawaban dengan tautan permanen. Beberapa bisa terbuka sekaligus; hash membuka dan memfokuskan jawaban yang dituju. */
export function FaqList({ items, base = '/bantuan/faq/' }: { items: Faq[]; base?: string }) {
  useEffect(() => {
    const open = () => {
      const target = document.getElementById(location.hash.slice(1));
      if (target instanceof HTMLDetailsElement && target.classList.contains('faq')) {
        target.open = true;
        target.querySelector('summary')?.focus();
      }
    };
    open();
    window.addEventListener('hashchange', open);
    return () => window.removeEventListener('hashchange', open);
  }, []);

  return (
    <div className="faqList">
      {items.map((faq) => (
        <details key={faq.id} id={faq.id} className="faq">
          <summary>{faq.q}</summary>
          <div className="answer">
            <p>{faq.a}</p>
            <a className="permalink" href={`${base}#${faq.id}`}>Tautan ke jawaban ini</a>
          </div>
        </details>
      ))}
    </div>
  );
}
