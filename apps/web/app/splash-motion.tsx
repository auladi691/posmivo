'use client';

import { useRef, useSyncExternalStore } from 'react';

const art = '/images/brand/kafe/splash-';
const portraitQuery = '(orientation: portrait)';
const subscribe = (change: () => void) => {
  const query = window.matchMedia(portraitQuery);
  query.addEventListener('change', change);
  return () => query.removeEventListener('change', change);
};

export function SplashMotion({
  onStart,
  onFinish,
  className,
}: {
  onStart: () => void;
  onFinish: () => void;
  className?: string;
}) {
  const settled = useRef(false);
  const started = useRef(false);
  // 30 fps master video; the poster underneath covers the first frame and any decode failure.
  const portrait = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(portraitQuery).matches,
    () => false,
  );
  const start = () => {
    if (started.current) return;
    started.current = true;
    onStart();
  };
  const finish = () => {
    if (settled.current) return;
    settled.current = true;
    onFinish();
  };
  return (
    <video
      aria-hidden="true"
      className={className}
      src={`${art}${portrait ? 'ponsel' : 'tablet'}.mp4`}
      autoPlay
      muted
      playsInline
      preload="auto"
      disablePictureInPicture
      onPlaying={start}
      onEnded={finish}
      onError={({ currentTarget }) => {
        currentTarget.hidden = true;
        finish();
      }}
    />
  );
}
