'use client';

import { useEffect, useState } from 'react';
import styles from './splash.module.css';

type SplashMode = 'none' | 'cold' | 'reload';
type SplashStage = 'show' | 'fade' | 'done';

const COLD_LAUNCH_KEY = 'posmivo:app-launched';

function detectNavigationType(): string {
  try {
    const entries = window.performance?.getEntriesByType?.('navigation');
    const first = entries?.[0] as PerformanceNavigationTiming | undefined;
    return first?.type ?? 'navigate';
  } catch {
    return 'navigate';
  }
}

/**
 * Posmivo Launch & Reload Transition:
 * - Full Zenith Splash Screen appears ONLY once on cold app open (first launch in session).
 * - Page reloads never flash the splash artwork; instead a minimal slim top loading bar runs.
 */
export function BrandSplash() {
  const [mode, setMode] = useState<SplashMode>('none');
  const [stage, setStage] = useState<SplashStage>('done');

  useEffect(() => {
    const navType = detectNavigationType();
    let alreadyLaunched = false;
    try {
      alreadyLaunched = window.sessionStorage.getItem(COLD_LAUNCH_KEY) === '1';
    } catch {
      alreadyLaunched = false;
    }

    const isColdOpen = !alreadyLaunched && navType !== 'reload';
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (isColdOpen) {
      try {
        window.sessionStorage.setItem(COLD_LAUNCH_KEY, '1');
      } catch {
        // Ignore private browsing storage limits
      }
      setMode('cold');
      setStage('show');
      const showMs = reduce ? 180 : 620;
      const t1 = window.setTimeout(() => setStage('fade'), showMs);
      const t2 = window.setTimeout(() => setStage('done'), showMs + (reduce ? 120 : 240));
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }

    // Standard reload: simple minimal slim progress bar (no splash image)
    setMode('reload');
    setStage('show');
    const barMs = reduce ? 120 : 280;
    const t1 = window.setTimeout(() => setStage('fade'), barMs);
    const t2 = window.setTimeout(() => setStage('done'), barMs + 160);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  if (mode === 'none' || stage === 'done') return null;

  if (mode === 'reload') {
    return (
      <div className={styles.reloadBar} data-stage={stage} aria-hidden="true">
        <span className={styles.reloadFill} />
      </div>
    );
  }

  return (
    <div className={styles.splash} data-stage={stage} aria-hidden="true">
      <div className={styles.heroCenter}>
        <div className={styles.brandRow}>
          <svg
            className={styles.glyph}
            viewBox="0 0 64 64"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M15 15.5C15 13.567 16.567 12 18.5 12H45.5C49.09 12 52 14.91 52 18.5V45.5C52 47.433 50.433 49 48.5 49H41.5C39.567 49 38 47.433 38 45.5V26H18.5C16.567 26 15 24.433 15 22.5V15.5Z"
              fill="#ffffff"
            />
            <path
              d="M14.8 44.2L30.8 28.2L39.6 37L23.6 53C21.17 55.43 17.23 55.43 14.8 53C12.37 50.57 12.37 46.63 14.8 44.2Z"
              fill="#cde6ff"
            />
          </svg>
          <span className={styles.wordmark}>posmivo</span>
        </div>
        <div className={styles.loaderTrack}>
          <span className={styles.loaderBar} />
        </div>
      </div>
      <div className={styles.sceneBottom}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/mobile-home-hero.png"
          alt=""
          className={styles.sceneImg}
          decoding="async"
        />
      </div>
    </div>
  );
}
