export type IllustrationKind =
  'orders' | 'inventory' | 'search' | 'sales' | 'welcome' | 'connection';

/** Decorative companions to a visible title and explanation. No external assets. */
export function Illustration({
  kind,
  compact = false,
}: {
  kind: IllustrationKind;
  compact?: boolean;
}) {
  return (
    <svg
      className={`uiIllustration${compact ? ' uiIllustrationCompact' : ''}`}
      viewBox="0 0 160 112"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M20 96h120"
        stroke="var(--line)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {kind === 'orders' && (
        <>
          <path
            d="M84 18h43v76l-7-5-7 5-7-5-7 5-7-5-8 5V18Z"
            fill="var(--color-illustration-paper)"
          />
          <path
            d="M93 32h24m-24 10h18m-18 10h24m-24 14h12"
            stroke="var(--primary)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M29 51h46l-4 30a12 12 0 0 1-12 11H45a12 12 0 0 1-12-11l-4-30Z"
            fill="var(--primary-soft)"
            stroke="var(--primary)"
            strokeWidth="2"
          />
          <path
            d="M75 57h5a9 9 0 0 1 0 18h-7M26 51h52M40 40c-6-8 6-9 0-17m14 17c-6-8 6-9 0-17"
            stroke="var(--primary)"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      )}
      {kind === 'inventory' && (
        <>
          <rect
            x="29"
            y="49"
            width="47"
            height="44"
            rx="8"
            fill="var(--primary-soft)"
            stroke="var(--primary)"
            strokeWidth="2"
          />
          <rect
            x="33"
            y="39"
            width="39"
            height="10"
            rx="3"
            fill="var(--primary)"
          />
          <rect
            x="39"
            y="62"
            width="27"
            height="17"
            rx="4"
            fill="var(--white)"
          />
          <path d="M46 72c3-8 9-8 13-3-1 8-9 9-13 3Z" fill="var(--primary)" />
          <path
            d="M94 31h22v13l10 15v34H84V59l10-15V31Z"
            fill="var(--color-illustration-paper)"
            stroke="var(--primary)"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M92 23h26v8H92z" fill="var(--primary)" />
          <path d="M84 63h42v17H84z" fill="var(--white)" />
          <path
            d="M99 70h12"
            stroke="var(--primary)"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      )}
      {kind === 'search' && (
        <>
          <rect
            x="31"
            y="18"
            width="69"
            height="75"
            rx="10"
            fill="var(--primary-soft)"
          />
          <path
            d="M46 34h38M46 46h25M46 76h18"
            stroke="var(--primary)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle
            cx="100"
            cy="65"
            r="22"
            fill="var(--white)"
            stroke="var(--primary)"
            strokeWidth="3"
          />
          <path
            d="m116 81 15 15"
            stroke="var(--primary)"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path
            d="M93 58h14m-14 10h10"
            stroke="var(--color-illustration-paper)"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </>
      )}
      {kind === 'sales' && (
        <>
          <path d="M32 26h96v67H32V26Z" fill="var(--primary-soft)" />
          <path
            d="M32 26h96"
            stroke="var(--primary)"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M47 39h27m-27 9h16"
            stroke="var(--primary)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M47 81V69m17 12V61m17 20V65"
            stroke="var(--color-illustration-paper)"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d="M106 62c-8-7-14 2-14 8 0 10 8 17 14 20 6-3 14-10 14-20 0-6-6-15-14-8Z"
            fill="var(--primary)"
          />
          <path
            d="m106 67-3 15"
            stroke="var(--white)"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      )}
      {kind === 'welcome' && (
        <>
          <path
            d="m28 83 15-42h72l17 42-52 11-52-11Z"
            fill="var(--color-illustration-paper)"
          />
          <path
            d="M56 42h47v30a13 13 0 0 1-13 13H69a13 13 0 0 1-13-13V42Z"
            fill="var(--white)"
            stroke="var(--primary)"
            strokeWidth="2"
          />
          <path
            d="M103 48h7a10 10 0 0 1 0 20h-7M51 88h58M69 30c-6-8 6-10 0-18m16 18c-6-8 6-10 0-18"
            stroke="var(--primary)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M40 65c-16-5-20-18-14-25 13 1 20 12 14 25Z"
            fill="var(--primary)"
          />
          <path
            d="m29 47 12 20"
            stroke="var(--primary-soft)"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      )}
      {kind === 'connection' && (
        <>
          {/* Tablet stand on the counter */}
          <path
            d="M58 84l-6 12h44l-6-12"
            fill="var(--color-illustration-paper)"
            stroke="var(--primary)"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Tablet body */}
          <rect
            x="36"
            y="24"
            width="76"
            height="60"
            rx="8"
            fill="var(--white)"
            stroke="var(--primary)"
            strokeWidth="2"
          />
          {/* Camera dot */}
          <circle cx="74" cy="30" r="1.5" fill="var(--primary)" />
          {/* Screen area */}
          <rect
            x="42"
            y="36"
            width="64"
            height="42"
            rx="4"
            fill="var(--primary-soft)"
          />
          {/* Screen sync badge */}
          <circle
            cx="74"
            cy="57"
            r="12"
            fill="var(--white)"
            stroke="var(--primary)"
            strokeWidth="2"
          />
          {/* Checkmark inside sync circle */}
          <path
            d="M68 57l4 4 8-8"
            stroke="var(--primary)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Wi-Fi / connection signal waves */}
          <path
            d="M26 38a16 16 0 0 1 0-16"
            stroke="var(--primary)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M20 44a24 24 0 0 1 0-28"
            stroke="var(--primary)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="3 3"
            opacity="0.5"
          />
          <circle cx="33" cy="30" r="2.5" fill="var(--primary)" />
          {/* Coffee cup on the counter (Halmit brand touch) */}
          <path
            d="M122 76h16l-2 15a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4l-2-15Z"
            fill="var(--color-illustration-paper)"
            stroke="var(--primary)"
            strokeWidth="2"
          />
          <path
            d="M138 80h4a3 3 0 0 1 0 6h-4"
            stroke="var(--primary)"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          {/* Gentle steam */}
          <path
            d="M127 70c-2-3 2-4 0-7m5 7c-2-3 2-4 0-7"
            stroke="var(--primary)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}
