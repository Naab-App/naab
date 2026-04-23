import type {
  LanguagePreference,
  Locale,
  TranslationResource
} from '@/@types/core/integrations/i18n/config';
import { ENFORCE_ENGLISH_ONLY } from '@/config/feature-flags';
import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';
import {
  LANGUAGE_STORAGE_KEY,
  RTL_LANGUAGES,
  SUPPORTED_LANGUAGES
} from '@/constants/core/i18n';

export const defaultNS = 'translation';

export const resources = {
  en: {
    translation: {} as TranslationResource
  },
  ar: {
    translation: {} as TranslationResource
  }
} as const;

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

export function getBootstrapLocale(): Locale {
  if (ENFORCE_ENGLISH_ONLY) {
    return 'en';
  }

  if (typeof document !== 'undefined' && document.documentElement?.lang) {
    return resolveLocale(document.documentElement.lang);
  }

  if (typeof localStorage !== 'undefined') {
    return resolveLocale(localStorage.getItem(LANGUAGE_STORAGE_KEY));
  }

  return resolveLocale(navigator?.language) ?? FALLBACK_LOCALE;
}

const detectionOptions = {
  order: ['localStorage', 'navigator', 'htmlTag'],
  lookupLocalStorage: LANGUAGE_STORAGE_KEY,
  caches: ['localStorage'],
  convertDetectedLanguage: (lng: string) => resolveLocale(lng)
};

const localeLoaders: Record<
  Locale,
  () => Promise<{ default: TranslationResource }>
> = {
  en: () => import('@/integrations/i18n/locales/en.json'),
  ar: () => import('@/integrations/i18n/locales/ar.json')
};

const loadedLocales = new Set<Locale>();
const localeLoadPromises = new Map<Locale, Promise<void>>();
let initializationPromise: Promise<void> | null = null;

async function ensureInitialized(): Promise<void> {
  if (initializationPromise) {
    await initializationPromise;
  }
}

function registerLocaleBundle(
  locale: Locale,
  translation: TranslationResource
): void {
  i18n.addResourceBundle(locale, defaultNS, translation, true, true);
  loadedLocales.add(locale);
}

async function loadLocaleBundle(locale: Locale): Promise<void> {
  if (loadedLocales.has(locale)) {
    return;
  }

  const pendingPromise = localeLoadPromises.get(locale);
  if (pendingPromise) {
    await pendingPromise;

    return;
  }

  const loadPromise = localeLoaders[locale]()
    .then((module) => {
      registerLocaleBundle(locale, module.default);
    })
    .finally(() => {
      localeLoadPromises.delete(locale);
    });

  localeLoadPromises.set(locale, loadPromise);
  await loadPromise;
}

export async function ensureLocaleLoaded(locale: Locale): Promise<void> {
  const resolvedLocale = ENFORCE_ENGLISH_ONLY ? 'en' : resolveLocale(locale);
  await ensureInitialized();
  await loadLocaleBundle(resolvedLocale);
}

if (!i18n.isInitialized) {
  initializationPromise = i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
      resources: {},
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

export { i18n };
