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
    document.body.classList.add('no-transitions');
    setTheme(theme === 'dark' ? 'light' : 'dark');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.body.classList.remove('no-transitions');
      });
    });
  };

  return {
    toggleLanguage,
    toggleTheme
  };
}
