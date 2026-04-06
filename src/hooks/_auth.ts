import {
  type Locale,
  SUPPORTED_LANGUAGES,
  getDirection
} from '@/integrations/i18n/config';
import { useGlobalStore } from '@/stores/global';
import { useUserPreferencesStore } from '@/stores/user-preferences';

export function useAuth() {
  // const theme = useUserPreferencesStore((store) => store.appearance.theme);
  const setAppearance = useUserPreferencesStore((store) => store.setAppearance);
  // const setTheme = useUserPreferencesStore((store) => store.setTheme);
  const setDirtyField = useUserPreferencesStore((store) => store.setDirtyField);
  const language = useGlobalStore((store) => store.language);
  const setLanguage = useGlobalStore((store) => store.setLanguage);

  const toggleLanguage = () => {
    const currentIndex = SUPPORTED_LANGUAGES.indexOf(language as Locale);
    const nextIndex = (currentIndex + 1) % SUPPORTED_LANGUAGES.length;
    const nextLanguage = SUPPORTED_LANGUAGES[nextIndex];

    setAppearance({ language: nextLanguage, languageDetected: true });
    setLanguage(nextLanguage);
    document.documentElement.dir = getDirection(nextLanguage);
    document.documentElement.lang = nextLanguage;
    setDirtyField('language', true);
  };

  // const toggleTheme = () => {
  //   setTheme(theme === 'dark' ? 'light' : 'dark');
  //   setDirtyField('theme', true);
  // };

  return {
    toggleLanguage
    // toggleTheme
  };
}
