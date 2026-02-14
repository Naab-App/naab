import ar from '@/integrations/i18n/locales/ar.json';
import en from '@/integrations/i18n/locales/en.json';
import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';

export const defaultNS = 'translation';

export const resources = {
  en: {
    translation: en
  },
  ar: {
    translation: ar
  }
} as const;

export type Locale = keyof typeof resources;
export type LanguagePreference = Locale | 'system';
export type Namespace = keyof (typeof resources)[Locale];

export const SUPPORTED_LANGUAGES = Object.keys(resources) as Locale[];
export const RTL_LANGUAGES: Locale[] = ['ar'];
export const LANGUAGE_STORAGE_KEY = 'clinic-manager:language';

export function resolveLocale(language?: string | null): Locale {
  const normalized = language?.split('-')[0];
  if (normalized && SUPPORTED_LANGUAGES.includes(normalized as Locale)) {
    return normalized as Locale;
  }

  return 'ar';
}

const detectionOptions = {
  order: ['localStorage', 'navigator', 'htmlTag'],
  lookupLocalStorage: LANGUAGE_STORAGE_KEY,
  caches: ['localStorage'],
  convertDetectedLanguage: (lng: string) => resolveLocale(lng)
};

if (!i18n.isInitialized) {
  i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
      resources,
      fallbackLng: 'ar',
      supportedLngs: SUPPORTED_LANGUAGES,
      defaultNS,
      lng: resolveLocale(i18n.language),
      detection: detectionOptions,
      interpolation: {
        escapeValue: false
      },
      load: 'currentOnly',
      returnNull: false,
      react: {
        useSuspense: false
      }
    });
}

export function resolveLanguagePreference(
  preference: LanguagePreference
): Locale {
  if (preference === 'system') {
    return resolveLocale(navigator.language);
  }

  return preference;
}

export function getDirection(language: Locale): 'ltr' | 'rtl' {
  return RTL_LANGUAGES.includes(language) ? 'rtl' : 'ltr';
}

export { i18n };
