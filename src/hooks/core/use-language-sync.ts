import { useEffect } from 'react';

import i18n, { resolveLocale } from '@/integrations/i18n/config';

import { useGlobalStore } from '@/stores/global';

export function useLanguageSync() {
  const syncLanguage = useGlobalStore((store) => store.syncLanguage);
  useEffect(() => {
    const handler = (language: string) => {
      syncLanguage(resolveLocale(language));
    };
    syncLanguage(resolveLocale(i18n.language));
    i18n.on('languageChanged', handler);
    return () => {
      i18n.off('languageChanged', handler);
    };
  }, [syncLanguage]);
}
