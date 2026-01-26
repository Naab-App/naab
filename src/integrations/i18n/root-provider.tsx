import { useEffect } from 'react';
import type { ReactNode } from 'react';

import { I18nextProvider, useTranslation } from 'react-i18next';

import i18n, { defaultNS, getDirection, resolveLocale } from './config';

function syncDocumentDirection(language: string | undefined) {
  const locale = resolveLocale(language);
  const direction = getDirection(locale);

  document.documentElement.lang = locale;
  document.documentElement.dir = direction;
  if (document.body) {
    document.body.lang = locale;
    document.body.dir = direction;
  }
}

function DirectionSynchronizer() {
  const { i18n: runtimeI18n } = useTranslation();

  useEffect(() => {
    syncDocumentDirection(runtimeI18n.language);

    const handler = (language: string) => {
      syncDocumentDirection(language);
    };

    runtimeI18n.on('languageChanged', handler);

    return () => {
      runtimeI18n.off('languageChanged', handler);
    };
  }, [runtimeI18n]);

  return null;
}

interface ProviderProps {
  children: ReactNode;
}

export function Provider(props: ProviderProps) {
  return (
    <I18nextProvider i18n={i18n} defaultNS={defaultNS}>
      <DirectionSynchronizer />
      {props.children}
    </I18nextProvider>
  );
}
