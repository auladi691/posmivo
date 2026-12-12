// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import manifest from './manifest';
import {
  applyPwaUpdate,
  checkForPwaUpdate,
  clearServiceWorkerRuntimeCaches,
  currentPwaUpdateDeferReason,
  detectPwaCapabilities,
  initPwaLifecycle,
  probeServerHealth,
  pwaSnapshot,
  resetPwaTestingState,
  setPwaUpdateDeferReason,
  triggerPwaInstall,
} from './pwa-lifecycle';
import { initialServerSnapshot, serverSnapshot } from './server-connection';

describe('manifest & PWA installability', () => {
  it('exposes complete Posmivo manifest with verified icons and display modes', () => {
    const data = manifest();
    expect(data.name).toBe('Posmivo');
    expect(data.short_name).toBe('Posmivo');
    expect(data.id).toBe('/');
    expect(data.scope).toBe('/');
    expect(data.start_url).toBe('/');
    expect(data.display).toBe('standalone');
    expect(data.orientation).toBe('any');
    expect(data.background_color).toBe('#f3f7fc');
    expect(data.theme_color).toBe('#f3f7fc');
    expect(data.icons).toHaveLength(3);
    expect(data.icons?.some((icon) => icon.purpose === 'maskable')).toBe(true);
  });

  it('detects standalone display-mode and non-standalone desktop cleanly', () => {
    const matchMediaMock = vi.fn().mockImplementation((query: string) => ({
      matches: query === '(display-mode: standalone)',
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    vi.stubGlobal('matchMedia', matchMediaMock);
    const caps = detectPwaCapabilities();
    expect(caps.isStandalone).toBe(true);
    expect(caps.isNativeAndroidOffline).toBe(false);
    expect(caps.isAppleMobileInstallEligible).toBe(false);
  });

  it('detects Apple Safari iOS install eligibility only outside standalone/Chrome-iOS', () => {
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    Object.defineProperty(navigator, 'userAgent', {
      configurable: true,
      value:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
    });
    expect(detectPwaCapabilities().isAppleMobileInstallEligible).toBe(true);

    Object.defineProperty(navigator, 'userAgent', {
      configurable: true,
      value:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/130.0.0.0 Mobile/15E148 Safari/604.1',
    });
    expect(detectPwaCapabilities().isAppleMobileInstallEligible).toBe(false);
  });
});

describe('pwa lifecycle, install prompt & update deferral', () => {
  beforeEach(() => {
    resetPwaTestingState();
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    resetPwaTestingState();
  });

  it('captures beforeinstallprompt and resolves user choice without spoofing', async () => {
    const teardown = initPwaLifecycle();
    expect(pwaSnapshot().canPromptInstall).toBe(false);

    const promptSpy = vi.fn().mockResolvedValue(undefined);
    const event = new Event('beforeinstallprompt') as Event & {
      prompt: () => Promise<void>;
      userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
    };
    event.prompt = promptSpy;
    event.userChoice = Promise.resolve({ outcome: 'accepted' });

    window.dispatchEvent(event);
    expect(pwaSnapshot().canPromptInstall).toBe(true);

    const outcome = await triggerPwaInstall();
    expect(promptSpy).toHaveBeenCalledTimes(1);
    expect(outcome).toBe('accepted');
    expect(pwaSnapshot().canPromptInstall).toBe(false);
    expect(pwaSnapshot().installOutcome).toBe('accepted');
    teardown();
  });

  it('defers SW update activation while active cashier transaction is flagged', () => {
    const postMessage = vi.fn();
    const registration = {
      waiting: { postMessage } as unknown as ServiceWorker,
      installing: null,
      update: vi.fn().mockResolvedValue(undefined),
      addEventListener: vi.fn(),
      unregister: vi.fn(),
    } as unknown as ServiceWorkerRegistration;

    vi.stubEnv('NODE_ENV', 'production');
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {
        controller: {} as ServiceWorker,
        register: vi.fn().mockResolvedValue(registration),
        getRegistration: vi.fn().mockResolvedValue(registration),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
    });

    setPwaUpdateDeferReason('cashier', 'Ada pesanan aktif di keranjang kasir.');
    expect(currentPwaUpdateDeferReason()).toBe(
      'Ada pesanan aktif di keranjang kasir.',
    );

    const teardown = initPwaLifecycle();
    return new Promise<void>((resolve) => {
      setTimeout(async () => {
        expect(pwaSnapshot().updateAvailable).toBe(true);
        // Blocked while cashier cart/checkout is active
        expect(applyPwaUpdate()).toBe(false);
        expect(postMessage).not.toHaveBeenCalled();

        // Allowed once transaction cleared
        setPwaUpdateDeferReason('cashier', null);
        expect(applyPwaUpdate()).toBe(true);
        expect(postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });

        await checkForPwaUpdate();
        clearServiceWorkerRuntimeCaches();
        teardown();
        resolve();
      }, 20);
    });
  });

  it('deduplicates concurrent health probes and updates server snapshot', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ status: 'ready' }),
    });
    vi.stubGlobal('fetch', fetchMock);
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      value: true,
    });

    const [a, b] = await Promise.all([
      probeServerHealth(true),
      probeServerHealth(true),
    ]);
    expect(a).toBe(true);
    expect(b).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(serverSnapshot().state).toBe('connected');
    expect(initialServerSnapshot().state).toBe('checking');

    // When browser reports offline, probe returns false immediately without fetch
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      value: false,
    });
    expect(await probeServerHealth(true)).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
