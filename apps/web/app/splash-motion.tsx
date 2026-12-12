'use client';

import { useEffect, useRef } from 'react';
import animation from './splash-animation.json';

export function SplashMotion({ onStart, onFinish, className }: {
  onStart: () => void;
  onFinish: () => void;
  className?: string;
}) {
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return <picture aria-hidden="true">
    <source media="(orientation: portrait)" srcSet="/images/brand/kafe/splash-ponsel.webp" />
    <img alt="" className={className} src="/images/brand/kafe/splash-tablet.webp"
      onLoad={() => {
        if (timer.current !== undefined) return;
        onStart();
        timer.current = window.setTimeout(onFinish, animation.durationMs);
      }} onError={({ currentTarget }) => { currentTarget.hidden = true; onFinish(); }} />
  </picture>;
}
