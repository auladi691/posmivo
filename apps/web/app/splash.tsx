'use client';

import { useEffect, useRef, useState } from 'react';
import { SplashMotion } from './splash-motion';
import styles from './splash.module.css';

type SplashStage = 'show' | 'fade' | 'done';

const COLD_LAUNCH_KEY = 'posmivo:app-launched';
const MIN_VISIBLE_MS = 5000;
// ponytail: stalled or missing media must never trap the cashier behind the splash.
const SAFETY_CAP_MS = 12000;
const APP_ROOT_ID = 'posmivo-app';

function entryMode(): 'cold' | 'reload' | 'none' {
  const mode = document.documentElement.dataset.entry;
  return mode === 'cold' || mode === 'reload' ? mode : 'none';
}

function setAppInert(inert: boolean) {
  const app = document.getElementById(APP_ROOT_ID);
  if (!app) return;
  if (inert) app.setAttribute('inert', '');
  else app.removeAttribute('inert');
}

/**
 * Posmivo launch & reload transition.
 * - Cold open (decided pre-paint in layout `ENTRY_SCRIPT`): brand splash stays until the
 *   animation has been visible for 5 s and has finished; the app behind it is inert.
 * - Reload/back-forward: slim progress bar, never blocks input.
 */
export function BrandSplash() {
  // Server and first client render agree on 'show'; CSS hides the cold poster unless
  // the pre-paint script marked this navigation as cold.
  const [stage, setStage] = useState<SplashStage>('show');
  const [mode, setMode] = useState<'cold' | 'reload' | 'none'>('cold');
  // Mount the decoder only after confirming a cold launch with motion enabled.
  const [playMotion, setPlayMotion] = useState(false);
  const visibleSince = useRef<number | null>(null);
  const mediaDone = useRef(false);
  const finish = useRef<() => void>(() => {});

  useEffect(() => {
    const current = entryMode();
    setMode(current);
    if (current === 'none') {
      setStage('done');
      return;
    }
    const reduce = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    if (current === 'reload') {
      const barMs = reduce ? 120 : 280;
      const t1 = window.setTimeout(() => setStage('fade'), barMs);
      const t2 = window.setTimeout(() => setStage('done'), barMs + 160);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }

    const hold =
      new URLSearchParams(window.location.search).get('splash') === 'hold';
    const preview =
      new URLSearchParams(window.location.search).get('splash') === '1';
    setAppInert(true);
    setPlayMotion(!reduce);
    const timers: number[] = [];
    let closed = false;
    const close = () => {
      if (closed || hold) return;
      closed = true;
      if (!preview) {
        try {
          window.sessionStorage.setItem(COLD_LAUNCH_KEY, '1');
        } catch {}
      }
      setStage('fade');
      timers.push(
        window.setTimeout(
          () => {
            setStage('done');
            setAppInert(false);
            document.documentElement.dataset.entry = 'done';
          },
          reduce ? 140 : 260,
        ),
      );
    };
    const tryClose = () => {
      if (visibleSince.current === null || !mediaDone.current) return;
      const remaining =
        MIN_VISIBLE_MS - (performance.now() - visibleSince.current);
      if (remaining <= 0) close();
      else timers.push(window.setTimeout(close, remaining));
    };
    finish.current = tryClose;
    // Reduced motion shows the still poster: it counts as visible immediately and is "done".
    if (reduce) {
      visibleSince.current = performance.now();
      mediaDone.current = true;
      tryClose();
    }
    timers.push(window.setTimeout(close, SAFETY_CAP_MS));
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      setAppInert(false);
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

  const markVisible = () => {
    if (visibleSince.current === null) visibleSince.current = performance.now();
    finish.current();
  };
  const markDone = () => {
    if (visibleSince.current === null) visibleSince.current = performance.now();
    mediaDone.current = true;
    finish.current();
  };

  const art = '/images/brand/kafe/splash-';
  return (
    <div
      className={styles.splash}
      data-stage={stage}
      role="status"
      aria-label="Memuat Posmivo"
    >
      <picture aria-hidden="true">
        <source media="(orientation: portrait)" srcSet={art + 'ponsel.jpg'} />
        <img src={art + 'tablet.jpg'} alt="" />
      </picture>
      {playMotion && (
        <SplashMotion
          className={styles.motion}
          onStart={markVisible}
          onFinish={markDone}
        />
      )}
    </div>
  );
}
