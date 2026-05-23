import { useLayoutEffect } from 'react';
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

const deferLanguageOnPath = (pathname?: string) =>
  (typeof window !== 'undefined' || pathname) &&
  normalizePathname(pathname ?? window.location.pathname) === '/sign-in';

const applyIfNeeded = (language: Locale) => {
  if (language !== i18n.language) {
    void changeAppLanguage(language).catch(() => undefined);
  }
};

export function useLanguageSync(resolvedPathname?: string) {
  const syncLanguage = useGlobalStore((store) => store.syncLanguage);
  const languagePreference = useUserPreferencesStore(
    (store) => store.appearance.language
  );
  const languageDetected = useUserPreferencesStore(
    (store) => store.appearance.languageDetected
  );
  const setAppearance = useUserPreferencesStore((store) => store.setAppearance);
  const defer = deferLanguageOnPath(resolvedPathname);

  useLayoutEffect(() => {
    const onI18nChange = (language: string) =>
      syncLanguage(resolveLocale(language));
    syncLanguage(resolveLocale(i18n.language));
    i18n.on('languageChanged', onI18nChange);

    if (!languageDetected) {
      if (languagePreference === 'system') {
        setAppearance({
          language: resolveLanguagePreference('system'),
          languageDetected: true
        });
      } else {
        setAppearance({ languageDetected: true });
      }
    }
    if (defer) {
      return () => i18n.off('languageChanged', onI18nChange);
    }
    if (languagePreference !== 'system') {
      applyIfNeeded(resolveLanguagePreference(languagePreference));

      return () => i18n.off('languageChanged', onI18nChange);
    }

    const onSystemChange = () =>
      applyIfNeeded(resolveLanguagePreference('system'));
    onSystemChange();
    window.addEventListener('languagechange', onSystemChange);

    return () => {
      i18n.off('languageChanged', onI18nChange);
      window.removeEventListener('languagechange', onSystemChange);
    };
  }, [defer, languageDetected, languagePreference, setAppearance, syncLanguage]);
}
