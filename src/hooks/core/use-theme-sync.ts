import { useEffect, useRef } from 'react';

import { useTheme } from 'next-themes';

import { type ThemePreference, useGlobalStore } from '@/stores/global';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import {
  applyThemeMode,
  withTransitionsDisabled
} from '@/utils/common/apply-preferences';

export function useThemeSync() {
  const themeContext = useTheme();
  const theme = useGlobalStore((store) => store.theme);
  const syncTheme = useGlobalStore((store) => store.syncTheme);
  const setThemeAdapter = useGlobalStore((store) => store.setThemeAdapter);
  const themeContextTheme = themeContext.theme as ThemePreference | undefined;
  const themeContextSetter = themeContext.setTheme;
  const lastAppliedTheme = useRef<ThemePreference | null>(null);
  const isSyncingTheme = useRef(false);
  const themeContextThemeRef = useRef<ThemePreference | undefined>(
    themeContextTheme
  );
  const userPreferencesTheme = useUserPreferencesStore(
    (store) => store.appearance.theme
  );
  useEffect(() => {
    if (themeContextSetter) {
      setThemeAdapter((newTheme) => {
        isSyncingTheme.current = true;
        themeContextSetter(newTheme);
      });
    }
  }, [themeContextSetter, setThemeAdapter]);
  useEffect(() => {
    if (!themeContextSetter) {
      return;
    }
    if (themeContextThemeRef.current === theme) {
      return;
    }
    isSyncingTheme.current = true;
    themeContextThemeRef.current = theme;
    withTransitionsDisabled(() => {
      if (lastAppliedTheme.current !== theme) {
        lastAppliedTheme.current = theme;
        applyThemeMode(theme);
      }
      themeContextSetter(theme);
    });
  }, [theme, themeContextSetter]);
  useEffect(() => {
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
    if (!userPreferencesTheme || userPreferencesTheme !== nextTheme) {
      return;
    }
    themeContextThemeRef.current = nextTheme;
    withTransitionsDisabled(() => {
      if (lastAppliedTheme.current !== nextTheme) {
        lastAppliedTheme.current = nextTheme;
        applyThemeMode(nextTheme);
      }
      if (theme !== nextTheme) {
        syncTheme(nextTheme);
      }
    });
  }, [syncTheme, themeContextTheme, theme, userPreferencesTheme]);
  useEffect(() => {
    if (!userPreferencesTheme) {
      return;
    }
    if (userPreferencesTheme !== theme) {
      withTransitionsDisabled(() => {
        if (lastAppliedTheme.current !== userPreferencesTheme) {
          lastAppliedTheme.current = userPreferencesTheme;
          applyThemeMode(userPreferencesTheme);
        }
        syncTheme(userPreferencesTheme);
      });
    }
  }, [userPreferencesTheme, theme, syncTheme]);
}
