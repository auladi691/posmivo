'use client';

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
