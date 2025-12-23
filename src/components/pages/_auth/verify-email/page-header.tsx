import { useTranslation } from 'react-i18next';

interface PageHeaderProps {
  email?: string | null;
}

export function PageHeader(props: PageHeaderProps) {
  const { t } = useTranslation();
  const subtitle = props.email
    ? t('verifyEmail.pageHeader.subtitle', { email: props.email })
    : t('verifyEmail.pageHeader.subtitleFallback');

  return (
    <p className="text-4xl tracking-tight text-center mb-2">
      {t('verifyEmail.pageHeader.title')}
      <br />
      <span className="text-xl">{subtitle}</span>
    </p>
  );
}
