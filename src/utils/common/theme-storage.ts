import { THEME_STORAGE_KEY } from '@/constants/common/theme-storage';
import type { ThemeMode } from '@/stores/user-preferences';

export { THEME_STORAGE_KEY } from '@/constants/common/theme-storage';

const USER_PREFERENCES_STORAGE_KEY = 'user-preferences';

function isThemeMode(value: unknown): value is ThemeMode {
  return value === 'light' || value === 'dark' || value === 'system';
}

function readThemeFromUserPreferences(storage: Storage): ThemeMode | null {
  const rawPreferences = storage.getItem(USER_PREFERENCES_STORAGE_KEY);
  if (!rawPreferences) {
    return null;
  }

  try {
    const parsedPreferences = JSON.parse(rawPreferences);
    const storedTheme =
      parsedPreferences?.state?.appearance?.theme ??
      parsedPreferences?.appearance?.theme;

    return isThemeMode(storedTheme) ? storedTheme : null;
  } catch {
    return null;
  }
}

export function readStoredThemeMode(): ThemeMode | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const storage = window.localStorage;
    const storedUserPreference = readThemeFromUserPreferences(storage);
    if (storedUserPreference) {
      return storedUserPreference;
    }

    const storedNextTheme = storage.getItem(THEME_STORAGE_KEY);

    return isThemeMode(storedNextTheme) ? storedNextTheme : null;
  } catch {
    return null;
  }
}

export function persistThemeMode(theme: ThemeMode): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage write failures and keep the applied DOM state.
  }
}
