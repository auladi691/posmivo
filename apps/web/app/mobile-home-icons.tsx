import type { ReactNode } from 'react';

export type MobileServiceIconVariant = 'service' | 'quick';

const blue = 'var(--blue-ribbon)';
const teal = 'var(--service-teal)';
const mint = 'var(--service-mint)';
const coral = 'var(--service-coral)';
const ochre = 'var(--service-ochre)';
const paper = 'var(--service-paper)';
const ink = 'var(--service-ink)';

const stockBox = (
  <>
    <path d="m9 25 17-8 17 6-17 9z" fill={ochre} />
    <path d="m9 25 17 7v16L10 40z" fill={coral} />
    <path d="m26 32 17-9-1 17-16 8z" fill={teal} />
    <path d="m16 22 17 7 5-3-17-6z" fill={paper} />
  </>
);

const artwork = {
  dashboard: (
    <>
      <path d="M11 44V24l14-12 16 12v20z" fill={ochre} />
      <path d="m7 25 18-16 20 15-4 4-16-12-14 13z" fill={teal} />
      <path d="M19 45V30h9v15z" fill={blue} />
      <rect x="32" y="29" width="6" height="7" rx="1" fill={paper} />
      <path d="M40 45q-3-12 7-16 3 11-7 16Z" fill={mint} />
    </>
  ),
  cashier: (
    <g transform="rotate(-7 28 28)">
      <path d="M13 12h29l-3 23H10z" fill={teal} />
      <path d="M17 16h20l-2 13H15z" fill={mint} />
      <path d="M23 20h10l-1 3H22z" fill={paper} />
      <path d="m12 34 25-1 10 8-2 5H9l-1-6z" fill={blue} />
      <path d="M29 33h9l6 5H33z" fill={ochre} />
      <path d="M14 40h11" stroke={paper} strokeWidth="2.5" strokeLinecap="round" />
    </g>
  ),
  orders: (
    <>
      <path d="m13 19 25-6 5 29-24 5z" fill={coral} />
      <g transform="rotate(8 26 28)">
        <path d="M13 10h26v33l-4-2-4 2-4-2-4 2-4-2-6 2z" fill={paper} />
        <path d="M18 17h15v4H18z" fill={teal} />
        <path d="M19 27h12m-12 5h8" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
      </g>
    </>
  ),
  shifts: (
    <>
      <path d="M9 26h34l4 15-3 4H11l-4-5z" fill={teal} />
      <path d="m9 26 8-9h23l3 9z" fill={mint} />
      <rect x="15" y="31" width="15" height="4" rx="2" fill={paper} />
      <circle cx="38" cy="18" r="10" fill={ochre} />
      <path d="M38 12v7l4 2" fill="none" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
  export_csv: (
    <>
      <path d="m12 16 18-5 8 5 4 26-24 5z" fill={teal} />
      <path d="m14 13 17-4 7 6 4 23-23 5z" fill={paper} />
      <path d="m30 9 2 8 6-2z" fill={mint} />
      <path d="m19 22 12-3m-11 9 9-2" stroke={teal} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M29 32h9v-6l11 9-11 9v-6h-9z" fill={blue} />
    </>
  ),
  catalog: (
    <>
      <path d="m10 15 14-3 7 2 12-1 4 29-15 2-6-1-13 3z" fill={teal} />
      <path d="m9 12 12-2q4-1 8 3l3 28q-4-3-8-2l-12 3z" fill={ochre} />
      <path d="m29 13 13-3 4 28-14 3z" fill={paper} />
      <path d="m13 22 11-2 1 5q-1 6-6 5-4 0-6-8" fill={teal} />
      <path d="m33 21 6-1m-5 6 6-1" stroke={coral} strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
  inventory: (
    <>
      {stockBox}
      <path d="M23 22q-3-10-12-11 0 10 12 11" fill={mint} />
      <path d="M23 22q1-13 10-14 1 10-10 14" fill={teal} />
    </>
  ),
  reports: (
    <g transform="rotate(-6 27 28)">
      <rect x="10" y="12" width="31" height="35" rx="3" fill={teal} />
      <rect x="13" y="9" width="31" height="35" rx="3" fill={paper} />
      <path d="M19 37v-8h5v8z" fill={mint} />
      <path d="M26 37V25h5v12z" fill={ochre} />
      <path d="M33 37V20h5v17z" fill={blue} />
      <path d="M18 17h10" stroke={teal} strokeWidth="3" strokeLinecap="round" />
    </g>
  ),
  account: (
    <g transform="rotate(-7 28 28)">
      <rect x="10" y="15" width="36" height="29" rx="5" fill={teal} />
      <rect x="22" y="10" width="12" height="9" rx="2" fill={ochre} />
      <circle cx="21" cy="25" r="4" fill={paper} />
      <path d="M14 37a7 7 0 0 1 14 0z" fill={mint} />
      <path d="M32 26h8m-8 7h6" stroke={paper} strokeWidth="2.5" strokeLinecap="round" />
    </g>
  ),
  team: (
    <>
      <path d="M28 42q1-14 13-15 9 0 11 14l-11 4z" fill={mint} />
      <circle cx="40" cy="21" r="7" fill={ochre} />
      <path d="M33 20q0-10 9-8 6 2 5 8-4-1-6-4-3 3-8 4" fill={teal} />
      <path d="M6 43q1-16 15-16t17 17q-15 6-32-1" fill={blue} />
      <circle cx="21" cy="21" r="8" fill={coral} />
      <path d="M13 22q-4-11 6-13 10-2 11 9-6 0-10-4-2 5-7 8" fill={ink} />
      <path d="m17 30 5 5 4-5" fill={paper} />
    </>
  ),
  settings: (
    <>
      <g transform="rotate(8 28 28)">
        <rect x="11" y="13" width="34" height="31" rx="6" fill={teal} />
        <path d="M17 23h22m-22 11h22" stroke={mint} strokeWidth="3" strokeLinecap="round" />
        <circle cx="22" cy="23" r="5" fill={ochre} />
        <circle cx="33" cy="34" r="5" fill={paper} />
      </g>
    </>
  ),
  audit: (
    <>
      <g transform="rotate(-8 25 27)">
        <rect x="11" y="12" width="27" height="34" rx="3" fill={coral} />
        <path d="M15 16h19v25H15z" fill={paper} />
        <rect x="18" y="9" width="13" height="7" rx="3" fill={teal} />
        <path d="M19 23h10m-10 6h8" stroke={teal} strokeWidth="2.4" strokeLinecap="round" />
      </g>
      <path d="m39 36 7 8" stroke={ink} strokeWidth="4" strokeLinecap="round" />
      <circle cx="36" cy="32" r="7" fill={mint} stroke={teal} strokeWidth="3" />
    </>
  ),
  'settings:struk': (
    <g transform="rotate(-6 28 29)">
      <path d="M17 21V8h21v14z" fill={paper} />
      <path d="M21 13h12" stroke={teal} strokeWidth="2" strokeLinecap="round" />
      <rect x="8" y="20" width="39" height="22" rx="6" fill={teal} />
      <path d="M8 33h39v4q0 5-6 5H14q-6 0-6-5z" fill={blue} />
      <path d="M17 31h22l-2 17-5-2-4 2-4-2-5 2z" fill={paper} />
      <path d="M22 37h10" stroke={coral} strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="40" cy="25" r="2" fill={ochre} />
    </g>
  ),
  manage: (
    <>
      <path d="M11 23h34v21H11z" fill={ochre} />
      <path d="m8 20 6-9h27l7 9-4 6H12z" fill={teal} />
      <path d="M16 29h11v10H16z" fill={paper} />
      <path d="M31 30h16m-13 0v13m10-7H32" stroke={blue} strokeWidth="3" strokeLinecap="round" />
      <circle cx="34" cy="36" r="3" fill={coral} />
      <circle cx="44" cy="30" r="3" fill={mint} />
    </>
  ),
  'settings:pembayaran': (
    <>
      <path d="m9 18 33-7 5 24-33 7z" fill={teal} />
      <path d="m11 22 33-7 1 5-33 7z" fill={mint} />
      <circle cx="35" cy="35" r="12" fill={ochre} />
      <path d="m31 39 8-8m-8 0h.1m7.9 8h.1" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
  'settings:pesanan': (
    <>
      <path d="M10 13h19v25l-4-3-4 3-4-3-7 3z" fill={paper} />
      <path d="M15 19h9m-9 6h7" stroke={teal} strokeWidth="2.5" strokeLinecap="round" />
      <ellipse cx="34" cy="31" rx="15" ry="6" fill={coral} />
      <path d="M29 34h10l2 13H27z" fill={ochre} />
    </>
  ),
  'settings:fitur': (
    <>
      <rect x="9" y="14" width="38" height="13" rx="6.5" fill={teal} />
      <circle cx="39" cy="20.5" r="5" fill={mint} />
      <rect x="9" y="31" width="38" height="13" rx="6.5" fill={ochre} />
      <circle cx="17" cy="37.5" r="5" fill={paper} />
    </>
  ),
  'settings:outlet': (
    <>
      <rect x="8" y="12" width="32" height="23" rx="4" fill={teal} />
      <path d="M12 16h24v14H12z" fill={mint} />
      <path d="M24 35v7m-8 0h16" stroke={teal} strokeWidth="3" strokeLinecap="round" />
      <rect x="32" y="23" width="15" height="23" rx="4" fill={blue} />
      <path d="M36 28h7v11h-7z" fill={paper} />
    </>
  ),
  device: (
    <>
      <rect x="16" y="9" width="24" height="38" rx="5" fill={blue} />
      <path d="M20 17h16v21H20z" fill={paper} />
      <path d="M23 26q5-5 10 0m-8 3q3-3 6 0m-3 3h.1" fill="none" stroke={teal} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M25 42h6" stroke={mint} strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  subscription: (
    <>
      <path d="M13 10h29v36l-5-3-5 3-5-3-5 3-5-3-4 3z" fill={paper} />
      <path d="M18 17h18v5H18z" fill={teal} />
      <path d="M18 28h9m-9 6h6" stroke={blue} strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="38" cy="36" r="11" fill={ochre} />
      <path d="m34 36 3 3 5-6" fill="none" stroke={ink} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  outlet: (
    <>
      <path d="M12 23h32v21H12z" fill={ochre} />
      <path d="M17 28h10v10H17z" fill={paper} />
      <path d="M31 29h8v15h-8z" fill={teal} />
      <path d="m10 19 4-9h27l5 9v3q-1 6-7 3-4 4-9 0-5 4-9 0-6 4-11-1z" fill={coral} />
      <path d="m19 10-2 11q0 5 5 5l4-2 1-14zm14 0 1 13q3 5 8 1l-4-14z" fill={paper} />
    </>
  ),
  support: (
    <>
      <path d="M11 33v-6a17 17 0 0 1 34 0v8" fill="none" stroke={teal} strokeWidth="5" />
      <rect x="8" y="26" width="10" height="14" rx="4" fill={blue} />
      <rect x="39" y="26" width="10" height="14" rx="4" fill={blue} />
      <path d="M43 38q0 7-12 7" fill="none" stroke={teal} strokeWidth="3" />
      <rect x="24" y="42" width="10" height="5" rx="2.5" fill={coral} />
      <path d="M21 20h15v10H26l-5 5z" fill={ochre} />
    </>
  ),
  alert_stock: (
    <>
      {stockBox}
      <path d="m37 7 13 21H25z" fill={ochre} />
      <path d="M37 15v5m0 4v.2" stroke={ink} strokeWidth="2.6" strokeLinecap="round" />
    </>
  ),
  ok_stock: (
    <>
      {stockBox}
      <circle cx="39" cy="17" r="10" fill={teal} />
      <path d="m34 17 4 4 7-8" fill="none" stroke={paper} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  all_menus: (
    <g transform="rotate(-7 28 28)">
      <rect x="11" y="11" width="15" height="15" rx="4" fill={blue} />
      <circle cx="37" cy="18" r="8" fill={ochre} />
      <path d="m18 29 10 15H9z" fill={coral} />
      <path d="M30 30h14v7a8 8 0 0 1-8 8h-6z" fill={teal} />
    </g>
  ),
} satisfies Record<string, ReactNode>;

export function hasMobileServiceIcon(id: string): id is keyof typeof artwork {
  return Object.prototype.hasOwnProperty.call(artwork, id);
}

export function MobileServiceIcon({
  id,
  size = 46,
}: {
  id: string;
  size?: number;
  variant?: MobileServiceIconVariant;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" fill="none" aria-hidden="true"
      focusable="false" className="mobileZenithSvgIcon">
      <path d="M3 34C2 21 13 9 28 8c14-1 23 7 24 19 2 13-9 23-24 23C15 51 4 46 3 34Z" fill="var(--service-backdrop)" />
      {artwork[hasMobileServiceIcon(id) ? id : 'all_menus']}
    </svg>
  );
}
