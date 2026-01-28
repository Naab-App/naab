import i18n, {
  type Locale,
  SUPPORTED_LANGUAGES,
  getDirection,
  resolveLocale
} from '@/integrations/i18n/config';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { useAppearanceSync } from '@/hooks/core/use-appearance-sync';
import { useLanguageSync } from '@/hooks/core/use-language-sync';
import { usePreferencesSync } from '@/hooks/core/use-preferences-sync';
import { useThemeSync } from '@/hooks/core/use-theme-sync';
import { withTransitionsDisabled } from '@/utils/common/apply-preferences';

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

export { useAppearanceSync } from '@/hooks/core/use-appearance-sync';
export { useLanguageSync } from '@/hooks/core/use-language-sync';
export { usePreferencesSync } from '@/hooks/core/use-preferences-sync';
export { useThemeSync } from '@/hooks/core/use-theme-sync';

export function GlobalInitializer() {
  useThemeSync();
  useLanguageSync();
  useAppearanceSync();
  usePreferencesSync();
  return null;
}
