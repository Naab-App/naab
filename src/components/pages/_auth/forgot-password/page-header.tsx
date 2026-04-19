import { useTranslation } from 'react-i18next';
import { AuthPageHeader } from '@/components/pages/_auth/auth-page-header';

export function PageHeader() {
  const { t } = useTranslation();

  return (
    <AuthPageHeader
      title={t('forgotPassword.pageHeader.title')}
      subtitle={t('forgotPassword.pageHeader.subtitle')}
      variant="stacked"
    />
  );
}
