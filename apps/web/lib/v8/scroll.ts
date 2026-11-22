'use client';

import { useEffect, type RefObject } from 'react';

const scrollPositions = new Map<string, number>();

/**
 * Preserves scroll position across view/tab switches using native scroll containers.
 */
export function useScrollPreservation(
  key: string,
  containerRef?: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    const el = containerRef?.current;
    const saved = scrollPositions.get(key);
    if (typeof saved === 'number') {
      if (el) {
        el.scrollTop = saved;
      } else if (typeof window !== 'undefined') {
        window.scrollTo({ top: saved, behavior: 'instant' as ScrollBehavior });
      }
    }

    return () => {
      const currentPos = el
        ? el.scrollTop
        : typeof window !== 'undefined'
          ? window.scrollY
          : 0;
      scrollPositions.set(key, currentPos);
    };
  }, [containerRef, key]);
}

export function clearSavedScrollPosition(key?: string) {
  if (key) {
    scrollPositions.delete(key);
  } else {
    scrollPositions.clear();
  }
}

/**
 * Scrolls a focused form control cleanly into view above any sticky bottom action bar.
 */
export function keepControlAboveStickyFooter(
  control: HTMLElement | null,
  footerClearancePx = 88,
) {
  if (!control || typeof control.scrollIntoView !== 'function') return;
  control.style.scrollMarginBottom = `${footerClearancePx}px`;
  control.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

/**
 * Prevents accidental touch wheel/drag bleed inside horizontal tab strips.
 */
export function preventGestureConflictOnDrag(event: { stopPropagation(): void }) {
  event.stopPropagation();
}
