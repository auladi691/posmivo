'use client';

import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { IconButton } from './button';
import styles from './summary-carousel.module.css';

export function SummaryCarousel<T extends { id: string }>({
  label,
  items,
  context,
  render,
}: {
  label: string;
  items: T[];
  context: string;
  render: (item: T) => ReactNode;
}) {
  const track = useRef<HTMLUListElement>(null);
  const id = useId();
  const [edges, setEdges] = useState({ before: false, after: false });
  const itemIds = JSON.stringify(items.map((item) => item.id));
  useLayoutEffect(() => {
    const el = track.current;
    if (!el) return;
    const cards = Array.from(el.children) as HTMLElement[];
    const key = `posmivo:carousel:${context}`;
    let active = '';
    try {
      active = sessionStorage.getItem(key) ?? '';
    } catch {}
    const left = (card: HTMLElement) =>
      card.offsetLeft - (cards[0]?.offsetLeft ?? 0);
    const restore = () => {
      const card = cards.find((c) => c.dataset.id === active);
      el.scrollLeft =
        active === '__end__' ? el.scrollWidth : card ? left(card) : 0;
      measure();
    };
    const measure = () => {
      const before = el.scrollLeft > 2;
      const after = el.scrollWidth - el.clientWidth - el.scrollLeft > 2;
      setEdges((prev) =>
        prev.before === before && prev.after === after
          ? prev
          : { before, after },
      );
    };
    const onScroll = () => {
      measure();
      if (el.scrollWidth <= el.clientWidth + 2) return;
      const card = cards.reduce<HTMLElement | null>(
        (best, next) =>
          !best ||
          Math.abs(left(next) - el.scrollLeft) <
            Math.abs(left(best) - el.scrollLeft)
            ? next
            : best,
        null,
      );
      const next =
        el.scrollWidth - el.clientWidth - el.scrollLeft <= 2
          ? '__end__'
          : card?.dataset.id;
      if (next && next !== active) {
        active = next;
        try {
          sessionStorage.setItem(key, next);
        } catch {}
      }
    };
    restore();
    const observer = new ResizeObserver(restore);
    observer.observe(el);
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      observer.disconnect();
      el.removeEventListener('scroll', onScroll);
    };
  }, [context, itemIds]);
  const move = (direction: number) => {
    const el = track.current;
    if (!el) return;
    const cards = Array.from(el.children) as HTMLElement[];
    const offset = cards[0]?.offsetLeft ?? 0;
    const next = (direction > 0 ? cards : cards.reverse()).find(
      (c) => direction * (c.offsetLeft - offset - el.scrollLeft) > 2,
    );
    el.scrollTo({
      left: next
        ? next.offsetLeft - offset
        : direction > 0
          ? el.scrollWidth
          : 0,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    });
  };
  return (
    <div className={styles.carousel}>
      <ul
        ref={track}
        id={id}
        aria-label={label}
        tabIndex={edges.before || edges.after ? 0 : undefined}
        className={styles.track}
      >
        {items.map((item) => (
          <li key={item.id} data-id={item.id}>
            {render(item)}
          </li>
        ))}
      </ul>
      {(edges.before || edges.after) && (
        <div className={styles.controls}>
          <IconButton
            aria-label={`${label}: Sebelumnya`}
            aria-controls={id}
            aria-disabled={!edges.before}
            onClick={() => edges.before && move(-1)}
          >
            <ChevronLeft size={18} />
          </IconButton>
          <IconButton
            aria-label={`${label}: Berikutnya`}
            aria-controls={id}
            aria-disabled={!edges.after}
            onClick={() => edges.after && move(1)}
          >
            <ChevronRight size={18} />
          </IconButton>
        </div>
      )}
    </div>
  );
}
