import { useLayoutEffect } from 'react';
import { useShallow } from 'zustand/react/shallow';
import {
  type Locale,
  changeAppLanguage,
  i18n,
  resolveLanguagePreference,
  resolveLocale
} from '@/integrations/i18n/config';
import { useGlobalStore } from '@/stores/global';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { normalizePathname } from '@/utils/core/pathname';

function shouldDeferLanguageSync(pathname?: string): boolean {
  if (typeof window === 'undefined' && !pathname) {
    return false;
  }

  return (
    normalizePathname(pathname ?? window.location.pathname) === '/sign-in'
  );
}

function applyLanguageIfNeeded(language: Locale): void {
  if (language !== i18n.language) {
    void changeAppLanguage(language).catch(() => undefined);
  }
}

function getResolvedI18nLocale(): Locale {
  return resolveLocale(i18n.resolvedLanguage ?? i18n.language);
}

export function useLanguageSync(resolvedPathname?: string) {
  const syncLanguage = useGlobalStore((store) => store.syncLanguage);
  const { language: languagePreference, languageDetected } =
    useUserPreferencesStore(
      useShallow((store) => ({
        language: store.appearance.language,
        languageDetected: store.appearance.languageDetected
      }))
    );
  const setAppearance = useUserPreferencesStore((store) => store.setAppearance);
  const defer = shouldDeferLanguageSync(resolvedPathname);

  useLayoutEffect(() => {
    const onChange = (language: string) =>
      syncLanguage(resolveLocale(language));
    syncLanguage(getResolvedI18nLocale());
    i18n.on('languageChanged', onChange);

    return () => i18n.off('languageChanged', onChange);
  }, [syncLanguage]);

  useLayoutEffect(() => {
    if (!languageDetected) {
      setAppearance(
        languagePreference === 'system'
          ? {
              language: resolveLanguagePreference('system'),
              languageDetected: true
            }
          : { languageDetected: true }
      );
    }
    if (defer) {
      return;
    }

    if (languagePreference !== 'system') {
      applyLanguageIfNeeded(
        resolveLanguagePreference(languagePreference)
      );

      return;
    }

    const syncSystemLanguage = () =>
      applyLanguageIfNeeded(resolveLanguagePreference('system'));
    syncSystemLanguage();
    globalThis.addEventListener('languagechange', syncSystemLanguage);

    return () =>
      globalThis.removeEventListener('languagechange', syncSystemLanguage);
  }, [defer, languageDetected, languagePreference, setAppearance]);
}
