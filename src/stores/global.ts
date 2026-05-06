import { ENFORCE_ENGLISH_ONLY } from '@/config/feature-flags';
import {
  type Locale,
  SUPPORTED_LANGUAGES,
  ensureLocaleLoaded,
  getDirection,
  i18n,
  resolveLocale
} from '@/integrations/i18n/config';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { useAppearanceSync } from '@/hooks/core/appearance-sync';
import { usePwaShellBehavior } from '@/hooks/core/pwa-shell-behavior';
import { useRemoteSessionRevocation } from '@/hooks/core/remote-session-revocation';
import { useThemeSync } from '@/hooks/core/theme-sync';
import { useTouchFocusReset } from '@/hooks/core/touch-focus-reset';
import { useUserPreferencesSync } from '@/hooks/core/user-preferences-sync';
import { createLocalStorageOrNoop } from '@/stores/persist-storage';
import type { ThemeMode } from '@/stores/user-preferences';
import { readStoredThemeMode } from '@/utils/common/theme-storage';

export type ThemePreference = ThemeMode;

interface GlobalState {
  theme: ThemePreference;
  language: Locale;
  direction: 'ltr' | 'rtl';
  themeAdapter: ((theme: ThemePreference) => void) | null;
  setTheme: (theme: ThemePreference) => void;
  setLanguage: (language: Locale) => void;
  setThemeAdapter: (adapter: (theme: ThemePreference) => void) => void;
  syncTheme: (theme: ThemePreference) => void;
  syncLanguage: (language: Locale) => void;
}

type GlobalStore = GlobalState;

const storageKey = 'global-settings';

function getInitialThemePreference(): ThemePreference {
  return readStoredThemeMode() ?? 'light';
}

function changeLanguageWithResources(language: Locale): void {
  void ensureLocaleLoaded(language)
    .then(() => i18n.changeLanguage(language))
    .catch(() => undefined);
}

export const useGlobalStore = create<GlobalStore>()(
  persist(
    (set, get) => ({
      theme: getInitialThemePreference(),
      language: resolveLocale(i18n.language),
      direction: getDirection(resolveLocale(i18n.language)),
      themeAdapter: null,
      setTheme: (theme) => {
        set({ theme });
        const adapter = get().themeAdapter;
        if (adapter) {
          adapter(theme);
        }
      },
      setThemeAdapter: (adapter) => {
        set({ themeAdapter: adapter });
      },
      setLanguage: (language) => {
        const resolved = ENFORCE_ENGLISH_ONLY ? 'en' : resolveLocale(language);
        if (get().language === resolved) {
          return;
        }

        const direction = getDirection(resolved);

        set({ language: resolved, direction });

        changeLanguageWithResources(resolved);
      },
      syncTheme: (theme) => {
        if (get().theme === theme) {
          return;
        }

        set({ theme });
      },
      syncLanguage: (language) => {
        const resolved = ENFORCE_ENGLISH_ONLY ? 'en' : resolveLocale(language);
        if (get().language === resolved) {
          return;
        }

        const direction = getDirection(resolved);

        set({ language: resolved, direction });
      }
    }),
    {
      name: storageKey,
      storage: createJSONStorage(createLocalStorageOrNoop),
      partialize: (state) => ({
        language: state.language,
        direction: state.direction
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) {
          return;
        }

        if (ENFORCE_ENGLISH_ONLY) {
          state.language = 'en';
          state.direction = 'ltr';

          return;
        }

        if (!SUPPORTED_LANGUAGES.includes(state.language)) {
          state.language = resolveLocale(state.language);
        }

        state.direction = getDirection(state.language);
      }
    }
  )
);

export function GlobalInitializer() {
  useUserPreferencesSync();
  useThemeSync();
  useAppearanceSync();
  useTouchFocusReset();
  usePwaShellBehavior();
  useRemoteSessionRevocation();

  return null;
}
