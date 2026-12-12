const SHELL_CACHE = 'posmivo-shell-v1';
const STATIC_CACHE = 'posmivo-static-v1';
const IMAGE_CACHE = 'posmivo-images-v2';
const MANAGED_CACHES = new Set([SHELL_CACHE, STATIC_CACHE, IMAGE_CACHE]);
const MAX_STATIC_ENTRIES = 120;
const MAX_IMAGE_ENTRIES = 160;

const PRECACHE_SHELL_URLS = [
  '/offline',
  '/manifest.webmanifest',
  '/images/brand/posmivo-pwa-192.png?v=kafe1',
  '/images/brand/posmivo-pwa-512.png?v=kafe1',
  '/images/brand/posmivo-apple-touch-180.png?v=kafe1',
  '/images/brand/posmivo-favicon.svg',
];

function isCacheableResponse(response) {
  if (
    !response ||
    response.status !== 200 ||
    (response.type !== 'basic' && response.type !== 'default')
  ) {
    return false;
  }
  if (response.redirected) {
    return false;
  }
  const cacheControl = (
    response.headers.get('cache-control') || ''
  ).toLowerCase();
  if (cacheControl.includes('no-store') || cacheControl.includes('private')) {
    return false;
  }
  return true;
}

function isPublicShellFallbackResponse(response, expectedContentTypePrefix) {
  if (
    !response ||
    response.status !== 200 ||
    (response.type !== 'basic' && response.type !== 'default') ||
    response.redirected
  ) {
    return false;
  }
  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  return !expectedContentTypePrefix || contentType.includes(expectedContentTypePrefix);
}

function extractStaticAssetUrls(html, linkHeader = '') {
  const matches = new Set();
  const pattern = /["'<](\/_next\/static\/[^"'<>\\ ;]+)["'>]/g;
  let match;
  while ((match = pattern.exec(html)) !== null) {
    matches.add(match[1]);
  }
  if (linkHeader) {
    const linkPattern = /<(\/_next\/static\/[^>; ]+)>/g;
    while ((match = linkPattern.exec(linkHeader)) !== null) {
      matches.add(match[1]);
    }
  }
  return [...matches];
}

async function precachePublicShell() {
  const shellCache = await caches.open(SHELL_CACHE);

  const staticCache = await caches.open(STATIC_CACHE);
  const offlineResponse = await fetch('/offline', { cache: 'no-cache' }).catch(
    () => null,
  );
  if (isPublicShellFallbackResponse(offlineResponse, 'text/html')) {
    const html = await offlineResponse.clone().text();
    const linkHeader = offlineResponse.headers.get('link') || '';
    await shellCache.put('/offline', offlineResponse);
    const offlineAssets = extractStaticAssetUrls(html, linkHeader);
    await Promise.allSettled(
      offlineAssets.map(async (assetUrl) => {
        const assetRes = await fetch(assetUrl, { cache: 'default' });
        if (isCacheableResponse(assetRes)) {
          await staticCache.put(assetUrl, assetRes);
        }
      }),
    );
  }

  await Promise.allSettled(
    PRECACHE_SHELL_URLS.filter((url) => url !== '/offline').map(
      async (assetUrl) => {
        const res = await fetch(assetUrl, { cache: 'no-cache' });
        if (
          assetUrl === '/manifest.webmanifest'
            ? isPublicShellFallbackResponse(res, 'manifest') || isCacheableResponse(res)
            : isCacheableResponse(res)
        ) {
          await shellCache.put(assetUrl, res);
        }
      },
    ),
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(precachePublicShell());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter(
              (name) =>
                name.startsWith('posmivo-') && !MANAGED_CACHES.has(name),
            )
            .map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  const type = event.data?.type;
  if (type === 'SKIP_WAITING') {
    void self.skipWaiting();
    return;
  }
  if (type === 'CLEAR_RUNTIME_CACHES') {
    event.waitUntil(caches.delete(IMAGE_CACHE));
  }
});

async function trimCache(cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  const excess = keys.length - maxEntries;
  if (excess <= 0) return;
  await Promise.all(keys.slice(0, excess).map((key) => cache.delete(key)));
}

async function cacheFirst(request, cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (isCacheableResponse(response)) {
    await cache.put(request, response.clone());
    await trimCache(cacheName, maxEntries);
  }
  return response;
}

async function staleWhileRevalidate(request, cacheName, maxEntries, event) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);

  const refresh = fetch(request).then(async (response) => {
    if (isCacheableResponse(response)) {
      await cache.put(request, response.clone());
      await trimCache(cacheName, maxEntries);
    }
    return response;
  });

  if (cached) {
    event.waitUntil(refresh.catch(() => {}));
    return cached;
  }
  return refresh;
}

async function networkFirstPublicShell(request, expectedContentTypePrefix) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const response = await fetch(request);
    if (isPublicShellFallbackResponse(response, expectedContentTypePrefix)) {
      await cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    const cached =
      (await cache.match(request)) ||
      (await cache.match(new URL(request.url).pathname));
    if (cached) return cached;
    throw error;
  }
}

async function networkOnlyWithOfflineFallback(request) {
  try {
    return await fetch(request);
  } catch {
    const cache = await caches.open(SHELL_CACHE);
    const offlinePage = await cache.match('/offline');
    if (offlinePage) return offlinePage;
    return new Response(
      'Posmivo sedang offline. Periksa koneksi jaringan, lalu muat ulang halaman ini.',
      {
        status: 503,
        statusText: 'Service Unavailable',
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      },
    );
  }
}

function isRscOrPrefetch(request, url) {
  return (
    request.headers.get('RSC') === '1' ||
    request.headers.has('Next-Router-State-Tree') ||
    request.headers.has('Next-Router-Prefetch') ||
    url.searchParams.has('_rsc')
  );
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;
  if (
    url.pathname.startsWith('/_next/webpack-hmr') ||
    url.pathname.startsWith('/_next/data/') ||
    isRscOrPrefetch(request, url)
  ) {
    return;
  }

  if (url.pathname === '/offline' && !url.search) {
    event.respondWith(networkFirstPublicShell(request, 'text/html'));
    return;
  }

  if (url.pathname === '/manifest.webmanifest') {
    event.respondWith(networkFirstPublicShell(request, 'manifest'));
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(networkOnlyWithOfflineFallback(request));
    return;
  }

  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(cacheFirst(request, STATIC_CACHE, MAX_STATIC_ENTRIES));
    return;
  }

  if (url.pathname.startsWith('/images/')) {
    event.respondWith(
      staleWhileRevalidate(request, IMAGE_CACHE, MAX_IMAGE_ENTRIES, event),
    );
  }
});
