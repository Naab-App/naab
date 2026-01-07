import { useEffect, useRef } from 'react';

import i18n, {
  type Locale,
  SUPPORTED_LANGUAGES,
  getDirection,
  resolveLocale
} from '@/integrations/i18n/config';
import { useTheme } from 'next-themes';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import {
  applyFontSize,
  applyPrimaryColor,
  withTransitionsDisabled
} from '@/utils/common/apply-preferences';
import { useUserPreferencesStore } from './user-preferences';

export type ThemePreference = 'light' | 'dark' | 'system';

type GlobalState = {
  theme: ThemePreference;
  language: Locale;
  direction: 'ltr' | 'rtl';
  themeAdapter: ((theme: ThemePreference) => void) | null;
  setTheme: (theme: ThemePreference) => void;
  setLanguage: (language: Locale) => void;
  setThemeAdapter: (adapter: (theme: ThemePreference) => void) => void;
  syncTheme: (theme: ThemePreference) => void;
  syncLanguage: (language: Locale) => void;
};

type GlobalStore = GlobalState;

const storageKey = 'global-settings';

const createStorage = () => {
  if (typeof window === 'undefined') {
    return {
      length: 0,
      clear: () => undefined,
      getItem: () => null,
      key: () => null,
      setItem: () => undefined,
      removeItem: () => undefined
    } satisfies Storage;
  }

  return window.localStorage;
};

export const useGlobalStore = create<GlobalStore>()(
  persist(
    (set, get) => ({
      theme: 'light',
      language: resolveLocale(i18n.language),
      direction: getDirection(resolveLocale(i18n.language)),
      themeAdapter: null,
      setTheme: (theme) => {
        set({ theme });
        const adapter = get().themeAdapter;
        if (adapter) {
          withTransitionsDisabled(() => {
            adapter(theme);
          });
        }
      },
      setThemeAdapter: (adapter) => {
        set({ themeAdapter: adapter });
      },
      setLanguage: (language) => {
        if (get().language === language) {
          return;
        }

        const resolved = resolveLocale(language);
        const direction = getDirection(resolved);

        set({ language: resolved, direction });

        i18n.changeLanguage(resolved).catch(() => undefined);
      },
      syncTheme: (theme) => {
        if (get().theme === theme) {
          return;
        }

        set({ theme });
      },
      syncLanguage: (language) => {
        const resolved = resolveLocale(language);
        if (get().language === resolved) {
          return;
        }

        const direction = getDirection(resolved);

        set({ language: resolved, direction });
      }
    }),
    {
      name: storageKey,
      storage: createJSONStorage(createStorage),
      partialize: (state) => ({
        theme: state.theme,
        language: state.language,
        direction: state.direction
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) {
          return;
        }

        if (!SUPPORTED_LANGUAGES.includes(state.language)) {
          state.language = resolveLocale(state.language);
        }

        state.direction = getDirection(state.language);

        i18n.changeLanguage(state.language).catch(() => undefined);
      }
    }
  )
);

export function GlobalInitializer() {
  const themeContext = useTheme();
  const theme = useGlobalStore((store) => store.theme);
  const syncTheme = useGlobalStore((store) => store.syncTheme);
  const syncLanguage = useGlobalStore((store) => store.syncLanguage);
  const setThemeAdapter = useGlobalStore((store) => store.setThemeAdapter);
  const themeContextTheme = themeContext.theme;
  const themeContextSetter = themeContext.setTheme;
  const isSyncingTheme = useRef(false);

  const primaryColor = useUserPreferencesStore((store) => store.appearance.primaryColor);
  const fontSize = useUserPreferencesStore((store) => store.appearance.fontSize);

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

    if (themeContextTheme === theme) {
      return;
    }

    isSyncingTheme.current = true;
    themeContextSetter(theme);
  }, [theme, themeContextSetter, themeContextTheme]);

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
      return;
    }

    syncTheme(nextTheme);
  }, [syncTheme, themeContextTheme]);

  useEffect(() => {
    const handler = (language: string) => {
      syncLanguage(resolveLocale(language));
    };

    syncLanguage(resolveLocale(i18n.language));

    i18n.on('languageChanged', handler);

    return () => {
      i18n.off('languageChanged', handler);
    };
  }, [syncLanguage]);

  useEffect(() => {
    applyPrimaryColor(primaryColor);
  }, [primaryColor]);

  useEffect(() => {
    applyFontSize(fontSize);
  }, [fontSize]);

  return null;
}
