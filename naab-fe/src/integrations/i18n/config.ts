import type {
  LanguagePreference,
  Locale,
  TranslationResource
} from '@/@types/core/integrations/i18n/config';
import { ENFORCE_ENGLISH_ONLY } from '@/config/feature-flags';
import arTranslation from '@/integrations/i18n/locales/ar.json';
import enTranslation from '@/integrations/i18n/locales/en.json';
import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';
import {
  LANGUAGE_STORAGE_KEY,
  RTL_LANGUAGES,
  SUPPORTED_LANGUAGES
} from '@/constants/core/i18n';
import { syncDocumentLocale } from '@/integrations/i18n/document-locale';

export const defaultNS = 'translation';


export type {
  LanguagePreference,
  Locale
} from '@/@types/core/integrations/i18n/config';

export {
  LANGUAGE_STORAGE_KEY,
  RTL_LANGUAGES,
  SUPPORTED_LANGUAGES
} from '@/constants/core/i18n';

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

const resources: Record<Locale, { translation: TranslationResource }> = {
  en: { translation: enTranslation },
  ar: { translation: arTranslation }
};

let initializationPromise: Promise<void> | null = null;

async function ensureInitialized(): Promise<void> {
  if (initializationPromise) {
    await initializationPromise;
  }
}

if (!i18n.isInitialized) {
  initializationPromise = i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
      resources,
      fallbackLng: FALLBACK_LOCALE,
      supportedLngs: SUPPORTED_LANGUAGES,
      defaultNS,
      detection: detectionOptions,
      interpolation: {
        escapeValue: false
      },
      load: 'currentOnly',
      returnNull: false,
      react: {
        useSuspense: false
      }
    })
    .then(() => undefined);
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

export async function changeAppLanguage(locale: Locale): Promise<void> {
  await ensureInitialized();
  const resolvedLocale = ENFORCE_ENGLISH_ONLY ? 'en' : resolveLocale(locale);
  await i18n.changeLanguage(resolvedLocale);
  syncDocumentLocale(resolvedLocale);
}

export { i18n };
