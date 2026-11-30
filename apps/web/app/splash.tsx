'use client';

import { useEffect, useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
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

function getSplashPreviewMode(): 'none' | 'play' | 'hold' {
  try {
    const value = new URLSearchParams(window.location.search).get('splash');
    if (value === '1') return 'play';
    if (value === 'hold' && process.env.NODE_ENV !== 'production') return 'hold';
    return 'none';
  } catch {
    return 'none';
  }
}

/**
 * Posmivo Launch & Reload Transition:
 * - Brand splash (logo, wordmark, loading bar) runs once on cold app open
 *   (or when `?splash=1` is requested).
 * - Standard page reloads use a slim top lime progress bar so returning workflows stay fast.
 */
export function BrandSplash() {
  const [mode, setMode] = useState<SplashMode>('none');
  const [stage, setStage] = useState<SplashStage>('done');
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    // Android renders its own native launch screen while the WebView initializes.
    if (navigator.userAgent.includes('PosmivoNativeSplash')) return;

    const navType = detectNavigationType();
    const previewMode = getSplashPreviewMode();
    const forcePreview = previewMode !== 'none';
    let alreadyLaunched = false;
    try {
      alreadyLaunched = window.sessionStorage.getItem(COLD_LAUNCH_KEY) === '1';
    } catch {
      alreadyLaunched = false;
    }

    const isColdOpen =
      forcePreview ||
      (!alreadyLaunched && navType !== 'reload' && navType !== 'back_forward');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setReduceMotion(reduce);

    if (isColdOpen) {
      setMode('cold');
      setStage('show');
      if (previewMode === 'hold') return;
      const showMs = reduce ? 240 : 1050;
      const fadeMs = reduce ? 140 : 260;
      const t1 = window.setTimeout(() => {
        if (!forcePreview) {
          try {
            window.sessionStorage.setItem(COLD_LAUNCH_KEY, '1');
          } catch {}
        }
        setStage('fade');
      }, showMs);
      const t2 = window.setTimeout(() => setStage('done'), showMs + fadeMs);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }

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

  // One fade-in for the lockup and a progress bar that reports loading (antislop audit 001, #5).
  const enter = reduceMotion
    ? false
    : { opacity: 0, y: 6 };
  return (
    <MotionConfig reducedMotion="user">
      <div
        className={styles.splash}
        data-stage={stage}
        role="status"
        aria-label="Memuat HalmitPOS"
      >
        <div className={styles.flutedVeil} aria-hidden="true" />

        <div className={styles.stage} aria-hidden="true">
          <motion.div
            className={styles.lockup}
            initial={enter}
            animate={{ opacity: 1, y: 0 }}
            transition={reduceMotion ? { duration: 0.01 } : { duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className={styles.emblemTile}>
              <span className={styles.emblemMark} />
            </div>
            <div className={styles.wordmarkGroup}>
              <span className={styles.wordmarkRow}>HalmitPOS</span>
              <span className={styles.tagline}>Kasir untuk setiap bisnis</span>
            </div>
          </motion.div>

          <div className={styles.signalTrack}>
            <motion.span
              className={styles.signalFill}
              initial={reduceMotion ? false : { scaleX: 0.06 }}
              animate={{ scaleX: 1 }}
              transition={
                reduceMotion
                  ? { duration: 0.01 }
                  : { delay: 0.12, duration: 0.82, ease: [0.22, 1, 0.36, 1] }
              }
            />
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}
