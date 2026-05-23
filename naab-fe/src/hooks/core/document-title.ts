import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

export function useDocumentTitle(pageTitle: string | undefined) {
  const { t } = useTranslation();
  const appName = t('common.appName');
  const label = pageTitle ?? appName;

  useEffect(() => {
    document.title = label === appName ? appName : `${label} | ${appName}`;
  }, [appName, label]);
}
