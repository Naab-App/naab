import { useEffect } from 'react';

import { useTranslation } from 'react-i18next';

import { useBreadcrumbs } from './breadcrumbs';

export function useDocumentTitle() {
  const translation = useTranslation();
  const breadcrumbs = useBreadcrumbs();
  const appName = translation.t('common.appName');
  const currentItem = breadcrumbs.items[breadcrumbs.items.length - 1];
  const pageTitle = currentItem?.label || appName;

  useEffect(() => {
    const fullTitle =
      pageTitle === appName ? appName : `${pageTitle} | ${appName}`;
    document.title = fullTitle;
  }, [appName, pageTitle, translation.i18n.language]);
}
