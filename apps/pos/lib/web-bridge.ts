import { printTargets, type PrintTarget } from '@pos/contracts';
// Bridge between the production web app (rendered 1:1 inside a WebView) and
// the native Android layer. The web UI is never re-implemented natively; the
// native side only provides what a browser tab cannot: direct Bluetooth/LAN
// ESC/POS printing and the per-tablet printer configuration.

export const WEB_URL = (
  process.env.EXPO_PUBLIC_WEB_URL ?? 'https://pos.43.173.41.177.sslip.io'
).replace(/\/$/, '');

export const APP_VERSION = '0.2.4';

export type BridgeMessage =
  | { type: 'openPrinterSettings' }
  | { type: 'backResult'; requestId: number; handled: boolean }
  | {
      type: 'printReceipt';
      orderId: string;
      target: PrintTarget;
      itemIds: string[];
      html: string;
    }
  | { type: 'printHtml'; html: string };

export function parseBridgeMessage(raw: string): BridgeMessage | null {
  let value: Record<string, unknown>;
  try {
    value = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return null;
  }
  if (!value || typeof value !== 'object') return null;
  if (value.type === 'openPrinterSettings')
    return { type: 'openPrinterSettings' };
  if (
    value.type === 'backResult' &&
    Number.isSafeInteger(value.requestId) &&
    typeof value.handled === 'boolean'
  )
    return {
      type: 'backResult',
      requestId: value.requestId as number,
      handled: value.handled,
    };
  const html = typeof value.html === 'string' ? value.html : '';
  if (value.type === 'printHtml' && html) return { type: 'printHtml', html };
  if (
    value.type === 'printReceipt' &&
    typeof value.orderId === 'string' &&
    /^[0-9a-f-]{36}$/i.test(value.orderId)
  )
    return {
      type: 'printReceipt',
      orderId: value.orderId,
      target: printTargets.includes(value.target as PrintTarget)
        ? (value.target as PrintTarget)
        : 'customer',
      itemIds: Array.isArray(value.itemIds)
        ? value.itemIds.filter(
            (entry): entry is string => typeof entry === 'string',
          )
        : [],
      html,
    };
  return null;
}

/** Ensures relative stylesheet/image URLs keep working inside the print view. */
export function withBaseHref(html: string, base = WEB_URL) {
  const tag = `<base href="${base}/">`;
  return /<head[^>]*>/i.test(html)
    ? html.replace(/<head([^>]*)>/i, `<head$1>${tag}`)
    : `${tag}${html}`;
}

/**
 * Runs before the web app's own scripts. Browser printing (`window.print`)
 * does nothing inside an Android WebView, so it is routed to the native
 * printer. `window.close` (used after auto-print) navigates back instead.
 */
export const injectedBeforeLoad = `
(function () {
  if (window.__halmitNative) return;
  window.__halmitNative = { version: '${APP_VERSION}' };
  function post(message) {
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(message));
  }
  function html() {
    return '<!doctype html>' + document.documentElement.outerHTML;
  }
  window.__halmitHandleBack = function (requestId) {
    var dialogs = document.querySelectorAll('dialog[open]');
    var dialog = dialogs[dialogs.length - 1];
    var handled = false;
    if (dialog) {
      var cancel = new Event('cancel', { cancelable: true });
      if (dialog.dispatchEvent(cancel)) dialog.close();
      handled = true;
    } else {
      handled = !window.dispatchEvent(new Event('halmit:back', { cancelable: true }));
    }
    post({ type: 'backResult', requestId: requestId, handled: handled });
  };
  window.__halmitPrintDone = function () {
    window.dispatchEvent(new Event('afterprint'));
  };
  window.print = function () {
    window.dispatchEvent(new Event('beforeprint'));
    var match = location.pathname.match(/^\\/receipt\\/([^/?#]+)/);
    if (match) {
      var query = new URLSearchParams(location.search);
      var requested = query.get('view');
      var activeTarget = document.querySelector('[data-print-target]');
      var target = activeTarget ? activeTarget.getAttribute('data-print-target') : requested;
      if (['customer', 'bar', 'kitchen', 'staff'].indexOf(target) < 0) target = 'customer';
      post({
        type: 'printReceipt',
        orderId: decodeURIComponent(match[1]),
        target: target,
        itemIds: (query.get('items') || '').split(',').filter(Boolean),
        html: html()
      });
      return;
    }
    post({ type: 'printHtml', html: html() });
  };
  window.close = function () {
    if (history.length > 1) history.back();
    else location.href = '/';
  };
  window.__halmitOpenPrinterSettings = function () { post({ type: 'openPrinterSettings' }); };
})();
true;
`;

/**
 * Runs after load. Adds a single entry point to the native printer settings
 * inside the existing "Penghubung printer Android" panel on the Settings page,
 * so the rest of the web UI stays exactly as it is in the browser.
 */
export const injectedAfterLoad = `
(function () {
  if (window.__halmitObserver) return;
  function decorate() {
    var heading = document.querySelector('.printerBridgeHeading');
    if (!heading || heading.querySelector('[data-halmit-native]')) return;
    var button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('data-halmit-native', 'printer');
    button.textContent = 'Atur printer tablet ini';
    button.style.marginLeft = 'auto';
    button.style.marginRight = '8px';
    button.addEventListener('click', function () { window.__halmitOpenPrinterSettings(); });
    var badge = heading.querySelector('.badge');
    heading.insertBefore(button, badge || null);
  }
  window.__halmitObserver = new MutationObserver(decorate);
  window.__halmitObserver.observe(document.documentElement, { childList: true, subtree: true });
  decorate();
})();
true;
`;
