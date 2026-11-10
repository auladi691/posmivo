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
  | 'connection';

const aliases: Record<string, IllustrationState> = {
  orders: 'no-orders',
  inventory: 'stock-empty',
  search: 'search-no-results',
  sales: 'no-orders',
  welcome: 'onboarding',
  connection: 'connection-lost',
};

export function illustrationSrc(kind: IllustrationKind) {
  const state = aliases[kind] ?? kind;
  return `/images/illustrations/${state}.png`;
}

/** Modern Soft 3D state illustration. Decorative: the visible title carries meaning. */
export function StateIllustration({
  state,
  size,
  compact = false,
  className = '',
}: {
  state: IllustrationKind;
  size?: number | string;
  compact?: boolean;
  className?: string;
}) {
  const renderSize = size ?? (compact ? 96 : 144);
  const px = typeof renderSize === 'number' ? `${renderSize}px` : renderSize;
  const numPx = typeof renderSize === 'number' ? renderSize : undefined;
  return (
    <span
      className={`stateIllustration stateIllustrationWrapper ${className}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: px,
        height: px,
        maxWidth: '100%',
        aspectRatio: '1',
        flexShrink: 0,
      }}
      aria-hidden="true"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={illustrationSrc(state)}
        alt=""
        width={numPx}
        height={numPx}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'contain',
        }}
        loading="lazy"
        decoding="async"
        onError={(event) => {
          event.currentTarget.style.visibility = 'hidden';
        }}
      />
    </span>
  );
}

export function Illustration({
  kind,
  compact = false,
}: {
  kind: IllustrationKind;
  compact?: boolean;
}) {
  return (
    <StateIllustration
      state={kind}
      compact={compact}
      className={`uiIllustration${compact ? ' uiIllustrationCompact' : ''}`}
    />
  );
}
