import { useCallback } from 'react';
import { SUPPORTED_LANGUAGES } from '@/integrations/i18n/config';
import { syncDocumentLocale } from '@/integrations/i18n/document-locale';
import { useGlobalStore } from '@/stores/global';
import { useUserPreferencesStore } from '@/stores/user-preferences';

export function useAuth() {
  const toggleLanguage = useCallback(() => {
    const language = useGlobalStore.getState().language;
    const nextLanguage =
      SUPPORTED_LANGUAGES[
        (SUPPORTED_LANGUAGES.indexOf(language) + 1) % SUPPORTED_LANGUAGES.length
      ];

    useUserPreferencesStore.getState().setAppearance({
      language: nextLanguage,
      languageDetected: true
    });
    useGlobalStore.getState().setLanguage(nextLanguage);
    syncDocumentLocale(nextLanguage);
    useUserPreferencesStore.getState().setDirtyField('language', true);
  }, []);

  return { toggleLanguage };
}
