'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  THEME_MODE_ENABLED,
  applyBrandTheme,
  getCachedBrandAccent,
} from '@/app/brand-theme';

import {
  DEFAULT_THEME_MODE,
  THEME_COOKIE_NAME,
  THEME_STORAGE_KEY,
  normalizeThemeMode,
  type ResolvedTheme,
  type ThemeMode,
} from './theme-mode';

export {
  THEME_COOKIE_NAME,
  THEME_STORAGE_KEY,
  normalizeThemeMode,
  type ResolvedTheme,
  type ThemeMode,
};

export interface ThemeContextValue {
  mode: ThemeMode;
  resolvedTheme: ResolvedTheme;
  setMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function getSystemResolvedTheme(): ResolvedTheme {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light';
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

export function resolveThemeMode(mode: ThemeMode): ResolvedTheme {
  return mode === 'system' ? getSystemResolvedTheme() : mode;
}

function readStoredThemeMode(): ThemeMode | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    const stored = normalizeThemeMode(localStorage.getItem(THEME_STORAGE_KEY));
    if (stored) return stored;
  } catch {
    // Ignore storage errors in restricted contexts
  }
  if (typeof document !== 'undefined') {
    const prefix = `${THEME_COOKIE_NAME}=`;
    for (const part of document.cookie.split(';')) {
      const trimmed = part.trim();
      if (trimmed.startsWith(prefix)) {
        const parsed = normalizeThemeMode(
          decodeURIComponent(trimmed.slice(prefix.length)),
        );
        if (parsed) return parsed;
      }
    }
  }
  return undefined;
}

export function syncDocumentTheme(mode: ThemeMode): ResolvedTheme {
  const effectiveMode: ThemeMode = THEME_MODE_ENABLED ? mode : 'light';
  const resolved = resolveThemeMode(effectiveMode);
  if (typeof document === 'undefined') return resolved;

  const root = document.documentElement;
  root.dataset.themeMode = effectiveMode;
  root.dataset.theme = resolved;
  root.classList.toggle('dark', resolved === 'dark');
  root.classList.toggle('light', resolved === 'light');

  const meta = document.querySelector<HTMLMetaElement>(
    'meta[name="color-scheme"]',
  );
  if (meta) {
    meta.content = effectiveMode === 'system' ? 'light dark' : resolved;
  }

  const themeMetas = document.querySelectorAll<HTMLMetaElement>(
    'meta[name="theme-color"]',
  );
  for (const themeMeta of themeMetas) {
    const media = themeMeta.getAttribute('media') ?? '';
    themeMeta.content =
      effectiveMode === 'system'
        ? media.includes('dark')
          ? '#111215'
          : '#f3f7fc'
        : resolved === 'dark'
          ? '#111215'
          : '#f3f7fc';
  }

  applyBrandTheme(getCachedBrandAccent(), resolved);
  return resolved;
}

export function ThemeProvider({
  children,
  initialMode = DEFAULT_THEME_MODE,
}: {
  children: ReactNode;
  initialMode?: ThemeMode;
}) {
  const effectiveInitialMode: ThemeMode = THEME_MODE_ENABLED
    ? initialMode
    : 'light';
  const [mode, setModeState] = useState<ThemeMode>(effectiveInitialMode);
  // Keep initial SSR and client hydration pass deterministic to prevent hydration mismatches.
  // The pre-paint script already applies the true resolved theme to <html> before first paint,
  // and useEffect synchronizes React state immediately after hydration.
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(() =>
    effectiveInitialMode === 'dark' ? 'dark' : 'light',
  );

  const commitMode = useCallback((nextMode: ThemeMode, persist: boolean) => {
    if (!THEME_MODE_ENABLED) return;
    setModeState(nextMode);
    const resolved = syncDocumentTheme(nextMode);
    setResolvedTheme(resolved);

    if (!persist || typeof window === 'undefined') return;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextMode);
    } catch {
      // Ignore storage errors
    }
    try {
      const secureFlag =
        typeof location !== 'undefined' && location.protocol === 'https:'
          ? '; secure'
          : '';
      document.cookie = `${THEME_COOKIE_NAME}=${encodeURIComponent(nextMode)}; path=/; max-age=31536000; samesite=lax${secureFlag}`;
    } catch {
      // Ignore cookie errors
    }
  }, []);

  useEffect(() => {
    if (!THEME_MODE_ENABLED) {
      syncDocumentTheme('light');
      return;
    }
    const stored = readStoredThemeMode();
    if (stored) {
      commitMode(stored, false);
    } else {
      setModeState(effectiveInitialMode);
      setResolvedTheme(syncDocumentTheme(effectiveInitialMode));
    }
  }, [commitMode, effectiveInitialMode]);

  useEffect(() => {
    if (!THEME_MODE_ENABLED || typeof window === 'undefined') return;

    const media =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;

    const handleSystemChange = () => {
      if (mode === 'system') {
        setResolvedTheme(syncDocumentTheme('system'));
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== THEME_STORAGE_KEY) return;
      const incoming = normalizeThemeMode(event.newValue);
      if (incoming) commitMode(incoming, false);
    };

    if (media) {
      if (typeof media.addEventListener === 'function') {
        media.addEventListener('change', handleSystemChange);
      } else if (typeof media.addListener === 'function') {
        media.addListener(handleSystemChange);
      }
    }
    window.addEventListener('storage', handleStorage);
    return () => {
      if (media) {
        if (typeof media.removeEventListener === 'function') {
          media.removeEventListener('change', handleSystemChange);
        } else if (typeof media.removeListener === 'function') {
          media.removeListener(handleSystemChange);
        }
      }
      window.removeEventListener('storage', handleStorage);
    };
  }, [commitMode, mode]);

  const setMode = useCallback(
    (nextMode: ThemeMode) => commitMode(nextMode, true),
    [commitMode],
  );

  const toggleTheme = useCallback(() => {
    commitMode(resolvedTheme === 'dark' ? 'light' : 'dark', true);
  }, [commitMode, resolvedTheme]);

  const value = useMemo<ThemeContextValue>(
    () => ({ mode, resolvedTheme, setMode, toggleTheme }),
    [mode, resolvedTheme, setMode, toggleTheme],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useOptionalTheme() {
  return useContext(ThemeContext);
}

export function useTheme() {
  const ctx = useOptionalTheme();
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
