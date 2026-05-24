import {
  type Locale,
  changeAppLanguage,
  getDirection,
  i18n,
  resolveLocale
} from '@/integrations/i18n/config';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { usePwaShellBehavior } from '@/hooks/core/pwa-shell-behavior';
import { useTouchFocusReset } from '@/hooks/core/touch-focus-reset';
import { useUserPreferencesSync } from '@/hooks/core/user-preferences-sync';
import { createLocalStorageOrNoop } from '@/stores/persist-storage';

interface GlobalState {
  language: Locale;
  direction: 'ltr' | 'rtl';
  setLanguage: (language: Locale) => void;
  syncLanguage: (language: Locale) => void;
}

function languagePatch(
  get: () => GlobalState,
  language: Locale
): Pick<GlobalState, 'language' | 'direction'> | null {
  const resolved = resolveLocale(language);
  if (get().language === resolved) {
    return null;
  }

  return { language: resolved, direction: getDirection(resolved) };
}

const bootLocale = resolveLocale(i18n.language);

export const useGlobalStore = create<GlobalState>()(
  persist(
    (set, get) => ({
      language: bootLocale,
      direction: getDirection(bootLocale),
      setLanguage: (language) => {
        const patch = languagePatch(get, language);
        if (!patch) {
          return;
        }
        set(patch);
        void changeAppLanguage(patch.language).catch(() => undefined);
      },
      syncLanguage: (language) => {
        const patch = languagePatch(get, language);
        if (patch) {
          set(patch);
        }
      }
    }),
    {
      name: 'global-settings',
      storage: createJSONStorage(createLocalStorageOrNoop),
      partialize: (state) => ({ language: state.language }),
      onRehydrateStorage: () => (state) => {
        if (!state) {
          return;
        }
        state.language = resolveLocale(state.language);
        state.direction = getDirection(state.language);
      }
    }
  )
);

export function GlobalInitializer() {
  useUserPreferencesSync();
  useTouchFocusReset();
  usePwaShellBehavior();

  return null;
}
