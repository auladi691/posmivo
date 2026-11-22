'use client';

import { useEffect, useId, useRef } from 'react';

const overlays: { id: string; close: () => void; locked: () => boolean }[] = [];

function handleBack(event: Event) {
  const overlay = overlays.at(-1);
  if (!overlay) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (!overlay.locked()) overlay.close();
}

export function useOverlayBack(open: boolean, close: () => void, locked = false) {
  const id = useId();
  const latest = useRef({ close, locked });
  latest.current = { close, locked };
  useEffect(() => {
    if (!open) return;
    if (!overlays.length) {
      window.addEventListener('posmivo:back', handleBack, true);
      window.addEventListener('pos:overlay-back', handleBack, true);
    }
    overlays.push({
      id,
      close: () => latest.current.close(),
      locked: () => latest.current.locked,
    });
    return () => {
      const index = overlays.findIndex((item) => item.id === id);
      if (index !== -1) overlays.splice(index, 1);
      if (!overlays.length) {
        window.removeEventListener('posmivo:back', handleBack, true);
        window.removeEventListener('pos:overlay-back', handleBack, true);
      }
    };
  }, [id, open]);
}
