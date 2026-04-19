import { useTranslation } from 'react-i18next';
import { AuthPageHeader } from '@/components/pages/_auth/auth-page-header';

export function PageHeader() {
  const { t } = useTranslation();

  return (
    <AuthPageHeader
      title={t('signIn.pageHeader.title')}
      subtitle={t('signIn.pageHeader.subtitle')}
      variant="stacked"
    />
  );
}
