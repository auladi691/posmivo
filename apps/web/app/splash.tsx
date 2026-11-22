'use client';

import { useEffect, useState } from 'react';
import styles from './splash.module.css';

type SplashStage = 'show' | 'fade' | 'done';

/**
 * Concept C brand splash: wordmark + hand-drawn underline stroke, 500–900 ms,
 * non-blocking (pointer-events: none) and removed from the tree once finished.
 * `prefers-reduced-motion` gets a static crossfade with the swash already drawn.
 */
export function BrandSplash() {
  const [stage, setStage] = useState<SplashStage>('show');

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const showMs = reduce ? 180 : 620;
    const t1 = window.setTimeout(() => setStage('fade'), showMs);
    const t2 = window.setTimeout(() => setStage('done'), showMs + (reduce ? 120 : 240));
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  if (stage === 'done') return null;

  return (
    <div className={styles.splash} data-stage={stage} aria-hidden>
      <svg className={styles.mark} viewBox="0 0 300 84" xmlns="http://www.w3.org/2000/svg">
        <g
          fill="none"
          stroke="currentColor"
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
          transform="skewX(-5)"
        >
          <path d="M16 74 C 15 56, 15 38, 18 26" />
          <path d="M18 29 C 28 21, 36 27, 34 37 C 32 46, 22 52, 15 49" />
          <path d="M44 30 C 50 22, 60 25, 60 36 C 60 47, 52 55, 44 52 C 38 50, 39 37, 44 30 Z" />
          <path d="M86 22 C 80 16, 70 19, 71 26 C 72 31, 80 31, 85 35 C 90 39, 88 46, 80 46 C 75 46, 71 43, 70 38" />
          <path d="M100 54 C 100 44, 101 33, 103 26" />
          <path d="M103 28 C 106 22, 114 22, 116 29 C 117 35, 116 44, 117 54" />
          <path d="M117 36 C 119 26, 128 24, 131 30 C 133 36, 132 45, 132 54" />
          <path d="M139 54 C 139 47, 139 38, 140 28" />
          <circle cx="141" cy="17" r="2.2" fill="currentColor" stroke="none" />
          <path d="M146 27 C 150 33, 153 39, 154 46 C 158 37, 163 29, 169 25" />
          <path d="M180 30 C 186 22, 196 25, 196 36 C 196 47, 188 55, 180 52 C 174 50, 175 37, 180 30 Z" />
        </g>
        <path
          className={styles.swash}
          pathLength={1}
          d="M24 66 C 90 76, 210 74, 282 58"
          fill="none"
          stroke="currentColor"
          strokeWidth={5}
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
