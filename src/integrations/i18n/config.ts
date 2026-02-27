import { ENFORCE_ENGLISH_ONLY } from '@/config/feature-flags';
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

const ALL_LANGUAGES = Object.keys(resources) as Locale[];
export const SUPPORTED_LANGUAGES: Locale[] = ENFORCE_ENGLISH_ONLY
  ? ['en']
  : ALL_LANGUAGES;
export const RTL_LANGUAGES: Locale[] = ['ar'];
export const LANGUAGE_STORAGE_KEY = 'clinic-manager:language';

const FALLBACK_LOCALE: Locale = ENFORCE_ENGLISH_ONLY ? 'en' : 'ar';

export function resolveLocale(language?: string | null): Locale {
  if (ENFORCE_ENGLISH_ONLY) {
    return 'en';
  }

  const normalized = language?.split('-')[0];
  if (normalized && SUPPORTED_LANGUAGES.includes(normalized as Locale)) {
    return normalized as Locale;
  }

  return FALLBACK_LOCALE;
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
      fallbackLng: FALLBACK_LOCALE,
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
  if (ENFORCE_ENGLISH_ONLY) {
    return 'en';
  }

  if (preference === 'system') {
    return resolveLocale(navigator.language);
  }

  return preference;
}

export function getDirection(language: Locale): 'ltr' | 'rtl' {
  if (ENFORCE_ENGLISH_ONLY) {
    return 'ltr';
  }

  return RTL_LANGUAGES.includes(language) ? 'rtl' : 'ltr';
}

export { i18n };
