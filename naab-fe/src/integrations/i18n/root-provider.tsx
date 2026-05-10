import type { ReactNode } from 'react';
import { useEffect } from 'react';
import {
  defaultNS,
  getDirection,
  i18n,
  resolveLocale
} from '@/integrations/i18n/config';
import { syncDocumentMeta } from '@/integrations/i18n/document-meta';
import { I18nextProvider, useTranslation } from 'react-i18next';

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

function DocumentMetaSynchronizer() {
  const { i18n: runtimeI18n } = useTranslation();

  useEffect(() => {
    syncDocumentMeta(runtimeI18n.language);

    const handler = (language: string) => {
      syncDocumentMeta(language);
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
      <DocumentMetaSynchronizer />
      {props.children}
    </I18nextProvider>
  );
}
