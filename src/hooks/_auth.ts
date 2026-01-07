import { type Locale, SUPPORTED_LANGUAGES } from '@/integrations/i18n/config';

import { useGlobalStore } from '@/stores/global';

export default function useAuth() {
  const theme = useGlobalStore((store) => store.theme);
  const setTheme = useGlobalStore((store) => store.setTheme);
  const language = useGlobalStore((store) => store.language);
  const setLanguage = useGlobalStore((store) => store.setLanguage);

  const toggleLanguage = () => {
    const currentIndex = SUPPORTED_LANGUAGES.indexOf(language as Locale);
    const nextIndex = (currentIndex + 1) % SUPPORTED_LANGUAGES.length;
    const nextLanguage = SUPPORTED_LANGUAGES[nextIndex];
    setLanguage(nextLanguage);
  };

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  return {
    toggleLanguage,
    toggleTheme
  };
}
