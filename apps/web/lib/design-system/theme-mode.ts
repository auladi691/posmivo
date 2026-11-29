export type ThemeMode = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

export const DEFAULT_THEME_MODE = 'light';
export const THEME_STORAGE_KEY = 'pos:theme';
export const THEME_COOKIE_NAME = 'pos_theme';

export function normalizeThemeMode(raw?: string | null): ThemeMode | undefined {
  if (raw === 'system' || raw === 'light' || raw === 'dark') return raw;
  return undefined;
}
