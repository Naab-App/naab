import { useLayoutEffect } from 'react';
import { ENFORCE_ENGLISH_ONLY } from '@/config/feature-flags';
import {
  type Locale,
  ensureLocaleLoaded,
  getDirection,
  i18n,
  resolveLanguagePreference,
  resolveLocale
} from '@/integrations/i18n/config';
import { useGlobalStore } from '@/stores/global';
import { useUserPreferencesStore } from '@/stores/user-preferences';

function applyLanguageChange(language: Locale) {
  void ensureLocaleLoaded(language)
    .then(() => i18n.changeLanguage(language))
    .catch(() => undefined);
}

export function useLanguageSync() {
  const syncLanguage = useGlobalStore((store) => store.syncLanguage);
  const languagePreference = useUserPreferencesStore(
    (store) => store.appearance.language
  );
  const languageDetected = useUserPreferencesStore(
    (store) => store.appearance.languageDetected
  );
  const setAppearance = useUserPreferencesStore((store) => store.setAppearance);

  useLayoutEffect(() => {
    if (ENFORCE_ENGLISH_ONLY) {
      syncLanguage('en');
      applyLanguageChange('en');
      document.documentElement.dir = 'ltr';
      document.documentElement.lang = 'en';

      return;
    }

    const handler = (language: string) => {
      syncLanguage(resolveLocale(language));
    };
    syncLanguage(resolveLocale(i18n.language));
    i18n.on('languageChanged', handler);

    return () => {
      i18n.off('languageChanged', handler);
    };
  }, [syncLanguage]);

  useLayoutEffect(() => {
    if (ENFORCE_ENGLISH_ONLY) {
      return;
    }

    if (languageDetected) {
      return;
    }

    const detected = resolveLanguagePreference('system');
    setAppearance({ language: detected, languageDetected: true });

    if (detected !== i18n.language) {
      applyLanguageChange(detected);
      document.documentElement.dir = getDirection(detected);
      document.documentElement.lang = detected;
    }
  }, [languageDetected, setAppearance]);

  useLayoutEffect(() => {
    if (ENFORCE_ENGLISH_ONLY) {
      return;
    }

    if (languagePreference !== 'system') {
      const resolved = resolveLanguagePreference(languagePreference);
      if (resolved !== i18n.language) {
        applyLanguageChange(resolved);
        document.documentElement.dir = getDirection(resolved);
        document.documentElement.lang = resolved;
      }

      return;
    }

    const applySystemLanguage = () => {
      const resolved = resolveLanguagePreference('system');
      if (resolved !== i18n.language) {
        applyLanguageChange(resolved);
        document.documentElement.dir = getDirection(resolved);
        document.documentElement.lang = resolved;
      }
    };

    applySystemLanguage();

    window.addEventListener('languagechange', applySystemLanguage);

    return () => {
      window.removeEventListener('languagechange', applySystemLanguage);
    };
  }, [languagePreference]);
}
