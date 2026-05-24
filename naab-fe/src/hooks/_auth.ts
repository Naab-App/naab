import { useCallback } from 'react';
import { SUPPORTED_LANGUAGES } from '@/integrations/i18n/config';
import { syncDocumentLocale } from '@/integrations/i18n/document-locale';
import { useGlobalStore } from '@/stores/global';
import { useUserPreferencesStore } from '@/stores/user-preferences';

export function useAuth() {
  const language = useGlobalStore((store) => store.language);

  return {
    toggleLanguage: useCallback(() => {
      const next =
        SUPPORTED_LANGUAGES[
          (SUPPORTED_LANGUAGES.indexOf(language) + 1) %
            SUPPORTED_LANGUAGES.length
        ];
      const prefs = useUserPreferencesStore.getState();
      prefs.setAppearance({ language: next, languageDetected: true });
      useGlobalStore.getState().setLanguage(next);
      syncDocumentLocale(next);
      prefs.setDirtyField('language', true);
    }, [language])
  };
}
