import {
  type Locale,
  SUPPORTED_LANGUAGES,
  changeAppLanguage,
  getDirection,
  i18n,
  resolveLocale
} from '@/integrations/i18n/config';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { usePwaShellBehavior } from '@/hooks/core/pwa-shell-behavior';
import { useRemoteSessionRevocation } from '@/hooks/core/remote-session-revocation';
import { useTouchFocusReset } from '@/hooks/core/touch-focus-reset';
import { useUserPreferencesSync } from '@/hooks/core/user-preferences-sync';
import { createLocalStorageOrNoop } from '@/stores/persist-storage';

interface GlobalState {
  language: Locale;
  direction: 'ltr' | 'rtl';
  setLanguage: (language: Locale) => void;
  syncLanguage: (language: Locale) => void;
}

type GlobalStore = GlobalState;

const storageKey = 'global-settings';

function changeLanguageWithResources(language: Locale): void {
  void changeAppLanguage(language).catch(() => undefined);
}

export const useGlobalStore = create<GlobalStore>()(
  persist(
    (set, get) => ({
      language: resolveLocale(i18n.language),
      direction: getDirection(resolveLocale(i18n.language)),
      setLanguage: (language) => {
        const resolved = resolveLocale(language);
        if (get().language === resolved) {
          return;
        }

        const direction = getDirection(resolved);

        set({ language: resolved, direction });

        changeLanguageWithResources(resolved);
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
      storage: createJSONStorage(createLocalStorageOrNoop),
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
      }
    }
  )
);

export function GlobalInitializer() {
  useUserPreferencesSync();
  useTouchFocusReset();
  usePwaShellBehavior();
  useRemoteSessionRevocation();

  return null;
}
