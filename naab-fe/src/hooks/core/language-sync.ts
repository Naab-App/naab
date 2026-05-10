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
import { normalizePathname } from '@/utils/core/pathname';

/** Uses the resolved (loaded) route path so pending navigations do not flip language off `/sign-in` early. */
function shouldDeferRuntimeLanguageChange(resolvedPathname?: string): boolean {
  if (typeof window === 'undefined' && !resolvedPathname) {
    return false;
  }

  const pathnameForDeferCheck = resolvedPathname ?? window.location.pathname;

  return normalizePathname(pathnameForDeferCheck) === '/sign-in';
}

function applyLanguageChange(language: Locale) {
  void ensureLocaleLoaded(language)
    .then(() => i18n.changeLanguage(language))
    .catch(() => undefined);
}

function applyDocumentLanguage(language: Locale): void {
  document.documentElement.dir = getDirection(language);
  document.documentElement.lang = language;
}

export function useLanguageSync(resolvedPathname?: string) {
  const syncLanguage = useGlobalStore((store) => store.syncLanguage);
  const languagePreference = useUserPreferencesStore(
    (store) => store.appearance.language
  );
  const languageDetected = useUserPreferencesStore(
    (store) => store.appearance.languageDetected
  );
  const setAppearance = useUserPreferencesStore((store) => store.setAppearance);
  const deferRuntimeLanguageChange =
    shouldDeferRuntimeLanguageChange(resolvedPathname);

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

    if (languagePreference !== 'system') {
      setAppearance({ languageDetected: true });

      if (deferRuntimeLanguageChange) {
        return;
      }

      const resolved = resolveLanguagePreference(languagePreference);
      if (resolved !== i18n.language) {
        applyLanguageChange(resolved);
        applyDocumentLanguage(resolved);
      }

      return;
    }

    const detected = resolveLanguagePreference('system');
    setAppearance({ language: detected, languageDetected: true });

    if (deferRuntimeLanguageChange) {
      return;
    }

    if (detected !== i18n.language) {
      applyLanguageChange(detected);
      applyDocumentLanguage(detected);
    }
  }, [
    deferRuntimeLanguageChange,
    languageDetected,
    languagePreference,
    setAppearance
  ]);

  useLayoutEffect(() => {
    if (ENFORCE_ENGLISH_ONLY) {
      return;
    }

    if (deferRuntimeLanguageChange) {
      return;
    }

    if (languagePreference !== 'system') {
      const resolved = resolveLanguagePreference(languagePreference);
      if (resolved !== i18n.language) {
        applyLanguageChange(resolved);
        applyDocumentLanguage(resolved);
      }

      return;
    }

    const applySystemLanguage = () => {
      const resolved = resolveLanguagePreference('system');
      if (resolved !== i18n.language) {
        applyLanguageChange(resolved);
        applyDocumentLanguage(resolved);
      }
    };

    applySystemLanguage();

    window.addEventListener('languagechange', applySystemLanguage);

    return () => {
      window.removeEventListener('languagechange', applySystemLanguage);
    };
  }, [deferRuntimeLanguageChange, languagePreference]);
}
