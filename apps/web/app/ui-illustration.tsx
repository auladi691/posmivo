'use client';

import actionSuccess from './illustrations/action-success.webp';
import actionWarning from './illustrations/action-warning.webp';
import confirmDelete from './illustrations/confirm-delete.webp';
import connectionLost from './illustrations/connection-lost.webp';
import emptyData from './illustrations/empty-data.webp';
import generalError from './illustrations/general-error.webp';
import information from './illustrations/information.webp';
import noActivity from './illustrations/no-activity.webp';
import noOrders from './illustrations/no-orders.webp';
import offlineSaved from './illustrations/offline-saved.webp';
import onboarding from './illustrations/onboarding.webp';
import paymentPendingReview from './illustrations/payment-pending-review.webp';
import printReceipt from './illustrations/print-receipt.webp';
import printerError from './illustrations/printer-error.webp';
import searchNoResults from './illustrations/search-no-results.webp';
import stockEmpty from './illustrations/stock-empty.webp';

export const stateArt = {
  'action-success': actionSuccess,
  'action-warning': actionWarning,
  'confirm-delete': confirmDelete,
  'connection-lost': connectionLost,
  'empty-data': emptyData,
  'general-error': generalError,
  'information': information,
  'no-activity': noActivity,
  'no-orders': noOrders,
  'offline-saved': offlineSaved,
  'onboarding': onboarding,
  'payment-pending-review': paymentPendingReview,
  'print-receipt': printReceipt,
  'printer-error': printerError,
  'search-no-results': searchNoResults,
  'stock-empty': stockEmpty,
} as const;

export type IllustrationState = keyof typeof stateArt;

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
      <img src={stateArt[resolved].src} width={px} height={px} alt="" decoding="async" />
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
