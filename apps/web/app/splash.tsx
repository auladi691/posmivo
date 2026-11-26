'use client';

import { useEffect, useState } from 'react';
import launchLogo from '../public/images/brand/posmivo-wordmark-1200.png';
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
 * - Full brand splash appears ONLY once on cold app open (first launch in session).
 * - Page reloads never flash the splash artwork; instead a minimal slim top loading bar runs.
 */
export function BrandSplash() {
  const [mode, setMode] = useState<SplashMode>('none');
  const [stage, setStage] = useState<SplashStage>('done');

  useEffect(() => {
    // Android displays its own launch screen while the WebView loads.
    if (navigator.userAgent.includes('PosmivoNativeSplash')) return;

    const navType = detectNavigationType();
    let alreadyLaunched = false;
    try {
      alreadyLaunched = window.sessionStorage.getItem(COLD_LAUNCH_KEY) === '1';
    } catch {
      alreadyLaunched = false;
    }

    const isColdOpen = !alreadyLaunched && navType !== 'reload' && navType !== 'back_forward';
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (isColdOpen) {
      setMode('cold');
      setStage('show');
      const showMs = reduce ? 180 : 760;
      const t1 = window.setTimeout(() => {
        try {
          window.sessionStorage.setItem(COLD_LAUNCH_KEY, '1');
        } catch {}
        setStage('fade');
      }, showMs);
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
        <img
          className={styles.wordmark}
          src={launchLogo.src}
          alt=""
          width={launchLogo.width}
          height={launchLogo.height}
        />
        <div className={styles.loaderTrack}>
          <span className={styles.loaderBar} />
        </div>
      </div>
    </div>
  );
}
