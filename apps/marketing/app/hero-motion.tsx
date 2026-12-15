'use client';

import { useEffect } from 'react';

/** Parallax halus hero: hanya transform, hanya desktop, nonaktif untuk gerak dikurangi dan saat hero di luar layar. */
export function HeroMotion() {
  useEffect(() => {
    const hero = document.querySelector<HTMLElement>('.hero');
    if (!hero) return;
    const media = matchMedia('(min-width: 64rem) and (prefers-reduced-motion: no-preference)');
    let frame = 0;
    let visible = true;
    const update = () => {
      frame = 0;
      if (!media.matches || !visible) return hero.style.removeProperty('--p');
      const progress = Math.min(Math.max(window.scrollY / hero.offsetHeight, 0), 1);
      hero.style.setProperty('--p', progress.toFixed(3));
    };
    const onScroll = () => { if (visible && media.matches && !frame) frame = requestAnimationFrame(update); };
    const io = new IntersectionObserver(([entry]) => { visible = !!entry?.isIntersecting; update(); });
    io.observe(hero);
    window.addEventListener('scroll', onScroll, { passive: true });
    media.addEventListener('change', update);
    update();
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', onScroll);
      media.removeEventListener('change', update);
      cancelAnimationFrame(frame);
    };
  }, []);
  return null;
}
