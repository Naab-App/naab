import { useLayoutEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useBreadcrumbs } from '@/hooks/core/breadcrumbs';
import { applyPageDocumentTitle } from '@/utils/core/page-document-title';

export function useDocumentTitle() {
  const { t } = useTranslation();
  const breadcrumbs = useBreadcrumbs();
  const appName = t('common.appName');
  const pageTitle = breadcrumbs.items.at(-1)?.label ?? appName;

  useLayoutEffect(() => {
    applyPageDocumentTitle(pageTitle, appName);
  }, [appName, pageTitle]);
}
