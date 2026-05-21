import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useBreadcrumbs } from '@/hooks/core/breadcrumbs';

export function useDocumentTitle() {
  const { t } = useTranslation();
  const appName = t('common.appName');
  const pageTitle = useBreadcrumbs().items.at(-1)?.label || appName;

  useEffect(() => {
    document.title =
      pageTitle === appName ? appName : `${pageTitle} | ${appName}`;
  }, [appName, pageTitle]);
}
