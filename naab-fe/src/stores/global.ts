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
import { useTouchFocusReset } from '@/hooks/core/touch-focus-reset';
import { useUserPreferencesSync } from '@/hooks/core/user-preferences-sync';
import { createLocalStorageOrNoop } from '@/stores/persist-storage';

interface GlobalState {
  language: Locale;
  direction: 'ltr' | 'rtl';
  setLanguage: (language: Locale) => void;
  syncLanguage: (language: Locale) => void;
}

const storageKey = 'global-settings';

function applyResolvedLanguage(
  set: (partial: Partial<GlobalState>) => void,
  get: () => GlobalState,
  language: Locale,
  loadResources: boolean
): void {
  const resolved = resolveLocale(language);
  if (get().language === resolved) {
    return;
  }

  set({ language: resolved, direction: getDirection(resolved) });

  if (loadResources) {
    void changeAppLanguage(resolved).catch(() => undefined);
  }
}

export const useGlobalStore = create<GlobalState>()(
  persist(
    (set, get) => ({
      language: resolveLocale(i18n.language),
      direction: getDirection(resolveLocale(i18n.language)),
      setLanguage: (language) =>
        applyResolvedLanguage(set, get, language, true),
      syncLanguage: (language) =>
        applyResolvedLanguage(set, get, language, false)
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

  return null;
}
