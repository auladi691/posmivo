'use client';

import type {} from './native-offline';
import { useSyncExternalStore } from 'react';
import {
  beginServerRequest,
  finishServerRequest,
  markServerChecking,
} from './server-connection';

export type BeforeInstallPromptEventLike = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform?: string }>;
};

export type SwLifecycleStatus =
  | 'idle'
  | 'unsupported'
  | 'disabled-dev'
  | 'disabled-native'
  | 'registering'
  | 'registered'
  | 'update-ready'
  | 'updating'
  | 'error';

export type PwaCapabilities = {
  isStandalone: boolean;
  isNativeAndroidOffline: boolean;
  serviceWorkerSupported: boolean;
  isAppleMobileInstallEligible: boolean;
};

export type PwaLifecycleSnapshot = {
  capabilities: PwaCapabilities;
  canPromptInstall: boolean;
  installOutcome: 'idle' | 'accepted' | 'dismissed';
  swStatus: SwLifecycleStatus;
  updateAvailable: boolean;
  checkingUpdate: boolean;
  lastCheckedAt: number;
  lastError: string;
};

const UPDATE_CHECK_MIN_INTERVAL_MS = 5 * 60 * 1000;
const CHUNK_RELOAD_GUARD_KEY = 'posmivo:chunk-reload-at';
const CHUNK_RELOAD_COOLDOWN_MS = 60 * 1000;

let deferredInstallPrompt: BeforeInstallPromptEventLike | null = null;
let activeRegistration: ServiceWorkerRegistration | null = null;
let waitingWorker: ServiceWorker | null = null;
let pendingReloadForUpdate = false;
let initializedCount = 0;
let activeHealthProbe: Promise<boolean> | null = null;

const deferReasons = new Map<string, string>();
const listeners = new Set<() => void>();

const DEFAULT_CAPABILITIES: PwaCapabilities = {
  isStandalone: false,
  isNativeAndroidOffline: false,
  serviceWorkerSupported: false,
  isAppleMobileInstallEligible: false,
};

let snapshot: PwaLifecycleSnapshot = {
  capabilities: DEFAULT_CAPABILITIES,
  canPromptInstall: false,
  installOutcome: 'idle',
  swStatus: 'idle',
  updateAvailable: false,
  checkingUpdate: false,
  lastCheckedAt: 0,
  lastError: '',
};

const SERVER_SNAPSHOT = snapshot;

function emit() {
  for (const listener of listeners) listener();
}

function updateSnapshot(patch: Partial<PwaLifecycleSnapshot>) {
  snapshot = { ...snapshot, ...patch };
  emit();
}

export function detectPwaCapabilities(): PwaCapabilities {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return DEFAULT_CAPABILITIES;
  }

  const standaloneMedia =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(display-mode: standalone)').matches ||
        window.matchMedia('(display-mode: fullscreen)').matches ||
        window.matchMedia('(display-mode: minimal-ui)').matches
      : false;
  const safariStandalone = Boolean(
    (navigator as Navigator & { standalone?: boolean }).standalone,
  );
  const isStandalone = standaloneMedia || safariStandalone;
  const isNativeAndroidOffline = Boolean(window.__posmivoNative?.offline);
  const serviceWorkerSupported = 'serviceWorker' in navigator;

  const ua = navigator.userAgent || '';
  const isIosDevice =
    /iPad|iPhone|iPod/i.test(ua) ||
    (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  const isAppleSafari =
    isIosDevice &&
    /Safari/i.test(ua) &&
    !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);

  return {
    isStandalone,
    isNativeAndroidOffline,
    serviceWorkerSupported,
    isAppleMobileInstallEligible:
      isAppleSafari && !isStandalone && !isNativeAndroidOffline,
  };
}

export function pwaSnapshot(): PwaLifecycleSnapshot {
  return snapshot;
}

export function pwaServerSnapshot(): PwaLifecycleSnapshot {
  return SERVER_SNAPSHOT;
}

export function subscribePwa(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function usePwaState(): PwaLifecycleSnapshot {
  return useSyncExternalStore(subscribePwa, pwaSnapshot, pwaServerSnapshot);
}

export function setPwaUpdateDeferReason(
  sourceId: string,
  reason: string | null,
) {
  const trimmed = reason?.trim() || null;
  const prev = deferReasons.get(sourceId) ?? null;
  if (prev === trimmed) return;
  if (trimmed) {
    deferReasons.set(sourceId, trimmed);
  } else {
    deferReasons.delete(sourceId);
  }
  emit();
}

export function currentPwaUpdateDeferReason(): string | null {
  const first = deferReasons.values().next();
  return first.done ? null : first.value;
}

export function usePwaUpdateDeferReason(): string | null {
  useSyncExternalStore(subscribePwa, pwaSnapshot, pwaServerSnapshot);
  return currentPwaUpdateDeferReason();
}

function attachRegistrationListeners(registration: ServiceWorkerRegistration) {
  activeRegistration = registration;

  const syncWaiting = () => {
    if (registration.waiting && navigator.serviceWorker.controller) {
      waitingWorker = registration.waiting;
      updateSnapshot({
        swStatus: 'update-ready',
        updateAvailable: true,
      });
    } else if (!registration.waiting && waitingWorker) {
      waitingWorker = null;
      updateSnapshot({
        swStatus: 'registered',
        updateAvailable: false,
      });
    }
  };

  syncWaiting();

  registration.addEventListener('updatefound', () => {
    const worker = registration.installing;
    if (!worker) return;
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed') {
        if (navigator.serviceWorker.controller) {
          waitingWorker = registration.waiting ?? worker;
          updateSnapshot({
            swStatus: 'update-ready',
            updateAvailable: true,
          });
        } else {
          updateSnapshot({
            swStatus: 'registered',
            updateAvailable: false,
          });
        }
      }
    });
  });
}

function isChunkLoadRejection(reason: unknown): boolean {
  const message =
    typeof reason === 'string'
      ? reason
      : reason instanceof Error
        ? `${reason.name} ${reason.message}`
        : '';
  return /ChunkLoadError|Loading chunk .* failed|Failed to fetch dynamically imported module/i.test(
    message,
  );
}

function trySafeChunkRecovery(): void {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
  if (!navigator.onLine) return;
  if (currentPwaUpdateDeferReason()) return;
  try {
    const raw = sessionStorage.getItem(CHUNK_RELOAD_GUARD_KEY);
    const last = raw ? Number(raw) : 0;
    if (Number.isFinite(last) && Date.now() - last < CHUNK_RELOAD_COOLDOWN_MS) {
      return;
    }
    sessionStorage.setItem(CHUNK_RELOAD_GUARD_KEY, String(Date.now()));
    window.location.reload();
  } catch {
    // Ignore sessionStorage / reload guards when blocked
  }
}

export function initPwaLifecycle(): () => void {
  if (typeof window === 'undefined') return () => {};

  initializedCount += 1;
  if (initializedCount > 1) {
    return () => {
      initializedCount = Math.max(0, initializedCount - 1);
    };
  }

  const syncCapabilities = () => {
    const capabilities = detectPwaCapabilities();
    updateSnapshot({
      capabilities,
      canPromptInstall:
        Boolean(deferredInstallPrompt) &&
        !capabilities.isStandalone &&
        !capabilities.isNativeAndroidOffline,
    });
  };

  syncCapabilities();

  const onBeforeInstallPrompt = (event: Event) => {
    event.preventDefault();
    deferredInstallPrompt = event as BeforeInstallPromptEventLike;
    syncCapabilities();
  };

  const onAppInstalled = () => {
    deferredInstallPrompt = null;
    updateSnapshot({
      canPromptInstall: false,
      installOutcome: 'accepted',
      capabilities: detectPwaCapabilities(),
    });
  };

  const displayMedia =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(display-mode: standalone)')
      : null;

  const onControllerChange = () => {
    if (!pendingReloadForUpdate) return;
    pendingReloadForUpdate = false;
    window.location.reload();
  };

  const onUnhandledRejection = (event: PromiseRejectionEvent) => {
    if (isChunkLoadRejection(event.reason)) {
      trySafeChunkRecovery();
    }
  };

  const onVisibilityOrOnline = () => {
    if (document.visibilityState !== 'visible' || !navigator.onLine) return;
    if (
      activeRegistration &&
      Date.now() - snapshot.lastCheckedAt >= UPDATE_CHECK_MIN_INTERVAL_MS
    ) {
      void checkForPwaUpdate();
    }
  };

  window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
  window.addEventListener('appinstalled', onAppInstalled);
  window.addEventListener('unhandledrejection', onUnhandledRejection);
  window.addEventListener('online', onVisibilityOrOnline);
  document.addEventListener('visibilitychange', onVisibilityOrOnline);
  displayMedia?.addEventListener('change', syncCapabilities);

  const capabilities = detectPwaCapabilities();
  if (!capabilities.serviceWorkerSupported) {
    updateSnapshot({ swStatus: 'unsupported' });
  } else if (process.env.NODE_ENV !== 'production') {
    updateSnapshot({ swStatus: 'disabled-dev', updateAvailable: false });
    void navigator.serviceWorker
      .getRegistration()
      .then((registration) => registration?.unregister())
      .catch(() => {});
  } else if (capabilities.isNativeAndroidOffline) {
    updateSnapshot({ swStatus: 'disabled-native', updateAvailable: false });
    void navigator.serviceWorker
      .getRegistration()
      .then((registration) => registration?.unregister())
      .catch(() => {});
  } else {
    navigator.serviceWorker.addEventListener(
      'controllerchange',
      onControllerChange,
    );

    const registerWorker = () => {
      updateSnapshot({ swStatus: 'registering', lastError: '' });
      void navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .then((registration) => {
          attachRegistrationListeners(registration);
          updateSnapshot({
            swStatus:
              registration.waiting && navigator.serviceWorker.controller
                ? 'update-ready'
                : 'registered',
            updateAvailable: Boolean(
              registration.waiting && navigator.serviceWorker.controller,
            ),
            lastCheckedAt: Date.now(),
          });
        })
        .catch((error: unknown) => {
          updateSnapshot({
            swStatus: 'error',
            lastError:
              error instanceof Error
                ? error.message
                : 'Service Worker belum aktif.',
          });
        });
    };

    if (document.readyState === 'complete') {
      registerWorker();
    } else {
      window.addEventListener('load', registerWorker, { once: true });
    }
  }

  return () => {
    initializedCount = Math.max(0, initializedCount - 1);
    if (initializedCount > 0) return;
    window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.removeEventListener('appinstalled', onAppInstalled);
    window.removeEventListener('unhandledrejection', onUnhandledRejection);
    window.removeEventListener('online', onVisibilityOrOnline);
    document.removeEventListener('visibilitychange', onVisibilityOrOnline);
    displayMedia?.removeEventListener('change', syncCapabilities);
    navigator.serviceWorker?.removeEventListener(
      'controllerchange',
      onControllerChange,
    );
  };
}

export async function triggerPwaInstall(): Promise<
  'accepted' | 'dismissed' | 'unavailable'
> {
  if (!deferredInstallPrompt) return 'unavailable';
  const promptEvent = deferredInstallPrompt;
  deferredInstallPrompt = null;
  updateSnapshot({ canPromptInstall: false });
  try {
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    updateSnapshot({
      installOutcome: choice.outcome,
      capabilities: detectPwaCapabilities(),
    });
    return choice.outcome;
  } catch {
    updateSnapshot({ capabilities: detectPwaCapabilities() });
    return 'unavailable';
  }
}

export async function checkForPwaUpdate(): Promise<boolean> {
  if (!activeRegistration) return false;
  updateSnapshot({ checkingUpdate: true, lastError: '' });
  try {
    await activeRegistration.update();
    const ready = Boolean(
      activeRegistration.waiting && navigator.serviceWorker?.controller,
    );
    if (activeRegistration.waiting && navigator.serviceWorker?.controller) {
      waitingWorker = activeRegistration.waiting;
    }
    updateSnapshot({
      checkingUpdate: false,
      lastCheckedAt: Date.now(),
      updateAvailable: ready,
      swStatus: ready ? 'update-ready' : 'registered',
    });
    return ready;
  } catch (error: unknown) {
    updateSnapshot({
      checkingUpdate: false,
      lastCheckedAt: Date.now(),
      lastError:
        error instanceof Error
          ? error.message
          : 'Gagal memeriksa pembaruan aplikasi.',
    });
    return false;
  }
}

export function applyPwaUpdate(deferReason?: string | null): boolean {
  const openOperationalDialog =
    typeof document !== 'undefined'
      ? document.querySelector('dialog[open]:not(.feedbackPopupDialog)')
      : null;
  const blockedBy =
    deferReason ??
    currentPwaUpdateDeferReason() ??
    (openOperationalDialog
      ? 'Tutup dialog yang sedang terbuka terlebih dahulu.'
      : null);
  if (blockedBy) return false;

  const target = waitingWorker ?? activeRegistration?.waiting ?? null;
  if (!target) return false;

  pendingReloadForUpdate = true;
  updateSnapshot({ swStatus: 'updating' });
  target.postMessage({ type: 'SKIP_WAITING' });
  return true;
}

export function clearServiceWorkerRuntimeCaches(): void {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }
  try {
    navigator.serviceWorker.controller?.postMessage({
      type: 'CLEAR_RUNTIME_CACHES',
    });
  } catch {
    // Ignore when no controller is active
  }
}

export function resetPwaTestingState() {
  deferredInstallPrompt = null;
  activeRegistration = null;
  waitingWorker = null;
  pendingReloadForUpdate = false;
  initializedCount = 0;
  activeHealthProbe = null;
  deferReasons.clear();
  snapshot = {
    capabilities: DEFAULT_CAPABILITIES,
    canPromptInstall: false,
    installOutcome: 'idle',
    swStatus: 'idle',
    updateAvailable: false,
    checkingUpdate: false,
    lastCheckedAt: 0,
    lastError: '',
  };
}

export async function probeServerHealth(force = false): Promise<boolean> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return false;
  }
  if (activeHealthProbe) return activeHealthProbe;

  const run = async (): Promise<boolean> => {
    const request = beginServerRequest();
    if (force) markServerChecking(request);
    const controller = new AbortController();
    const timeout = globalThis.setTimeout(() => controller.abort(), 5000);
    try {
      const response = await fetch('/api/ready', {
        cache: 'no-store',
        signal: controller.signal,
      });
      const result = (await response.json().catch(() => null)) as {
        status?: string;
      } | null;
      const ok = response.ok && result?.status === 'ready';
      finishServerRequest(request, ok);
      return ok;
    } catch {
      finishServerRequest(request, false);
      return false;
    } finally {
      globalThis.clearTimeout(timeout);
      if (activeHealthProbe === promise) activeHealthProbe = null;
    }
  };

  const promise = run();
  activeHealthProbe = promise;
  return promise;
}
