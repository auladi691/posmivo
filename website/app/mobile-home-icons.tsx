'use client';

import { useId } from 'react';

export type MobileServiceIconVariant = 'service' | 'quick';

const MOBILE_SERVICE_ICON_IDS = new Set([
  'dashboard',
  'cashier',
  'orders',
  'shifts',
  'export_csv',
  'catalog',
  'inventory',
  'reports',
  'team',
  'settings',
  'audit',
  'outlet',
  'device',
  'all_menus',
  'alert_stock',
  'ok_stock',
]);

export function hasMobileServiceIcon(id: string): boolean {
  return MOBILE_SERVICE_ICON_IDS.has(id);
}

/**
 * Crisp Zenith flat-editorial 2.5D vector service icons (direct colored icons,
 * zero circular background). Unified tilted silhouettes, crisp dark-edge bevel
 * extrusions, vibrant Zenith accents, and soft elliptical floor shadows.
 */
export function MobileServiceIcon({
  id,
  size = 46,
  variant: _variant = 'service',
}: {
  id: string;
  size?: number;
  variant?: MobileServiceIconVariant;
}) {
  const uid = useId().replace(/:/g, '');
  const dims = { width: size, height: size };

  switch (id) {
    case 'cashier':
      return (
        <svg {...dims} viewBox="0 0 56 56" fill="none" aria-hidden="true" className="mobileZenithSvgIcon">
          <defs>
            <linearGradient id={`${uid}-a`} x1="12" y1="8" x2="38" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38a0ff" />
              <stop offset="100%" stopColor="#0064d2" />
            </linearGradient>
            <linearGradient id={`${uid}-b`} x1="30" y1="24" x2="48" y2="42" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffd34e" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
          </defs>
          <ellipse cx="27" cy="49" rx="16" ry="3.2" fill="#0064d2" opacity="0.13" />
          {/* Tilted POS terminal with crisp 2.5D deep-blue edge extrusion */}
          <g transform="rotate(-8 25 27)">
            <rect x="11" y="10" width="26" height="36" rx="6.5" fill="#003f91" />
            <rect x="13.5" y="8" width="26" height="36" rx="6.5" fill={`url(#${uid}-a)`} />
            <rect x="17" y="12" width="19" height="12.5" rx="3" fill="#eaf5ff" />
            <path d="M20 16.5h7M20 20.5h12" stroke="#007cff" strokeWidth="2.1" strokeLinecap="round" />
            <circle cx="19.5" cy="29.5" r="1.9" fill="#d7ecff" />
            <circle cx="26.5" cy="29.5" r="1.9" fill="#d7ecff" />
            <circle cx="33.5" cy="29.5" r="1.9" fill="#d7ecff" />
            <circle cx="19.5" cy="35.5" r="1.9" fill="#d7ecff" />
            <circle cx="26.5" cy="35.5" r="1.9" fill="#d7ecff" />
            <rect x="31.3" y="33.5" width="4.4" height="4.4" rx="1.4" fill="#34d399" />
          </g>
          {/* Floating Zenith gold payment card/coin */}
          <g transform="rotate(8 40 34)">
            <rect x="30" y="25" width="18" height="13" rx="3.5" fill="#d97706" />
            <rect x="31.5" y="23.5" width="18" height="13" rx="3.5" fill={`url(#${uid}-b)`} />
            <path d="M36 29.5c2.2-1.8 5.2-1.8 7.4 0M37.5 32.5c1.3-1 3.1-1 4.4 0" stroke="#ffffff" strokeWidth="1.9" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'orders':
      return (
        <svg {...dims} viewBox="0 0 56 56" fill="none" aria-hidden="true" className="mobileZenithSvgIcon">
          <defs>
            <linearGradient id={`${uid}-p`} x1="14" y1="8" x2="38" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#e5f0ff" />
            </linearGradient>
            <linearGradient id={`${uid}-g`} x1="30" y1="26" x2="48" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#34d399" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
          </defs>
          <ellipse cx="27" cy="49" rx="16" ry="3.2" fill="#0064d2" opacity="0.13" />
          {/* Tilted Zenith scroll/receipt sheet with deep coral-blue base */}
          <g transform="rotate(-6 26 27)">
            <path d="M12 11a4.5 4.5 0 0 1 4.5-4.5h20a4.5 4.5 0 0 1 4.5 4.5v32.5l-4.8-3-4.8 3-4.9-3-4.8 3-4.9-3-4.8 3V11Z" fill="#004aa8" />
            <path d="M14.5 9.5A4.5 4.5 0 0 1 19 5h20a4.5 4.5 0 0 1 4.5 4.5V42l-4.8-3-4.8 3-4.9-3-4.8 3-4.9-3-4.8 3V9.5Z" fill={`url(#${uid}-p)`} stroke="#bdd9ff" strokeWidth="1.2" />
            <path d="M14.5 9.5A4.5 4.5 0 0 1 19 5h20a4.5 4.5 0 0 1 4.5 4.5v3.5h-29V9.5Z" fill="#007cff" />
            <rect x="20" y="18" width="16" height="3" rx="1.5" fill="#007cff" />
            <rect x="20" y="24.5" width="12" height="2.8" rx="1.4" fill="#93c5fd" />
            <rect x="20" y="30.5" width="14" height="2.8" rx="1.4" fill="#93c5fd" />
          </g>
          {/* Floating emerald check badge */}
          <circle cx="39.5" cy="36.5" r="9.5" fill="#047857" />
          <circle cx="40.5" cy="35.3" r="9.5" fill={`url(#${uid}-g)`} />
          <path d="m36.2 35.4 3 3 5.6-5.8" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'shifts':
      return (
        <svg {...dims} viewBox="0 0 56 56" fill="none" aria-hidden="true" className="mobileZenithSvgIcon">
          <defs>
            <linearGradient id={`${uid}-w`} x1="10" y1="18" x2="44" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ff9b54" />
              <stop offset="100%" stopColor="#ea580c" />
            </linearGradient>
            <linearGradient id={`${uid}-c`} x1="31" y1="10" x2="47" y2="26" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38a0ff" />
              <stop offset="100%" stopColor="#0064d2" />
            </linearGradient>
          </defs>
          <ellipse cx="27" cy="49" rx="16.5" ry="3.2" fill="#ea580c" opacity="0.14" />
          {/* Tilted Zenith wallet/cashbox */}
          <g transform="rotate(-5 26 30)">
            <rect x="9" y="20" width="33" height="24" rx="6" fill="#b45309" />
            <rect x="11" y="18" width="33" height="24" rx="6" fill={`url(#${uid}-w)`} />
            <path d="M16 18v-2.2a3.8 3.8 0 0 1 3.8-3.8h14.4a3.8 3.8 0 0 1 3.8 3.8V18" fill="#fde047" />
            <rect x="30" y="26" width="14" height="8.5" rx="4.25" fill="#fff7ed" />
            <circle cx="34.5" cy="30.25" r="2.2" fill="#ea580c" />
          </g>
          {/* Floating blue clock badge */}
          <circle cx="39.5" cy="18.5" r="9" fill="#0047a0" />
          <circle cx="40.5" cy="17.3" r="9" fill={`url(#${uid}-c)`} />
          <path d="M40.5 13v4.4l3 1.8" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'export_csv':
      return (
        <svg {...dims} viewBox="0 0 56 56" fill="none" aria-hidden="true" className="mobileZenithSvgIcon">
          <defs>
            <linearGradient id={`${uid}-s`} x1="12" y1="10" x2="40" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#60a5fa" />
              <stop offset="100%" stopColor="#0064d2" />
            </linearGradient>
            <linearGradient id={`${uid}-d`} x1="30" y1="26" x2="48" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#34d399" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
          </defs>
          <ellipse cx="27" cy="49" rx="16" ry="3.2" fill="#0064d2" opacity="0.13" />
          <g transform="rotate(-6 26 27)">
            <rect x="11" y="10" width="28" height="34" rx="5.5" fill="#003f91" />
            <rect x="13.5" y="8" width="28" height="34" rx="5.5" fill={`url(#${uid}-s)`} />
            <rect x="17.5" y="14" width="20" height="22" rx="3" fill="#eff6ff" />
            <path d="M17.5 21h20M17.5 28h20M25 14v22" stroke="#93c5fd" strokeWidth="1.8" />
          </g>
          <circle cx="39.5" cy="36.5" r="9.5" fill="#047857" />
          <circle cx="40.5" cy="35.3" r="9.5" fill={`url(#${uid}-d)`} />
          <path d="M40.5 30.8v8.2M36.8 35.8l3.7 3.7 3.7-3.7" stroke="#ffffff" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'catalog':
      return (
        <svg {...dims} viewBox="0 0 56 56" fill="none" aria-hidden="true" className="mobileZenithSvgIcon">
          <defs>
            <linearGradient id={`${uid}-cup`} x1="15" y1="16" x2="39" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fb7185" />
              <stop offset="100%" stopColor="#e11d48" />
            </linearGradient>
            <linearGradient id={`${uid}-coin`} x1="33" y1="28" x2="47" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
          </defs>
          <ellipse cx="27" cy="49" rx="15" ry="3.2" fill="#e11d48" opacity="0.14" />
          {/* Zenith flat-editorial iced drink cup + straw + gold coin */}
          <g transform="rotate(-7 26 28)">
            <path d="M29 7.5 26 17" stroke="#f59e0b" strokeWidth="3.4" strokeLinecap="round" />
            <path d="M14 20h21l-2.6 21.5a4 4 0 0 1-4 3.5h-7.8a4 4 0 0 1-4-3.5L14 20Z" fill="#9f1239" />
            <path d="M16.2 18.5h21l-2.6 21.5a4 4 0 0 1-4 3.5h-7.8a4 4 0 0 1-4-3.5l-2.6-21.5Z" fill={`url(#${uid}-cup)`} />
            <rect x="13.5" y="14.5" width="26.5" height="5.5" rx="2.75" fill="#fecdd3" />
            <rect x="19" y="25.5" width="15.5" height="8" rx="2.5" fill="#fff1f2" opacity="0.9" />
          </g>
          <circle cx="40" cy="36.5" r="8" fill="#d97706" />
          <circle cx="41" cy="35.3" r="8" fill={`url(#${uid}-coin)`} />
          <circle cx="41" cy="35.3" r="4.6" stroke="#fffbeb" strokeWidth="1.6" />
        </svg>
      );

    case 'inventory':
      return (
        <svg {...dims} viewBox="0 0 56 56" fill="none" aria-hidden="true" className="mobileZenithSvgIcon">
          <defs>
            <linearGradient id={`${uid}-top`} x1="12" y1="10" x2="40" y2="24" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#6ee7b7" />
              <stop offset="100%" stopColor="#10b981" />
            </linearGradient>
            <linearGradient id={`${uid}-front`} x1="12" y1="20" x2="36" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#34d399" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
            <linearGradient id={`${uid}-mini`} x1="30" y1="24" x2="48" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fcd34d" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
          </defs>
          <ellipse cx="28" cy="49" rx="16.5" ry="3.2" fill="#059669" opacity="0.14" />
          {/* Isometric Zenith stock crate */}
          <path d="M11 20 26 12l15 8v19l-15 8-15-8V20Z" fill="#047857" />
          <path d="M11 20 26 28v19l-15-8V20Z" fill={`url(#${uid}-front)`} />
          <path d="M11 20 26 12l15 8-15 8-15-8Z" fill={`url(#${uid}-top)`} />
          <path d="M18.5 16 33.5 24" stroke="#ecfdf5" strokeWidth="2.6" strokeLinecap="round" />
          {/* Secondary amber parcel */}
          <rect x="31" y="28" width="16" height="15" rx="3.5" fill="#b45309" />
          <rect x="33" y="26.5" width="16" height="15" rx="3.5" fill={`url(#${uid}-mini)`} />
          <rect x="38.5" y="26.5" width="5" height="6" rx="1" fill="#fffbeb" />
        </svg>
      );

    case 'reports':
      return (
        <svg {...dims} viewBox="0 0 56 56" fill="none" aria-hidden="true" className="mobileZenithSvgIcon">
          <defs>
            <linearGradient id={`${uid}-b1`} x1="12" y1="28" x2="20" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#7dd3fc" />
              <stop offset="100%" stopColor="#0ea5e9" />
            </linearGradient>
            <linearGradient id={`${uid}-b2`} x1="23" y1="22" x2="31" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38a0ff" />
              <stop offset="100%" stopColor="#0064d2" />
            </linearGradient>
            <linearGradient id={`${uid}-b3`} x1="34" y1="14" x2="44" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#818cf8" />
              <stop offset="100%" stopColor="#4f46e5" />
            </linearGradient>
          </defs>
          <ellipse cx="28" cy="49" rx="16.5" ry="3.2" fill="#4f46e5" opacity="0.14" />
          {/* Bar 1 */}
          <rect x="10" y="30" width="9" height="14" rx="3" fill="#0369a1" />
          <rect x="11.5" y="28.5" width="9" height="14" rx="3" fill={`url(#${uid}-b1)`} />
          {/* Bar 2 */}
          <rect x="22" y="23" width="9" height="21" rx="3" fill="#003f91" />
          <rect x="23.5" y="21.5" width="9" height="21" rx="3" fill={`url(#${uid}-b2)`} />
          {/* Bar 3 */}
          <rect x="34" y="15" width="9.5" height="29" rx="3" fill="#3730a3" />
          <rect x="35.5" y="13.5" width="9.5" height="29" rx="3" fill={`url(#${uid}-b3)`} />
          {/* Crisp Zenith upward arrow */}
          <path d="M12 22.5 24 14l7 3 11-8.5" stroke="#f59e0b" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M35.5 8.5H42v6.5" stroke="#f59e0b" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'team':
      return (
        <svg {...dims} viewBox="0 0 56 56" fill="none" aria-hidden="true" className="mobileZenithSvgIcon">
          <defs>
            <linearGradient id={`${uid}-u1`} x1="10" y1="14" x2="34" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38a0ff" />
              <stop offset="100%" stopColor="#0064d2" />
            </linearGradient>
            <linearGradient id={`${uid}-u2`} x1="28" y1="16" x2="48" y2="42" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#a78bfa" />
              <stop offset="100%" stopColor="#6366f1" />
            </linearGradient>
          </defs>
          <ellipse cx="28" cy="49" rx="17" ry="3.2" fill="#0064d2" opacity="0.13" />
          {/* Secondary member */}
          <circle cx="37.5" cy="21" r="6" fill="#4338ca" />
          <circle cx="38.5" cy="20" r="6" fill={`url(#${uid}-u2)`} />
          <path d="M29 40c0-5.4 4.2-9.5 9.5-9.5S48 34.6 48 40v2.5a3 3 0 0 1-3 3H32a3 3 0 0 1-3-3V40Z" fill="#4338ca" />
          <path d="M30.5 39c0-5 3.8-8.8 8.5-8.8s8.5 3.8 8.5 8.8v2.2a2.8 2.8 0 0 1-2.8 2.8H33.3a2.8 2.8 0 0 1-2.8-2.8V39Z" fill={`url(#${uid}-u2)`} />
          {/* Primary member */}
          <circle cx="20.5" cy="19.5" r="7.5" fill="#00449e" />
          <circle cx="21.8" cy="18.3" r="7.5" fill={`url(#${uid}-u1)`} />
          <path d="M8.5 41.5c0-6.8 5.5-12 12.5-12s12.5 5.2 12.5 12v2a3.2 3.2 0 0 1-3.2 3.2H11.7a3.2 3.2 0 0 1-3.2-3.2v-2Z" fill="#00449e" />
          <path d="M10.2 40.3c0-6.3 5-11.2 11.6-11.2s11.6 4.9 11.6 11.2v1.8a3 3 0 0 1-3 3H13.2a3 3 0 0 1-3-3v-1.8Z" fill={`url(#${uid}-u1)`} />
          {/* Zenith amber sparkle star */}
          <path d="M31 10.5l1.3 3.2 3.2 1.3-3.2 1.3-1.3 3.2-1.3-3.2-3.2-1.3 3.2-1.3 1.3-3.2Z" fill="#fbbf24" />
        </svg>
      );

    case 'device':
      return (
        <svg {...dims} viewBox="0 0 56 56" fill="none" aria-hidden="true" className="mobileZenithSvgIcon">
          <defs>
            <linearGradient id={`${uid}-pr`} x1="10" y1="18" x2="44" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38a0ff" />
              <stop offset="100%" stopColor="#0064d2" />
            </linearGradient>
            <linearGradient id={`${uid}-ok`} x1="33" y1="10" x2="48" y2="25" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#34d399" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
          </defs>
          <ellipse cx="28" cy="49" rx="17" ry="3.2" fill="#0064d2" opacity="0.13" />
          {/* Receipt paper */}
          <rect x="18" y="9" width="19" height="14" rx="2.5" fill="#ffffff" stroke="#bfd9ff" strokeWidth="1.5" />
          <path d="M22 14h11M22 18h8" stroke="#93c5fd" strokeWidth="2" strokeLinecap="round" />
          {/* Printer body with 2.5D bevel */}
          <rect x="9" y="21" width="36" height="21" rx="6" fill="#00449e" />
          <rect x="11" y="19.5" width="36" height="21" rx="6" fill={`url(#${uid}-pr)`} />
          <rect x="17" y="31" width="24" height="12.5" rx="2.5" fill="#eff6ff" />
          <path d="M21 35.5h15M21 39.5h10" stroke="#007cff" strokeWidth="2" strokeLinecap="round" />
          <circle cx="40.5" cy="25" r="2.2" fill="#fde047" />
          {/* Green ready dot */}
          <circle cx="42" cy="16" r="7.5" fill="#047857" />
          <circle cx="43" cy="15" r="7.5" fill={`url(#${uid}-ok)`} />
          <path d="m39.8 15 2.2 2.2 4.3-4.3" stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'settings':
      return (
        <svg {...dims} viewBox="0 0 56 56" fill="none" aria-hidden="true" className="mobileZenithSvgIcon">
          <defs>
            <linearGradient id={`${uid}-g`} x1="12" y1="10" x2="44" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#64748b" />
              <stop offset="100%" stopColor="#334155" />
            </linearGradient>
            <linearGradient id={`${uid}-c`} x1="21" y1="20" x2="35" y2="34" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38a0ff" />
              <stop offset="100%" stopColor="#0064d2" />
            </linearGradient>
          </defs>
          <ellipse cx="28" cy="49" rx="15" ry="3.2" fill="#334155" opacity="0.14" />
          {/* 2.5D bevel shadow layer */}
          <path
            d="M23.5 11.5h6l1.3 4.1a12.5 12.5 0 0 1 3 1.2l3.7-2 4.2 4.2-2 3.7c.5.9 1 1.9 1.2 3l4.1 1.3v6l-4.1 1.3a12.5 12.5 0 0 1-1.2 3l2 3.7-4.2 4.2-3.7-2a12.5 12.5 0 0 1-3 1.2l-1.3 4.1h-6l-1.3-4.1a12.5 12.5 0 0 1-3-1.2l-3.7 2-4.2-4.2 2-3.7a12.5 12.5 0 0 1-1.2-3l-4.1-1.3v-6l4.1-1.3a12.5 12.5 0 0 1 1.2-3l-2-3.7 4.2-4.2 3.7 2a12.5 12.5 0 0 1 3-1.2l1.3-4.1Z"
            fill="#1e293b"
          />
          <path
            d="M25.5 9.5h6l1.3 4.1a12.5 12.5 0 0 1 3 1.2l3.7-2 4.2 4.2-2 3.7c.5.9 1 1.9 1.2 3l4.1 1.3v6l-4.1 1.3a12.5 12.5 0 0 1-1.2 3l2 3.7-4.2 4.2-3.7-2a12.5 12.5 0 0 1-3 1.2l-1.3 4.1h-6l-1.3-4.1a12.5 12.5 0 0 1-3-1.2l-3.7 2-4.2-4.2 2-3.7a12.5 12.5 0 0 1-1.2-3l-4.1-1.3v-6l4.1-1.3a12.5 12.5 0 0 1 1.2-3l-2-3.7 4.2-4.2 3.7 2a12.5 12.5 0 0 1 3-1.2l1.3-4.1Z"
            fill={`url(#${uid}-g)`}
          />
          <circle cx="28.5" cy="28" r="8.2" fill="#f1f5f9" />
          <circle cx="28.5" cy="28" r="5" fill={`url(#${uid}-c)`} />
        </svg>
      );

    case 'audit':
      return (
        <svg {...dims} viewBox="0 0 56 56" fill="none" aria-hidden="true" className="mobileZenithSvgIcon">
          <defs>
            <linearGradient id={`${uid}-pad`} x1="12" y1="10" x2="38" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#a78bfa" />
              <stop offset="100%" stopColor="#6366f1" />
            </linearGradient>
            <linearGradient id={`${uid}-clip`} x1="20" y1="6" x2="34" y2="16" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
            <linearGradient id={`${uid}-plus`} x1="32" y1="26" x2="48" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38a0ff" />
              <stop offset="100%" stopColor="#0064d2" />
            </linearGradient>
          </defs>
          <ellipse cx="27" cy="49" rx="16" ry="3.2" fill="#6366f1" opacity="0.14" />
          <g transform="rotate(-5 26 28)">
            <rect x="11" y="13" width="27" height="32" rx="6" fill="#4338ca" />
            <rect x="13.5" y="11" width="27" height="32" rx="6" fill={`url(#${uid}-pad)`} />
            <rect x="17" y="15.5" width="20" height="23.5" rx="3.2" fill="#f5f3ff" />
            <rect x="20.5" y="7.5" width="13" height="6.5" rx="3" fill={`url(#${uid}-clip)`} />
            <path d="M21 22h12M21 27.5h9M21 33h11" stroke="#7c3aed" strokeWidth="2.3" strokeLinecap="round" />
          </g>
          <circle cx="40" cy="36.5" r="8.8" fill="#00449e" />
          <circle cx="41" cy="35.3" r="8.8" fill={`url(#${uid}-plus)`} />
          <path d="M37.5 35.3h7M41 31.8v7" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'dashboard':
      return (
        <svg {...dims} viewBox="0 0 56 56" fill="none" aria-hidden="true" className="mobileZenithSvgIcon">
          <defs>
            <linearGradient id={`${uid}-r`} x1="12" y1="10" x2="44" y2="28" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38a0ff" />
              <stop offset="100%" stopColor="#0064d2" />
            </linearGradient>
            <linearGradient id={`${uid}-w`} x1="15" y1="24" x2="41" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#dbeafe" />
            </linearGradient>
          </defs>
          <ellipse cx="28" cy="49" rx="16" ry="3.2" fill="#0064d2" opacity="0.13" />
          <rect x="13.5" y="25" width="27" height="19" rx="4.5" fill="#00449e" />
          <rect x="15.5" y="23.5" width="27" height="19" rx="4.5" fill={`url(#${uid}-w)`} />
          <path d="M28 9.5 10.5 23.5a2.4 2.4 0 0 0 1.5 4.2h32a2.4 2.4 0 0 0 1.5-4.2L28 9.5Z" fill="#00449e" />
          <path d="M29.2 8.2 11.7 22.2a2.4 2.4 0 0 0 1.5 4.2h32a2.4 2.4 0 0 0 1.5-4.2L29.2 8.2Z" fill={`url(#${uid}-r)`} />
          <rect x="24.5" y="30" width="9" height="12.5" rx="3" fill="#007cff" />
        </svg>
      );

    case 'outlet':
      return (
        <svg {...dims} viewBox="0 0 56 56" fill="none" aria-hidden="true" className="mobileZenithSvgIcon">
          <defs>
            <linearGradient id={`${uid}-sh`} x1="14" y1="22" x2="42" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#2dd4bf" />
              <stop offset="100%" stopColor="#0d9488" />
            </linearGradient>
            <linearGradient id={`${uid}-aw`} x1="10" y1="10" x2="46" y2="25" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38a0ff" />
              <stop offset="100%" stopColor="#0064d2" />
            </linearGradient>
          </defs>
          <ellipse cx="28" cy="49" rx="16.5" ry="3.2" fill="#0d9488" opacity="0.14" />
          <rect x="13" y="24" width="28" height="20" rx="4.5" fill="#0f766e" />
          <rect x="15" y="22.5" width="28" height="20" rx="4.5" fill={`url(#${uid}-sh)`} />
          <path d="M10.5 22.5 14 12h28l3.5 10.5a4.6 4.6 0 0 1-8.7 2 4.6 4.6 0 0 1-8.8 0 4.6 4.6 0 0 1-8.8 0 4.6 4.6 0 0 1-8.7-2Z" fill={`url(#${uid}-aw)`} />
          <rect x="24.5" y="30.5" width="9" height="12" rx="2.6" fill="#f0fdfa" />
        </svg>
      );

    case 'alert_stock':
      return (
        <svg {...dims} viewBox="0 0 56 56" fill="none" aria-hidden="true" className="mobileZenithSvgIcon">
          <defs>
            <linearGradient id={`${uid}-hx`} x1="10" y1="8" x2="44" y2="46" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="55%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#ea580c" />
            </linearGradient>
          </defs>
          <ellipse cx="28" cy="50" rx="14" ry="2.8" fill="#ea580c" opacity="0.16" />
          <path d="M24.8 8.2a6 6 0 0 1 6 0l12 7a6 6 0 0 1 3 5.2v14a6 6 0 0 1-3 5.2l-12 7a6 6 0 0 1-6 0l-12-7a6 6 0 0 1-3-5.2v-14a6 6 0 0 1 3-5.2l12-7Z" fill="#c2410c" />
          <path d="M26 6.8a6 6 0 0 1 6 0l12 7a6 6 0 0 1 3 5.2v14a6 6 0 0 1-3 5.2l-12 7a6 6 0 0 1-6 0l-12-7a6 6 0 0 1-3-5.2V19a6 6 0 0 1 3-5.2l12-7Z" fill={`url(#${uid}-hx)`} />
          <path d="M29 17.5v10.5" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
          <circle cx="29" cy="34.5" r="2.5" fill="#ffffff" />
        </svg>
      );

    case 'ok_stock':
      return (
        <svg {...dims} viewBox="0 0 56 56" fill="none" aria-hidden="true" className="mobileZenithSvgIcon">
          <defs>
            <linearGradient id={`${uid}-ok`} x1="12" y1="8" x2="44" y2="46" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#34d399" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
          </defs>
          <ellipse cx="28" cy="50" rx="14" ry="2.8" fill="#059669" opacity="0.16" />
          <path d="M24.8 8.2a6 6 0 0 1 6 0l12 7a6 6 0 0 1 3 5.2v14a6 6 0 0 1-3 5.2l-12 7a6 6 0 0 1-6 0l-12-7a6 6 0 0 1-3-5.2v-14a6 6 0 0 1 3-5.2l12-7Z" fill="#047857" />
          <path d="M26 6.8a6 6 0 0 1 6 0l12 7a6 6 0 0 1 3 5.2v14a6 6 0 0 1-3 5.2l-12 7a6 6 0 0 1-6 0l-12-7a6 6 0 0 1-3-5.2V19a6 6 0 0 1 3-5.2l12-7Z" fill={`url(#${uid}-ok)`} />
          <path d="m21.5 26.5 5 5 10-10" stroke="#ffffff" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'all_menus':
    default:
      return (
        <svg {...dims} viewBox="0 0 56 56" fill="none" aria-hidden="true" className="mobileZenithSvgIcon">
          <defs>
            <linearGradient id={`${uid}-m1`} x1="10" y1="10" x2="26" y2="26" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38a0ff" />
              <stop offset="100%" stopColor="#0064d2" />
            </linearGradient>
            <linearGradient id={`${uid}-m2`} x1="30" y1="10" x2="46" y2="26" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#818cf8" />
              <stop offset="100%" stopColor="#4f46e5" />
            </linearGradient>
            <linearGradient id={`${uid}-m3`} x1="10" y1="30" x2="26" y2="46" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#60a5fa" />
              <stop offset="100%" stopColor="#2563eb" />
            </linearGradient>
            <linearGradient id={`${uid}-m4`} x1="30" y1="30" x2="46" y2="46" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fb7185" />
              <stop offset="100%" stopColor="#e11d48" />
            </linearGradient>
          </defs>
          <ellipse cx="28" cy="49" rx="15" ry="3.2" fill="#0064d2" opacity="0.13" />
          {/* Zenith 4-petal "More" motif (exact geometry from Zenith reference!) */}
          <path d="M12.5 19.5c0-4.7 3.8-8.5 8.5-8.5h5v13.5c0 1.4-1.1 2.5-2.5 2.5H12.5v-7.5Z" fill="#00449e" />
          <path d="M14 18c0-4.7 3.8-8.5 8.5-8.5h4.5v13c0 1.4-1.1 2.5-2.5 2.5H14V18Z" fill={`url(#${uid}-m1)`} />

          <path d="M29.5 11h5c4.7 0 8.5 3.8 8.5 8.5V27h-11a2.5 2.5 0 0 1-2.5-2.5V11Z" fill="#3730a3" />
          <path d="M31 9.5h4.5c4.7 0 8.5 3.8 8.5 8.5v7H33.5A2.5 2.5 0 0 1 31 22.5v-13Z" fill={`url(#${uid}-m2)`} />

          <path d="M12.5 29.5h11a2.5 2.5 0 0 1 2.5 2.5v13h-5c-4.7 0-8.5-3.8-8.5-8.5v-7Z" fill="#1d4ed8" />
          <path d="M14 28h10.5a2.5 2.5 0 0 1 2.5 2.5v13h-4.5c-4.7 0-8.5-3.8-8.5-8.5v-7Z" fill={`url(#${uid}-m3)`} />

          <path d="M29.5 32a2.5 2.5 0 0 1 2.5-2.5h11v7c0 4.7-3.8 8.5-8.5 8.5h-5V32Z" fill="#9f1239" />
          <path d="M31 30.5a2.5 2.5 0 0 1 2.5-2.5H44v7c0 4.7-3.8 8.5-8.5 8.5H31V30.5Z" fill={`url(#${uid}-m4)`} />
        </svg>
      );
  }
}
