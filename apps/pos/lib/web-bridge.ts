import { printTargets, type PrintTarget } from '@pos/contracts';
// Bridge between the production web app (rendered 1:1 inside a WebView) and
// the native Android layer. The web UI is never re-implemented natively; the
// native side only provides what a browser tab cannot: direct Bluetooth/LAN
// ESC/POS printing and the per-tablet printer configuration.

export const WEB_URL = (
  process.env.EXPO_PUBLIC_WEB_URL ?? 'https://posmivo.style.dev'
).replace(/\/$/, '');

export const APP_VERSION = '0.3.6';

export type BridgeMessage =
  | {
      type: 'offlineRequest';
      requestId: string;
      path: string;
      method: string;
      body?: unknown;
      key?: string;
    }
  | { type: 'openPrinterSettings' }
  | { type: 'backResult'; requestId: number; handled: boolean }
  | {
      type: 'printReceipt';
      orderId: string;
      target: PrintTarget;
      itemIds: string[];
      paymentId?: string;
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
  if (
    value.type === 'offlineRequest' &&
    typeof value.requestId === 'string' &&
    value.requestId.length <= 80 &&
    typeof value.path === 'string' &&
    value.path.startsWith('/') &&
    value.path.length <= 500 &&
    typeof value.method === 'string' &&
    ['GET', 'POST', 'PUT', 'DELETE'].includes(value.method) &&
    (value.key === undefined ||
      (typeof value.key === 'string' && /^[0-9a-f-]{36}$/i.test(value.key)))
  )
    return {
      type: 'offlineRequest',
      requestId: value.requestId,
      path: value.path,
      method: value.method,
      body: value.body,
      key: value.key as string | undefined,
    };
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
      ...(typeof value.paymentId === 'string' &&
      /^[0-9a-f-]{36}$/i.test(value.paymentId)
        ? { paymentId: value.paymentId }
        : {}),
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
  if (window.__posmivoNative) return;
  // Emulator HTTP origins lack randomUUID; getRandomValues remains available.
  if (window.crypto && !window.crypto.randomUUID && window.crypto.getRandomValues) {
    window.crypto.randomUUID = function () {
      var bytes=new Uint8Array(16); window.crypto.getRandomValues(bytes);
      bytes[6]=(bytes[6]&15)|64; bytes[8]=(bytes[8]&63)|128;
      var hex=Array.from(bytes,function(value){return value.toString(16).padStart(2,'0');}).join('');
      return hex.slice(0,8)+'-'+hex.slice(8,12)+'-'+hex.slice(12,16)+'-'+hex.slice(16,20)+'-'+hex.slice(20);
    };
  }
  window.__posmivoNative = { version: '${APP_VERSION}', offline: true };
  var pendingOffline = {};
  var offlineSequence = 0;
  window.__posmivoOfflineApi = function(path,method,body,key) {
    return new Promise(function(resolve) {
      var id = Date.now().toString(36) + '-' + (++offlineSequence);
      pendingOffline[id] = resolve;
      post({type:'offlineRequest',requestId:id,path:path,method:method||'GET',body:body,key:key});
    });
  };
  window.__posmivoOfflineResult = function(id,response) {
    var resolve=pendingOffline[id]; if(resolve) {delete pendingOffline[id];resolve(response);}
  };
  function post(message) {
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(message));
  }
  function html() {
    return '<!doctype html>' + document.documentElement.outerHTML;
  }
  window.__posmivoHandleBack = function (requestId) {
    var dialogs = document.querySelectorAll('dialog[open]');
    var dialog = dialogs[dialogs.length - 1];
    var handled = false;
    if (dialog) {
      var cancel = new Event('cancel', { cancelable: true });
      if (dialog.dispatchEvent(cancel)) dialog.close();
      handled = true;
    } else {
      handled = !window.dispatchEvent(new Event('posmivo:back', { cancelable: true }));
    }
    post({ type: 'backResult', requestId: requestId, handled: handled });
  };
  window.__posmivoPrintDone = function () {
    window.dispatchEvent(new Event('afterprint'));
  };
  window.print = function () {
    window.dispatchEvent(new Event('beforeprint'));
    var match = location.pathname.match(/^\\/receipt\\/([^/?#]+)/);
    var query = new URLSearchParams(location.search);
    var orderId = match ? decodeURIComponent(match[1]) : location.pathname === '/offline' ? query.get('receipt') : null;
    if (orderId) {
      var requested = query.get('view');
      var activeTarget = document.querySelector('[data-print-target]');
      var target = activeTarget ? activeTarget.getAttribute('data-print-target') : requested;
      if (['customer', 'bar', 'kitchen', 'staff'].indexOf(target) < 0) target = 'customer';
      post({
        type: 'printReceipt',
        orderId: orderId,
        paymentId: query.get('paymentId') || undefined,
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
  window.__posmivoOpenPrinterSettings = function () { post({ type: 'openPrinterSettings' }); };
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
  if (window.__posmivoObserver) return;
  function decorate() {
    var heading = document.querySelector('.printerBridgeHeading');
    if (!heading || heading.querySelector('[data-posmivo-native]')) return;
    var button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('data-posmivo-native', 'printer');
    button.textContent = 'Atur printer tablet ini';
    button.style.marginLeft = 'auto';
    button.style.marginRight = '8px';
    button.addEventListener('click', function () { window.__posmivoOpenPrinterSettings(); });
    var badge = heading.querySelector('.badge');
    heading.insertBefore(button, badge || null);
  }
  window.__posmivoObserver = new MutationObserver(decorate);
  window.__posmivoObserver.observe(document.documentElement, { childList: true, subtree: true });
  decorate();
})();
true;
`;
