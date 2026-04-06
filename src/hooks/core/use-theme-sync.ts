import { useLayoutEffect, useRef } from 'react';
import { useTheme } from 'next-themes';
import {
  type ThemeMode,
  useUserPreferencesStore
} from '@/stores/user-preferences';
import {
  applyThemeMode,
  syncPwaThemeColor
} from '@/utils/common/apply-preferences';

export function useThemeSync() {
  const themeContext = useTheme();
  const theme = useUserPreferencesStore((store) => store.appearance.theme);
  const themeContextTheme = themeContext.theme as ThemeMode | undefined;
  const themeContextSetter = themeContext.setTheme;
  const lastAppliedTheme = useRef<ThemeMode | null>(null);
  const isSyncingTheme = useRef(false);
  const themeContextThemeRef = useRef<ThemeMode | undefined>(themeContextTheme);

  useLayoutEffect(() => {
    if (!themeContextSetter) {
      return;
    }
    if (themeContextThemeRef.current === theme) {
      return;
    }
    isSyncingTheme.current = true;
    themeContextThemeRef.current = theme;
    if (lastAppliedTheme.current !== theme) {
      lastAppliedTheme.current = theme;
      applyThemeMode(theme);
    }
    themeContextSetter(theme);
    syncPwaThemeColor();
  }, [theme, themeContextSetter]);
  useLayoutEffect(() => {
    if (!themeContextTheme) {
      return;
    }
    const nextTheme =
      themeContextTheme === 'light' || themeContextTheme === 'dark'
        ? themeContextTheme
        : 'system';
    if (isSyncingTheme.current) {
      isSyncingTheme.current = false;
      themeContextThemeRef.current = nextTheme;

      return;
    }
    if (themeContextThemeRef.current === nextTheme) {
      return;
    }
    if (theme !== nextTheme) {
      return;
    }
    themeContextThemeRef.current = nextTheme;
    if (lastAppliedTheme.current !== nextTheme) {
      lastAppliedTheme.current = nextTheme;
      applyThemeMode(nextTheme);
    }
    syncPwaThemeColor();
  }, [themeContextTheme, theme]);
}
