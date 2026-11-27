'use client';

import { useEffect, useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
import styles from './splash.module.css';

type SplashMode = 'none' | 'cold' | 'reload';
type SplashStage = 'show' | 'fade' | 'done';

const COLD_LAUNCH_KEY = 'posmivo:app-launched';
const WORDMARK_LETTERS = ['p', 'o', 's', 'm', 'i', 'v', 'o'] as const;

const SYMBOL_RIBBON_PATH =
  'M14 54V21C14 14.925 18.925 10 25 10H33.5C42.613 10 50 17.387 50 26.5C50 35.613 42.613 43 33.5 43H28.5';

const SPRING_TILE = {
  type: 'spring' as const,
  stiffness: 300,
  damping: 25,
  mass: 0.88,
};

const SPRING_ORB = {
  type: 'spring' as const,
  stiffness: 360,
  damping: 22,
  mass: 0.72,
};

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
 * - Full Motion-choreographed kinetic brand splash runs once on cold app open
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

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={styles.splash}
        data-stage={stage}
        role="status"
        aria-label="Memuat Posmivo"
      >
        <div className={styles.flutedVeil} aria-hidden="true" />
        <div className={styles.ambientLime} aria-hidden="true" />
        <div className={styles.ambientViolet} aria-hidden="true" />

        <div className={styles.stage} aria-hidden="true">
          <div className={styles.lockup}>
            <motion.div
              className={styles.emblemTile}
              initial={reduceMotion ? false : { opacity: 0, scale: 0.72, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={
                reduceMotion
                  ? { duration: 0.01 }
                  : {
                      scale: SPRING_TILE,
                      y: SPRING_TILE,
                      opacity: { duration: 0.24, ease: 'easeOut' },
                    }
              }
            >
              {!reduceMotion && (
                <>
                  <motion.span
                    className={styles.glassSheen}
                    initial={{ x: '-140%', opacity: 0 }}
                    animate={{ x: '170%', opacity: [0, 0.75, 0] }}
                    transition={{
                      delay: 0.38,
                      duration: 0.62,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  />
                  <motion.span
                    className={styles.orbPulse}
                    initial={{ scale: 0.65, opacity: 0 }}
                    animate={{ scale: 2.9, opacity: [0, 0.65, 0] }}
                    transition={{
                      delay: 0.14,
                      duration: 0.64,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                  />
                  <motion.span
                    className={styles.orbPulseSecondary}
                    initial={{ scale: 0.65, opacity: 0 }}
                    animate={{ scale: 2.2, opacity: [0, 0.4, 0] }}
                    transition={{
                      delay: 0.26,
                      duration: 0.6,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                  />
                </>
              )}

              <svg
                className={styles.emblemSvg}
                viewBox="0 0 64 64"
                fill="none"
                focusable="false"
              >
                <motion.path
                  d={SYMBOL_RIBBON_PATH}
                  stroke="#ffffff"
                  strokeWidth={10.4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={
                    reduceMotion
                      ? false
                      : { pathLength: 0, opacity: 0.25 }
                  }
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={
                    reduceMotion
                      ? { duration: 0.01 }
                      : {
                          pathLength: {
                            delay: 0.14,
                            duration: 0.52,
                            ease: [0.22, 1, 0.36, 1],
                          },
                          opacity: {
                            delay: 0.14,
                            duration: 0.14,
                            ease: 'easeOut',
                          },
                        }
                  }
                />
                <motion.circle
                  className={styles.orbCore}
                  cx={33.2}
                  cy={26.5}
                  r={5.8}
                  fill="#c5d94a"
                  initial={reduceMotion ? false : { scale: 0.12, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={
                    reduceMotion
                      ? { duration: 0.01 }
                      : {
                          scale: { delay: 0.1, ...SPRING_ORB },
                          opacity: { delay: 0.1, duration: 0.16, ease: 'easeOut' },
                        }
                  }
                />
              </svg>
            </motion.div>

            <div className={styles.wordmarkGroup}>
              <div className={styles.wordmarkRow}>
                {WORDMARK_LETTERS.map((char, index) => (
                  <span key={`${char}-${index}`} className={styles.letterMask}>
                    <motion.span
                      className={styles.letterChar}
                      initial={
                        reduceMotion
                          ? false
                          : { y: '108%', opacity: 0 }
                      }
                      animate={{ y: '0%', opacity: 1 }}
                      transition={
                        reduceMotion
                          ? { duration: 0.01 }
                          : {
                              delay: 0.32 + index * 0.028,
                              duration: 0.34,
                              ease: [0.22, 1, 0.36, 1],
                            }
                      }
                    >
                      {char}
                    </motion.span>
                  </span>
                ))}
              </div>
              <motion.span
                className={styles.tagline}
                initial={reduceMotion ? false : { opacity: 0, y: 7 }}
                animate={{ opacity: 1, y: 0 }}
                transition={
                  reduceMotion
                    ? { duration: 0.01 }
                    : { delay: 0.56, duration: 0.32, ease: [0.22, 1, 0.36, 1] }
                }
              >
                Smart POS · Every Business
              </motion.span>
            </div>
          </div>

          <div className={styles.signalTrack}>
            <motion.span
              className={styles.signalFill}
              initial={reduceMotion ? false : { scaleX: 0.06, opacity: 0.6 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={
                reduceMotion
                  ? { duration: 0.01 }
                  : {
                      scaleX: {
                        delay: 0.18,
                        duration: 0.82,
                        ease: [0.22, 1, 0.36, 1],
                      },
                      opacity: { delay: 0.18, duration: 0.16, ease: 'easeOut' },
                    }
              }
            />
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}
