'use client';

import { useId } from 'react';

export type IllustrationState =
  | 'action-success'
  | 'action-warning'
  | 'confirm-delete'
  | 'connection-lost'
  | 'empty-data'
  | 'general-error'
  | 'information'
  | 'no-activity'
  | 'no-orders'
  | 'offline-saved'
  | 'onboarding'
  | 'payment-pending-review'
  | 'print-receipt'
  | 'printer-error'
  | 'search-no-results'
  | 'stock-empty';

/** Legacy aliases stay supported so existing call sites keep working. */
export type IllustrationKind =
  | IllustrationState
  | 'orders'
  | 'inventory'
  | 'search'
  | 'sales'
  | 'welcome'
  | 'connection'
  | 'success'
  | 'error';

const aliases: Record<string, IllustrationState> = {
  orders: 'no-orders',
  inventory: 'stock-empty',
  search: 'search-no-results',
  sales: 'no-orders',
  welcome: 'onboarding',
  connection: 'connection-lost',
  success: 'action-success',
  error: 'general-error',
};

/** Tiny Zenith 4-point editorial sparkle star. */
function Sparkle({
  cx,
  cy,
  r = 5,
  fill = 'var(--lime-600)',
}: {
  cx: number | string;
  cy: number | string;
  r?: number | string;
  fill?: string;
}) {
  const x = Number(cx);
  const y = Number(cy);
  const rad = Number(r);
  return (
    <path
      d={`M${x} ${y - rad} Q${x} ${y} ${x + rad} ${y} Q${x} ${y} ${x} ${y + rad} Q${x} ${y} ${x - rad} ${y} Q${x} ${y} ${x} ${y - rad}Z`}
      fill={fill}
    />
  );
}

/**
 * Crisp Zenith flat-editorial 2.5D vector illustrations for all 16 Posmivo states.
 * Modeled directly on Zenith onboarding/status illustrations: tilted 2.5D focal
 * object with crisp deep-toned edge bevel, floating semantic satellite badges,
 * editorial 4-point sparkles, and soft elliptical ground shadow.
 */
function ZenithIllustrationSvg({ state }: { state: IllustrationState }) {
  const uid = useId().replace(/:/g, '');

  switch (state) {
    case 'no-orders':
      return (
        <svg viewBox="0 0 160 160" fill="none" className="size-full" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-body`} x1="42" y1="24" x2="110" y2="124" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="var(--brand-vivid)" />
              <stop offset="100%" stopColor="var(--brand-accent)" />
            </linearGradient>
            <linearGradient id={`${uid}-coin`} x1="106" y1="28" x2="138" y2="60" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="var(--lime-300)" />
              <stop offset="100%" stopColor="var(--lime-500)" />
            </linearGradient>
            <linearGradient id={`${uid}-tag`} x1="18" y1="54" x2="50" y2="86" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="var(--brand-vivid)" />
              <stop offset="100%" stopColor="var(--brand-accent)" />
            </linearGradient>
          </defs>
          <ellipse cx="80" cy="140" rx="52" ry="8.5" fill="var(--brand-accent)" opacity="0.12" />
          {/* Tilted Zenith POS device + extruded side bevel */}
          <g transform="rotate(-7 80 80)">
            <rect x="44" y="30" width="66" height="96" rx="16" fill="var(--color-illustration-lime-edge)" />
            <rect x="50" y="26" width="66" height="96" rx="16" fill={`url(#${uid}-body)`} />
            <rect x="56" y="34" width="54" height="78" rx="10" fill="var(--surface-tint)" />
            <rect x="74" y="39" width="18" height="3.5" rx="1.75" fill="var(--lime-600)" />
            {/* Order slip rows inside device */}
            <rect x="63" y="51" width="40" height="14" rx="4.5" fill="#ffffff" stroke="var(--lime-100)" strokeWidth="1.5" />
            <rect x="68" y="56.5" width="18" height="3" rx="1.5" fill="var(--brand-accent)" />
            <circle cx="96" cy="58" r="3.5" fill="var(--lime-100)" />
            <rect x="63" y="70" width="40" height="14" rx="4.5" fill="#ffffff" stroke="var(--lime-100)" strokeWidth="1.5" />
            <rect x="68" y="75.5" width="22" height="3" rx="1.5" fill="var(--lime-600)" />
            <circle cx="96" cy="77" r="3.5" fill="var(--lime-100)" />
            {/* Slip peeking out */}
            <path d="M52 93h48a4 4 0 0 1 4 4v11H48V97a4 4 0 0 1 4-4Z" fill="var(--lime-100)" />
            <rect x="58" y="99" width="24" height="3.5" rx="1.75" fill="var(--brand-accent)" />
          </g>
          {/* Floating Zenith gold coin */}
          <circle cx="122" cy="45" r="15" fill="var(--lime-800)" />
          <circle cx="124.5" cy="43" r="15" fill={`url(#${uid}-coin)`} />
          <circle cx="124.5" cy="43" r="9.5" stroke="var(--vd-accent-ink)" strokeWidth="2.2" />
          <path d="M124.5 38v10M121 41.5c0-1.5 1.5-2.5 3.5-2.5s3.5 1 3.5 2.5-1.5 2-3.5 2-3.5 1-3.5 2.5 1.5 2.5 3.5 2.5 3.5-1 3.5-2.5" stroke="var(--vd-accent-ink)" strokeWidth="2" strokeLinecap="round" />
          {/* Floating Zenith coral receipt badge */}
          <g transform="rotate(-12 31 74)">
            <rect x="17" y="60" width="28" height="28" rx="8" fill="var(--color-illustration-lime-edge)" />
            <rect x="19.5" y="58" width="28" height="28" rx="8" fill={`url(#${uid}-tag)`} />
            <rect x="25.5" y="66" width="16" height="3" rx="1.5" fill="#ffffff" />
            <rect x="25.5" y="72.5" width="11" height="3" rx="1.5" fill="var(--lime-100)" />
          </g>
          {/* Floating emerald mini check */}
          <circle cx="124" cy="108" r="12" fill="var(--lime-800)" />
          <circle cx="126" cy="106" r="12" fill="var(--lime-500)" />
          <path d="m121 106 3.5 3.5 7-7" stroke="var(--vd-accent-ink)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <Sparkle cx="38" cy="36" r="6" fill="var(--lime-600)" />
          <Sparkle cx="136" cy="76" r="4.5" fill="var(--lime-500)" />
        </svg>
      );

    case 'action-success':
      return (
        <svg viewBox="0 0 160 160" fill="none" className="size-full" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-dev`} x1="42" y1="24" x2="108" y2="122" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="var(--brand-vivid)" />
              <stop offset="100%" stopColor="var(--brand-accent)" />
            </linearGradient>
            <linearGradient id={`${uid}-sh`} x1="94" y1="30" x2="138" y2="82" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="var(--lime-300)" />
              <stop offset="100%" stopColor="var(--lime-500)" />
            </linearGradient>
          </defs>
          <ellipse cx="80" cy="140" rx="50" ry="8.5" fill="var(--lime-500)" opacity="0.14" />
          <g transform="rotate(-7 76 82)">
            <rect x="42" y="32" width="64" height="94" rx="16" fill="var(--color-illustration-lime-edge)" />
            <rect x="48" y="28" width="64" height="94" rx="16" fill={`url(#${uid}-dev)`} />
            <rect x="54" y="36" width="52" height="76" rx="10" fill="var(--surface-tint)" />
            {/* Centered Posmivo ribbon glyph */}
            <rect x="66" y="58" width="28" height="28" rx="8" fill="var(--brand-accent)" />
            <path d="M73 67h14v14h-4.5v-9.5H73V67Z" fill="var(--vd-accent-ink)" />
            <path d="m73 79 8.5-8.5 3.2 3.2-8.5 8.5L73 79Z" fill="var(--brand-vivid)" />
          </g>
          {/* Floating Zenith emerald shield with check */}
          <g transform="rotate(8 118 58)">
            <path d="M116 32l19 7v16c0 13-8 23-19 28-11-5-19-15-19-28V39l19-7Z" fill="var(--lime-800)" />
            <path d="M119 30l19 7v16c0 13-8 23-19 28-11-5-19-15-19-28V37l19-7Z" fill={`url(#${uid}-sh)`} />
            <path d="m110.5 55.5 6 6 12-12.5" stroke="var(--vd-accent-ink)" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
          </g>
          {/* Floating warm amber wallet badge */}
          <g transform="rotate(-10 34 94)">
            <rect x="19" y="80" width="28" height="26" rx="8" fill="var(--lime-800)" />
            <rect x="21.5" y="78" width="28" height="26" rx="8" fill="var(--lime-500)" />
            <rect x="36" y="88" width="13.5" height="6.5" rx="3.25" fill="var(--vd-accent-ink)" />
          </g>
          <Sparkle cx="34" cy="44" r="6" fill="var(--lime-500)" />
          <Sparkle cx="132" cy="108" r="5" fill="var(--lime-300)" />
        </svg>
      );

    case 'empty-data':
      return (
        <svg viewBox="0 0 160 160" fill="none" className="size-full" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-f`} x1="34" y1="42" x2="126" y2="124" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="var(--brand-vivid)" />
              <stop offset="100%" stopColor="var(--brand-accent)" />
            </linearGradient>
          </defs>
          <ellipse cx="80" cy="140" rx="50" ry="8.5" fill="var(--brand-accent)" opacity="0.12" />
          <g transform="rotate(-5 80 84)">
            <path d="M30 50a10 10 0 0 1 10-10h26l10 11h44a10 10 0 0 1 10 10v52a10 10 0 0 1-10 10H40a10 10 0 0 1-10-10V50Z" fill="var(--color-illustration-lime-edge)" />
            <path d="M35 46a10 10 0 0 1 10-10h26l10 11h44a10 10 0 0 1 10 10v52a10 10 0 0 1-10 10H45a10 10 0 0 1-10-10V46Z" fill={`url(#${uid}-f)`} />
            <rect x="47" y="61" width="76" height="44" rx="8" fill="var(--surface-tint)" />
            <path d="M60 76h36M60 88h24" stroke="var(--lime-600)" strokeWidth="4.5" strokeLinecap="round" />
          </g>
          <circle cx="122" cy="48" r="13" fill="var(--lime-800)" />
          <circle cx="124" cy="46" r="13" fill="var(--lime-500)" />
          <path d="M124 41v10M119 46h10" stroke="var(--vd-accent-ink)" strokeWidth="2.8" strokeLinecap="round" />
          <Sparkle cx="30" cy="42" r="5.5" fill="var(--lime-600)" />
          <Sparkle cx="134" cy="108" r="4.5" fill="var(--lime-600)" />
        </svg>
      );

    case 'search-no-results':
      return (
        <svg viewBox="0 0 160 160" fill="none" className="size-full" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-l`} x1="40" y1="28" x2="108" y2="96" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="var(--brand-vivid)" />
              <stop offset="100%" stopColor="var(--brand-accent)" />
            </linearGradient>
          </defs>
          <ellipse cx="80" cy="140" rx="48" ry="8.5" fill="var(--brand-accent)" opacity="0.12" />
          {/* Tilted card behind lens */}
          <g transform="rotate(-8 68 78)">
            <rect x="30" y="38" width="66" height="80" rx="14" fill="var(--lime-100)" />
            <rect x="35" y="34" width="66" height="80" rx="14" fill="#ffffff" stroke="var(--lime-100)" strokeWidth="2" />
            <rect x="46" y="52" width="38" height="5" rx="2.5" fill="var(--lime-600)" />
            <rect x="46" y="64" width="28" height="5" rx="2.5" fill="var(--lime-100)" />
            <rect x="46" y="76" width="34" height="5" rx="2.5" fill="var(--lime-100)" />
          </g>
          {/* Bold 2.5D Zenith magnifying glass */}
          <path d="m100 94 24 24" stroke="var(--color-illustration-lime-edge)" strokeWidth="14" strokeLinecap="round" />
          <path d="m103 91 24 24" stroke="var(--lime-500)" strokeWidth="11" strokeLinecap="round" />
          <circle cx="84" cy="74" r="30" fill="var(--color-illustration-lime-edge)" />
          <circle cx="88" cy="71" r="30" fill={`url(#${uid}-l)`} />
          <circle cx="88" cy="71" r="20" fill="var(--surface-tint)" />
          <path d="M79 64c4-5 12-5 16 0" stroke="var(--lime-600)" strokeWidth="3.5" strokeLinecap="round" />
          <Sparkle cx="128" cy="40" r="6" fill="var(--lime-500)" />
          <Sparkle cx="30" cy="116" r="4.5" fill="var(--lime-600)" />
        </svg>
      );

    case 'stock-empty':
      return (
        <svg viewBox="0 0 160 160" fill="none" className="size-full" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-t`} x1="36" y1="34" x2="124" y2="76" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="var(--lime-600)" />
              <stop offset="100%" stopColor="var(--brand-vivid)" />
            </linearGradient>
            <linearGradient id={`${uid}-f`} x1="36" y1="62" x2="80" y2="126" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="var(--brand-vivid)" />
              <stop offset="100%" stopColor="var(--brand-accent)" />
            </linearGradient>
          </defs>
          <ellipse cx="80" cy="140" rx="50" ry="8.5" fill="var(--brand-accent)" opacity="0.13" />
          {/* Open isometric Zenith crate */}
          <path d="M34 62 80 38l46 24v50l-46 22-46-22V62Z" fill="var(--color-illustration-lime-edge)" />
          <path d="M34 62 80 86v48l-46-22V62Z" fill={`url(#${uid}-f)`} />
          <path d="M34 62 80 38l46 24-46 24-46-24Z" fill={`url(#${uid}-t)`} />
          <path d="M56 50 104 74" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" />
          {/* Floating coral low-stock badge */}
          <circle cx="120" cy="54" r="16" fill="var(--color-illustration-critical-edge)" />
          <circle cx="122.5" cy="51.5" r="16" fill="var(--color-illustration-critical-highlight)" />
          <path d="M122.5 44.5v8" stroke="#ffffff" strokeWidth="3.8" strokeLinecap="round" />
          <circle cx="122.5" cy="58" r="2.3" fill="#ffffff" />
          <Sparkle cx="32" cy="40" r="6" fill="var(--lime-500)" />
          <Sparkle cx="132" cy="108" r="5" fill="var(--lime-600)" />
        </svg>
      );

    case 'print-receipt':
      return (
        <svg viewBox="0 0 160 160" fill="none" className="size-full" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-p`} x1="30" y1="54" x2="130" y2="124" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="var(--brand-vivid)" />
              <stop offset="100%" stopColor="var(--brand-accent)" />
            </linearGradient>
          </defs>
          <ellipse cx="80" cy="140" rx="52" ry="8.5" fill="var(--brand-accent)" opacity="0.13" />
          {/* Top paper feed */}
          <rect x="52" y="24" width="56" height="36" rx="8" fill="#ffffff" stroke="var(--lime-100)" strokeWidth="2.5" />
          <path d="M64 38h32M64 48h22" stroke="var(--lime-600)" strokeWidth="3.5" strokeLinecap="round" />
          {/* 2.5D Thermal printer body */}
          <rect x="26" y="58" width="102" height="58" rx="16" fill="var(--color-illustration-lime-edge)" />
          <rect x="32" y="54" width="102" height="58" rx="16" fill={`url(#${uid}-p)`} />
          <circle cx="115" cy="70" r="4.5" fill="var(--lime-300)" />
          {/* Printed receipt slip */}
          <path d="M52 88h58v36l-7.2-4.5-7.2 4.5-7.3-4.5-7.3 4.5-7.2-4.5-7.2 4.5-7.3-4.5-7.3 4.5V88Z" fill="#ffffff" stroke="var(--lime-100)" strokeWidth="2" />
          <path d="M64 100h34M64 110h24" stroke="var(--brand-accent)" strokeWidth="3.5" strokeLinecap="round" />
          {/* Ready emerald check badge */}
          <circle cx="126" cy="48" r="14" fill="var(--lime-800)" />
          <circle cx="128" cy="46" r="14" fill="var(--lime-500)" />
          <path d="m122 46 4 4 8-8" stroke="var(--vd-accent-ink)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <Sparkle cx="28" cy="42" r="5.5" fill="var(--lime-600)" />
        </svg>
      );

    case 'printer-error':
      return (
        <svg viewBox="0 0 160 160" fill="none" className="size-full" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-pe`} x1="30" y1="54" x2="128" y2="118" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="var(--color-text-tertiary)" />
              <stop offset="100%" stopColor="var(--color-neutral-foreground)" />
            </linearGradient>
          </defs>
          <ellipse cx="80" cy="140" rx="52" ry="8.5" fill="var(--color-critical-action)" opacity="0.14" />
          <rect x="52" y="26" width="56" height="34" rx="8" fill="#ffffff" stroke="var(--color-border-strong)" strokeWidth="2.5" />
          <rect x="26" y="58" width="102" height="58" rx="16" fill="var(--vd-black)" />
          <rect x="32" y="54" width="102" height="58" rx="16" fill={`url(#${uid}-pe)`} />
          <rect x="52" y="92" width="58" height="30" rx="6" fill="var(--color-illustration-paper)" />
          <path d="M64 104h34M64 114h20" stroke="var(--color-border-emphasis)" strokeWidth="3.5" strokeLinecap="round" />
          {/* Coral error alert badge */}
          <circle cx="122" cy="52" r="18" fill="var(--color-illustration-critical-edge)" />
          <circle cx="124.5" cy="49.5" r="18" fill="var(--color-critical-action)" />
          <path d="M124.5 41v10" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
          <circle cx="124.5" cy="57.5" r="2.5" fill="#ffffff" />
          <Sparkle cx="30" cy="42" r="5.5" fill="var(--color-critical-foreground)" />
        </svg>
      );

    case 'general-error':
      return (
        <svg viewBox="0 0 160 160" fill="none" className="size-full" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-er`} x1="56" y1="48" x2="108" y2="108" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="var(--color-illustration-critical-highlight)" />
              <stop offset="100%" stopColor="var(--color-critical-action)" />
            </linearGradient>
          </defs>
          <ellipse cx="80" cy="140" rx="50" ry="8.5" fill="var(--color-critical-action)" opacity="0.14" />
          <g transform="rotate(-5 80 80)">
            <rect x="26" y="38" width="104" height="82" rx="16" fill="var(--color-border-strong)" />
            <rect x="31" y="34" width="104" height="82" rx="16" fill="#ffffff" stroke="var(--color-border-subtle)" strokeWidth="2" />
            <path d="M31 50a16 16 0 0 1 16-16h72a16 16 0 0 1 16 16v6H31v-6Z" fill="var(--surface-tint)" />
            <circle cx="46" cy="45" r="3.5" fill="var(--color-illustration-critical-highlight)" />
            <circle cx="58" cy="45" r="3.5" fill="var(--lime-500)" />
            <circle cx="70" cy="45" r="3.5" fill="var(--lime-300)" />
          </g>
          <circle cx="80" cy="84" r="24" fill="var(--color-illustration-critical-edge)" />
          <circle cx="82.5" cy="81.5" r="24" fill={`url(#${uid}-er)`} />
          <path d="m73.5 72.5 18 18M91.5 72.5l-18 18" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" />
          <Sparkle cx="28" cy="36" r="5" fill="var(--color-critical-foreground)" />
          <Sparkle cx="136" cy="116" r="5" fill="var(--lime-600)" />
        </svg>
      );

    case 'action-warning':
      return (
        <svg viewBox="0 0 160 160" fill="none" className="size-full" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-w`} x1="42" y1="24" x2="118" y2="124" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="var(--color-illustration-warning-highlight)" />
              <stop offset="100%" stopColor="var(--color-illustration-warning-accent)" />
            </linearGradient>
          </defs>
          <ellipse cx="80" cy="140" rx="48" ry="8.5" fill="var(--color-illustration-warning-accent)" opacity="0.16" />
          <path d="M68 29a11 11 0 0 1 19 0l42 74a11 11 0 0 1-9.5 16.5H35.5A11 11 0 0 1 26 103l42-74Z" fill="var(--color-illustration-warning-edge)" />
          <path d="M73 25a11 11 0 0 1 19 0l42 74a11 11 0 0 1-9.5 16.5H40.5A11 11 0 0 1 31 99l42-74Z" fill={`url(#${uid}-w)`} />
          <path d="M82.5 56v28" stroke="var(--vd-accent-ink)" strokeWidth="8" strokeLinecap="round" />
          <circle cx="82.5" cy="98" r="5" fill="var(--vd-accent-ink)" />
          <Sparkle cx="28" cy="46" r="6" fill="var(--lime-600)" />
          <Sparkle cx="134" cy="40" r="5" fill="var(--color-illustration-warning-highlight)" />
        </svg>
      );

    case 'confirm-delete':
      return (
        <svg viewBox="0 0 160 160" fill="none" className="size-full" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-dl`} x1="46" y1="44" x2="114" y2="128" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="var(--color-illustration-critical-highlight)" />
              <stop offset="100%" stopColor="var(--color-critical-action)" />
            </linearGradient>
          </defs>
          <ellipse cx="80" cy="140" rx="46" ry="8.5" fill="var(--color-critical-action)" opacity="0.14" />
          <g transform="rotate(-10 80 42)">
            <rect x="40" y="34" width="80" height="14" rx="7" fill="var(--color-critical-action)" />
            <path d="M62 34v-6a7 7 0 0 1 7-7h22a7 7 0 0 1 7 7v6" stroke="var(--color-critical-action)" strokeWidth="6" />
          </g>
          <path d="M44 56h66l-6 62a12 12 0 0 1-12 11H62a12 12 0 0 1-12-11l-6-62Z" fill="var(--color-illustration-critical-edge)" />
          <path d="M49 54h66l-6 62a12 12 0 0 1-12 11H67a12 12 0 0 1-12-11l-6-62Z" fill={`url(#${uid}-dl)`} />
          <path d="M68 70v38M82 70v38M96 70v38" stroke="var(--color-illustration-paper)" strokeWidth="5" strokeLinecap="round" />
          <Sparkle cx="128" cy="48" r="6" fill="var(--lime-500)" />
        </svg>
      );

    case 'connection-lost':
      return (
        <svg viewBox="0 0 160 160" fill="none" className="size-full" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-cl`} x1="32" y1="36" x2="124" y2="108" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="var(--brand-vivid)" />
              <stop offset="100%" stopColor="var(--brand-accent)" />
            </linearGradient>
          </defs>
          <ellipse cx="80" cy="140" rx="50" ry="8.5" fill="var(--brand-accent)" opacity="0.13" />
          <path d="M40 104h72a23 23 0 0 0 3.5-45.6A32 32 0 0 0 54 51a25 25 0 0 0-14 53Z" fill="var(--color-illustration-lime-edge)" />
          <path d="M45 100h72a23 23 0 0 0 3.5-45.6A32 32 0 0 0 59 47a25 25 0 0 0-14 53Z" fill={`url(#${uid}-cl)`} />
          <path d="M56 76c10-8 24-8 34 0M64 85c5.5-4.5 12.5-4.5 18 0" stroke="var(--vd-accent-ink)" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="114" cy="102" r="20" fill="var(--color-illustration-warning-edge)" />
          <circle cx="116.5" cy="99.5" r="20" fill="var(--color-illustration-warning-accent)" />
          <path d="M116.5 90v11" stroke="var(--vd-accent-ink)" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="116.5" cy="108" r="2.6" fill="var(--vd-accent-ink)" />
          <Sparkle cx="32" cy="44" r="5.5" fill="var(--lime-600)" />
        </svg>
      );

    case 'offline-saved':
      return (
        <svg viewBox="0 0 160 160" fill="none" className="size-full" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-os`} x1="36" y1="30" x2="112" y2="122" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="var(--brand-vivid)" />
              <stop offset="100%" stopColor="var(--brand-accent)" />
            </linearGradient>
          </defs>
          <ellipse cx="80" cy="140" rx="48" ry="8.5" fill="var(--brand-accent)" opacity="0.13" />
          <g transform="rotate(-6 78 80)">
            <rect x="42" y="30" width="66" height="94" rx="16" fill="var(--color-illustration-lime-edge)" />
            <rect x="48" y="26" width="66" height="94" rx="16" fill={`url(#${uid}-os)`} />
            <rect x="54" y="34" width="54" height="76" rx="10" fill="var(--surface-tint)" />
            <path d="M66 56h30M66 68h22M66 80h26" stroke="var(--lime-600)" strokeWidth="4.5" strokeLinecap="round" />
          </g>
          <circle cx="118" cy="102" r="20" fill="var(--lime-800)" />
          <circle cx="120.5" cy="99.5" r="20" fill="var(--lime-500)" />
          <path d="m112 99.5 6 6 11-11.5" stroke="var(--vd-accent-ink)" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
          <Sparkle cx="30" cy="48" r="5.5" fill="var(--lime-500)" />
        </svg>
      );

    case 'payment-pending-review':
      return (
        <svg viewBox="0 0 160 160" fill="none" className="size-full" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-pp`} x1="28" y1="42" x2="126" y2="112" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="var(--brand-vivid)" />
              <stop offset="100%" stopColor="var(--brand-accent)" />
            </linearGradient>
          </defs>
          <ellipse cx="80" cy="140" rx="50" ry="8.5" fill="var(--brand-accent)" opacity="0.13" />
          <g transform="rotate(-6 78 82)">
            <rect x="26" y="48" width="96" height="64" rx="14" fill="var(--color-illustration-lime-edge)" />
            <rect x="32" y="44" width="96" height="64" rx="14" fill={`url(#${uid}-pp)`} />
            <rect x="44" y="60" width="22" height="16" rx="4" fill="var(--color-illustration-warning-highlight)" />
            <path d="M44 90h38M88 90h18" stroke="var(--lime-100)" strokeWidth="4.5" strokeLinecap="round" />
          </g>
          <circle cx="122" cy="102" r="20" fill="var(--color-illustration-warning-edge)" />
          <circle cx="124.5" cy="99.5" r="20" fill="var(--color-illustration-warning-accent)" />
          <path d="M124.5 90v10l7 4" stroke="var(--vd-accent-ink)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <Sparkle cx="32" cy="36" r="5.5" fill="var(--lime-600)" />
        </svg>
      );

    case 'no-activity':
      return (
        <svg viewBox="0 0 160 160" fill="none" className="size-full" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-na`} x1="40" y1="28" x2="114" y2="118" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="var(--brand-vivid)" />
              <stop offset="100%" stopColor="var(--brand-accent)" />
            </linearGradient>
          </defs>
          <ellipse cx="80" cy="140" rx="48" ry="8.5" fill="var(--brand-accent)" opacity="0.12" />
          <g transform="rotate(-6 80 80)">
            <rect x="38" y="34" width="76" height="90" rx="16" fill="var(--color-illustration-lime-edge)" />
            <rect x="44" y="30" width="76" height="90" rx="16" fill={`url(#${uid}-na)`} />
            <rect x="52" y="40" width="60" height="70" rx="10" fill="var(--surface-tint)" />
            <circle cx="82" cy="75" r="18" fill="var(--lime-100)" />
            <path d="M82 65v10l7 4" stroke="var(--brand-accent)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </g>
          <Sparkle cx="130" cy="44" r="6" fill="var(--lime-500)" />
          <Sparkle cx="28" cy="106" r="5" fill="var(--lime-600)" />
        </svg>
      );

    case 'onboarding':
      return (
        <svg viewBox="0 0 160 160" fill="none" className="size-full" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-ob`} x1="36" y1="28" x2="124" y2="124" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="var(--brand-vivid)" />
              <stop offset="100%" stopColor="var(--brand-accent)" />
            </linearGradient>
          </defs>
          <ellipse cx="80" cy="140" rx="52" ry="8.5" fill="var(--brand-accent)" opacity="0.13" />
          <rect x="36" y="64" width="84" height="58" rx="14" fill="var(--color-illustration-lime-edge)" />
          <rect x="42" y="60" width="84" height="58" rx="14" fill="#ffffff" stroke="var(--lime-100)" strokeWidth="2.5" />
          <path d="M28 62 40 32h84l12 30a15 15 0 0 1-28 7 15 15 0 0 1-26 0 15 15 0 0 1-26 0 15 15 0 0 1-28-7Z" fill={`url(#${uid}-ob)`} />
          <rect x="70" y="82" width="28" height="36" rx="8" fill="var(--lime-100)" />
          <Sparkle cx="132" cy="30" r="7" fill="var(--lime-500)" />
          <Sparkle cx="26" cy="40" r="5" fill="var(--lime-300)" />
        </svg>
      );

    case 'information':
    default:
      return (
        <svg viewBox="0 0 160 160" fill="none" className="size-full" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-in`} x1="40" y1="30" x2="120" y2="118" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="var(--brand-vivid)" />
              <stop offset="100%" stopColor="var(--brand-accent)" />
            </linearGradient>
          </defs>
          <ellipse cx="80" cy="140" rx="46" ry="8.5" fill="var(--brand-accent)" opacity="0.13" />
          <circle cx="77" cy="78" r="44" fill="var(--color-illustration-lime-edge)" />
          <circle cx="82" cy="74" r="44" fill={`url(#${uid}-in)`} />
          <circle cx="82" cy="54" r="5.5" fill="var(--vd-accent-ink)" />
          <path d="M82 68v28" stroke="var(--vd-accent-ink)" strokeWidth="8.5" strokeLinecap="round" />
          <Sparkle cx="132" cy="42" r="6" fill="var(--lime-500)" />
          <Sparkle cx="28" cy="108" r="5" fill="var(--lime-600)" />
        </svg>
      );
  }
}

export function StateIllustration({
  state,
  size,
  compact = false,
  className = '',
}: {
  state: IllustrationKind;
  size?: number;
  compact?: boolean;
  className?: string;
}) {
  const resolved: IllustrationState = aliases[state] ?? (state as IllustrationState);
  const px = size ?? (compact ? 96 : 144);
  return (
    <span
      className={`stateIllustration ${compact ? 'isCompact' : ''} ${className}`.trim()}
      style={{ display: 'inline-block', width: px, height: px, flexShrink: 0 }}
      aria-hidden="true"
    >
      <ZenithIllustrationSvg state={resolved} />
    </span>
  );
}

/** Backwards-compatible alias kept for legacy imports (`Empty`, `DashboardAnalytics`, tests). */
export function Illustration({
  kind,
  size,
  compact = false,
  className = '',
}: {
  kind: IllustrationKind;
  size?: number;
  compact?: boolean;
  className?: string;
}) {
  return (
    <StateIllustration
      state={kind}
      size={size ?? (compact ? 96 : 144)}
      compact={compact}
      className={className}
    />
  );
}
