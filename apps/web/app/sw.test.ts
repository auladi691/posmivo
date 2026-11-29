import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { describe, expect, it, vi } from 'vitest';

function createMemoryCaches() {
  const store = new Map<string, Map<string, Response>>();
  const ensure = (name: string) => {
    let bucket = store.get(name);
    if (!bucket) {
      bucket = new Map();
      store.set(name, bucket);
    }
    return bucket;
  };
  const keyOf = (req: RequestInfo | URL) =>
    typeof req === 'string'
      ? req
      : req instanceof URL
        ? req.pathname + req.search
        : new URL(req.url).pathname + new URL(req.url).search;

  return {
    store,
    api: {
      open: async (name: string) => {
        const bucket = ensure(name);
        return {
          match: async (req: RequestInfo | URL) => {
            const hit = bucket.get(keyOf(req)) ?? bucket.get(typeof req === 'string' ? req : req instanceof URL ? req.pathname : new URL(req.url).pathname);
            return hit ? hit.clone() : undefined;
          },
          put: async (req: RequestInfo | URL, res: Response) => {
            bucket.set(keyOf(req), res.clone());
          },
          delete: async (req: RequestInfo | URL) => bucket.delete(keyOf(req)),
          keys: async () =>
            [...bucket.keys()].map(
              (k) => new Request(`https://posmivo.local${k}`),
            ),
        };
      },
      keys: async () => [...store.keys()],
      delete: async (name: string) => store.delete(name),
    },
  };
}

function loadServiceWorkerHarness(fetchImpl: (req: RequestInfo | URL) => Promise<Response>) {
  const swPath = path.resolve(process.cwd(), 'public/sw.js');
  const code = fs.readFileSync(swPath, 'utf8');
  const cachesHarness = createMemoryCaches();
  const listeners = new Map<string, Array<(event: unknown) => void>>();
  const skipWaiting = vi.fn().mockResolvedValue(undefined);
  const claim = vi.fn().mockResolvedValue(undefined);

  const selfScope = {
    location: new URL('https://posmivo.local'),
    clients: { claim },
    skipWaiting,
    addEventListener: (type: string, cb: (event: unknown) => void) => {
      const list = listeners.get(type) ?? [];
      list.push(cb);
      listeners.set(type, list);
    },
  };

  const context = vm.createContext({
    self: selfScope,
    caches: cachesHarness.api,
    fetch: fetchImpl,
    URL,
    Request,
    Response,
    Headers,
    Set,
    Promise,
    RegExp,
  });

  vm.runInContext(code, context, { filename: 'sw.js' });

  const dispatch = (type: string, event: Record<string, unknown> = {}) => {
    const waiters: Promise<unknown>[] = [];
    let responded: Promise<Response> | undefined;
    const ev = {
      ...event,
      waitUntil: (p: Promise<unknown>) => waiters.push(p),
      respondWith: (p: Promise<Response>) => {
        responded = Promise.resolve(p);
      },
    };
    for (const cb of listeners.get(type) ?? []) {
      cb(ev);
    }
    return {
      waitAll: () => Promise.all(waiters),
      responded,
    };
  };

  return { cachesHarness, skipWaiting, claim, dispatch };
}

describe('service worker sw.js policy & safety invariants', () => {
  it('precaches /offline, its static assets, and manifest without auto skipWaiting even when SSR sends private no-store', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.endsWith('/offline')) {
        return new Response(
          '<!DOCTYPE html><html><head><link rel="stylesheet" href="/_next/static/css/offline.css"></head><body>Offline</body></html>',
          {
            status: 200,
            headers: {
              'Content-Type': 'text/html; charset=utf-8',
              'Cache-Control': 'private, no-cache, no-store, max-age=0, must-revalidate',
              Link: '</_next/static/media/geist.woff2>; rel=preload; as="font"',
            },
          },
        );
      }
      if (url.includes('/_next/static/')) {
        return new Response('asset', {
          status: 200,
          headers: { 'Content-Type': 'text/css' },
        });
      }
      if (url.endsWith('/manifest.webmanifest')) {
        return new Response('{"name":"HalmitPOS"}', {
          status: 200,
          headers: { 'Content-Type': 'application/manifest+json' },
        });
      }
      return new Response('ok', {
        status: 200,
        headers: { 'Content-Type': 'application/octet-stream' },
      });
    });

    const sw = loadServiceWorkerHarness(fetchMock);
    const { waitAll } = sw.dispatch('install');
    await waitAll();

    expect(sw.skipWaiting).not.toHaveBeenCalled();
    expect(sw.cachesHarness.store.get('posmivo-shell-v1')?.has('/offline')).toBe(true);
    expect(
      sw.cachesHarness.store.get('posmivo-shell-v1')?.has('/manifest.webmanifest'),
    ).toBe(true);
    expect(
      sw.cachesHarness.store
        .get('posmivo-static-v1')
        ?.has('/_next/static/css/offline.css'),
    ).toBe(true);
    expect(
      sw.cachesHarness.store
        .get('posmivo-static-v1')
        ?.has('/_next/static/media/geist.woff2'),
    ).toBe(true);
  });

  it('prunes old posmivo-* caches on activate and claims clients', async () => {
    const sw = loadServiceWorkerHarness(async () => new Response('ok'));
    await sw.cachesHarness.api.open('posmivo-images-v1');
    await sw.cachesHarness.api.open('unrelated-cache');

    const { waitAll } = sw.dispatch('activate');
    await waitAll();

    expect(sw.cachesHarness.store.has('posmivo-images-v1')).toBe(false);
    expect(sw.cachesHarness.store.has('unrelated-cache')).toBe(true);
    expect(sw.claim).toHaveBeenCalledTimes(1);
  });

  it('never intercepts /api/*, non-GET, RSC payloads, or caches authenticated root HTML', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url =
        typeof input === 'string'
          ? input
          : input instanceof URL
            ? input.toString()
            : input.url;
      if (url === 'https://posmivo.local/') {
        return new Response('<html>Authenticated Cash</html>', {
          status: 200,
          headers: { 'Content-Type': 'text/html' },
        });
      }
      if (url.endsWith('/offline')) {
        return new Response('<html>Offline Fallback</html>', {
          status: 200,
          headers: { 'Content-Type': 'text/html; charset=utf-8' },
        });
      }
      return new Response('ok', { status: 200 });
    });

    const sw = loadServiceWorkerHarness(fetchMock);
    await sw.dispatch('install').waitAll();

    // /api/* passes straight through un-intercepted
    const apiResult = sw.dispatch('fetch', {
      request: new Request('https://posmivo.local/api/sales', { method: 'GET' }),
    });
    expect(apiResult.responded).toBeUndefined();

    // POST mutation passes straight through
    const postResult = sw.dispatch('fetch', {
      request: new Request('https://posmivo.local/sales', { method: 'POST' }),
    });
    expect(postResult.responded).toBeUndefined();

    // RSC payload passes straight through
    const rscResult = sw.dispatch('fetch', {
      request: new Request('https://posmivo.local/?_rsc=abc', {
        headers: { RSC: '1' },
      }),
    });
    expect(rscResult.responded).toBeUndefined();

    // Online navigation to / fetches live network and does NOT cache authenticated HTML
    const navRequest = {
      url: 'https://posmivo.local/',
      method: 'GET',
      mode: 'navigate',
      headers: new Headers(),
    };
    const onlineNav = await sw.dispatch('fetch', { request: navRequest }).responded;
    expect(await onlineNav?.text()).toContain('Authenticated Cash');
    expect(sw.cachesHarness.store.get('posmivo-shell-v1')?.has('/')).toBe(false);

    // Offline navigation to / falls back safely to precached /offline page
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    const offlineNav = await sw.dispatch('fetch', { request: navRequest }).responded;
    expect(await offlineNav?.text()).toContain('Offline Fallback');
  });

  it('activates updates only on SKIP_WAITING and purges runtime image cache on CLEAR_RUNTIME_CACHES', async () => {
    const sw = loadServiceWorkerHarness(async () => new Response('ok'));
    await sw.cachesHarness.api.open('posmivo-images-v2');
    await sw.cachesHarness.api.open('posmivo-shell-v1');

    sw.dispatch('message', { data: { type: 'SKIP_WAITING' } });
    expect(sw.skipWaiting).toHaveBeenCalledTimes(1);

    const { waitAll } = sw.dispatch('message', {
      data: { type: 'CLEAR_RUNTIME_CACHES' },
    });
    await waitAll();
    expect(sw.cachesHarness.store.has('posmivo-images-v2')).toBe(false);
    expect(sw.cachesHarness.store.has('posmivo-shell-v1')).toBe(true);
  });
});
