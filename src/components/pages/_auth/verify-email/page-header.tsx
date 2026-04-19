import { useTranslation } from 'react-i18next';
import { AuthPageHeader } from '@/components/pages/_auth/auth-page-header';

interface PageHeaderProps {
  email?: string | null;
}

export function PageHeader(props: PageHeaderProps) {
  const { t } = useTranslation();
  const subtitle = props.email
    ? t('verifyEmail.pageHeader.subtitle', { email: props.email })
    : t('verifyEmail.pageHeader.subtitleFallback');

  return (
    <AuthPageHeader
      title={t('verifyEmail.pageHeader.title')}
      subtitle={subtitle}
      variant="stacked"
    />
  );
}
